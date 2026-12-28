/**
 * Cliente LLM falso para pruebas y para la demo sin créditos (SRS RNF-030; D-027).
 * No usa red. Devuelve salidas de ejemplo y las valida con el mismo esquema que usaría el cliente real.
 */
import type {
  LlmCallOptions,
  LlmClient,
  LlmUsage,
  StructuredRequest,
  StructuredResult,
} from "./llm-client.ts";
import { LlmInvalidOutputError } from "./llm-client.ts";

/**
 * Devuelve la salida de ejemplo (sin validar) o una promesa de ella: una promesa lenta sirve para probar el plazo
 * y el aborto (SEC-118). Recibe la señal de la llamada por si quiere observarla.
 */
export type FakeResponder = (request: StructuredRequest<unknown>, signal?: AbortSignal) => unknown;

export class FakeLlmClient implements LlmClient {
  readonly model: string;
  readonly calls: StructuredRequest<unknown>[] = [];
  readonly #responder: FakeResponder;
  readonly #respondedModel: string;

  /**
   * @param responder función que recibe la petición y devuelve la salida (sin validar); o una lista de
   *   salidas que se entregan en orden.
   * @param model modelo configurado.
   * @param respondedModel modelo que «devuelve la API»; por defecto el configurado. Sirve para probar un alias,
   *   que el proveedor responde con otro id (SEC-117).
   */
  constructor(responder: FakeResponder | unknown[], model = "fake-model", respondedModel = model) {
    this.model = model;
    this.#respondedModel = respondedModel;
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

  /** Respeta la señal como el SDK: si ya está abortada no «llama», y si se aborta en medio rechaza enseguida. */
  async generateStructured<T>(
    request: StructuredRequest<T>,
    options: LlmCallOptions = {},
  ): Promise<StructuredResult<T>> {
    const { signal } = options;
    signal?.throwIfAborted();
    this.calls.push(request);
    const raw = await abortable(
      Promise.resolve().then(() => this.#responder(request, signal)),
      signal,
    );
    const parsed = request.schema.safeParse(raw);
    if (!parsed.success) throw new LlmInvalidOutputError(parsed.error.message);
    const usage: LlmUsage = {
      inputTokens: Math.ceil((request.system.length + request.input.length) / 4),
      outputTokens: Math.ceil(JSON.stringify(parsed.data).length / 4),
      cacheReadInputTokens: 0,
      cacheCreationInputTokens: 0,
    };
    return { output: parsed.data, model: this.#respondedModel, usage };
  }
}

/** `work`, o el motivo del aborto si la señal se aborta antes. */
async function abortable<T>(work: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
  if (!signal) return work;
  let onAbort: () => void = () => undefined;
  const aborted = new Promise<never>((_resolve, reject) => {
    onAbort = () => {
      reject(signal.reason instanceof Error ? signal.reason : new Error("Llamada abortada."));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
  work.catch(() => undefined);
  try {
    return await Promise.race([work, aborted]);
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}
