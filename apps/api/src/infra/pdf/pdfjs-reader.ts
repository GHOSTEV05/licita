import { Worker } from "node:worker_threads";
import type { PdfLimits, PdfReadResult, PdfReader } from "../../documents/pdf-reader.ts";

const PDF_SIGNATURE = "%PDF-";
const MB = 1024 * 1024;
/** 🟡 PROVISIONAL: 60 s alcanzan para 300 páginas de texto; se ajusta con el mini conjunto dorado. */
const DEFAULT_MAX_MILLIS = 60_000;
/** 🟡 PROVISIONAL: tope del heap de V8 del worker (no incluye los ArrayBuffer; ver el vigía de memoria). */
const WORKER_HEAP_MB = 512;
/** 🟡 PROVISIONAL: crecimiento máximo de la memoria residente del proceso durante una lectura. */
const DEFAULT_MAX_MEMORY_GROWTH_MB = 1024;
/** 🟡 PROVISIONAL: ~6 000 caracteres por página × 300 páginas, con margen. */
const DEFAULT_MAX_CHARS = 3_000_000;
const MEMORY_POLL_MS = 50;
/**
 * 🟡 PROVISIONAL: lecturas admitidas a la vez (una leyendo y el resto en espera). Cada una retiene su PDF (hasta
 * PDF_MAX_BYTES) mientras espera, así que el tope acota la memoria y la espera (SEC-108); al superarlo se
 * rechaza con «busy» y la API responde 503.
 */
const DEFAULT_MAX_PENDING_READS = 4;

/** Verifica la firma `%PDF-` en los primeros 1024 bytes (la especificación permite basura antes). */
export function hasPdfSignature(bytes: Uint8Array): boolean {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return head.includes(PDF_SIGNATURE);
}

/**
 * Rechazo rápido de un diccionario de cifrado (`/Encrypt`) en el tráiler. Es solo un filtro previo: la
 * decisión final la toma pdf.js dentro del worker (`EncryptFilterName`), que ve el documento real.
 */
export function hasEncryptDictionary(bytes: Uint8Array): boolean {
  const tail = new TextDecoder("latin1").decode(bytes.subarray(Math.max(0, bytes.length - 4096)));
  return /\/Encrypt\s+(\d+\s+\d+\s+R|<<)/.test(tail);
}

export interface PdfjsReaderOptions {
  /** Crecimiento máximo de memoria residente (MB) antes de abortar la lectura. */
  readonly maxMemoryGrowthMb?: number;
  /** Mide la memoria residente del proceso en bytes (inyectable para pruebas). */
  readonly memoryProbe?: () => number;
  /** Lecturas admitidas a la vez, contando la que está en curso (por defecto 4). */
  readonly maxPendingReads?: number;
}

/**
 * Adaptador de pdf.js (Mozilla, Apache-2.0). 🟡 PROVISIONAL: librería intercambiable detrás de `PdfReader`.
 *
 * Defensas ante PDF manipulados (AM-06):
 * - cada lectura corre en un worker que se **termina** al vencer el plazo (el análisis es CPU síncrona que un
 *   `Promise.race` no interrumpe);
 * - `resourceLimits` acota solo el heap de V8 del worker. Los flujos descomprimidos viven en `ArrayBuffer`
 *   fuera de ese heap, así que un **vigía** mide la memoria residente del proceso y termina el worker si crece
 *   más de lo permitido (bomba de descompresión). Una sola asignación enorme puede adelantarse al vigía: en
 *   despliegue, el límite duro lo pone el contenedor (memoria máxima, F3-T07);
 * - una sola lectura a la vez por proceso, para que el vigía mida una lectura y no varias;
 * - la cola tiene tope: con ella llena, la lectura se rechaza con «busy» en vez de acumular PDF en memoria
 *   (SEC-108).
 */
export class PdfjsReader implements PdfReader {
  /** Cola compartida: lecturas de PDF de una en una. */
  static #queue: Promise<unknown> = Promise.resolve();
  /** Lecturas admitidas y aún sin terminar (en curso + en espera), compartidas como la cola. */
  static #pending = 0;

  readonly #maxGrowthBytes: number;
  readonly #memoryProbe: () => number;
  readonly #maxPending: number;

  constructor(options: PdfjsReaderOptions = {}) {
    this.#maxGrowthBytes = (options.maxMemoryGrowthMb ?? DEFAULT_MAX_MEMORY_GROWTH_MB) * MB;
    this.#memoryProbe = options.memoryProbe ?? (() => process.memoryUsage.rss());
    this.#maxPending = Math.max(1, options.maxPendingReads ?? DEFAULT_MAX_PENDING_READS);
  }

  read(bytes: Uint8Array, limits: PdfLimits): Promise<PdfReadResult> {
    if (!hasPdfSignature(bytes)) return Promise.resolve({ ok: false, reason: "not-pdf" });
    if (bytes.length > limits.maxBytes) return Promise.resolve({ ok: false, reason: "too-large" });
    if (hasEncryptDictionary(bytes)) return Promise.resolve({ ok: false, reason: "encrypted" });

    if (PdfjsReader.#pending >= this.#maxPending) return Promise.resolve({ ok: false, reason: "busy" });

    PdfjsReader.#pending++;
    const run = PdfjsReader.#queue
      .then(() => this.#readIsolated(bytes, limits))
      .finally(() => {
        PdfjsReader.#pending--;
      });
    PdfjsReader.#queue = run.catch(() => undefined);
    return run;
  }

  #readIsolated(bytes: Uint8Array, limits: PdfLimits): Promise<PdfReadResult> {
    return new Promise((resolve) => {
      const baseline = this.#memoryProbe();
      // Se envía una copia: el worker se queda con ella y el buffer del llamador no cambia.
      const copy = bytes.slice();
      const worker = new Worker(new URL("./pdfjs-worker.ts", import.meta.url), {
        workerData: { bytes: copy, limits: { maxPages: limits.maxPages, maxChars: DEFAULT_MAX_CHARS } },
        transferList: [copy.buffer],
        resourceLimits: { maxOldGenerationSizeMb: WORKER_HEAP_MB },
        stdout: true,
        stderr: true,
      });
      let settled = false;
      const finish = (result: PdfReadResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        clearInterval(watchdog);
        void worker.terminate();
        resolve(result);
      };
      const timer = setTimeout(
        () => {
          finish({ ok: false, reason: "too-slow" });
        },
        Math.max(0, limits.maxMillis ?? DEFAULT_MAX_MILLIS),
      );
      const watchdog = setInterval(() => {
        if (this.#memoryProbe() - baseline > this.#maxGrowthBytes) finish({ ok: false, reason: "too-heavy" });
      }, MEMORY_POLL_MS);

      worker.once("message", (result: PdfReadResult) => {
        finish(result);
      });
      // Falta de memoria del heap (ERR_WORKER_OUT_OF_MEMORY) o error inesperado: PDF ilegible, sin detalles.
      worker.once("error", () => {
        finish({ ok: false, reason: "unreadable" });
      });
      worker.once("exit", () => {
        finish({ ok: false, reason: "unreadable" });
      });
    });
  }
}
