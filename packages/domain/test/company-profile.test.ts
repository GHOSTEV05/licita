import { describe, expect, it } from "vitest";
import { isMipyme, validateCompanyProfile } from "../src/index.ts";
import type { CompanyProfile } from "../src/index.ts";

const valid: CompanyProfile = {
  size: "pequeña",
  rup: { renewalDate: "2026-04-03", finalityDate: "2026-04-21", fiscalYear: 2025 },
  financial: { liquidityIndex: 2.1, debtRatio: 0.45, interestCoverage: 8.5 },
  organizational: { returnOnEquity: 0.12, returnOnAssets: 0.07 },
  unspscClasses: ["43233200", "81111500"],
  experience: [
    {
      contractingParty: "Entidad pública de ejemplo",
      object: "Desarrollo de un sistema de información",
      endDate: "2024-11-30",
      valueSmmlv: 1450,
      unspscClasses: ["81111500"],
    },
  ],
  scoringAttributes: {
    womenEnterprise: false,
    disabilityEnterprise: false,
    finesLastYear: false,
    nationalOriginServices: true,
  },
};

/** Copia profunda del perfil válido con un cambio aplicado. */
function withChange(change: (p: CompanyProfile) => void): unknown {
  const copy = structuredClone(valid);
  change(copy);
  return copy;
}

function errorsOf(input: unknown) {
  const result = validateCompanyProfile(input);
  if (result.ok) throw new Error("se esperaba un perfil inválido");
  return result.errors;
}

describe("validateCompanyProfile (RF-035)", () => {
  it("acepta un perfil completo y válido", () => {
    expect(validateCompanyProfile(valid)).toEqual({ ok: true, profile: valid });
  });

  it("acepta la cobertura de intereses indeterminada y rentabilidades negativas", () => {
    const input = withChange((p) => {
      p.financial.interestCoverage = "undetermined";
      p.organizational.returnOnEquity = -0.03;
    });
    expect(validateCompanyProfile(input).ok).toBe(true);
  });

  it("rechaza indicadores negativos con el error en el campo", () => {
    const errors = errorsOf(withChange((p) => (p.financial.liquidityIndex = -1)));
    expect(errors).toEqual([
      { path: "financial.liquidityIndex", message: "El índice de liquidez no puede ser negativo." },
    ]);
  });

  it("rechaza valores no numéricos", () => {
    const errors = errorsOf(withChange((p) => ((p.financial as { debtRatio: unknown }).debtRatio = "0,4")));
    expect(errors[0]?.path).toBe("financial.debtRatio");
    expect(errors[0]?.message).toContain("escriba un número");
  });

  it("exige valores en SMMLV mayores que cero", () => {
    const errors = errorsOf(withChange((p) => ((p.experience[0] as { valueSmmlv: number }).valueSmmlv = 0)));
    expect(errors).toEqual([
      { path: "experience.0.valueSmmlv", message: "El valor en SMMLV debe ser mayor que cero." },
    ]);
  });

  it.each([["432332"], ["43233201"], ["V1.43233200"], ["abcdefgh"]])(
    "rechaza el código UNSPSC %s (debe ser clase de 8 dígitos terminada en 00)",
    (code) => {
      const errors = errorsOf(withChange((p) => (p.unspscClasses = [code])));
      expect(errors[0]?.path).toBe("unspscClasses.0");
      expect(errors[0]?.message).toContain("8 dígitos terminada en 00");
    },
  );

  it("rechaza clases UNSPSC repetidas y listas vacías", () => {
    expect(errorsOf(withChange((p) => (p.unspscClasses = ["43233200", "43233200"])))[0]?.message).toBe(
      "Hay clases UNSPSC repetidas.",
    );
    expect(errorsOf(withChange((p) => (p.unspscClasses = [])))[0]?.message).toBe(
      "Agregue al menos una clase UNSPSC.",
    );
  });

  it.each([["2026-02-30"], ["30/04/2026"], [""]])("rechaza la fecha inválida «%s»", (date) => {
    const errors = errorsOf(withChange((p) => ((p.experience[0] as { endDate: string }).endDate = date)));
    expect(errors[0]?.path).toBe("experience.0.endDate");
  });

  it("rechaza una firmeza anterior a la renovación", () => {
    const errors = errorsOf(withChange((p) => (p.rup.finalityDate = "2026-04-01")));
    expect(errors).toEqual([
      { path: "rup.finalityDate", message: "La fecha de firmeza no puede ser anterior a la renovación." },
    ]);
  });

  it("rechaza campos no previstos, como datos de personas naturales (RNF-036)", () => {
    const errors = errorsOf({ ...valid, legalRepresentative: "Nombre Apellido" });
    expect(errors[0]?.message).toContain("Campos no admitidos: legalRepresentative");
  });

  it("limita la longitud de los textos", () => {
    const errors = errorsOf(
      withChange((p) => ((p.experience[0] as { object: string }).object = "x".repeat(301))),
    );
    expect(errors[0]?.path).toBe("experience.0.object");
  });

  it("rechaza caracteres de control en los textos, como NUL (SEC-003)", () => {
    for (const text of ["Soporte\u0000", "Soporte\nde software", "Soporte\tTI"]) {
      const errors = errorsOf(withChange((p) => ((p.experience[0] as { object: string }).object = text)));
      expect(errors[0]?.path).toBe("experience.0.object");
      expect(errors[0]?.message).toContain("caracteres especiales invisibles");
    }
  });

  it("rechaza valores implausibles que desbordarían los cálculos (SEC-005)", () => {
    expect(
      errorsOf(withChange((p) => ((p.experience[0] as { valueSmmlv: number }).valueSmmlv = 1e300)))[0]?.path,
    ).toBe("experience.0.valueSmmlv");
    expect(errorsOf(withChange((p) => (p.financial.liquidityIndex = 5000)))[0]?.message).toContain(
      "demasiado grande",
    );
    expect(errorsOf(withChange((p) => (p.organizational.returnOnAssets = -500)))[0]?.path).toBe(
      "organizational.returnOnAssets",
    );
    expect(errorsOf(withChange((p) => (p.rup.renewalDate = "1900-04-03")))[0]?.path).toBe("rup.renewalDate");
  });

  it("reporta un perfil ausente sin lanzar excepciones", () => {
    expect(validateCompanyProfile(undefined).ok).toBe(false);
    expect(validateCompanyProfile({}).ok).toBe(false);
  });
});

describe("isMipyme", () => {
  it("considera mipyme a micro, pequeña y mediana; no a grande", () => {
    expect(isMipyme({ size: "micro" })).toBe(true);
    expect(isMipyme({ size: "mediana" })).toBe(true);
    expect(isMipyme({ size: "grande" })).toBe(false);
  });
});
