/**
 * Análisis de un pliego (F5-T06; SRS RF-022 a RF-030): envía el texto paginado al LLM, valida la salida con el
 * esquema, verifica cada cita contra el PDF y ancla cada valor en su cita. El resultado separa lo verificado de
 * lo que no, para que la compatibilidad (F5-T07) use solo lo verificado (RF-027).
 */
import { createHash } from "node:crypto";
import {
  EXTRACTION_SCHEMA_VERSION,
  groundingIssues,
  legalFactorWarnings,
  needsOcr,
  pliegoExtractionSchema,
  prepareDocuments,
  redactExtractionFreeText,
} from "@licita/domain";
import type {
  Citation,
  CitationCheck,
  DocumentPages,
  PliegoExtraction,
  PliegoPage,
  PreparedDocuments,
  VerifyOptions,
} from "@licita/domain";
import type { AnalysisCache } from "./analysis-cache.ts";
import { generateWithCache } from "./analysis-cache.ts";
import type { LlmClient, LlmUsage } from "./llm-client.ts";
import { LlmInvalidOutputError, LlmRefusalError, LlmTruncatedError } from "./llm-client.ts";
import type { AnalysisDocument } from "./pliego-input.ts";
import { DEFAULT_MAX_INPUT_CHARS, buildPliegoInput, selectRelevantPages } from "./pliego-input.ts";
import { loadPrompt } from "./prompts.ts";
import type { VersionedPrompt } from "./prompts.ts";

/** Verificación de un elemento extraído: sus citas y los valores que no se pudieron anclar. */
export interface ElementCheck {
  /** Ruta del elemento: «budget», «schedule.0», «requirements.3», «scoringFactors.1», «totalPoints»… */
  readonly path: string;
  readonly verified: boolean;
  /**
   * `verified`: cita verificada y valores anclados. `citation-only`: la cita existe en el PDF pero algún valor no
   * está en ella (no cuenta para la compatibilidad). `unverified`: ninguna cita se verificó.
   */
  readonly status: "verified" | "citation-only" | "unverified";
  readonly citations: readonly (CitationCheck & { readonly citation: Citation })[];
  /** Mensajes de anclaje (valor que no aparece en una cita verificada). */
  readonly problems: readonly string[];
}

export type AnalysisFailure =
  "needs-ocr" | "too-many-documents" | "invalid-output" | "refused" | "truncated" | "provider-error";

export type AnalysisOutcome =
  | {
      readonly status: "completed";
      readonly extraction: PliegoExtraction;
      readonly elements: readonly ElementCheck[];
      /** Avisos para la persona: del modelo, de topes legales (RF-029) y de páginas omitidas. */
      readonly warnings: readonly string[];
      readonly model: string;
      readonly promptVersion: string;
      readonly schemaVersion: number;
      readonly usage: LlmUsage;
      readonly fromCache: boolean;
      /** Páginas enviadas al LLM por documento. */
      readonly pagesSent: Readonly<Record<string, readonly number[]>>;
      /** Documentos que no se analizaron porque no tienen texto seleccionable (p. ej. una adenda escaneada). */
      readonly skippedDocuments: readonly string[];
    }
  | { readonly status: "failed"; readonly reason: AnalysisFailure; readonly message: string };

export const FAILURE_MESSAGES: Record<AnalysisFailure, string> = {
  "needs-ocr": "El pliego no tiene texto seleccionable (parece escaneado). Licita aún no lee PDF escaneados.",
  "too-many-documents": "Se cargaron demasiados documentos para un solo análisis.",
  "invalid-output": "El análisis no produjo un resultado válido. Intente de nuevo más tarde.",
  refused: "El proveedor de IA no analizó este documento.",
  truncated: "El pliego es demasiado extenso para analizarlo completo en una sola pasada.",
  "provider-error": "El servicio de IA no respondió. Intente de nuevo más tarde.",
};

/** Opciones de un análisis (SEC-118). */
export interface AnalyzeOptions {
  /** Cancela la llamada al LLM: plazo del trabajo o apagado del trabajador. Abortado, el análisis falla. */
  readonly signal?: AbortSignal;
  /** Se espera antes de cada llamada real al LLM (no si responde la caché). */
  readonly beforeLlmCall?: () => Promise<void>;
}

export interface PliegoAnalyzerOptions {
  readonly llm: LlmClient;
  readonly cache: AnalysisCache;
  readonly prompt?: VersionedPrompt;
  readonly maxInputChars?: number;
}

/** 🟡 PROVISIONAL: documentos por análisis (pliego + adendas) y mínimo de caracteres por documento. */
const MAX_DOCUMENTS = 10;
const MIN_CHARS_PER_DOCUMENT = 20_000;

/** Reintentos ante una salida que no cumple el esquema (RF-028: 🟡 1 reintento, limita el costo). */
const INVALID_OUTPUT_RETRIES = 1;

export class PliegoAnalyzer {
  readonly #llm: LlmClient;
  readonly #cache: AnalysisCache;
  readonly #prompt: VersionedPrompt;
  readonly #maxInputChars: number;

  constructor(options: PliegoAnalyzerOptions) {
    this.#llm = options.llm;
    this.#cache = options.cache;
    this.#prompt = options.prompt ?? loadPrompt("extraccion-pliego", 1);
    this.#maxInputChars = options.maxInputChars ?? DEFAULT_MAX_INPUT_CHARS;
  }

  get promptVersion(): string {
    return this.#prompt.version;
  }

  /** Modelo configurado: un análisis hecho con otro modelo no se reutiliza (RNF-010, ADR-0028). */
  get model(): string {
    return this.#llm.model;
  }

  async analyze(
    documents: readonly AnalysisDocument[],
    modality?: string,
    options: AnalyzeOptions = {},
  ): Promise<AnalysisOutcome> {
    if (documents.length === 0) return failed("needs-ocr");
    if (documents.length > MAX_DOCUMENTS) return failed("too-many-documents");
    // Cada documento se revisa por separado: una adenda escaneada no debe quedar oculta en el promedio. Si el
    // documento principal (el primero) no tiene texto, no hay análisis; si es otro, se omite y se avisa.
    const [main] = documents;
    if (!main || needsOcr(main.pages)) return failed("needs-ocr");
    const readable = documents.filter((document) => !needsOcr(document.pages));
    const skippedDocuments: string[] = documents
      .filter((document) => needsOcr(document.pages))
      .map((document) => document.key);

    // Presupuesto de caracteres repartido en proporción al tamaño, con un contador del espacio que queda: la
    // suma nunca supera el máximo.
    const sizes = readable.map((document) => document.pages.reduce((sum, page) => sum + page.text.length, 0));
    const totalChars = sizes.reduce((sum, size) => sum + size, 0) || 1;
    // Primero se reserva a cada documento su mínimo (o su tamaño, si es menor), escalado si no caben todos; luego
    // el resto se reparte en proporción al tamaño. La suma nunca supera el máximo.
    const floors = sizes.map((size) => Math.min(size, MIN_CHARS_PER_DOCUMENT));
    const floorTotal = floors.reduce((sum, floor) => sum + floor, 0);
    const scale = floorTotal > this.#maxInputChars ? this.#maxInputChars / floorTotal : 1;
    const reserved = floors.map((floor) => Math.floor(floor * scale));
    const rest = this.#maxInputChars - reserved.reduce((sum, r) => sum + r, 0);
    const selections = readable.map((document, i) => {
      const extra = Math.floor((rest * Math.max(0, (sizes[i] ?? 0) - (floors[i] ?? 0))) / totalChars);
      return { document, ...selectRelevantPages(document.pages, (reserved[i] ?? 0) + extra) };
    });
    // Un documento que se quedó sin páginas se trata como omitido (y se avisa), nunca en silencio.
    for (const selection of selections) {
      if (selection.pages.length === 0) skippedDocuments.push(selection.document.key);
    }
    const input = buildPliegoInput(selections.map(({ document, pages }) => ({ key: document.key, pages })));

    // Clave de caché: huellas de los PDF, claves y páginas enviadas (mismo pliego → mismo análisis).
    const fingerprint = createHash("sha256")
      .update(
        JSON.stringify(
          selections.map(({ document, pages }) => [
            document.key,
            document.sha256,
            pages.map((p) => p.number),
          ]),
        ),
      )
      .digest("hex");
    const request = {
      system: this.#prompt.text,
      input,
      schema: pliegoExtractionSchema,
      promptVersion: this.#prompt.version,
    };

    let result;
    for (let attempt = 0; ; attempt++) {
      try {
        result = await generateWithCache(
          this.#llm,
          this.#cache,
          { sha256: fingerprint, schemaVersion: EXTRACTION_SCHEMA_VERSION },
          request,
          options,
        );
        break;
      } catch (error) {
        // Abortado (plazo o apagado): no se reintenta; quien abortó decide el motivo final.
        if (options.signal?.aborted) return failed("provider-error");
        if (error instanceof LlmInvalidOutputError && attempt < INVALID_OUTPUT_RETRIES) continue;
        if (error instanceof LlmInvalidOutputError) return failed("invalid-output");
        if (error instanceof LlmRefusalError) return failed("refused");
        if (error instanceof LlmTruncatedError) return failed("truncated");
        return failed("provider-error");
      }
    }

    // La verificación usa el texto completo de cada documento, no solo las páginas enviadas.
    const pagesByKey = new Map<string, readonly PliegoPage[]>(documents.map((d) => [d.key, d.pages]));
    // Los textos libres del modelo (avisos, notas, descripciones, resumen de proponentes plurales) se muestran a la
    // persona: sin URL, correos ni teléfonos que un pliego envenenado pudiera colar (SEC-113).
    const extraction = redactExtractionFreeText(result.output);
    const elements = checkElements(extraction, pagesByKey);
    const omitted = selections.filter((s) => s.truncated).map((s) => s.document.key);
    const warnings = [
      ...extraction.warnings.map((warning) => `Aviso del análisis: ${warning}`),
      ...legalFactorWarnings(extraction, modality),
      ...skippedDocuments.map(
        (name) => `El documento «${name}» no tiene texto seleccionable (parece escaneado) y no se analizó.`,
      ),
      ...(omitted.length > 0
        ? [`Por su extensión, se analizaron solo las páginas pertinentes de: ${omitted.join(", ")}.`]
        : []),
    ];

    return {
      status: "completed",
      extraction,
      elements,
      warnings,
      model: result.model,
      promptVersion: this.#prompt.version,
      schemaVersion: extraction.schemaVersion,
      usage: result.usage,
      fromCache: result.fromCache,
      skippedDocuments,
      pagesSent: Object.fromEntries(
        selections.map(({ document, pages }) => [document.key, pages.map((page) => page.number)]),
      ),
    };
  }
}

function failed(reason: AnalysisFailure): AnalysisOutcome {
  return { status: "failed", reason, message: FAILURE_MESSAGES[reason] };
}

/** Elementos de la extracción con sus citas, en el orden en que se muestran. */
function elementsOf(extraction: PliegoExtraction): { path: string; citations: readonly Citation[] }[] {
  return [
    ...(extraction.budget ? [{ path: "budget", citations: extraction.budget.citations }] : []),
    ...extraction.schedule.map((entry, i) => ({ path: `schedule.${String(i)}`, citations: entry.citations })),
    ...extraction.requirements.map((r, i) => ({ path: `requirements.${String(i)}`, citations: r.citations })),
    ...extraction.scoringFactors.map((f, i) => ({
      path: `scoringFactors.${String(i)}`,
      citations: f.citations,
    })),
    ...(extraction.totalPoints ? [{ path: "totalPoints", citations: extraction.totalPoints.citations }] : []),
    ...(extraction.pluralBidders
      ? [{ path: "pluralBidders", citations: extraction.pluralBidders.citations }]
      : []),
  ];
}

/**
 * Un elemento está verificado si al menos una de sus citas se verifica contra el PDF y todos sus valores están
 * anclados en citas verificadas. 🟡 PROVISIONAL: «al menos una cita»; se revisa con el mini conjunto dorado.
 */
export function checkElements(
  extraction: PliegoExtraction,
  documents: DocumentPages | PreparedDocuments,
  options: VerifyOptions = {},
): ElementCheck[] {
  // Una sola preparación por análisis: cada página se normaliza una vez y cada cita se verifica una vez, tanto
  // para el anclaje como para el detalle de citas (SEC-102). `locateElsewhere` (buscar la cita en otras páginas)
  // va desactivado por defecto; las evals lo activan.
  const prepared = prepareDocuments(documents);
  const issues = groundingIssues(extraction, prepared);
  return elementsOf(extraction).map(({ path, citations }) => {
    const checks = citations.map((citation) => ({ ...prepared.check(citation, options).result, citation }));
    const anyVerified = checks.some((check) => check.verified);
    const problems = issues
      .filter((issue) => issue.path === path || issue.path.startsWith(`${path}.`))
      .map((issue) => issue.message);
    const status: ElementCheck["status"] = !anyVerified
      ? "unverified"
      : problems.length > 0
        ? "citation-only"
        : "verified";
    return {
      path,
      verified: status === "verified",
      status,
      citations: checks,
      problems,
    };
  });
}
