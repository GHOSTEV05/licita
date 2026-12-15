/**
 * Caché de análisis (D-027 opción C; SRS RNF-010): un pliego ya analizado con la misma versión del prompt
 * y el mismo modelo no se vuelve a enviar al LLM. Clave = SHA-256 de (huella del PDF, versión, modelo).
 * El almacén persistente (tabla de análisis) llega con F5-T06; aquí están el puerto y la versión en memoria.
 */
import { createHash } from "node:crypto";
import type { LlmClient, StructuredRequest, StructuredResult } from "./llm-client.ts";

export interface AnalysisCacheKeyParts {
  /** SHA-256 en hexadecimal del PDF del pliego. */
  readonly pdfSha256: string;
  readonly promptVersion: string;
  readonly model: string;
}

const SHA256_HEX = /^[0-9a-f]{64}$/;

export function analysisCacheKey(parts: AnalysisCacheKeyParts): string {
  if (!SHA256_HEX.test(parts.pdfSha256)) throw new Error("pdfSha256 debe ser un SHA-256 en hexadecimal.");
  if (!parts.promptVersion || !parts.model)
    throw new Error("La versión del prompt y el modelo son obligatorios.");
  return createHash("sha256")
    .update(JSON.stringify([parts.pdfSha256, parts.promptVersion, parts.model]))
    .digest("hex");
}

export interface AnalysisCache {
  get(key: string): Promise<StructuredResult<unknown> | undefined>;
  set(key: string, value: StructuredResult<unknown>): Promise<void>;
}

export class InMemoryAnalysisCache implements AnalysisCache {
  readonly #entries = new Map<string, StructuredResult<unknown>>();

  get(key: string): Promise<StructuredResult<unknown> | undefined> {
    return Promise.resolve(this.#entries.get(key));
  }

  set(key: string, value: StructuredResult<unknown>): Promise<void> {
    this.#entries.set(key, value);
    return Promise.resolve();
  }
}

export interface CachedResult<T> extends StructuredResult<T> {
  readonly fromCache: boolean;
}

/**
 * Devuelve el análisis en caché si existe (validándolo de nuevo con el esquema actual); si no, llama al LLM
 * y guarda el resultado. Los errores del LLM no se guardan.
 */
export async function generateWithCache<T>(
  llm: LlmClient,
  cache: AnalysisCache,
  pdfSha256: string,
  request: StructuredRequest<T>,
): Promise<CachedResult<T>> {
  const key = analysisCacheKey({ pdfSha256, promptVersion: request.promptVersion, model: llm.model });
  const cached = await cache.get(key);
  if (cached) {
    const parsed = request.schema.safeParse(cached.output);
    if (parsed.success) return { ...cached, output: parsed.data, fromCache: true };
  }
  const result = await llm.generateStructured(request);
  await cache.set(key, result);
  return { ...result, fromCache: false };
}
