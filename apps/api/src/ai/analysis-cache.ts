/**
 * Caché de análisis (ADR-0028 opción C; SRS RNF-010, RNF-031): un pliego ya analizado con la misma versión del
 * prompt, el mismo modelo y la misma versión del esquema no se vuelve a enviar al LLM. Clave = SHA-256 de (huella
 * de la entrada, versión del prompt, modelo, versión del esquema). La huella de la entrada la calcula quien llama:
 * en el análisis del pliego son las claves, huellas y páginas enviadas de todos los documentos (UML-03).
 * El almacén persistente (tabla de análisis) llega con F5-T06; aquí están el puerto y la versión en memoria.
 */
import { createHash } from "node:crypto";
import type { LlmCallOptions, LlmClient, StructuredRequest, StructuredResult } from "./llm-client.ts";

export interface AnalysisCacheKeyParts {
  /** SHA-256 en hexadecimal de la entrada (documentos y páginas enviadas). */
  readonly inputSha256: string;
  readonly promptVersion: string;
  readonly model: string;
  /** Versión del esquema de salida: un esquema nuevo no reutiliza salidas del anterior (RNF-031). */
  readonly schemaVersion: number;
}

const SHA256_HEX = /^[0-9a-f]{64}$/;

export function analysisCacheKey(parts: AnalysisCacheKeyParts): string {
  if (!SHA256_HEX.test(parts.inputSha256)) throw new Error("inputSha256 debe ser un SHA-256 en hexadecimal.");
  if (!parts.promptVersion || !parts.model)
    throw new Error("La versión del prompt y el modelo son obligatorios.");
  if (!Number.isInteger(parts.schemaVersion) || parts.schemaVersion < 1)
    throw new Error("La versión del esquema debe ser un entero positivo.");
  return createHash("sha256")
    .update(JSON.stringify([parts.inputSha256, parts.promptVersion, parts.model, parts.schemaVersion]))
    .digest("hex");
}

export interface AnalysisCache {
  get(key: string): Promise<StructuredResult<unknown> | undefined>;
  set(key: string, value: StructuredResult<unknown>): Promise<void>;
}

/**
 * 🟡 PROVISIONAL (RET-05): por defecto una entrada vive 7 días (ANALYSIS_CACHE_TTL_DAYS), menos que el tope de
 * retención de los pliegos: la caché no conserva la extracción de un pliego que la retención ya borró. La clave
 * no deja saber a qué huella corresponde (es un SHA-256 de varias partes), por eso se usa un plazo y no un borrado
 * por huella. Las entradas vencidas se descartan al leerlas y al guardar otra.
 */
export const DEFAULT_ANALYSIS_CACHE_TTL_MS = 7 * 86_400_000;

export class InMemoryAnalysisCache implements AnalysisCache {
  readonly #entries = new Map<
    string,
    { readonly value: StructuredResult<unknown>; readonly expiresAt: number }
  >();
  readonly #ttlMs: number;
  readonly #now: () => number;

  constructor(options: { readonly ttlMs?: number; readonly now?: () => number } = {}) {
    this.#ttlMs = options.ttlMs ?? DEFAULT_ANALYSIS_CACHE_TTL_MS;
    this.#now = options.now ?? Date.now;
  }

  get(key: string): Promise<StructuredResult<unknown> | undefined> {
    const entry = this.#entries.get(key);
    if (entry && entry.expiresAt <= this.#now()) {
      this.#entries.delete(key);
      return Promise.resolve(undefined);
    }
    return Promise.resolve(entry?.value);
  }

  set(key: string, value: StructuredResult<unknown>): Promise<void> {
    const now = this.#now();
    for (const [k, entry] of this.#entries) if (entry.expiresAt <= now) this.#entries.delete(k);
    this.#entries.set(key, { value, expiresAt: now + this.#ttlMs });
    return Promise.resolve();
  }
}

export interface CachedResult<T> extends StructuredResult<T> {
  readonly fromCache: boolean;
}

export interface GenerateOptions extends LlmCallOptions {
  /**
   * Se espera justo antes de llamar al LLM (no si responde la caché). El análisis lo usa para dejar constancia
   * de que el intento gastó: un reintento no vuelve a llamar (SEC-118). Si rechaza, no se llama.
   */
  readonly beforeLlmCall?: () => Promise<void>;
}

/**
 * Devuelve el análisis en caché si existe (validándolo de nuevo con el esquema actual); si no, llama al LLM
 * y guarda el resultado. Los errores del LLM no se guardan.
 */
export async function generateWithCache<T>(
  llm: LlmClient,
  cache: AnalysisCache,
  input: { readonly sha256: string; readonly schemaVersion: number },
  request: StructuredRequest<T>,
  options: GenerateOptions = {},
): Promise<CachedResult<T>> {
  const key = analysisCacheKey({
    inputSha256: input.sha256,
    promptVersion: request.promptVersion,
    model: llm.model,
    schemaVersion: input.schemaVersion,
  });
  const cached = await cache.get(key);
  if (cached) {
    const parsed = request.schema.safeParse(cached.output);
    if (parsed.success) return { ...cached, output: parsed.data, fromCache: true };
  }
  const { signal, beforeLlmCall } = options;
  signal?.throwIfAborted();
  await beforeLlmCall?.();
  const result = await llm.generateStructured(request, signal ? { signal } : {});
  await cache.set(key, result);
  return { ...result, fromCache: false };
}
