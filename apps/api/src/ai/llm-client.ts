/**
 * Puerto del motor de IA (ADR-0005): cualquier proveedor de LLM se usa a través de `LlmClient`.
 * El modelo, el esfuerzo y los límites vienen de la configuración (F3-T05; ADR-0028).
 */
import type { z } from "zod";

export type LlmEffort = "low" | "medium" | "high" | "xhigh" | "max";

export interface StructuredRequest<T> {
  /** Instrucciones fijas y versionadas. Nunca contienen datos del pliego. */
  readonly system: string;
  /** Contenido no confiable (p. ej. el texto delimitado del pliego). */
  readonly input: string;
  /** Esquema de la salida; la respuesta se valida contra él (CLAUDE.md §5). */
  readonly schema: z.ZodType<T>;
  /** Versión del prompt, para trazabilidad y para la clave de caché. */
  readonly promptVersion: string;
  readonly maxOutputTokens?: number;
}

export interface LlmUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadInputTokens: number;
  readonly cacheCreationInputTokens: number;
}

export interface StructuredResult<T> {
  readonly output: T;
  /** Modelo que respondió (puede incluir el sufijo que devuelva el proveedor). */
  readonly model: string;
  readonly usage: LlmUsage;
}

/** Opciones de una llamada, aparte de la petición: no forman parte de la clave de caché. */
export interface LlmCallOptions {
  /**
   * Cancela la llamada (plazo del trabajo o apagado del trabajador; SEC-118). El cliente la pasa al proveedor y
   * rechaza la promesa en cuanto se aborta.
   */
  readonly signal?: AbortSignal;
}

export interface LlmClient {
  /** Identificador del modelo configurado; forma parte de la clave de caché. */
  readonly model: string;
  generateStructured<T>(
    request: StructuredRequest<T>,
    options?: LlmCallOptions,
  ): Promise<StructuredResult<T>>;
}

/** El proveedor se negó a responder por política de seguridad. */
export class LlmRefusalError extends Error {
  readonly category: string | null;

  constructor(category: string | null) {
    super(`El modelo se negó a responder${category ? ` (categoría: ${category})` : ""}.`);
    this.name = "LlmRefusalError";
    this.category = category;
  }
}

/** La respuesta se cortó por el límite de tokens de salida. */
export class LlmTruncatedError extends Error {
  constructor() {
    super("La respuesta del modelo se cortó por el límite de tokens de salida.");
    this.name = "LlmTruncatedError";
  }
}

/** La salida no cumple el esquema (RF-028). */
export class LlmInvalidOutputError extends Error {
  constructor(detail: string) {
    super(`La salida del modelo no cumple el esquema: ${detail}`);
    this.name = "LlmInvalidOutputError";
  }
}
