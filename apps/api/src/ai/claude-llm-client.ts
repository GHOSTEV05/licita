/**
 * Adaptador de Claude para `LlmClient` (ADR-0005). Usa salidas estructuradas del SDK oficial
 * (`messages.parse` + `zodOutputFormat`) y el esfuerzo configurado; el razonamiento adaptativo es el
 * comportamiento por defecto de los modelos actuales, por eso no se envía `thinking`.
 *
 * Nunca se usa en las pruebas: estas inyectan un `messages` falso o usan FakeLlmClient (RNF-030).
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type {
  LlmCallOptions,
  LlmClient,
  LlmEffort,
  LlmUsage,
  StructuredRequest,
  StructuredResult,
} from "./llm-client.ts";
import { LlmInvalidOutputError, LlmRefusalError, LlmTruncatedError } from "./llm-client.ts";

/** Lo mínimo del SDK que usa el adaptador, para poder sustituirlo en pruebas. */
export type MessagesApi = Pick<Anthropic["messages"], "parse">;

export interface ClaudeLlmClientOptions {
  readonly model: string;
  readonly effort: LlmEffort;
  readonly maxOutputTokens: number;
  readonly apiKey?: string;
  /** Inyección para pruebas; por defecto, el cliente del SDK. */
  readonly messages?: MessagesApi;
}

export class ClaudeLlmClient implements LlmClient {
  readonly model: string;
  readonly #effort: LlmEffort;
  readonly #maxOutputTokens: number;
  readonly #messages: MessagesApi;

  constructor(options: ClaudeLlmClientOptions) {
    this.model = options.model;
    this.#effort = options.effort;
    this.#maxOutputTokens = options.maxOutputTokens;
    // maxRetries: el SDK reintenta 429/5xx con espera exponencial; timeout amplio para pliegos largos.
    this.#messages =
      options.messages ??
      new Anthropic({ apiKey: options.apiKey ?? null, maxRetries: 2, timeout: 10 * 60 * 1000 }).messages;
  }

  async generateStructured<T>(
    request: StructuredRequest<T>,
    options: LlmCallOptions = {},
  ): Promise<StructuredResult<T>> {
    let response;
    try {
      // La señal cancela la petición HTTP (y los reintentos del SDK): el plazo del trabajo y el apagado del
      // trabajador cortan el gasto en vez de dejar la llamada corriendo (SEC-118). Abortar lanza
      // `APIUserAbortError`, que es un `APIError` y se propaga tal cual.
      response = await this.#messages.parse(
        {
          model: this.model,
          max_tokens: request.maxOutputTokens ?? this.#maxOutputTokens,
          // Caché de prompt automática: abarata reintentos del mismo pliego.
          cache_control: { type: "ephemeral" },
          system: request.system,
          messages: [{ role: "user", content: request.input }],
          output_config: { format: zodOutputFormat(request.schema), effort: this.#effort },
        },
        options.signal ? { signal: options.signal } : undefined,
      );
    } catch (error) {
      if (error instanceof Anthropic.APIError) throw error;
      throw new LlmInvalidOutputError(error instanceof Error ? error.message : String(error));
    }

    if (response.stop_reason === "refusal") {
      throw new LlmRefusalError(response.stop_details?.category ?? null);
    }
    if (response.stop_reason === "max_tokens") throw new LlmTruncatedError();

    const parsed = request.schema.safeParse(response.parsed_output);
    if (!parsed.success) throw new LlmInvalidOutputError(parsed.error.message);

    const usage: LlmUsage = {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      cacheReadInputTokens: response.usage.cache_read_input_tokens ?? 0,
      cacheCreationInputTokens: response.usage.cache_creation_input_tokens ?? 0,
    };
    return { output: parsed.data, model: response.model, usage };
  }
}
