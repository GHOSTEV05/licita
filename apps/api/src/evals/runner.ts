/**
 * Runner de evals mínimo (F5-T08): pasa cada caso del conjunto dorado por el mismo `PliegoAnalyzer` del producto
 * (prompt versionado, validación con esquema, verificación de citas) y compara la salida con la anotación.
 *
 * El cliente LLM lo decide quien llama: en las pruebas y por defecto es `FakeLlmClient` (sin red ni gasto), que
 * devuelve `predicciones/<portafolio>.json` o, si no existe, la propia anotación (modo «oráculo»: comprueba que el
 * conjunto y la tubería estén bien armados; debe dar 100 %). Con el proveedor real (ADR-0028) el mismo runner
 * mide el modelo configurado.
 */
import { InMemoryAnalysisCache } from "../ai/analysis-cache.ts";
import { FakeLlmClient } from "../ai/fake-llm-client.ts";
import type { LlmClient, LlmUsage } from "../ai/llm-client.ts";
import { PliegoAnalyzer, checkElements } from "../ai/pliego-analyzer.ts";
import type { GoldenCase, LoadedSet } from "./golden-set.ts";
import { citationsOf } from "./golden-set.ts";
import type { CaseMetrics, CompareOptions } from "./metrics.ts";
import { compareExtraction } from "./metrics.ts";
import { prepareDocuments } from "@licita/domain";

export type PredictionSource = "oraculo" | "predicciones" | "llm";

export interface CaseResult {
  readonly portfolioId: string;
  readonly modality: string;
  readonly origin: GoldenCase["annotation"]["annotation"]["origin"];
  readonly source: PredictionSource;
  readonly status: "completed" | "failed";
  /** Motivo del fallo del análisis (`AnalysisFailure`), si falló. */
  readonly failure?: string;
  readonly metrics: CaseMetrics;
  /** Citas de la anotación que no se verifican contra el texto: la anotación (o el texto) tiene un error. */
  readonly annotationIssues: readonly string[];
  readonly warnings: readonly string[];
  readonly usage?: LlmUsage;
}

export interface EvalRun {
  readonly startedAt: string;
  readonly model: string;
  readonly promptVersion: string;
  readonly provider: "fake" | "real";
  readonly pageTolerance: number;
  readonly cases: readonly CaseResult[];
  readonly loadErrors: LoadedSet["errors"];
}

export interface RunOptions extends CompareOptions {
  /**
   * Cliente LLM real. Si se omite, cada caso usa un `FakeLlmClient` con su predicción preparada o, en su defecto,
   * con la anotación (oráculo).
   */
  readonly llm?: LlmClient;
  readonly now?: () => Date;
}

/** Verifica las citas de la anotación contra el texto: detecta errores de anotación antes de medir al modelo. */
function annotationIssues(goldenCase: GoldenCase): string[] {
  const prepared = prepareDocuments(new Map(goldenCase.documents.map((d) => [d.key, d.pages])));
  return citationsOf(goldenCase.annotation.extraction).flatMap(({ path, citation }) => {
    const result = prepared.check(citation, { locateElsewhere: true }).result;
    if (result.verified) return [];
    const elsewhere = result.foundOnPage === undefined ? "" : `; está en la p. ${String(result.foundOnPage)}`;
    return [
      `${path}: la cita de ${citation.document} p. ${String(citation.page)} no se verifica (${result.reason}${elsewhere})`,
    ];
  });
}

export async function runEvals(set: LoadedSet, options: RunOptions = {}): Promise<EvalRun> {
  const now = options.now ?? (() => new Date());
  const startedAt = now().toISOString();
  const cases: CaseResult[] = [];
  const promptVersion = new PliegoAnalyzer({ llm: new FakeLlmClient([]), cache: new InMemoryAnalysisCache() })
    .promptVersion;
  for (const goldenCase of set.cases) {
    const { annotation } = goldenCase;
    const gold = annotation.extraction;
    const source: PredictionSource = options.llm
      ? "llm"
      : goldenCase.prediction === undefined
        ? "oraculo"
        : "predicciones";
    const llm = options.llm ?? new FakeLlmClient(() => (source === "oraculo" ? gold : goldenCase.prediction));
    // Caché nueva por caso: un caso nunca reutiliza la salida de otro.
    const analyzer = new PliegoAnalyzer({ llm, cache: new InMemoryAnalysisCache() });
    const outcome = await analyzer.analyze(
      goldenCase.documents.map(({ key, sha256, pages }) => ({ key, sha256, pages })),
      annotation.process.modality,
    );
    const base = {
      portfolioId: annotation.process.portfolioId,
      modality: annotation.process.modality,
      origin: annotation.annotation.origin,
      source,
      annotationIssues: annotationIssues(goldenCase),
    };
    if (outcome.status === "failed") {
      cases.push({
        ...base,
        status: "failed",
        failure: outcome.reason,
        metrics: compareExtraction(gold, null, [], options),
        warnings: [...goldenCase.warnings, outcome.message],
      });
      continue;
    }
    // Las evals buscan la cita en otras páginas para distinguir «página equivocada» de «fragmento inventado».
    const elements = checkElements(
      outcome.extraction,
      new Map(goldenCase.documents.map((d) => [d.key, d.pages])),
      { locateElsewhere: true },
    );
    cases.push({
      ...base,
      status: "completed",
      metrics: compareExtraction(gold, outcome.extraction, elements, options),
      warnings: [...goldenCase.warnings, ...outcome.warnings],
      usage: outcome.usage,
    });
  }
  return {
    startedAt,
    model: options.llm?.model ?? "fake-model",
    promptVersion,
    provider: options.llm && !(options.llm instanceof FakeLlmClient) ? "real" : "fake",
    pageTolerance: options.pageTolerance ?? 0,
    cases,
    loadErrors: set.errors,
  };
}
