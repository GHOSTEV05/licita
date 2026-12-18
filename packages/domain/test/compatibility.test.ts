import { describe, expect, it } from "vitest";
import { computeCompatibility } from "../src/index.ts";
import type { CompanyProfile, ElementStatus, PliegoExtraction, Requirement } from "../src/index.ts";

const cite = (page: number) => [
  { document: "pliego", page, quote: "fragmento literal del pliego de prueba" },
];

const profile: CompanyProfile = {
  size: "pequeña",
  rup: { renewalDate: "2026-04-03", finalityDate: "2026-04-21", fiscalYear: 2025 },
  financial: { liquidityIndex: 1.5, debtRatio: 0.6, interestCoverage: 8.5 },
  organizational: { returnOnEquity: 0.12, returnOnAssets: 0.07 },
  unspscClasses: ["81111500", "81112200"],
  experience: [
    {
      contractingParty: "Entidad A",
      object: "Software",
      endDate: "2024-11-30",
      valueSmmlv: 300,
      unspscClasses: ["81111501"],
    },
    {
      contractingParty: "Entidad B",
      object: "Soporte",
      endDate: "2023-12-15",
      valueSmmlv: 200,
      unspscClasses: ["81112200"],
    },
    {
      contractingParty: "Entidad C",
      object: "Redes",
      endDate: "2025-06-30",
      valueSmmlv: 900,
      unspscClasses: ["43222600"],
    },
  ],
  scoringAttributes: {
    womenEnterprise: false,
    disabilityEnterprise: false,
    finesLastYear: false,
    nationalOriginServices: true,
  },
};

const requirement = (
  id: string,
  partial: Omit<Requirement, "id" | "citations" | "description"> & { description?: string },
): Requirement => ({
  id,
  description: partial.description ?? id,
  citations: cite(30),
  ...partial,
});

const extraction: PliegoExtraction = {
  schemaVersion: 1,
  budget: { totalCop: 711_750_000, citations: cite(5) },
  schedule: [{ kind: "cierre", value: "2027-01-20T10:00:00-05:00", citations: cite(6) }],
  requirements: [
    requirement("R-01", {
      type: "financiero",
      rule: { indicator: "liquidityIndex", comparator: ">=", threshold: 1.5, unit: "ratio" },
    }),
    requirement("R-02", {
      type: "financiero",
      rule: { indicator: "debtRatio", comparator: "<=", threshold: 0.6, unit: "ratio" },
    }),
    requirement("R-03", {
      type: "experiencia",
      experience: {
        unspscClasses: ["81111500", "81112200"],
        classMatch: "any",
        minValue: 0.5,
        valueBasis: "percent-budget",
        maxContracts: 2,
      },
    }),
    requirement("R-04", {
      type: "juridico",
      description: "Certificado de existencia y representación legal",
    }),
    requirement("R-05", { type: "tecnico", description: "Certificación ISO 27001" }),
  ],
  scoringFactors: [
    { id: "F-01", type: "calidad", maxPoints: 89.5, citations: cite(40) },
    { id: "F-02", type: "industria-nacional", maxPoints: 10, citations: cite(40) },
    { id: "F-03", type: "mipyme", maxPoints: 0.25, citations: cite(41) },
    { id: "F-04", type: "mujeres", maxPoints: 0.25, citations: cite(41) },
  ],
  totalPoints: { value: 100, citations: cite(39) },
  pluralBidders: null,
  warnings: [],
};

const allVerified = (e: PliegoExtraction) =>
  new Map<string, ElementStatus>([
    ["budget", "verified"],
    ["totalPoints", "verified"],
    ...e.schedule.map((_, i) => [`schedule.${String(i)}`, "verified"] as const),
    ...e.requirements.map((_, i) => [`requirements.${String(i)}`, "verified"] as const),
    ...e.scoringFactors.map((_, i) => [`scoringFactors.${String(i)}`, "verified"] as const),
  ]);

const run = (
  overrides: {
    profile?: CompanyProfile;
    extraction?: PliegoExtraction;
    status?: Map<string, ElementStatus>;
    special?: boolean;
  } = {},
) => {
  const e = overrides.extraction ?? extraction;
  return computeCompatibility({
    extraction: e,
    elementStatus: overrides.status ?? allVerified(e),
    profile: overrides.profile ?? profile,
    process: { publicationYear: 2025, isSpecialRegime: overrides.special ?? false },
  });
};

const verdictOf = (result: ReturnType<typeof run>, id: string) =>
  result.eligibility.requirements.find((r) => r.id === id);

describe("computeCompatibility (F5-T07)", () => {
  it("compara indicadores con casos límite: igual al umbral cumple, y «≤» para endeudamiento (RF-040)", () => {
    const result = run();
    expect(verdictOf(result, "R-01")).toMatchObject({ verdict: "cumple", profileData: "liquidez: 1,5" });
    expect(verdictOf(result, "R-02")).toMatchObject({ verdict: "cumple" });
    const worse = run({
      profile: { ...profile, financial: { ...profile.financial, liquidityIndex: 1.2, debtRatio: 0.61 } },
    });
    expect(verdictOf(worse, "R-01")).toMatchObject({ verdict: "no-cumple", gap: "liquidez 1,2; mínimo 1,5" });
    expect(verdictOf(worse, "R-02")).toMatchObject({
      verdict: "no-cumple",
      gap: "endeudamiento 0,61; máximo 0,6",
    });
  });

  it("calcula la experiencia con clases truncadas, máximo de contratos y presupuesto en SMMLV del año (RF-040)", () => {
    // 50 % de 711.750.000 / 1.423.500 (SMMLV 2025) = 250 SMMLV; el contrato 1 (811115) basta.
    const r03 = verdictOf(run(), "R-03");
    expect(r03).toMatchObject({ verdict: "cumple" });
    expect(r03?.profileData).toContain("contrato 1 (811115, 300 SMMLV)");
    expect(r03?.explanation).toContain("se exigen 250 SMMLV (50 % del presupuesto)");

    const short = { ...profile, experience: profile.experience.map((c) => ({ ...c, valueSmmlv: 100 })) };
    expect(verdictOf(run({ profile: short }), "R-03")).toMatchObject({
      verdict: "no-cumple",
      gap: "faltan 50 SMMLV en las clases 811115, 811122",
    });
  });

  it("asigna «Requiere documento» a lo jurídico y «No determinable» a lo técnico, nunca «Cumple» (RF-041)", () => {
    const result = run();
    expect(verdictOf(result, "R-04")?.verdict).toBe("requiere-documento");
    expect(verdictOf(result, "R-05")?.verdict).toBe("no-determinable");
    expect(result.eligibility.status).toBe("por-confirmar");
  });

  it("separa habilitación y puntaje: un «No cumple» da «No habilitado» aunque haya puntaje (RF-042)", () => {
    const result = run({ profile: { ...profile, financial: { ...profile.financial, liquidityIndex: 1 } } });
    expect(result.eligibility.status).toBe("no-habilitado");
    expect(result.legalScore.obtained).toBeGreaterThan(0);
  });

  it("suma los factores legales obtenidos y resta el 2 % por multas; la etiqueta dice «parcial» (RF-043)", () => {
    const result = run({
      profile: { ...profile, scoringAttributes: { ...profile.scoringAttributes, finesLastYear: true } },
    });
    expect(result.legalScore.label).toBe("Parcial: no incluye precio ni calidad");
    expect(result.legalScore.factors.map((f) => [f.id, f.obtained])).toEqual([
      ["F-02", 10],
      ["F-03", 0.25],
      ["F-04", 0],
    ]);
    expect(result.legalScore.deduction).toBe(2);
    expect(result.legalScore.obtained).toBe(8.25);
    expect(result.legalScore.factors[1]?.norm).toContain("Decreto 1082");
  });

  it("ordena «qué te falta»: no cumple, requiere documento, no determinable y factores no obtenidos (RF-044)", () => {
    const result = run({ profile: { ...profile, financial: { ...profile.financial, liquidityIndex: 1.2 } } });
    expect(result.missing.map((m) => m.text.split(":")[0])).toEqual([
      "No cumple",
      "Requiere documento",
      "No determinable",
      "Factor no obtenido",
    ]);
    expect(result.missing[0]?.text).toContain("(liquidez 1,2; mínimo 1,5)");
    expect(result.missing[0]?.citation?.page).toBe(30);
  });

  it("no usa elementos sin verificar: dan «No determinable» y no suman puntaje (RF-027)", () => {
    const status = allVerified(extraction);
    status.set("requirements.0", "citation-only");
    status.set("scoringFactors.1", "unverified");
    const result = run({ status });
    expect(verdictOf(result, "R-01")).toMatchObject({ verdict: "no-determinable" });
    expect(result.legalScore.factors.find((f) => f.id === "F-02")?.obtained).toBe(0);
  });

  it("deja «No determinable» la experiencia en % del presupuesto si falta el SMMLV del año", () => {
    const result = computeCompatibility({
      extraction,
      elementStatus: allVerified(extraction),
      profile,
      process: { publicationYear: 2026 },
    });
    expect(verdictOf(result, "R-03")).toMatchObject({ verdict: "no-determinable" });
    expect(verdictOf(result, "R-03")?.explanation).toContain("SMMLV");
  });

  it("aplica a una mipyme el umbral diferencial del pliego (RF-048)", () => {
    const differential: PliegoExtraction = {
      ...extraction,
      requirements: [
        requirement("R-01", {
          type: "financiero",
          rule: { indicator: "liquidityIndex", comparator: ">=", threshold: 2, unit: "ratio" },
        }),
        requirement("R-02", {
          type: "financiero",
          appliesTo: "mipyme",
          rule: { indicator: "liquidityIndex", comparator: ">=", threshold: 1.2, unit: "ratio" },
        }),
      ],
    };
    const small = run({ extraction: differential });
    expect(small.eligibility.requirements.map((r) => [r.id, r.verdict])).toEqual([["R-02", "cumple"]]);
    const large = run({ extraction: differential, profile: { ...profile, size: "grande" } });
    expect(large.eligibility.requirements.map((r) => [r.id, r.verdict])).toEqual([["R-01", "no-cumple"]]);
  });

  it("advierte régimen especial y RUP que no estará en firme al cierre (RF-046, RF-047)", () => {
    expect(run({ special: true }).warnings[0]).toContain("régimen especial");
    const late = run({ profile: { ...profile, rup: { ...profile.rup, finalityDate: "2027-02-01" } } });
    expect(late.warnings[0]).toContain("después del cierre (2027-01-20)");
  });

  it("usa la regla del pliego para la cobertura indeterminada", () => {
    const coverage = (undeterminedPasses?: boolean): PliegoExtraction => ({
      ...extraction,
      requirements: [
        requirement("R-01", {
          type: "financiero",
          rule: {
            indicator: "interestCoverage",
            comparator: ">=",
            threshold: 2,
            unit: "ratio",
            ...(undeterminedPasses === undefined ? {} : { undeterminedPasses }),
          },
        }),
      ],
    });
    const undetermined = {
      ...profile,
      financial: { ...profile.financial, interestCoverage: "undetermined" as const },
    };
    expect(verdictOf(run({ extraction: coverage(true), profile: undetermined }), "R-01")?.verdict).toBe(
      "cumple",
    );
    expect(verdictOf(run({ extraction: coverage(false), profile: undetermined }), "R-01")?.verdict).toBe(
      "no-cumple",
    );
    expect(verdictOf(run({ extraction: coverage(), profile: undetermined }), "R-01")?.verdict).toBe(
      "no-determinable",
    );
  });

  it("es determinista: mismo análisis y perfil, mismo resultado (RNF-002)", () => {
    expect(JSON.stringify(run())).toBe(JSON.stringify(run()));
  });
});
