/**
 * Cliente LLM falso para pruebas y para la demo sin créditos (SRS RNF-030; D-027).
 * No usa red. Devuelve salidas de ejemplo y las valida con el mismo esquema que usaría el cliente real.
 */
import type { LlmClient, LlmUsage, StructuredRequest, StructuredResult } from "./llm-client.ts";
import { LlmInvalidOutputError } from "./llm-client.ts";

export type FakeResponder = (request: StructuredRequest<unknown>) => unknown;

export class FakeLlmClient implements LlmClient {
  readonly model: string;
  readonly calls: StructuredRequest<unknown>[] = [];
  readonly #responder: FakeResponder;

  /**
   * @param responder función que recibe la petición y devuelve la salida (sin validar); o una lista de
   *   salidas que se entregan en orden.
   */
  constructor(responder: FakeResponder | unknown[], model = "fake-model") {
    this.model = model;
    if (Array.isArray(responder)) {
      const queue = [...responder];
      this.#responder = () => {
        if (queue.length === 0) throw new Error("FakeLlmClient: no quedan respuestas de ejemplo.");
        return queue.shift();
      };
    } else {
      this.#responder = responder;
    }
  }

  generateStructured<T>(request: StructuredRequest<T>): Promise<StructuredResult<T>> {
    this.calls.push(request);
    try {
      const parsed = request.schema.safeParse(this.#responder(request));
      if (!parsed.success) return Promise.reject(new LlmInvalidOutputError(parsed.error.message));
      const usage: LlmUsage = {
        inputTokens: Math.ceil((request.system.length + request.input.length) / 4),
        outputTokens: Math.ceil(JSON.stringify(parsed.data).length / 4),
        cacheReadInputTokens: 0,
        cacheCreationInputTokens: 0,
      };
      return Promise.resolve({ output: parsed.data, model: this.model, usage });
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  }
}
