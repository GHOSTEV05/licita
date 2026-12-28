import { validateCompanyProfile } from "@licita/domain";
import type { CompanyProfile } from "@licita/domain";
import { describe, expect, it } from "vitest";
import { fieldId, fromDraft, groupFieldErrors, splitCodes, toDraft } from "./draft";

const profile: CompanyProfile = {
  size: "pequeña",
  rup: { renewalDate: "2026-04-03", finalityDate: "2026-04-21", fiscalYear: 2025 },
  financial: { liquidityIndex: 2.1, debtRatio: 0.45, interestCoverage: "undetermined" },
  organizational: { returnOnEquity: -0.02, returnOnAssets: 0.07 },
  unspscClasses: ["43233200", "81111500"],
  experience: [
    {
      contractingParty: "Entidad de ejemplo",
      object: "Soporte de software",
      endDate: "2024-11-30",
      valueSmmlv: 1450.5,
      unspscClasses: ["81111500", "43233200"],
    },
  ],
  scoringAttributes: {
    womenEnterprise: true,
    disabilityEnterprise: false,
    finesLastYear: false,
    nationalOriginServices: true,
  },
};

describe("borrador del perfil", () => {
  it("ida y vuelta: perfil → borrador → perfil conserva los datos", () => {
    const draft = toDraft(profile);
    expect(draft.liquidityIndex).toBe("2,1");
    expect(draft.interestCoverageUndetermined).toBe(true);
    expect(draft.experience[0]?.valueSmmlv).toBe("1450,5");
    expect(validateCompanyProfile(fromDraft(draft))).toEqual({ ok: true, profile });
  });

  it("interpreta lo que escribe la persona: coma decimal, miles en SMMLV y códigos de SECOP", () => {
    const draft = {
      ...toDraft(profile),
      liquidityIndex: "1,35",
      interestCoverageUndetermined: false,
      interestCoverage: "12",
      unspscClasses: "V1.43233200\n81111500, 81112100",
      experience: [{ ...toDraft(profile).experience[0]!, valueSmmlv: "1.200" }],
    };
    const result = validateCompanyProfile(fromDraft(draft));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.profile.financial).toEqual({ liquidityIndex: 1.35, debtRatio: 0.45, interestCoverage: 12 });
    expect(result.profile.unspscClasses).toEqual(["43233200", "81111500", "81112100"]);
    expect(result.profile.experience[0]?.valueSmmlv).toBe(1200);
  });

  it("deja que la API rechace lo que no es un número", () => {
    const result = validateCompanyProfile(fromDraft({ ...toDraft(profile), debtRatio: "mucho" }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.path).toBe("financial.debtRatio");
  });

  it("une las líneas del objeto y del contratante en una sola", () => {
    const draft = toDraft(profile);
    const edited = {
      ...draft,
      experience: [{ ...draft.experience[0]!, object: "  Soporte\n de\tsoftware  " }],
    };
    const result = validateCompanyProfile(fromDraft(edited));
    expect(result.ok && result.profile.experience[0]?.object).toBe("Soporte de software");
  });

  it("separa códigos con cualquier separador común", () => {
    expect(splitCodes(" 43233200;81111500  \n\n v1.81112100 ")).toEqual(["43233200", "81111500", "81112100"]);
  });

  it("agrupa los errores de códigos en el campo de la lista y numera el código", () => {
    expect(
      groupFieldErrors([
        { path: "unspscClasses.2", message: "Use la clase de 8 dígitos." },
        { path: "experience.0.unspscClasses.0", message: "Use la clase de 8 dígitos." },
        { path: "financial.liquidityIndex", message: "No puede ser negativo." },
      ]),
    ).toEqual({
      unspscClasses: "Código 3: Use la clase de 8 dígitos.",
      "experience.0.unspscClasses": "Código 1: Use la clase de 8 dígitos.",
      "financial.liquidityIndex": "No puede ser negativo.",
    });
    expect(fieldId("experience.0.unspscClasses")).toBe("campo-experience-0-unspscClasses");
  });
});
