/**
 * Anclaje de los valores extraídos en sus citas (OWASP LLM09). Que una cita exista en el pliego no basta: un
 * modelo equivocado o manipulado podría citar un texto real y devolver otro valor («1,5» citado, 1,2 extraído).
 * Cada número estructurado debe aparecer en al menos una de las citas de su elemento.
 */
import { quoteMentionsNumber } from "./citations.ts";
import type { Citation, PliegoExtraction } from "./extraction.ts";

export interface GroundingIssue {
  /** Ruta del valor, p. ej. «requirements.3.rule.threshold». */
  readonly path: string;
  readonly message: string;
}

function grounded(value: number, citations: readonly Citation[]): boolean {
  return citations.some((citation) => quoteMentionsNumber(citation.quote, value));
}

/** Valores numéricos de la extracción que no aparecen en sus citas. El elemento se trata como «no verificado». */
export function groundingIssues(extraction: PliegoExtraction): GroundingIssue[] {
  const issues: GroundingIssue[] = [];
  const check = (value: number, citations: readonly Citation[], path: string, label: string) => {
    if (!grounded(value, citations)) {
      issues.push({ path, message: `${label} (${String(value)}) no aparece en el fragmento citado.` });
    }
  };

  if (extraction.budget)
    check(extraction.budget.totalCop, extraction.budget.citations, "budget.totalCop", "El presupuesto");
  if (extraction.totalPoints) {
    check(
      extraction.totalPoints.value,
      extraction.totalPoints.citations,
      "totalPoints.value",
      "El puntaje total",
    );
  }
  extraction.requirements.forEach((requirement, i) => {
    if (requirement.rule && requirement.rule.indicator !== "other") {
      check(
        requirement.rule.threshold,
        requirement.citations,
        `requirements.${String(i)}.rule.threshold`,
        "El umbral",
      );
    }
    if (requirement.experience) {
      check(
        requirement.experience.minValue,
        requirement.citations,
        `requirements.${String(i)}.experience.minValue`,
        "El valor mínimo de experiencia",
      );
      if (requirement.experience.maxContracts !== undefined) {
        check(
          requirement.experience.maxContracts,
          requirement.citations,
          `requirements.${String(i)}.experience.maxContracts`,
          "El número máximo de contratos",
        );
      }
    }
  });
  extraction.scoringFactors.forEach((factor, i) => {
    check(
      factor.maxPoints,
      factor.citations,
      `scoringFactors.${String(i)}.maxPoints`,
      "El puntaje del factor",
    );
  });
  return issues;
}
