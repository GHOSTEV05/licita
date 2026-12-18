/**
 * Anclaje de los valores extraídos en sus citas (OWASP LLM09). Que una cita exista en el pliego no basta: un
 * modelo equivocado o manipulado podría citar un texto real y devolver otro valor («1,5» citado, 1,2 extraído),
 * otro comparador, o coser con «…» el nombre de un indicador con el número de otro. Cada valor debe:
 *
 * - aparecer en una cita **verificada** contra el PDF (`verifyCitation`), dentro de una sola parte continua;
 * - en los indicadores, estar en el **tramo de su indicador** y con la frase de comparación más cercana al número
 *   igual al comparador extraído (las formas negadas cuentan: «no superior a» es ≤);
 * - en la experiencia, ir seguido de su palabra de rol («(3) contratos», «500 SMMLV», «100 % del presupuesto»);
 * - en el cronograma, ser una **fecha completa** igual a la extraída, con la hora que sigue a esa fecha y zona
 *   −05:00;
 * - y otros datos que el modelo podría cambiar sin cambiar números: el tipo de hito, el tipo de factor, la regla
 *   de la cobertura indeterminada y la unidad en pesos.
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

/** Palabras que cierran el tramo de un indicador (otro indicador, aunque se nombre de forma abreviada). */
const SEGMENT_BOUNDARY =
  /liquidez|endeudamiento|cobertura|rentabilidad|patrimonio|\bactivo|capital de trabajo|\broe\b|\broa\b/g;

type Comparator = ">=" | ">" | "<=" | "<";

/**
 * Frases de comparación. Todas aceptan «a», «al», «que» o «de» al final para que las formas largas («no superior
 * a», «igual o superior a») terminen donde terminan las cortas («superior a») y ganen por longitud.
 */
const TAIL = "(?: (?:a|al|que|de))?";
/** «no», «no podrá ser», «no deberán ser»…: verbo modal y copulativo opcionales entre la negación y la comparación. */
const NEGATION =
  "no (?:(?:podrá|podrán|puede|pueden|debe|deben|deberá|deberán) )?(?:(?:ser|es|son|será|serán|sea|sean) )?";
const COMPARATOR_PHRASES: readonly (readonly [RegExp, Comparator])[] = [
  [new RegExp(`${NEGATION}(?:inferior|menor)${TAIL}`, "g"), ">="],
  [new RegExp(`${NEGATION}(?:superior|mayor)${TAIL}`, "g"), "<="],
  [
    new RegExp(`mayor o igual${TAIL}|igual o (?:superior|mayor)${TAIL}|m[ií]nimo${TAIL}|al menos|≥|>=`, "g"),
    ">=",
  ],
  [
    new RegExp(
      `menor o igual${TAIL}|igual o (?:inferior|menor)${TAIL}|m[aá]ximo${TAIL}|hasta${TAIL}|≤|<=`,
      "g",
    ),
    "<=",
  ],
  [new RegExp(`mayor${TAIL}|superior${TAIL}|>`, "g"), ">"],
  [new RegExp(`menor${TAIL}|inferior${TAIL}|<`, "g"), "<"],
];

/** Comparador de la frase más cercana al final de `window`; ante un empate gana la frase más larga. */
export function lastComparator(window: string): Comparator | undefined {
  let best: { end: number; length: number; op: Comparator } | undefined;
  for (const [regex, op] of COMPARATOR_PHRASES) {
    for (const match of window.matchAll(regex)) {
      const end = match.index + match[0].length;
      if (!best || end > best.end || (end === best.end && match[0].length > best.length)) {
        best = { end, length: match[0].length, op };
      }
    }
  }
  if (!best) return undefined;
  // Falla cerrado: si una comparación simple («mayor», «inferior») va precedida de un «no» que ninguna forma
  // negada reconoció, la frase es ambigua y no se da por verificada.
  if (
    (best.op === ">" || best.op === "<") &&
    /\bno\b/.test(window.slice(Math.max(0, best.end - best.length - 30), best.end - best.length))
  ) {
    return undefined;
  }
  return best.op;
}

/** Fin del último número antes de `position` (o 0): el comparador debe estar entre ese número y el umbral. */
function previousNumberEnd(text: string, position: number): number {
  let end = 0;
  for (const match of text.slice(0, position).matchAll(/\d[\d.,]*/g)) end = match.index + match[0].length;
  return end;
}

/** Tramos de un indicador en una parte: desde su nombre hasta la siguiente palabra de otro indicador. */
function indicatorSegments(part: string, indicator: string): string[] {
  const own = INDICATOR_LABELS[indicator];
  if (!own) return [part];
  const boundaries = [...part.matchAll(SEGMENT_BOUNDARY)].map((m) => m.index);
  return [...part.matchAll(new RegExp(own.source, "g"))].map((match) => {
    const ownEnd = match.index + match[0].length;
    const next = boundaries.filter((index) => index >= ownEnd).sort((a, b) => a - b)[0] ?? part.length;
    return part.slice(match.index, next);
  });
}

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

interface Found {
  readonly value: string;
  readonly start: number;
  readonly end: number;
}

/** Fechas completas de un texto normalizado: «18 de diciembre de 2026», «18/12/2026» o «2026-12-18». */
function datesIn(text: string): Found[] {
  const iso = (y: string, m: number, d: string) => `${y}-${String(m).padStart(2, "0")}-${d.padStart(2, "0")}`;
  const found: Found[] = [];
  const add = (value: string, match: RegExpExecArray) => {
    found.push({ value, start: match.index, end: match.index + match[0].length });
  };
  for (const match of text.matchAll(/(\d{1,2}) de ([a-z]+) (?:de |del )?(\d{4})/g)) {
    const month = MONTHS.indexOf(match[2] as (typeof MONTHS)[number]) + 1;
    if (month > 0 && match[1] && match[3]) add(iso(match[3], month, match[1]), match);
  }
  for (const match of text.matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g)) {
    if (match[1] && match[2] && match[3]) add(iso(match[3], Number(match[2]), match[1]), match);
  }
  for (const match of text.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) {
    if (match[1] && match[2] && match[3]) add(iso(match[1], Number(match[2]), match[3]), match);
  }
  return found.sort((a, b) => a.start - b.start);
}

/** Horas de un texto normalizado en formato 24 h: «10:00», «3:30 p. m.», «12:00 m.» (mediodía). */
function timesIn(text: string): Found[] {
  const found: Found[] = [];
  for (const match of text.matchAll(/(\d{1,2}):(\d{2})(?:\s*(a\. ?m\.|p\. ?m\.|am|pm|m\.))?/g)) {
    let hour = Number(match[1]);
    const suffix = (match[3] ?? "").replace(/[\s.]/g, "");
    if (suffix === "pm" && hour < 12) hour += 12;
    if (suffix === "am" && hour === 12) hour = 0;
    found.push({
      value: `${String(hour).padStart(2, "0")}:${match[2] ?? "00"}`,
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return found;
}

/**
 * La fecha está en la parte y la hora es la que sigue a esa fecha (antes de la siguiente fecha). Las 00:00 solo
 * valen si después de la fecha no hay ninguna hora, o si la hora escrita es 00:00.
 */
function dateTimeIn(part: string, date: string, time: string, kind: string): boolean {
  const dates = datesIn(part);
  return dates.some((found, i) => {
    if (found.value !== date) return false;
    // El hito más cercano a esta fecha (entre la fecha anterior y la siguiente) debe ser el extraído.
    const from = dates[i - 1]?.end ?? 0;
    if (nearestKind(part, from, found.start, found.end, dates[i + 1]?.start ?? part.length) !== kind)
      return false;
    const until = dates[i + 1]?.start ?? part.length;
    const times = timesIn(part).filter((t) => t.start >= found.end && t.start < until);
    if (time === "00:00") return times.length === 0 || times.some((t) => t.value === "00:00");
    return times.some((t) => t.value === time);
  });
}

/**
 * Tipo de hito cuya etiqueta está más cerca de la fecha [start, end): se buscan etiquetas entre `from` y `until`
 * (la fecha anterior y la siguiente). `otro` si no hay ninguna.
 */
function nearestKind(part: string, from: number, start: number, end: number, until: number): string {
  let best: { distance: number; kind: string } | undefined;
  for (const [kind, words] of Object.entries(SCHEDULE_KIND_WORDS)) {
    if (!words) continue;
    for (const match of part.matchAll(new RegExp(words.source, "g"))) {
      const labelEnd = match.index + match[0].length;
      if (match.index < from || labelEnd > until) continue;
      const distance = labelEnd <= start ? start - labelEnd : match.index >= end ? match.index - end + 1 : 0;
      if (!best || distance < best.distance) best = { distance, kind };
    }
  }
  return best?.kind ?? "otro";
}

/** Palabras que deben aparecer en la cita según el tipo de hito o de factor. */
const SCHEDULE_KIND_WORDS: Record<string, RegExp | undefined> = {
  cierre:
    /cierre|presentaci[oó]n de (?:las )?ofertas|recepci[oó]n de (?:las )?ofertas|entrega de (?:las )?ofertas/,
  "pliego-definitivo": /pliego/,
  observaciones: /observaci/,
  audiencia: /audiencia/,
  evaluacion: /evaluaci/,
  adjudicacion: /adjudicaci/,
};
const FACTOR_TYPE_WORDS: Record<string, RegExp | undefined> = {
  precio: /precio|econ[oó]mic|oferta econ/,
  calidad: /calidad|t[eé]cnic/,
  "industria-nacional": /industria nacional|origen nacional|nacional/,
  mujeres: /mujer/,
  mipyme: /mipyme|micro|peque[nñ]a|mediana/,
  discapacidad: /discapacidad/,
};

type Documents = ReadonlyMap<string, readonly PliegoPage[]>;

/** Partes continuas (normalizadas) de las citas verificadas de un elemento. */
function verifiedParts(documents: Documents, citations: readonly Citation[]): string[] {
  return citations
    .filter((citation) => verifyCitation(documents, citation).verified)
    .flatMap((citation) => quoteParts(citation.quote));
}

/** Valores de la extracción que no están anclados en sus citas. El elemento se trata como «no verificado». */
export function groundingIssues(extraction: PliegoExtraction, documents: Documents): GroundingIssue[] {
  const issues: GroundingIssue[] = [];
  const report = (path: string, message: string) => issues.push({ path, message });

  /** El número está en alguna parte verificada; con `followedBy`, seguido de ese texto sin otro número en medio. */
  const checkNumber = (
    value: number,
    citations: readonly Citation[],
    path: string,
    label: string,
    options: NumberMatchOptions & { readonly followedBy?: RegExp | undefined } = {},
  ) => {
    const found = verifiedParts(documents, citations).some((part) =>
      findNumber(part, value, options).some((number) => {
        if (options.followedBy === undefined) return true;
        const after = part.slice(number.end, number.end + 60);
        const nextNumber = after.search(/\d/);
        return options.followedBy.test(nextNumber === -1 ? after : after.slice(0, nextNumber));
      }),
    );
    if (!found) report(path, `${label} (${String(value)}) no aparece en una cita verificada del pliego.`);
  };

  /** Alguna parte verificada contiene `words`. */
  const checkWords = (
    words: RegExp | undefined,
    citations: readonly Citation[],
    path: string,
    message: string,
  ) => {
    if (words === undefined) return;
    if (!verifiedParts(documents, citations).some((part) => words.test(part))) report(path, message);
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
    const path = `schedule.${String(i)}`;
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.exec(
      entry.value,
    );
    const [, date = "", time = "", offset = ""] = match ?? [];
    if (offset !== "-05:00")
      report(`${path}.value`, `La fecha ${entry.value} no está en la hora de Colombia (−05:00).`);
    const parts = verifiedParts(documents, entry.citations);
    if (!parts.some((part) => dateTimeIn(part, date, time, entry.kind))) {
      report(
        `${path}.value`,
        `La fecha ${date} ${time} del hito «${entry.kind}» no aparece completa, junto a ese hito, en una cita verificada.`,
      );
    }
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
    if ((requirement.type === "financiero" || requirement.type === "organizacional") && !requirement.rule) {
      report(
        `${base}.rule`,
        "Un requisito financiero u organizacional necesita su regla (indicador, comparador y umbral).",
      );
    }
    if (requirement.rule) {
      const { rule } = requirement;
      const options = { allowPercent: rule.unit !== "cop" };
      const found = verifiedParts(documents, requirement.citations).some((part) =>
        indicatorSegments(part, rule.indicator).some((segment) =>
          findNumber(segment, rule.threshold, options).some(
            (number) =>
              lastComparator(segment.slice(previousNumberEnd(segment, number.start), number.start)) ===
              rule.comparator,
          ),
        ),
      );
      if (!found) {
        report(
          `${base}.rule.threshold`,
          `El umbral ${rule.comparator} ${String(rule.threshold)} no aparece con su indicador y su comparador en una cita verificada.`,
        );
      }
      if (rule.unit === "cop") {
        checkWords(
          /\$|pesos|cop\b/,
          requirement.citations,
          `${base}.rule.unit`,
          "El umbral en pesos no aparece expresado en pesos.",
        );
      }
      if (rule.undeterminedPasses !== undefined) {
        // Además de la mención, la polaridad: «cumple» para true, «no cumple»/«no habilitado» para false.
        const mention =
          /indeterminad|gastos de intereses (?:sean |iguales a |de )?(?:cero|0)|no tenga(?:n)? gastos de intereses/;
        const negative =
          /no (?:\S+ ){0,3}(?:cumpl|habilit|v[aá]lid|acept)|incumpl|inhabilit|inv[aá]lid|rechaz/g;
        const positive = /(?<![a-zñáéíóú])(?:cumple|habilitad|se acept|v[aá]lid)/;
        const ok = verifiedParts(documents, requirement.citations).some((part) => {
          if (!mention.test(part)) return false;
          const hasNegative = negative.test(part);
          negative.lastIndex = 0;
          const hasPositive = positive.test(part.replace(negative, " "));
          negative.lastIndex = 0;
          // Falla cerrado: con las dos polaridades (o ninguna) la regla es ambigua y no se verifica.
          return rule.undeterminedPasses === true ? hasPositive && !hasNegative : hasNegative && !hasPositive;
        });
        if (!ok) {
          report(
            `${base}.rule.undeterminedPasses`,
            "La regla de la cobertura indeterminada (cumple o no cumple) no aparece en una cita verificada.",
          );
        }
      }
    }
    if (requirement.experience) {
      const { experience } = requirement;
      checkNumber(
        experience.minValue,
        requirement.citations,
        `${base}.experience.minValue`,
        "El valor mínimo de experiencia",
        experience.valueBasis === "smmlv"
          ? { followedBy: /^\s*\)?\s*(?:smmlv|salarios? m[ií]nimos?)/ }
          : { allowPercent: true, followedBy: /^\s*(?:%|por ciento)[^%]{0,50}presupuesto/ },
      );
      if (experience.maxContracts !== undefined) {
        checkNumber(
          experience.maxContracts,
          requirement.citations,
          `${base}.experience.maxContracts`,
          "El número máximo de contratos",
          { followedBy: /^\s*\)?\s*contratos?/ },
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
    const path = `scoringFactors.${String(i)}`;
    checkNumber(factor.maxPoints, factor.citations, `${path}.maxPoints`, "El puntaje del factor");
    checkWords(
      FACTOR_TYPE_WORDS[factor.type],
      factor.citations,
      `${path}.type`,
      `La cita no corresponde al factor «${factor.type}».`,
    );
  });
  return issues;
}
