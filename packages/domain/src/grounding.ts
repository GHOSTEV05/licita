/**
 * Anclaje de los valores extraídos en sus citas (OWASP LLM09). Que una cita exista en el pliego no basta: un
 * modelo equivocado o manipulado podría citar un texto real y devolver otro valor («1,5» citado, 1,2 extraído),
 * otro comparador, o coser con «…» el nombre de un indicador con el número de otro. Cada valor debe:
 *
 * - aparecer en una cita **verificada** contra el PDF (`verifyCitation`), dentro de una sola parte continua;
 * - en los indicadores, estar en el **tramo de su indicador** (desde su nombre hasta el nombre del siguiente) y
 *   con palabras que correspondan al comparador («mayor o igual», «máximo»…);
 * - en la experiencia, ir con su palabra de rol («contratos», «SMMLV», «presupuesto»);
 * - en el cronograma, ser una **fecha completa** igual a la extraída, con la hora si no es 00:00 y zona −05:00.
 */
import { findNumber, quoteParts, verifyCitation } from "./citations.ts";
import type { NumberMatchOptions } from "./citations.ts";
import type { Citation, PliegoExtraction } from "./extraction.ts";
import type { PliegoPage } from "./pliego-text.ts";

export interface GroundingIssue {
  /** Ruta del valor, p. ej. «requirements.3.rule.threshold». */
  readonly path: string;
  readonly message: string;
}

/** Nombre de cada indicador en el texto normalizado (minúsculas, espacios simples). */
const INDICATOR_LABELS: Record<string, RegExp> = {
  liquidityIndex: /liquidez/g,
  debtRatio: /endeudamiento/g,
  interestCoverage: /cobertura de intereses|raz[oó]n de cobertura/g,
  returnOnEquity: /rentabilidad (?:sobre |del |de )?(?:el )?patrimonio|\broe\b/g,
  returnOnAssets: /rentabilidad (?:sobre |del |de )?(?:el )?activo|\broa\b/g,
  workingCapital: /capital de trabajo/g,
};

/** Palabras que expresan cada comparador; deben estar entre el nombre del indicador y el número. */
const COMPARATOR_WORDS: Record<string, RegExp> = {
  ">=": /mayor o igual|igual o (?:superior|mayor)|no (?:inferior|menor)|m[ií]nimo|al menos|≥|>=/,
  "<=": /menor o igual|igual o (?:inferior|menor)|no (?:superior|mayor)|m[aá]ximo|hasta|≤|<=/,
  ">": /mayor (?:a|que)|superior a|(?<![<=])>(?!=)/,
  "<": /menor (?:a|que)|inferior a|(?<![>=])<(?!=)/,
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

/** Partes continuas (normalizadas) de las citas verificadas de un elemento. */
function verifiedParts(documents: Documents, citations: readonly Citation[]): string[] {
  return citations
    .filter((citation) => verifyCitation(documents, citation).verified)
    .flatMap((citation) => quoteParts(citation.quote));
}

/** Tramos de un indicador en una parte: desde su nombre hasta el nombre de cualquier otro indicador. */
function indicatorSegments(part: string, indicator: string): string[] {
  const own = INDICATOR_LABELS[indicator];
  if (!own) return [part];
  const others = Object.entries(INDICATOR_LABELS)
    .filter(([key]) => key !== indicator)
    .flatMap(([, regex]) => [...part.matchAll(new RegExp(regex.source, "g"))].map((m) => m.index));
  return [...part.matchAll(new RegExp(own.source, "g"))].map((match) => {
    const next = others.filter((index) => index > match.index).sort((a, b) => a - b)[0] ?? part.length;
    return part.slice(match.index, next);
  });
}

/** Fechas completas de un texto normalizado: «18 de diciembre de 2026», «18/12/2026» o «2026-12-18». */
function datesIn(text: string): string[] {
  const iso = (y: string, m: number, d: string) => `${y}-${String(m).padStart(2, "0")}-${d.padStart(2, "0")}`;
  const dates: string[] = [];
  for (const match of text.matchAll(/(\d{1,2}) de ([a-z]+) (?:de |del )?(\d{4})/g)) {
    const month = MONTHS.indexOf(match[2] as (typeof MONTHS)[number]) + 1;
    if (month > 0 && match[1] && match[3]) dates.push(iso(match[3], month, match[1]));
  }
  for (const match of text.matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g)) {
    if (match[1] && match[2] && match[3]) dates.push(iso(match[3], Number(match[2]), match[1]));
  }
  for (const match of text.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) {
    if (match[1] && match[2] && match[3]) dates.push(iso(match[1], Number(match[2]), match[3]));
  }
  return dates;
}

/** Horas de un texto normalizado en formato 24 h: «10:00», «3:30 p. m.», «12:00 m.» (mediodía). */
function timesIn(text: string): string[] {
  const times: string[] = [];
  for (const match of text.matchAll(/(\d{1,2}):(\d{2})(?:\s*(a\. ?m\.|p\. ?m\.|am|pm|m\.))?/g)) {
    let hour = Number(match[1]);
    const suffix = (match[3] ?? "").replace(/[\s.]/g, "");
    if (suffix === "pm" && hour < 12) hour += 12;
    if (suffix === "am" && hour === 12) hour = 0;
    times.push(`${String(hour).padStart(2, "0")}:${match[2] ?? "00"}`);
  }
  return times;
}

/** Valores de la extracción que no están anclados en sus citas. El elemento se trata como «no verificado». */
export function groundingIssues(extraction: PliegoExtraction, documents: Documents): GroundingIssue[] {
  const issues: GroundingIssue[] = [];
  const report = (path: string, message: string) => issues.push({ path, message });

  /** El número está en alguna parte verificada que cumple \`context\` (si se da). */
  const checkNumber = (
    value: number,
    citations: readonly Citation[],
    path: string,
    label: string,
    options: NumberMatchOptions & { readonly context?: RegExp | undefined } = {},
  ) => {
    const found = verifiedParts(documents, citations).some(
      (part) =>
        findNumber(part, value, options).length > 0 &&
        (options.context === undefined || options.context.test(part)),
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
    const path = `schedule.${String(i)}.value`;
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.exec(
      entry.value,
    );
    const [, date = "", time = "", offset = ""] = match ?? [];
    if (offset !== "-05:00") report(path, `La fecha ${entry.value} no está en la hora de Colombia (−05:00).`);
    const parts = verifiedParts(documents, entry.citations);
    const found = parts.some(
      (part) => datesIn(part).includes(date) && (time === "00:00" || timesIn(part).includes(time)),
    );
    if (!found)
      report(path, `La fecha ${date} ${time} no aparece completa en una cita verificada del pliego.`);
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
      const options = { allowPercent: rule.unit !== "cop" };
      const comparator = COMPARATOR_WORDS[rule.comparator];
      const found = verifiedParts(documents, requirement.citations).some((part) =>
        indicatorSegments(part, rule.indicator).some((segment) =>
          findNumber(segment, rule.threshold, options).some(
            (number) => comparator === undefined || comparator.test(segment.slice(0, number.start)),
          ),
        ),
      );
      if (!found) {
        report(
          `${base}.rule.threshold`,
          `El umbral ${rule.comparator} ${String(rule.threshold)} no aparece con su indicador y su comparador en una cita verificada.`,
        );
      }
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
          context: experience.valueBasis === "smmlv" ? /smmlv|salarios? m[ií]nimos?/ : /presupuesto/,
        },
      );
      if (experience.maxContracts !== undefined) {
        checkNumber(
          experience.maxContracts,
          requirement.citations,
          `${base}.experience.maxContracts`,
          "El número máximo de contratos",
          {
            context: /contrato/,
          },
        );
      }
      const parts = verifiedParts(documents, requirement.citations);
      experience.unspscClasses.forEach((code, j) => {
        // El pliego suele escribir la clase con 6 dígitos («811115») o con 8 («81111500»).
        const found = parts.some(
          (part) =>
            findNumber(part, Number(code)).length > 0 ||
            findNumber(part, Number(code.slice(0, 6))).length > 0,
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
