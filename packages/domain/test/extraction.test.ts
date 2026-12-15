import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { groundingIssues, legalFactorWarnings, pliegoExtractionSchema } from "../src/index.ts";
import type { PliegoExtraction } from "../src/index.ts";

/** Elemento de una lista; falla la prueba si no existe. */
function at<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new Error(`no hay elemento ${String(index)}`);
  return item;
}

const cite = (page: number, quote: string) => [{ document: "pliego", page, quote }];

export const sampleExtraction: PliegoExtraction = {
  schemaVersion: 1,
  budget: { totalCop: 480_000_000, citations: cite(5, "El presupuesto oficial estimado es de $480.000.000") },
  schedule: [
    {
      kind: "cierre",
      value: "2026-12-18T10:00:00-05:00",
      citations: cite(6, "Presentación de ofertas: 18 de diciembre de 2026 a las 10:00"),
    },
  ],
  requirements: [
    {
      id: "R-01",
      type: "financiero",
      description: "Índice de liquidez mayor o igual a 1,5",
      rule: { indicator: "liquidityIndex", comparator: ">=", threshold: 1.5, unit: "ratio" },
      citations: cite(31, "Índice de liquidez: mayor o igual a 1,5"),
    },
    {
      id: "R-02",
      type: "experiencia",
      description: "Hasta 3 contratos en 81111500 por el 100 % del presupuesto",
      experience: {
        unspscClasses: ["81111500"],
        classMatch: "any",
        minValue: 1,
        valueBasis: "percent-budget",
        maxContracts: 3,
      },
      citations: cite(34, "máximo tres (3) contratos en la clase 811115 que sumen el 100% del presupuesto"),
    },
  ],
  scoringFactors: [
    {
      id: "F-01",
      type: "calidad",
      maxPoints: 89.5,
      citations: cite(40, "Factor de calidad: hasta 89,5 puntos"),
    },
    {
      id: "F-02",
      type: "industria-nacional",
      maxPoints: 10,
      citations: cite(40, "Apoyo a la industria nacional: hasta diez (10) puntos"),
    },
    {
      id: "F-03",
      type: "mipyme",
      maxPoints: 0.25,
      citations: cite(41, "puntaje adicional del 0,25% a las Mipymes"),
    },
    {
      id: "F-04",
      type: "mujeres",
      maxPoints: 0.25,
      citations: cite(41, "0,25% a emprendimientos de mujeres"),
    },
  ],
  totalPoints: { value: 100, citations: cite(39, "El puntaje máximo total es de cien (100) puntos") },
  pluralBidders: null,
  warnings: [],
};

describe("pliegoExtractionSchema (F5-T02)", () => {
  it("acepta una extracción completa", () => {
    expect(pliegoExtractionSchema.safeParse(sampleExtraction).success).toBe(true);
  });

  it("rechaza un elemento sin cita (RF-026)", () => {
    const input = structuredClone(sampleExtraction);
    (input.requirements[0] as { citations: unknown[] }).citations = [];
    const result = pliegoExtractionSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["requirements", 0, "citations"]);
  });

  it("rechaza citas demasiado cortas para verificarse (RF-027)", () => {
    const input = structuredClone(sampleExtraction);
    at(at(input.requirements, 0).citations, 0).quote = "liquidez 1,5";
    expect(pliegoExtractionSchema.safeParse(input).success).toBe(false);
  });

  it("exige la regla de experiencia en los requisitos de experiencia", () => {
    const input = structuredClone(sampleExtraction);
    delete (input.requirements[1] as { experience?: unknown }).experience;
    const result = pliegoExtractionSchema.safeParse(input);
    expect(result.error?.issues[0]?.path).toEqual(["requirements", 1, "experience"]);
  });

  it("exige fecha y hora con zona horaria en el cronograma", () => {
    const input = structuredClone(sampleExtraction);
    (input.schedule[0] as { value: string }).value = "18/12/2026 10:00";
    expect(pliegoExtractionSchema.safeParse(input).success).toBe(false);
  });

  it("el ejemplo de anotación del conjunto dorado cumple el esquema (evals/guia-anotacion.md)", () => {
    const example = JSON.parse(
      readFileSync(new URL("../../../evals/mini/ejemplo-anotacion.json", import.meta.url), "utf8"),
    ) as { extraction: unknown };
    const result = pliegoExtractionSchema.safeParse(example.extraction);
    expect(result.error?.issues ?? []).toEqual([]);
    if (result.success) expect(groundingIssues(result.data)).toEqual([]);
  });

  it("rechaza campos inventados por el modelo", () => {
    expect(pliegoExtractionSchema.safeParse({ ...sampleExtraction, score: 95 }).success).toBe(false);
  });
});

describe("groundingIssues (OWASP LLM09)", () => {
  it("no reporta nada si cada valor aparece en su cita", () => {
    expect(groundingIssues(sampleExtraction)).toEqual([]);
  });

  it("reporta un umbral o un puntaje que no está en el fragmento citado", () => {
    const input = structuredClone(sampleExtraction);
    const rule = at(input.requirements, 0).rule;
    if (rule) rule.threshold = 1.2;
    at(input.scoringFactors, 1).maxPoints = 20;
    expect(groundingIssues(input).map((issue) => issue.path)).toEqual([
      "requirements.0.rule.threshold",
      "scoringFactors.1.maxPoints",
    ]);
  });
});

describe("legalFactorWarnings (RF-029)", () => {
  it("no advierte cuando los factores respetan los topes legales", () => {
    expect(legalFactorWarnings(sampleExtraction, "Licitación pública")).toEqual([]);
  });

  it("advierte mipyme por encima de 0,25 %, industria nacional fuera de 10-20 % y precio en concurso", () => {
    const input = structuredClone(sampleExtraction);
    at(input.scoringFactors, 2).maxPoints = 5;
    at(input.scoringFactors, 1).maxPoints = 30;
    input.scoringFactors.push({
      id: "F-05",
      type: "precio",
      maxPoints: 10,
      citations: cite(42, "Factor económico: hasta diez puntos"),
    });
    input.totalPoints = { value: 134.75, citations: cite(39, "El puntaje máximo total es de 134,75 puntos") };
    const warnings = legalFactorWarnings(input, "Concurso de méritos abierto");
    expect(warnings).toEqual([
      "F-05: el concurso de méritos no puede evaluar el precio como factor.",
      expect.stringContaining("F-02: industria nacional pesa 22,26 %") as unknown,
      expect.stringContaining("F-03: mipyme pesa 3,71 %; el tope legal es 0,25 %") as unknown,
    ]);
  });

  it("no se calla si falta el puntaje total o no cuadra con la suma de los factores", () => {
    expect(legalFactorWarnings({ ...sampleExtraction, totalPoints: null })[0]).toContain(
      "no trae el puntaje total",
    );
    const mismatch = {
      ...sampleExtraction,
      totalPoints: { value: 1000, citations: cite(39, "El puntaje máximo total es de mil (1000) puntos") },
    };
    expect(legalFactorWarnings(mismatch)[0]).toContain("no coincide con el puntaje total");
    const empty = { ...sampleExtraction, scoringFactors: [], totalPoints: null };
    expect(legalFactorWarnings(empty)).toContain(
      "No se pueden verificar los topes legales: el análisis no trae puntajes.",
    );
  });
});
