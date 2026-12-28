/**
 * Informe legible de una corrida de evals (F5-T08), en Markdown: resumen global, resultados por modalidad
 * (ADR-0012) y por origen de la anotación (humana o pre-anotada y verificada, guía §4), detalle por caso y
 * discrepancias. No incluye fragmentos del pliego (ver metrics.ts).
 */
import type { Ratio, Tally } from "./metrics.ts";
import { REQUIREMENT_FIELDS, accuracy, scores, sumMetrics } from "./metrics.ts";
import type { CaseResult, EvalRun } from "./runner.ts";

const percent = (value: number | null) =>
  value === null ? "—" : `${(value * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 })} %`;
const ratioCell = (r: Ratio) => `${percent(accuracy(r))} (${String(r.hits)}/${String(r.total)})`;
const tallyCells = (t: Tally) => {
  const s = scores(t);
  return `${percent(s.precision)} | ${percent(s.recall)} | ${percent(s.f1)} | ${String(t.tp)}/${String(t.fp)}/${String(t.fn)}`;
};

const FIELD_LABELS: Record<(typeof REQUIREMENT_FIELDS)[number], string> = {
  indicador: "Indicador",
  comparador: "Comparador",
  umbral: "Umbral",
  unidad: "Unidad",
  indeterminada: "Cobertura indeterminada",
  clasesUnspsc: "Clases UNSPSC",
  formaClases: "Forma de cubrir las clases",
  valorMinimo: "Valor mínimo de experiencia",
  baseValor: "Base del valor (SMMLV o % del presupuesto)",
  maxContratos: "Máximo de contratos",
  aplicaA: "A quién aplica",
};

function summaryTable(results: readonly CaseResult[]): string[] {
  const m = sumMetrics(results.map((r) => r.metrics));
  const lines = [
    "| Campo | Exactitud |",
    "|---|---|",
    `| Presupuesto oficial | ${ratioCell(m.budget)} |`,
    ...(m.budgetLots.total > 0 ? [`| Valor por lote | ${ratioCell(m.budgetLots)} |`] : []),
    `| Fechas (tipo encontrado con el instante correcto) | ${ratioCell(m.scheduleValues)} |`,
    `| Puntaje total | ${ratioCell(m.totalPoints)} |`,
    "",
    "| Elementos | Precisión | Exhaustividad | F1 | VP/FP/FN |",
    "|---|---|---|---|---|",
    `| Fechas | ${tallyCells(m.schedule)} |`,
    `| Requisitos habilitantes | ${tallyCells(m.requirements)} |`,
    ...Object.entries(m.requirementsByType).map(([type, t]) => `| — ${type} | ${tallyCells(t)} |`),
    `| Factores de ponderación | ${tallyCells(m.scoringFactors)} |`,
    "",
    "| Campo de los requisitos emparejados | Exactitud |",
    "|---|---|",
    ...REQUIREMENT_FIELDS.filter((f) => m.requirementFields[f].total > 0).map(
      (f) => `| ${FIELD_LABELS[f]} | ${ratioCell(m.requirementFields[f])} |`,
    ),
    "",
    "| Citas | Exactitud |",
    "|---|---|",
    `| Página correcta (elementos emparejados) | ${ratioCell(m.citationPage)} |`,
    `| Fragmento verificable en la página citada | ${ratioCell(m.citationVerifiable)} |`,
    `| Citas no verificables que están en otra página | ${String(m.citationFoundElsewhere)} |`,
    "",
    `Estado de los elementos de la salida: ${String(m.elementStatus.verified)} verificados, ` +
      `${String(m.elementStatus.citationOnly)} con la cita encontrada pero algún valor sin anclar, ` +
      `${String(m.elementStatus.unverified)} sin cita verificada (no cuentan para la compatibilidad).`,
  ];
  return lines;
}

function groupBy(results: readonly CaseResult[], key: (r: CaseResult) => string): Map<string, CaseResult[]> {
  const groups = new Map<string, CaseResult[]>();
  for (const r of results) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
  return groups;
}

function groupTable(title: string, groups: Map<string, CaseResult[]>): string[] {
  const lines = [
    `## ${title}`,
    "",
    "| Grupo | Casos | Presupuesto | Fechas (F1) | Requisitos (F1) | Factores (F1) | Página de la cita | Cita verificable |",
    "|---|---|---|---|---|---|---|---|",
  ];
  for (const [group, results] of groups) {
    const m = sumMetrics(results.map((r) => r.metrics));
    lines.push(
      `| ${group} | ${String(results.length)} | ${percent(accuracy(m.budget))} | ${percent(scores(m.schedule).f1)} | ` +
        `${percent(scores(m.requirements).f1)} | ${percent(scores(m.scoringFactors).f1)} | ` +
        `${percent(accuracy(m.citationPage))} | ${percent(accuracy(m.citationVerifiable))} |`,
    );
  }
  return [...lines, ""];
}

const SOURCE_LABELS = {
  oraculo: "oráculo (el cliente falso devuelve la anotación)",
  predicciones: "predicción preparada (cliente falso)",
  llm: "modelo",
} as const;

export function renderReport(
  run: EvalRun,
  context: { readonly directory: string; readonly note?: string },
): string {
  const lines: string[] = [
    "# Informe de evals de extracción (F5-T08)",
    "",
    `- Fecha: ${run.startedAt}`,
    `- Conjunto: \`${context.directory}\``,
    `- Proveedor: ${run.provider === "fake" ? "cliente falso, sin red ni costo" : "API real"} · modelo \`${run.model}\``,
    `- Prompt: \`${run.promptVersion}\``,
    `- Tolerancia de página: ${String(run.pageTolerance)}`,
    `- Casos evaluados: ${String(run.cases.length)}` +
      (run.loadErrors.length > 0 ? ` · con errores de carga: ${String(run.loadErrors.length)}` : ""),
    "",
  ];
  if (context.note) lines.push(`> ${context.note}`, "");
  if (run.cases.some((c) => c.source === "oraculo")) {
    lines.push(
      "> Los casos en modo oráculo miden la anotación y la tubería, no al modelo: deben dar 100 %. Si no, la anotación tiene un error.",
      "",
    );
  }

  if (run.cases.length > 0) {
    lines.push("## Resumen", "", ...summaryTable(run.cases), "");
    lines.push(
      ...groupTable(
        "Por modalidad",
        groupBy(run.cases, (r) => r.modality),
      ),
    );
    lines.push(
      ...groupTable(
        "Por origen de la anotación",
        groupBy(run.cases, (r) => r.origin),
      ),
    );

    lines.push("## Casos", "");
    for (const c of run.cases) {
      lines.push(
        `### ${c.portfolioId}`,
        "",
        `${c.modality} · anotación ${c.origin} · salida: ${SOURCE_LABELS[c.source]} · ` +
          (c.status === "completed" ? "análisis completo" : `**análisis fallido** (${c.failure ?? ""})`) +
          (c.usage
            ? ` · tokens: ${String(c.usage.inputTokens)} de entrada, ${String(c.usage.outputTokens)} de salida`
            : ""),
        "",
      );
      if (c.annotationIssues.length > 0) {
        lines.push("Problemas de la anotación:", "", ...c.annotationIssues.map((i) => `- ${i}`), "");
      }
      if (c.warnings.length > 0) {
        lines.push("Avisos:", "", ...c.warnings.map((w) => `- ${w}`), "");
      }
      if (c.metrics.discrepancies.length === 0) {
        lines.push("Sin discrepancias.", "");
      } else {
        lines.push(
          "| Tipo | Elemento | Detalle |",
          "|---|---|---|",
          ...c.metrics.discrepancies.map(
            (d) => `| ${d.kind} | \`${d.path}\` | ${d.detail.replaceAll("|", "\\|")} |`,
          ),
          "",
        );
      }
    }
  }
  if (run.loadErrors.length > 0) {
    lines.push("## Errores de carga", "", ...run.loadErrors.map((e) => `- \`${e.file}\`: ${e.message}`), "");
  }
  return lines.join("\n");
}
