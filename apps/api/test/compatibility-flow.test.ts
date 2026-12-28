import { computeCompatibility } from "@licita/domain";
import type { PliegoExtraction } from "@licita/domain";
import { describe, expect, it } from "vitest";
import { InMemoryAnalysisCache } from "../src/ai/analysis-cache.ts";
import { FakeLlmClient } from "../src/ai/fake-llm-client.ts";
import { PliegoAnalyzer } from "../src/ai/pliego-analyzer.ts";
import { sampleProfile } from "../src/infra/db/sample-company.ts";

const filler = "Condiciones generales del proceso y del contrato a celebrar con la entidad. ".repeat(3);
const pages = [
  { number: 31, text: `4.2 CAPACIDAD FINANCIERA\nÍndice de liquidez: mayor o igual a 1,8\n${filler}` },
  { number: 32, text: `Texto de continuación del capítulo financiero.\n${filler}` },
];
const extraction: PliegoExtraction = {
  schemaVersion: 1,
  budget: null,
  schedule: [],
  requirements: [
    {
      id: "R-01",
      type: "financiero",
      description: "Liquidez mayor o igual a 1,8",
      rule: { indicator: "liquidityIndex", comparator: ">=", threshold: 1.8, unit: "ratio" },
      citations: [{ document: "pliego", page: 31, quote: "Índice de liquidez: mayor o igual a 1,8" }],
    },
  ],
  scoringFactors: [],
  totalPoints: null,
  pluralBidders: null,
  warnings: [],
};

describe("recalcular la compatibilidad al editar el perfil (RF-045)", () => {
  it("cambia el veredicto sin volver a llamar al LLM", async () => {
    const llm = new FakeLlmClient([extraction]);
    const outcome = await new PliegoAnalyzer({ llm, cache: new InMemoryAnalysisCache() }).analyze([
      { key: "pliego", sha256: "a".repeat(64), pages },
    ]);
    if (outcome.status !== "completed") throw new Error("se esperaba un análisis completo");
    const elementStatus = new Map(outcome.elements.map((e) => [e.path, e.status]));
    const compatibility = (liquidityIndex: number) =>
      computeCompatibility({
        extraction: outcome.extraction,
        elementStatus,
        profile: { ...sampleProfile, financial: { ...sampleProfile.financial, liquidityIndex } },
        process: { publicationYear: 2025 },
      });

    // Cumple la liquidez, pero el análisis no trae requisitos jurídicos ni de experiencia: falla cerrado (SEC-101).
    const passing = compatibility(2.1);
    expect(passing.eligibility.requirements.map((r) => r.verdict)).toEqual(["cumple"]);
    expect(passing.eligibility.status).toBe("por-confirmar");
    expect(passing.warnings).toContain(
      "El análisis no encontró requisitos jurídicos ni de experiencia; revíselos en el pliego.",
    );
    expect(compatibility(1.2).eligibility.status).toBe("no-habilitado");
    expect(llm.calls).toHaveLength(1);
  });
});
