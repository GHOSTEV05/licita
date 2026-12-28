/**
 * Caché del análisis en memoria con plazo de vida (RET-05; tratamiento-datos §3.1): una extracción no sobrevive en
 * la caché al tope de retención del pliego del que salió.
 */
import { describe, expect, it } from "vitest";
import { DEFAULT_ANALYSIS_CACHE_TTL_MS, InMemoryAnalysisCache } from "../src/ai/analysis-cache.ts";
import type { StructuredResult } from "../src/ai/llm-client.ts";

const result = { output: { ok: true } } as unknown as StructuredResult<unknown>;

describe("InMemoryAnalysisCache (RET-05)", () => {
  it("por defecto vence a los 7 días (🟡), menos que el tope de retención", () => {
    expect(DEFAULT_ANALYSIS_CACHE_TTL_MS).toBe(7 * 86_400_000);
  });

  it("devuelve la entrada dentro del plazo y la descarta al vencer", async () => {
    let now = 1_000;
    const cache = new InMemoryAnalysisCache({ ttlMs: 100, now: () => now });
    await cache.set("k", result);
    now = 1_099;
    expect(await cache.get("k")).toBe(result);
    now = 1_100;
    expect(await cache.get("k")).toBeUndefined();
  });

  it("al guardar otra entrada borra las vencidas", async () => {
    let now = 0;
    const cache = new InMemoryAnalysisCache({ ttlMs: 10, now: () => now });
    await cache.set("vieja", result);
    now = 20;
    await cache.set("nueva", result);
    // Aunque el reloj retrocediera, la vieja ya no está.
    now = 5;
    expect(await cache.get("vieja")).toBeUndefined();
    expect(await cache.get("nueva")).toBe(result);
  });
});
