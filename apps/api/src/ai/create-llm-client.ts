import type { AppConfig } from "../config.ts";
import { ClaudeLlmClient } from "./claude-llm-client.ts";
import type { FakeResponder } from "./fake-llm-client.ts";
import { FakeLlmClient } from "./fake-llm-client.ts";
import type { LlmClient } from "./llm-client.ts";

/**
 * Crea el cliente LLM según la configuración. Con el proveedor "fake" (por defecto) no hay red ni gasto;
 * `fakeResponder` define las salidas de ejemplo (por defecto, ninguna: cualquier llamada falla).
 */
export function createLlmClient(
  config: AppConfig["llm"],
  fakeResponder: FakeResponder | unknown[] = [],
): LlmClient {
  if (config.provider === "anthropic") {
    return new ClaudeLlmClient({
      model: config.model,
      effort: config.effort,
      maxOutputTokens: config.maxOutputTokens,
      apiKey: config.apiKey,
    });
  }
  return new FakeLlmClient(fakeResponder);
}
