/**
 * Estado editable del formulario del perfil (todo como texto, igual que lo escribe la persona) y su
 * conversión al perfil que valida la API. La validación de verdad está en `@licita/domain` (API); aquí solo
 * se interpretan números con coma decimal y listas de códigos.
 */
import type { CompanyProfile, CompanySize, ProfileFieldError } from "@licita/domain";
import { formatDecimalCo, parseDecimalCo, parseIntegerCo } from "@/lib/decimal";

export interface ExperienceDraft {
  /** Clave estable de React; no se envía. */
  readonly key: string;
  readonly contractingParty: string;
  readonly object: string;
  readonly endDate: string;
  readonly valueSmmlv: string;
  readonly unspscClasses: string;
}

export interface ProfileDraft {
  readonly size: CompanySize | "";
  readonly renewalDate: string;
  readonly finalityDate: string;
  readonly fiscalYear: string;
  readonly liquidityIndex: string;
  readonly debtRatio: string;
  readonly interestCoverage: string;
  readonly interestCoverageUndetermined: boolean;
  readonly returnOnEquity: string;
  readonly returnOnAssets: string;
  readonly unspscClasses: string;
  readonly experience: readonly ExperienceDraft[];
  readonly womenEnterprise: boolean;
  readonly disabilityEnterprise: boolean;
  readonly finesLastYear: boolean;
  readonly nationalOriginServices: boolean;
}

export const SIZE_LABELS: Record<CompanySize, string> = {
  micro: "Microempresa",
  pequeña: "Pequeña empresa",
  mediana: "Mediana empresa",
  grande: "Gran empresa",
};

export function emptyExperience(key: string): ExperienceDraft {
  return { key, contractingParty: "", object: "", endDate: "", valueSmmlv: "", unspscClasses: "" };
}

export function toDraft(profile: CompanyProfile): ProfileDraft {
  const coverage = profile.financial.interestCoverage;
  return {
    size: profile.size,
    renewalDate: profile.rup.renewalDate,
    finalityDate: profile.rup.finalityDate,
    fiscalYear: String(profile.rup.fiscalYear),
    liquidityIndex: formatDecimalCo(profile.financial.liquidityIndex),
    debtRatio: formatDecimalCo(profile.financial.debtRatio),
    interestCoverage: coverage === "undetermined" ? "" : formatDecimalCo(coverage),
    interestCoverageUndetermined: coverage === "undetermined",
    returnOnEquity: formatDecimalCo(profile.organizational.returnOnEquity),
    returnOnAssets: formatDecimalCo(profile.organizational.returnOnAssets),
    unspscClasses: profile.unspscClasses.join("\n"),
    experience: profile.experience.map((entry, index) => ({
      key: `exp-${String(index)}`,
      contractingParty: entry.contractingParty,
      object: entry.object,
      endDate: entry.endDate,
      valueSmmlv: formatDecimalCo(entry.valueSmmlv),
      unspscClasses: entry.unspscClasses.join(", "),
    })),
    ...profile.scoringAttributes,
  };
}

/** Separa códigos por líneas, comas, punto y coma o espacios; acepta el prefijo «V1.» que muestra SECOP II. */
export function splitCodes(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .map((code) => code.replace(/^V1\./i, ""))
    .filter((code) => code !== "");
}

/** Une líneas y espacios repetidos: los textos del perfil son de una línea (la API rechaza caracteres de control). */
function collapseSpaces(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Arma el cuerpo que se envía a la API. No valida: lo que no se pueda interpretar viaja tal cual. */
export function fromDraft(draft: ProfileDraft): unknown {
  return {
    size: draft.size === "" ? undefined : draft.size,
    rup: {
      renewalDate: draft.renewalDate,
      finalityDate: draft.finalityDate,
      fiscalYear: parseIntegerCo(draft.fiscalYear),
    },
    financial: {
      liquidityIndex: parseDecimalCo(draft.liquidityIndex),
      debtRatio: parseDecimalCo(draft.debtRatio),
      interestCoverage: draft.interestCoverageUndetermined
        ? "undetermined"
        : parseDecimalCo(draft.interestCoverage),
    },
    organizational: {
      returnOnEquity: parseDecimalCo(draft.returnOnEquity),
      returnOnAssets: parseDecimalCo(draft.returnOnAssets),
    },
    unspscClasses: splitCodes(draft.unspscClasses),
    experience: draft.experience.map((entry) => ({
      contractingParty: collapseSpaces(entry.contractingParty),
      object: collapseSpaces(entry.object),
      endDate: entry.endDate,
      valueSmmlv: parseDecimalCo(entry.valueSmmlv, { thousands: true }),
      unspscClasses: splitCodes(entry.unspscClasses),
    })),
    scoringAttributes: {
      womenEnterprise: draft.womenEnterprise,
      disabilityEnterprise: draft.disabilityEnterprise,
      finesLastYear: draft.finesLastYear,
      nationalOriginServices: draft.nationalOriginServices,
    },
  };
}

/**
 * Agrupa los errores de la API por campo del formulario. Los errores de un código dentro de una lista
 * («unspscClasses.3») se muestran en el campo de la lista, indicando qué código falló.
 */
export function groupFieldErrors(errors: readonly ProfileFieldError[]): Record<string, string> {
  const grouped: Record<string, string[]> = {};
  for (const error of errors) {
    const match = /^(.*unspscClasses)\.(\d+)$/.exec(error.path);
    const key = match?.[1] ?? (error.path === "" ? "perfil" : error.path);
    const message =
      match?.[2] === undefined ? error.message : `Código ${String(Number(match[2]) + 1)}: ${error.message}`;
    (grouped[key] ??= []).push(message);
  }
  return Object.fromEntries(Object.entries(grouped).map(([key, messages]) => [key, messages.join(" ")]));
}

/** Identificador HTML del control de un campo, para enlazarlo desde el resumen de errores. */
export function fieldId(key: string): string {
  return `campo-${key.replaceAll(".", "-")}`;
}
