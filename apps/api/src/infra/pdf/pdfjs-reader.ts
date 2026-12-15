import { Worker } from "node:worker_threads";
import type { PdfLimits, PdfReadResult, PdfReader } from "../../documents/pdf-reader.ts";

const PDF_SIGNATURE = "%PDF-";
/** 🟡 PROVISIONAL: 60 s alcanzan para 300 páginas de texto; se ajusta con el mini conjunto dorado. */
const DEFAULT_MAX_MILLIS = 60_000;
/** 🟡 PROVISIONAL: memoria del worker; un pliego de 300 páginas de texto usa bastante menos. */
const WORKER_HEAP_MB = 512;
/** 🟡 PROVISIONAL: ~6 000 caracteres por página × 300 páginas, con margen. */
const DEFAULT_MAX_CHARS = 3_000_000;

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

/**
 * Adaptador de pdf.js (Mozilla, Apache-2.0). 🟡 PROVISIONAL: librería intercambiable detrás de `PdfReader`.
 * Cada lectura corre en un worker con memoria acotada que se termina al vencer el plazo, porque el análisis
 * del PDF es CPU síncrona que un `Promise.race` no puede interrumpir (AM-06).
 */
export class PdfjsReader implements PdfReader {
  read(bytes: Uint8Array, limits: PdfLimits): Promise<PdfReadResult> {
    if (!hasPdfSignature(bytes)) return Promise.resolve({ ok: false, reason: "not-pdf" });
    if (bytes.length > limits.maxBytes) return Promise.resolve({ ok: false, reason: "too-large" });
    if (hasEncryptDictionary(bytes)) return Promise.resolve({ ok: false, reason: "encrypted" });

    return new Promise((resolve) => {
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
        void worker.terminate();
        resolve(result);
      };
      const timer = setTimeout(
        () => {
          finish({ ok: false, reason: "too-slow" });
        },
        Math.max(0, limits.maxMillis ?? DEFAULT_MAX_MILLIS),
      );

      worker.once("message", (result: PdfReadResult) => {
        finish(result);
      });
      // Falta de memoria (ERR_WORKER_OUT_OF_MEMORY) o error inesperado: PDF ilegible, sin detalles al llamador.
      worker.once("error", () => {
        finish({ ok: false, reason: "unreadable" });
      });
      worker.once("exit", () => {
        finish({ ok: false, reason: "unreadable" });
      });
    });
  }
}
