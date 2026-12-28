/**
 * Métricas del runner de evals (F5-T08; evals/guia-anotacion.md §6). Comparan la extracción de Licita con la
 * anotación del conjunto dorado, campo por campo, y miden las citas. Son funciones puras: no leen archivos ni
 * llaman al LLM.
 *
 * - **Campos simples** (presupuesto, puntaje total): coincidencia exacta del número.
 * - **Fechas:** se emparejan por tipo de hito; acierta si el instante es el mismo (la zona se normaliza).
 * - **Requisitos:** se emparejan por tipo (y por indicador, si ambos traen regla). Un requisito acierta si
 *   coinciden todos sus campos: indicador, comparador, umbral, unidad y regla de la cobertura indeterminada; o,
 *   en experiencia, clases UNSPSC, forma de cubrirlas, valor mínimo, base y máximo de contratos. Además se mide
 *   la exactitud de cada campo entre los pares.
 * - **Factores:** se emparejan por tipo; acierta si coincide el puntaje máximo.
 * - **Citas:** «página correcta» entre los elementos emparejados (alguna cita de Licita en el mismo documento y
 *   página que alguna de la anotación, con tolerancia configurable); «fragmento verificable» entre todas las citas
 *   de Licita (el fragmento está en la página citada del PDF, `verifyCitation`), y el estado de cada elemento
 *   (verificado, solo cita, no verificado) como lo ve la compatibilidad.
 *
 * Los textos de las discrepancias no copian fragmentos del pliego: solo rutas, tipos, números y páginas, para
 * que el informe se pueda compartir sin datos del documento (ADR-0021).
 */
import type { Citation, PliegoExtraction, Requirement } from "@licita/domain";
import type { ElementCheck } from "../ai/pliego-analyzer.ts";

/** Conteo para precisión y exhaustividad (recall). */
export interface Tally {
  tp: number;
  fp: number;
  fn: number;
}

/** Aciertos sobre un total (exactitud). */
export interface Ratio {
  hits: number;
  total: number;
}

export type DiscrepancyKind = "faltante" | "sobrante" | "valor" | "pagina" | "cita-no-verificable";

export interface Discrepancy {
  readonly kind: DiscrepancyKind;
  /** Elemento de la anotación («requirements.2») o de la salida («salida.requirements.4»). */
  readonly path: string;
  readonly detail: string;
}

export const REQUIREMENT_FIELDS = [
  "indicador",
  "comparador",
  "umbral",
  "unidad",
  "indeterminada",
  "clasesUnspsc",
  "formaClases",
  "valorMinimo",
  "baseValor",
  "maxContratos",
  "aplicaA",
] as const;
export type RequirementField = (typeof REQUIREMENT_FIELDS)[number];

export interface CaseMetrics {
  readonly budget: Ratio;
  readonly budgetLots: Ratio;
  readonly totalPoints: Ratio;
  readonly schedule: Tally;
  /** Fechas emparejadas por tipo con el instante correcto. */
  readonly scheduleValues: Ratio;
  readonly requirements: Tally;
  readonly requirementsByType: Record<string, Tally>;
  readonly requirementFields: Record<RequirementField, Ratio>;
  readonly scoringFactors: Tally;
  readonly citationPage: Ratio;
  readonly citationVerifiable: Ratio;
  /** Citas no verificables que sí están en otra página del documento (error de página, no de fragmento). */
  readonly citationFoundElsewhere: number;
  readonly elementStatus: { verified: number; citationOnly: number; unverified: number };
  readonly discrepancies: readonly Discrepancy[];
}

export interface CompareOptions {
  /** Diferencia de páginas admitida (🟡 PROVISIONAL: 0, como dice la guía de anotación). */
  readonly pageTolerance?: number;
}

const EPSILON = 1e-9;
const sameNumber = (a: number | undefined, b: number | undefined) =>
  a === undefined || b === undefined ? a === b : Math.abs(a - b) <= EPSILON * Math.max(1, Math.abs(a));

const tally = (): Tally => ({ tp: 0, fp: 0, fn: 0 });
const ratio = (): Ratio => ({ hits: 0, total: 0 });

/** Empareja dos listas sin repetir: mayor puntaje primero; `null` significa que no se pueden emparejar. */
function pairGreedy<G, P>(
  gold: readonly G[],
  predicted: readonly P[],
  score: (g: G, p: P) => number | null,
): { pairs: [number, number][]; unmatchedGold: number[]; unmatchedPredicted: number[] } {
  const candidates: { g: number; p: number; s: number }[] = [];
  gold.forEach((g, gi) => {
    predicted.forEach((p, pi) => {
      const s = score(g, p);
      if (s !== null) candidates.push({ g: gi, p: pi, s });
    });
  });
  candidates.sort((a, b) => b.s - a.s || a.g - b.g || a.p - b.p);
  const usedG = new Set<number>();
  const usedP = new Set<number>();
  const pairs: [number, number][] = [];
  for (const { g, p } of candidates) {
    if (usedG.has(g) || usedP.has(p)) continue;
    usedG.add(g);
    usedP.add(p);
    pairs.push([g, p]);
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return {
    pairs,
    unmatchedGold: gold.map((_, i) => i).filter((i) => !usedG.has(i)),
    unmatchedPredicted: predicted.map((_, i) => i).filter((i) => !usedP.has(i)),
  };
}

/** Campos de un requisito que se comparan, con su valor normalizado (`undefined` si no aplica). */
function requirementFieldValues(r: Requirement): Partial<Record<RequirementField, string>> {
  const values: Partial<Record<RequirementField, string>> = { aplicaA: r.appliesTo ?? "todos" };
  if (r.rule) {
    values.indicador = r.rule.indicator;
    values.comparador = r.rule.comparator;
    values.umbral = String(r.rule.threshold);
    values.unidad = r.rule.unit;
    if (r.rule.undeterminedPasses !== undefined) values.indeterminada = String(r.rule.undeterminedPasses);
  }
  if (r.experience) {
    values.clasesUnspsc = [...new Set(r.experience.unspscClasses)].sort().join(",");
    values.formaClases = r.experience.classMatch;
    values.valorMinimo = String(r.experience.minValue);
    values.baseValor = r.experience.valueBasis;
    values.maxContratos = r.experience.maxContracts === undefined ? "—" : String(r.experience.maxContracts);
  }
  return values;
}

/** Igualdad de un campo; los números se comparan con tolerancia de redondeo. */
function sameField(
  field: RequirementField,
  gold: string | undefined,
  predicted: string | undefined,
): boolean {
  if (field === "umbral" || field === "valorMinimo") {
    return sameNumber(
      gold === undefined ? undefined : Number(gold),
      predicted === undefined ? undefined : Number(predicted),
    );
  }
  return gold === predicted;
}

/** Campos en que difieren dos requisitos (solo los que la anotación trae). */
function requirementDiff(gold: Requirement, predicted: Requirement): RequirementField[] {
  const g = requirementFieldValues(gold);
  const p = requirementFieldValues(predicted);
  return REQUIREMENT_FIELDS.filter(
    (field) => g[field] !== undefined && !sameField(field, g[field], p[field]),
  );
}

function requirementPairScore(gold: Requirement, predicted: Requirement): number | null {
  if (gold.type !== predicted.type) return null;
  if (gold.rule && predicted.rule && gold.rule.indicator !== predicted.rule.indicator) return null;
  return 100 - requirementDiff(gold, predicted).length;
}

const lotsKey = (lots: readonly string[] | undefined) => (lots ? [...lots].sort().join(",") : "*");

function citationPageMatches(
  gold: readonly Citation[],
  predicted: readonly Citation[],
  tolerance: number,
): boolean {
  return predicted.some((p) =>
    gold.some((g) => g.document === p.document && Math.abs(g.page - p.page) <= tolerance),
  );
}

const pagesOf = (citations: readonly Citation[]) =>
  citations.map((c) => `${c.document} p. ${String(c.page)}`).join(", ");

const formatCop = (value: number) => `$${value.toLocaleString("es-CO", { maximumFractionDigits: 2 })}`;

/**
 * Compara la salida de Licita con la anotación.
 * @param elements verificación de cada elemento de la salida (`checkElements` con `locateElsewhere`), para las
 *   métricas de citas verificables. Si el análisis falló, `predicted` es `null` y todo cuenta como faltante.
 */
export function compareExtraction(
  gold: PliegoExtraction,
  predicted: PliegoExtraction | null,
  elements: readonly ElementCheck[],
  options: CompareOptions = {},
): CaseMetrics {
  const tolerance = options.pageTolerance ?? 0;
  const out: PliegoExtraction = predicted ?? {
    schemaVersion: gold.schemaVersion,
    budget: null,
    schedule: [],
    requirements: [],
    scoringFactors: [],
    totalPoints: null,
    pluralBidders: null,
    warnings: [],
  };
  const discrepancies: Discrepancy[] = [];
  const citationPage = ratio();
  const checkPages = (path: string, g: readonly Citation[], p: readonly Citation[]) => {
    citationPage.total++;
    if (citationPageMatches(g, p, tolerance)) citationPage.hits++;
    else {
      discrepancies.push({
        kind: "pagina",
        path,
        detail: `citada en ${pagesOf(p)}; la anotación la ubica en ${pagesOf(g)}`,
      });
    }
  };

  // Presupuesto.
  const budget = ratio();
  const budgetLots = ratio();
  if (gold.budget || out.budget) {
    budget.total++;
    if (gold.budget && out.budget && sameNumber(gold.budget.totalCop, out.budget.totalCop)) {
      budget.hits++;
    } else if (gold.budget && out.budget) {
      discrepancies.push({
        kind: "valor",
        path: "budget",
        detail: `esperado ${formatCop(gold.budget.totalCop)}, obtenido ${formatCop(out.budget.totalCop)}`,
      });
    } else if (gold.budget) {
      discrepancies.push({ kind: "faltante", path: "budget", detail: "no se extrajo el presupuesto" });
    } else {
      discrepancies.push({
        kind: "sobrante",
        path: "salida.budget",
        detail: "se extrajo un presupuesto que la anotación no trae",
      });
    }
    if (gold.budget && out.budget) checkPages("budget", gold.budget.citations, out.budget.citations);
  }
  for (const lot of gold.budget?.lots ?? []) {
    budgetLots.total++;
    const found = out.budget?.lots?.find((l) => l.lot === lot.lot);
    if (found && sameNumber(found.amountCop, lot.amountCop)) budgetLots.hits++;
    else {
      discrepancies.push({
        kind: found ? "valor" : "faltante",
        path: `budget.lots.${lot.lot}`,
        detail: found
          ? `lote ${lot.lot}: esperado ${formatCop(lot.amountCop)}, obtenido ${formatCop(found.amountCop)}`
          : `no se extrajo el valor del lote ${lot.lot}`,
      });
    }
  }

  // Puntaje total.
  const totalPoints = ratio();
  if (gold.totalPoints || out.totalPoints) {
    totalPoints.total++;
    if (gold.totalPoints && out.totalPoints && sameNumber(gold.totalPoints.value, out.totalPoints.value)) {
      totalPoints.hits++;
    } else {
      discrepancies.push({
        kind: gold.totalPoints ? (out.totalPoints ? "valor" : "faltante") : "sobrante",
        path: gold.totalPoints ? "totalPoints" : "salida.totalPoints",
        detail: `esperado ${String(gold.totalPoints?.value ?? "ninguno")}, obtenido ${String(out.totalPoints?.value ?? "ninguno")}`,
      });
    }
    if (gold.totalPoints && out.totalPoints) {
      checkPages("totalPoints", gold.totalPoints.citations, out.totalPoints.citations);
    }
  }

  // Fechas: pares por tipo, prefiriendo el mismo instante.
  const schedule = tally();
  const scheduleValues = ratio();
  const sameInstant = (a: string, b: string) => Date.parse(a) === Date.parse(b);
  const datePairs = pairGreedy(gold.schedule, out.schedule, (g, p) =>
    g.kind === p.kind ? (sameInstant(g.value, p.value) ? 2 : 1) : null,
  );
  for (const [gi, pi] of datePairs.pairs) {
    const g = gold.schedule[gi];
    const p = out.schedule[pi];
    if (!g || !p) continue;
    scheduleValues.total++;
    if (sameInstant(g.value, p.value)) {
      schedule.tp++;
      scheduleValues.hits++;
    } else {
      schedule.fp++;
      schedule.fn++;
      discrepancies.push({
        kind: "valor",
        path: `schedule.${String(gi)}`,
        detail: `${g.kind}: esperado ${g.value}, obtenido ${p.value}`,
      });
    }
    checkPages(`schedule.${String(gi)}`, g.citations, p.citations);
  }
  for (const gi of datePairs.unmatchedGold) {
    schedule.fn++;
    discrepancies.push({
      kind: "faltante",
      path: `schedule.${String(gi)}`,
      detail: `no se extrajo la fecha «${gold.schedule[gi]?.kind ?? ""}»`,
    });
  }
  for (const pi of datePairs.unmatchedPredicted) {
    schedule.fp++;
    discrepancies.push({
      kind: "sobrante",
      path: `salida.schedule.${String(pi)}`,
      detail: `fecha «${out.schedule[pi]?.kind ?? ""}» que la anotación no trae`,
    });
  }

  // Requisitos.
  const requirements = tally();
  const requirementsByType: Record<string, Tally> = {};
  const byType = (type: string) => (requirementsByType[type] ??= tally());
  const requirementFields = Object.fromEntries(REQUIREMENT_FIELDS.map((f) => [f, ratio()])) as Record<
    RequirementField,
    Ratio
  >;
  const reqPairs = pairGreedy(gold.requirements, out.requirements, (g, p) => {
    const score = requirementPairScore(g, p);
    return score === null ? null : score + (lotsKey(g.lots) === lotsKey(p.lots) ? 1 : 0);
  });
  for (const [gi, pi] of reqPairs.pairs) {
    const g = gold.requirements[gi];
    const p = out.requirements[pi];
    if (!g || !p) continue;
    const gv = requirementFieldValues(g);
    const pv = requirementFieldValues(p);
    for (const field of REQUIREMENT_FIELDS) {
      if (gv[field] === undefined) continue;
      requirementFields[field].total++;
      if (sameField(field, gv[field], pv[field])) requirementFields[field].hits++;
    }
    const diff = requirementDiff(g, p);
    const lotsDiffer = lotsKey(g.lots) !== lotsKey(p.lots);
    if (diff.length === 0 && !lotsDiffer) {
      requirements.tp++;
      byType(g.type).tp++;
    } else {
      requirements.fp++;
      requirements.fn++;
      byType(g.type).fp++;
      byType(g.type).fn++;
      const details = diff.map(
        (field) => `${field}: esperado ${gv[field] ?? "—"}, obtenido ${pv[field] ?? "—"}`,
      );
      if (lotsDiffer) details.push(`lotes: esperado ${lotsKey(g.lots)}, obtenido ${lotsKey(p.lots)}`);
      discrepancies.push({
        kind: "valor",
        path: `requirements.${String(gi)}`,
        detail: `${g.id} (${g.type}): ${details.join("; ")}`,
      });
    }
    checkPages(`requirements.${String(gi)}`, g.citations, p.citations);
  }
  for (const gi of reqPairs.unmatchedGold) {
    const g = gold.requirements[gi];
    if (!g) continue;
    requirements.fn++;
    byType(g.type).fn++;
    discrepancies.push({
      kind: "faltante",
      path: `requirements.${String(gi)}`,
      detail: `${g.id} (${g.type}${g.rule ? `, ${g.rule.indicator}` : ""}) no se extrajo`,
    });
  }
  for (const pi of reqPairs.unmatchedPredicted) {
    const p = out.requirements[pi];
    if (!p) continue;
    requirements.fp++;
    byType(p.type).fp++;
    discrepancies.push({
      kind: "sobrante",
      path: `salida.requirements.${String(pi)}`,
      detail: `${p.id} (${p.type}${p.rule ? `, ${p.rule.indicator}` : ""}) no está en la anotación`,
    });
  }

  // Factores de ponderación.
  const scoringFactors = tally();
  const factorPairs = pairGreedy(gold.scoringFactors, out.scoringFactors, (g, p) =>
    g.type === p.type ? (sameNumber(g.maxPoints, p.maxPoints) ? 2 : 1) : null,
  );
  for (const [gi, pi] of factorPairs.pairs) {
    const g = gold.scoringFactors[gi];
    const p = out.scoringFactors[pi];
    if (!g || !p) continue;
    if (sameNumber(g.maxPoints, p.maxPoints)) scoringFactors.tp++;
    else {
      scoringFactors.fp++;
      scoringFactors.fn++;
      discrepancies.push({
        kind: "valor",
        path: `scoringFactors.${String(gi)}`,
        detail: `${g.id} (${g.type}): esperado ${String(g.maxPoints)} puntos, obtenido ${String(p.maxPoints)}`,
      });
    }
    checkPages(`scoringFactors.${String(gi)}`, g.citations, p.citations);
  }
  for (const gi of factorPairs.unmatchedGold) {
    scoringFactors.fn++;
    const g = gold.scoringFactors[gi];
    discrepancies.push({
      kind: "faltante",
      path: `scoringFactors.${String(gi)}`,
      detail: `${g?.id ?? ""} (${g?.type ?? ""}) no se extrajo`,
    });
  }
  for (const pi of factorPairs.unmatchedPredicted) {
    scoringFactors.fp++;
    const p = out.scoringFactors[pi];
    discrepancies.push({
      kind: "sobrante",
      path: `salida.scoringFactors.${String(pi)}`,
      detail: `${p?.id ?? ""} (${p?.type ?? ""}) no está en la anotación`,
    });
  }

  // Citas verificables y estado de los elementos de la salida.
  const citationVerifiable = ratio();
  let citationFoundElsewhere = 0;
  const elementStatus = { verified: 0, citationOnly: 0, unverified: 0 };
  for (const element of elements) {
    if (element.status === "verified") elementStatus.verified++;
    else if (element.status === "citation-only") elementStatus.citationOnly++;
    else elementStatus.unverified++;
    for (const check of element.citations) {
      citationVerifiable.total++;
      if (check.verified) {
        citationVerifiable.hits++;
        continue;
      }
      if (check.foundOnPage !== undefined) citationFoundElsewhere++;
      discrepancies.push({
        kind: "cita-no-verificable",
        path: `salida.${element.path}`,
        detail:
          `${check.citation.document} p. ${String(check.citation.page)}: ${check.reason}` +
          (check.foundOnPage === undefined
            ? ""
            : ` (el fragmento está en la p. ${String(check.foundOnPage)})`),
      });
    }
  }

  return {
    budget,
    budgetLots,
    totalPoints,
    schedule,
    scheduleValues,
    requirements,
    requirementsByType,
    requirementFields,
    scoringFactors,
    citationPage,
    citationVerifiable,
    citationFoundElsewhere,
    elementStatus,
    discrepancies,
  };
}

/** Suma las métricas de varios casos (micro-promedio). Las discrepancias no se agregan. */
export function sumMetrics(all: readonly CaseMetrics[]): Omit<CaseMetrics, "discrepancies"> {
  const addRatio = (pick: (m: CaseMetrics) => Ratio): Ratio =>
    all.reduce((acc, m) => ({ hits: acc.hits + pick(m).hits, total: acc.total + pick(m).total }), ratio());
  const addTally = (pick: (m: CaseMetrics) => Tally | undefined): Tally =>
    all.reduce((acc, m) => {
      const t = pick(m) ?? tally();
      return { tp: acc.tp + t.tp, fp: acc.fp + t.fp, fn: acc.fn + t.fn };
    }, tally());
  const types = [...new Set(all.flatMap((m) => Object.keys(m.requirementsByType)))].sort();
  return {
    budget: addRatio((m) => m.budget),
    budgetLots: addRatio((m) => m.budgetLots),
    totalPoints: addRatio((m) => m.totalPoints),
    schedule: addTally((m) => m.schedule),
    scheduleValues: addRatio((m) => m.scheduleValues),
    requirements: addTally((m) => m.requirements),
    requirementsByType: Object.fromEntries(types.map((t) => [t, addTally((m) => m.requirementsByType[t])])),
    requirementFields: Object.fromEntries(
      REQUIREMENT_FIELDS.map((f) => [f, addRatio((m) => m.requirementFields[f])]),
    ) as Record<RequirementField, Ratio>,
    scoringFactors: addTally((m) => m.scoringFactors),
    citationPage: addRatio((m) => m.citationPage),
    citationVerifiable: addRatio((m) => m.citationVerifiable),
    citationFoundElsewhere: all.reduce((sum, m) => sum + m.citationFoundElsewhere, 0),
    elementStatus: all.reduce(
      (acc, m) => ({
        verified: acc.verified + m.elementStatus.verified,
        citationOnly: acc.citationOnly + m.elementStatus.citationOnly,
        unverified: acc.unverified + m.elementStatus.unverified,
      }),
      { verified: 0, citationOnly: 0, unverified: 0 },
    ),
  };
}

/** Precisión, exhaustividad y F1; `null` si no hay base para calcularlas. */
export function scores(t: Tally): { precision: number | null; recall: number | null; f1: number | null } {
  const precision = t.tp + t.fp === 0 ? null : t.tp / (t.tp + t.fp);
  const recall = t.tp + t.fn === 0 ? null : t.tp / (t.tp + t.fn);
  const f1 =
    precision === null || recall === null || precision + recall === 0
      ? null
      : (2 * precision * recall) / (precision + recall);
  return { precision, recall, f1 };
}

export const accuracy = (r: Ratio): number | null => (r.total === 0 ? null : r.hits / r.total);
