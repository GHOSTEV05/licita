/**
 * Anclaje de los valores extraídos en sus citas (OWASP LLM09). Que una cita exista en el pliego no basta: un
 * modelo equivocado o manipulado podría citar un texto real y devolver otro valor («1,5» citado, 1,2 extraído),
 * o coser con «…» el nombre de un indicador con el número de otro. Por eso cada valor estructurado debe:
 *
 * - aparecer en una cita **verificada** contra el PDF (`verifyCitation`);
 * - estar dentro de una sola parte continua de esa cita (no repartido entre partes separadas por «…»);
 * - para indicadores, compartir esa parte con el nombre del indicador («liquidez», «endeudamiento»…).
 */
import { quoteMentionsNumber, quoteParts, verifyCitation } from "./citations.ts";
import type { NumberMatchOptions } from "./citations.ts";
import type { Citation, PliegoExtraction } from "./extraction.ts";
import type { PliegoPage } from "./pliego-text.ts";

export interface GroundingIssue {
  /** Ruta del valor, p. ej. «requirements.3.rule.threshold». */
  readonly path: string;
  readonly message: string;
}

/** Palabra que debe acompañar al umbral de cada indicador en la misma parte de la cita. */
const INDICATOR_LABELS: Record<string, RegExp> = {
  liquidityIndex: /liquidez/,
  debtRatio: /endeudamiento/,
  interestCoverage: /cobertura/,
  returnOnEquity: /patrimonio/,
  returnOnAssets: /activo/,
  workingCapital: /capital de trabajo/,
};

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

type Documents = ReadonlyMap<string, readonly PliegoPage[]>;

/** Partes continuas de las citas verificadas de un elemento. */
function verifiedParts(documents: Documents, citations: readonly Citation[]): string[] {
  return citations
    .filter((citation) => verifyCitation(documents, citation).verified)
    .flatMap((citation) => quoteParts(citation.quote));
}

/** Valores de la extracción que no están anclados en sus citas. El elemento se trata como «no verificado». */
export function groundingIssues(extraction: PliegoExtraction, documents: Documents): GroundingIssue[] {
  const issues: GroundingIssue[] = [];
  const report = (path: string, message: string) => issues.push({ path, message });

  const checkNumber = (
    value: number,
    citations: readonly Citation[],
    path: string,
    label: string,
    options: NumberMatchOptions & { readonly near?: RegExp | undefined } = {},
  ) => {
    const parts = verifiedParts(documents, citations);
    const found = parts.some(
      (part) =>
        quoteMentionsNumber(part, value, options) && (options.near === undefined || options.near.test(part)),
    );
    if (!found) report(path, `${label} (${String(value)}) no aparece en una cita verificada del pliego.`);
  };

  if (extraction.budget) {
    const { citations, lots = [] } = extraction.budget;
    checkNumber(extraction.budget.totalCop, citations, "budget.totalCop", "El presupuesto");
    lots.forEach((lot, i) => {
      checkNumber(
        lot.amountCop,
        citations,
        `budget.lots.${String(i)}.amountCop`,
        `El valor del lote ${lot.lot}`,
      );
    });
  }

  extraction.schedule.forEach((entry, i) => {
    // La fecha del cronograma debe estar en la cita: día, mes (nombre o número) y año.
    const [date = ""] = entry.value.split("T");
    const [year = 0, month = 0, day = 0] = date.split("-").map(Number);
    const monthName = MONTHS[month - 1] ?? "";
    const parts = verifiedParts(documents, entry.citations);
    const found = parts.some(
      (part) =>
        quoteMentionsNumber(part, day) &&
        quoteMentionsNumber(part, year) &&
        (part.includes(monthName) || quoteMentionsNumber(part, month)),
    );
    if (!found)
      report(`schedule.${String(i)}.value`, `La fecha ${date} no aparece en una cita verificada del pliego.`);
  });

  if (extraction.totalPoints) {
    checkNumber(
      extraction.totalPoints.value,
      extraction.totalPoints.citations,
      "totalPoints.value",
      "El puntaje total",
    );
  }

  extraction.requirements.forEach((requirement, i) => {
    const base = `requirements.${String(i)}`;
    if (requirement.rule) {
      const { rule } = requirement;
      checkNumber(rule.threshold, requirement.citations, `${base}.rule.threshold`, "El umbral", {
        allowPercent: rule.unit !== "cop",
        near: INDICATOR_LABELS[rule.indicator],
      });
    }
    if (requirement.experience) {
      const { experience } = requirement;
      checkNumber(
        experience.minValue,
        requirement.citations,
        `${base}.experience.minValue`,
        "El valor mínimo de experiencia",
        {
          allowPercent: experience.valueBasis === "percent-budget",
        },
      );
      if (experience.maxContracts !== undefined) {
        checkNumber(
          experience.maxContracts,
          requirement.citations,
          `${base}.experience.maxContracts`,
          "El número máximo de contratos",
        );
      }
      const parts = verifiedParts(documents, requirement.citations);
      experience.unspscClasses.forEach((code, j) => {
        // El pliego suele escribir la clase con 6 dígitos («811115») o con 8 («81111500»).
        const found = parts.some(
          (part) =>
            quoteMentionsNumber(part, Number(code)) || quoteMentionsNumber(part, Number(code.slice(0, 6))),
        );
        if (!found)
          report(
            `${base}.experience.unspscClasses.${String(j)}`,
            `La clase ${code} no aparece en una cita verificada.`,
          );
      });
    }
  });

  extraction.scoringFactors.forEach((factor, i) => {
    checkNumber(
      factor.maxPoints,
      factor.citations,
      `scoringFactors.${String(i)}.maxPoints`,
      "El puntaje del factor",
    );
  });
  return issues;
}
