/**
 * Análisis del pliego de un proceso (F5-T06 integrado; SRS RF-015, RF-022, RF-033, RF-045).
 *
 * - `start` crea el análisis «en-cola». Con una cola (ADR-0032) lo encola en la misma transacción y lo ejecuta el
 *   trabajador (`execute`); sin cola lo ejecuta en segundo plano dentro del proceso de la API (🟡 PROVISIONAL, la
 *   demo local). Un proceso tiene como mucho un análisis en curso.
 * - Límites diarios por empresa y global (ADR-0028, RNF-008; valores 🟡 de la configuración): protegen el costo cuando
 *   haya API real. El día es el de calendario en `America/Bogota`, no una ventana móvil de 24 horas.
 * - `get` devuelve el estado y, si está completo, la extracción y la compatibilidad con el perfil **actual**: editar
 *   el perfil recalcula sin volver a llamar al LLM (RF-045).
 */
import { computeCompatibility } from "@licita/domain";
import type {
  CompanyProfile,
  CompatibilityResult,
  ElementStatus,
  PliegoExtraction,
  PliegoPage,
} from "@licita/domain";
import { and, count, desc, eq, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { PliegoAnalyzer } from "../ai/pliego-analyzer.ts";
import type { AnalysisQueue } from "./analysis-queue.ts";
import { safeErrorFields } from "../app.ts";
import type { Database } from "../infra/db/client.ts";
import { analyses, pliegoFiles, processes } from "../infra/db/schema.ts";
import { isPastRetention } from "../retention/retention-cutoff.ts";

export type AnalysisState = "en-cola" | "en-proceso" | "completado" | "fallido";

export interface AnalysisLimits {
  readonly perCompanyPerDay: number;
  readonly globalPerDay: number;
}

/** Colombia no tiene horario de verano: el día empieza a las 00:00 −05:00 todo el año. */
const BOGOTA_OFFSET_MS = -5 * 3_600_000;

/** Inicio (en UTC) del día de calendario de `America/Bogota` que contiene `now` (RNF-008). */
export function bogotaDayStart(now: Date): Date {
  const local = new Date(now.getTime() + BOGOTA_OFFSET_MS);
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - BOGOTA_OFFSET_MS,
  );
}

/** Orden de los documentos en un análisis: el pliego primero y luego las adendas por clave (RF-033). */
export function compareDocumentKeys(a: { readonly key: string }, b: { readonly key: string }): number {
  return a.key === "pliego" ? -1 : b.key === "pliego" ? 1 : a.key.localeCompare(b.key);
}

/**
 * Un análisis está desactualizado si las huellas que analizó no son las de los PDF que tiene hoy el proceso (pliego
 * reemplazado o adenda nueva). Lo usan la vista del análisis y el trabajo de retención (F8-T07).
 */
export function isStaleAnalysis(
  analyzedSha256s: readonly string[],
  currentFiles: readonly { readonly key: string; readonly sha256: string }[],
): boolean {
  const current = [...currentFiles].sort(compareDocumentKeys).map((file) => file.sha256);
  return current.join(",") !== analyzedSha256s.join(",");
}

export type StartResult =
  | {
      readonly kind: "started" | "already-running" | "existing";
      readonly id: string;
      readonly status: AnalysisState;
    }
  | { readonly kind: "not-found" }
  | { readonly kind: "not-analyzable" }
  | { readonly kind: "retention-expired" }
  | { readonly kind: "no-pliego" }
  | { readonly kind: "limit-reached" };

export interface AnalysisView {
  readonly id: string;
  readonly portfolioId: string;
  readonly status: AnalysisState;
  readonly failureReason: string | null;
  readonly message: string | null;
  readonly promptVersion: string | null;
  readonly model: string | null;
  readonly pdfSha256s: readonly string[];
  readonly createdAt: string;
  readonly completedAt: string | null;
  readonly extraction: PliegoExtraction | null;
  readonly elements: readonly unknown[];
  readonly warnings: readonly string[];
  /** Los PDF del proceso cambiaron después de este análisis (pliego reemplazado o adenda nueva). */
  readonly stale: boolean;
  readonly compatibility: CompatibilityResult | null;
}

const FAILURE_MESSAGES: Record<string, string> = {
  "ai-disabled":
    "El análisis con IA no está activo en esta instalación: falta configurar el proveedor y sus créditos (ADR-0028).",
  "needs-ocr": "El pliego no tiene texto seleccionable (parece escaneado). Licita aún no lee PDF escaneados.",
  "too-many-documents": "Se cargaron demasiados documentos para un solo análisis.",
  "invalid-output": "El análisis no produjo un resultado válido. Intente de nuevo más tarde.",
  refused: "El proveedor de IA no analizó este documento.",
  truncated: "El pliego es demasiado extenso para analizarlo completo en una sola pasada.",
  "provider-error": "El servicio de IA no respondió. Intente de nuevo más tarde.",
  interrupted: "El análisis se interrumpió (se reinició el servicio). Inícielo de nuevo.",
};

/**
 * 🟡 PROVISIONAL: un análisis «en-proceso» desde hace más de esto se da por perdido (el trabajador murió de golpe y
 * graphile-worker no libera su trabajo hasta 4 h después). Supera el plazo de cada análisis (como mucho 40 min,
 * ANALYSIS_TIMEOUT_MINUTES), así que nunca marca uno que aún corre.
 */
export const DEFAULT_STUCK_AFTER_MS = 45 * 60_000;

/** 🟡 PROVISIONAL: plazo por defecto de un análisis (SEC-118; ANALYSIS_TIMEOUT_MINUTES lo cambia). */
export const DEFAULT_ANALYSIS_TIMEOUT_MS = 20 * 60_000;

export interface AnalysisServiceOptions {
  readonly db: Database;
  readonly analyzer: PliegoAnalyzer;
  /** `false` con el proveedor falso: el análisis falla de inmediato con un mensaje claro, sin datos inventados. */
  readonly aiEnabled: boolean;
  /** Tope de retención (PLIEGO_RETENTION_MONTHS): sin él no se comprueba al iniciar (RET-02). */
  readonly pliegoRetentionMonths?: number;
  readonly limits: AnalysisLimits;
  /**
   * Empresa que pide los análisis (la de ejemplo en el MVP; con F3-T06 vendrá de la sesión). Sin ella, el límite por
   * empresa cuenta los análisis de todas.
   */
  readonly companyId?: string;
  /** Perfil de la empresa con el que se calcula la compatibilidad (la empresa de ejemplo en el MVP). */
  readonly profile: () => Promise<CompanyProfile | null>;
  readonly now?: () => Date;
  /** Registro de errores con campos seguros (nunca contenido del pliego ni del perfil; SEC-110). */
  readonly logError?: (fields: Record<string, string>) => void;
  /** Cola de ADR-0032. Sin cola, el análisis corre dentro de este proceso. */
  readonly queue?: AnalysisQueue;
  /**
   * Plazo de cada ejecución (SEC-118): al vencer se aborta la llamada al LLM y el análisis falla con
   * `provider-error`. Por defecto `DEFAULT_ANALYSIS_TIMEOUT_MS`.
   */
  readonly timeoutMs?: number;
}

export class AnalysisService {
  readonly #options: AnalysisServiceOptions;
  /** Ejecuciones en curso (para las pruebas y para no lanzar dos del mismo proceso). */
  readonly running = new Map<string, Promise<void>>();

  constructor(options: AnalysisServiceOptions) {
    this.#options = options;
  }

  async start(portfolioId: string): Promise<StartResult> {
    const { db } = this.#options;
    const [process] = await db
      .select({
        id: processes.id,
        isAnalyzable: processes.isAnalyzable,
        modality: processes.modality,
        closingAt: processes.closingAt,
      })
      .from(processes)
      .where(eq(processes.portfolioId, portfolioId))
      .limit(1);
    if (!process) return { kind: "not-found" };
    if (!process.isAnalyzable) return { kind: "not-analyzable" };
    // RET-02: la retención borraría el análisis en la próxima pasada (F8-T07).
    const { pliegoRetentionMonths } = this.#options;
    if (
      pliegoRetentionMonths !== undefined &&
      isPastRetention(process.closingAt, this.#now(), pliegoRetentionMonths)
    )
      return { kind: "retention-expired" };

    const files = await db
      .select({ key: pliegoFiles.documentKey, sha256: pliegoFiles.sha256 })
      .from(pliegoFiles)
      .where(eq(pliegoFiles.processId, process.id))
      .orderBy(pliegoFiles.documentKey);
    if (!files.some((file) => file.key === "pliego")) return { kind: "no-pliego" };

    // El pliego va primero: el analizador toma el primer documento como el principal.
    const ordered = [...files].sort(compareDocumentKeys);

    // Revisar «ya hay uno en curso» y el límite diario e insertar, todo de forma atómica: un candado de
    // transacción serializa los inicios, y el índice único parcial (migración 0005) es la última barrera.
    // Mismos PDF, mismo prompt y mismo modelo ya analizados: se devuelve ese análisis en vez de repetir el
    // trabajo (SEC-109). Cambiar de modelo obliga a analizar de nuevo (RNF-010, ADR-0028; UML-02). Se compara el
    // modelo **configurado** al pedirlo, no el que devolvió la API: con un alias nunca coincidirían (SEC-117).
    const shas = ordered.map((file) => file.sha256);
    const [existing] = await db
      .select({ id: analyses.id })
      .from(analyses)
      .where(
        and(
          eq(analyses.processId, process.id),
          eq(analyses.status, "completado"),
          eq(analyses.promptVersion, this.#options.analyzer.promptVersion),
          eq(analyses.requestedModel, this.#options.analyzer.model),
          sql`${analyses.pdfSha256s} = ${sql.param(shas)}::text[]`,
        ),
      )
      .orderBy(desc(analyses.createdAt))
      .limit(1);
    if (existing) return { kind: "existing", id: existing.id, status: "completado" };

    const outcome = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('licita:analyses:start'))`);
      const [active] = await tx
        .select({ id: analyses.id, status: analyses.status })
        .from(analyses)
        .where(and(eq(analyses.processId, process.id), inArray(analyses.status, ["en-cola", "en-proceso"])))
        .limit(1);
      if (active)
        return { kind: "already-running" as const, id: active.id, status: active.status as AnalysisState };
      if (await this.#limitReached(tx)) return { kind: "limit-reached" as const };
      const [inserted] = await tx
        .insert(analyses)
        .values({
          processId: process.id,
          companyId: this.#options.companyId ?? null,
          status: "en-cola",
          pdfSha256s: ordered.map((file) => file.sha256),
        })
        .returning({ id: analyses.id });
      if (!inserted) throw new Error("No se creó el análisis.");
      await this.#options.queue?.enqueue(tx, inserted.id);
      return { kind: "created" as const, id: inserted.id };
    });
    if (outcome.kind !== "created") return outcome;
    if (this.#options.queue) return { kind: "started", id: outcome.id, status: "en-cola" };
    const row = { id: outcome.id };

    const run = this.#run(row.id, process.id, process.modality, shas).finally(() =>
      this.running.delete(row.id),
    );
    this.running.set(row.id, run);
    return { kind: "started", id: row.id, status: "en-cola" };
  }

  async get(id: string): Promise<AnalysisView | null> {
    const { db } = this.#options;
    const [row] = await db
      .select({
        analysis: analyses,
        portfolioId: processes.portfolioId,
        modality: processes.modality,
        isSpecialRegime: processes.isSpecialRegime,
        closingAt: processes.closingAt,
        publishedAt: processes.publishedAt,
        basePriceCop: processes.basePriceCop,
      })
      .from(analyses)
      .innerJoin(processes, eq(processes.id, analyses.processId))
      .where(eq(analyses.id, id))
      .limit(1);
    if (!row) return null;
    const { analysis } = row;
    const current = await db
      .select({ key: pliegoFiles.documentKey, sha256: pliegoFiles.sha256 })
      .from(pliegoFiles)
      .where(eq(pliegoFiles.processId, analysis.processId));
    const stale = isStaleAnalysis(analysis.pdfSha256s, current);
    const extraction = (analysis.extraction ?? null) as PliegoExtraction | null;
    const elements = (analysis.elements ?? []) as { path: string; status: ElementStatus }[];

    let compatibility: CompatibilityResult | null = null;
    const profile = extraction ? await this.#options.profile() : null;
    if (extraction && profile) {
      compatibility = computeCompatibility({
        extraction,
        elementStatus: new Map(elements.map((element) => [element.path, element.status])),
        profile,
        process: {
          modality: row.modality,
          isSpecialRegime: row.isSpecialRegime,
          publicationYear: (row.publishedAt ?? analysis.createdAt).getFullYear(),
          ...(row.closingAt ? { closingDate: row.closingAt.toISOString() } : {}),
          ...(row.basePriceCop === null ? {} : { budgetCop: Number(row.basePriceCop) }),
        },
      });
    }
    return {
      id: analysis.id,
      portfolioId: row.portfolioId,
      status: analysis.status as AnalysisState,
      failureReason: analysis.failureReason,
      message: analysis.failureReason ? (FAILURE_MESSAGES[analysis.failureReason] ?? null) : null,
      promptVersion: analysis.promptVersion,
      model: analysis.model,
      pdfSha256s: analysis.pdfSha256s,
      createdAt: analysis.createdAt.toISOString(),
      completedAt: analysis.completedAt?.toISOString() ?? null,
      extraction,
      elements,
      warnings: [
        ...(stale
          ? [
              "Análisis desactualizado: los documentos del proceso cambiaron después de este análisis. Vuelva a analizar.",
            ]
          : []),
        ...((analysis.warnings ?? []) as string[]),
      ],
      stale,
      compatibility,
    };
  }

  /**
   * Ejecuta un análisis encolado (lo llama el trabajador). Es idempotente: si el análisis ya terminó o no
   * existe, no hace nada; si quedó «en-proceso» porque el trabajador se cayó, lo repite desde el principio,
   * salvo que el intento anterior ya hubiera llamado al LLM: entonces queda «interrumpido» sin volver a llamar,
   * para que cada análisis del cupo diario gaste como mucho un intento (SEC-118).
   *
   * `signal` es la del trabajador (se aborta al apagarse): corta la llamada al LLM. Si el intento aún no había
   * llamado, el análisis se deja «en-proceso» para que el reintento lo retome; si ya había llamado, queda
   * «interrumpido».
   */
  async execute(id: string, signal?: AbortSignal): Promise<void> {
    const [row] = await this.#options.db
      .select({
        status: analyses.status,
        processId: analyses.processId,
        pdfSha256s: analyses.pdfSha256s,
        llmCalledAt: analyses.llmCalledAt,
        modality: processes.modality,
      })
      .from(analyses)
      .innerJoin(processes, eq(processes.id, analyses.processId))
      .where(eq(analyses.id, id))
      .limit(1);
    if (!row || (row.status !== "en-cola" && row.status !== "en-proceso")) return;
    if (row.llmCalledAt !== null) {
      await this.#options.db
        .update(analyses)
        .set({
          status: "fallido",
          failureReason: "interrupted",
          completedAt: this.#now(),
          updatedAt: this.#now(),
        })
        .where(and(eq(analyses.id, id), inArray(analyses.status, ["en-cola", "en-proceso"])));
      return;
    }
    await this.#run(id, row.processId, row.modality, row.pdfSha256s, signal);
  }

  /**
   * Marca como interrumpidos los análisis que quedaron en curso al reiniciar la API. Solo aplica sin cola: con
   * la cola de ADR-0032 los trabajos sobreviven al reinicio y los termina el trabajador.
   */
  async recoverInterrupted(): Promise<number> {
    const rows = await this.#options.db
      .update(analyses)
      .set({
        status: "fallido",
        failureReason: "interrupted",
        completedAt: this.#now(),
        updatedAt: this.#now(),
      })
      .where(inArray(analyses.status, ["en-cola", "en-proceso"]))
      .returning({ id: analyses.id });
    return rows.length;
  }

  /**
   * Con la cola (ADR-0032; lo programa el trabajador): marca «interrumpidos» los análisis activos que nadie va a
   * terminar, para que no bloqueen el proceso para siempre. Son los que no tienen un trabajo vivo en la cola
   * (agotó sus intentos, o el análisis se creó sin cola) y los «en-proceso» desde hace más de `stuckAfterMs`.
   * Después borra los trabajos que agotaron sus intentos. Devuelve cuántos análisis marcó.
   */
  async recoverOrphaned(stuckAfterMs: number = DEFAULT_STUCK_AFTER_MS): Promise<number> {
    const { db, queue } = this.#options;
    if (!queue) throw new Error("recoverOrphaned requiere la cola (ANALYSIS_EXECUTION=queue).");
    const active = await db
      .select({ id: analyses.id })
      .from(analyses)
      .where(inArray(analyses.status, ["en-cola", "en-proceso"]));
    const live = await queue.liveJobs(active.map((row) => row.id));
    const orphaned = active.map((row) => row.id).filter((id) => !live.has(id));
    const stuckBefore = new Date(this.#now().getTime() - stuckAfterMs);
    // La condición de estado se repite en el UPDATE: si el análisis terminó entre las dos lecturas, no se toca.
    const rows = await db
      .update(analyses)
      .set({
        status: "fallido",
        failureReason: "interrupted",
        completedAt: this.#now(),
        updatedAt: this.#now(),
      })
      .where(
        or(
          orphaned.length > 0
            ? and(inArray(analyses.id, orphaned), inArray(analyses.status, ["en-cola", "en-proceso"]))
            : sql`false`,
          and(eq(analyses.status, "en-proceso"), lt(analyses.startedAt, stuckBefore)),
        ),
      )
      .returning({ id: analyses.id });
    await queue.pruneFailed();
    return rows.length;
  }

  #now(): Date {
    return this.#options.now?.() ?? new Date();
  }

  /**
   * Límites del día de calendario en Colombia (RNF-008), cada uno con su conteo: el global, con los análisis de
   * todas las empresas, y el de la empresa, con los suyos. Solo cuentan los que llamaron al proveedor (o
   * pueden llamarlo): los de caché y los que fallaron antes de llamar no gastan; los fallidos después de llamar sí.
   * Contar filas basta aunque la cola reintente: un reintento nunca vuelve a llamar al LLM si otro intento del
   * mismo análisis ya lo llamó (`llm_called_at`, SEC-118).
   */
  async #limitReached(db: Pick<Database, "select">): Promise<boolean> {
    const { limits, companyId } = this.#options;
    const spent = and(
      gte(analyses.createdAt, bogotaDayStart(this.#now())),
      or(isNull(analyses.fromCache), eq(analyses.fromCache, false)),
    );
    const [row] = await db
      .select({
        global: count(),
        company:
          companyId === undefined
            ? count()
            : sql<number>`count(*) filter (where ${analyses.companyId} = ${companyId})`.mapWith(Number),
      })
      .from(analyses)
      .where(spent);
    const global = row?.global ?? 0;
    const company = row?.company ?? 0;
    return global >= limits.globalPerDay || company >= limits.perCompanyPerDay;
  }

  async #run(
    id: string,
    processId: string,
    modality: string,
    shas: readonly string[],
    shutdown?: AbortSignal,
  ): Promise<void> {
    const { db, analyzer } = this.#options;
    const finish = (values: Partial<typeof analyses.$inferInsert>) =>
      db
        .update(analyses)
        .set({ ...values, completedAt: this.#now(), updatedAt: this.#now() })
        .where(eq(analyses.id, id));
    // Plazo del trabajo y apagado del trabajador en una sola señal, que llega hasta el cliente del LLM (SEC-118).
    const deadline = AbortSignal.timeout(this.#options.timeoutMs ?? DEFAULT_ANALYSIS_TIMEOUT_MS);
    const signal = shutdown ? AbortSignal.any([deadline, shutdown]) : deadline;
    let llmCalled = false;
    const beforeLlmCall = async () => {
      if (llmCalled) return;
      // Constancia antes de gastar: si el proceso muere en medio, el reintento lo verá y no volverá a llamar.
      await db.update(analyses).set({ llmCalledAt: this.#now() }).where(eq(analyses.id, id));
      llmCalled = true;
    };
    /**
     * Cómo termina un intento abortado: por apagado, «en-proceso» para que el reintento lo retome si aún no llamó
     * al LLM, o «interrumpido» si ya llamó; por plazo, `provider-error` (el proveedor no respondió a tiempo).
     */
    const finishAborted = async () => {
      if (shutdown?.aborted) {
        if (llmCalled) await finish({ status: "fallido", failureReason: "interrupted" });
        return;
      }
      await finish({ status: "fallido", failureReason: "provider-error" });
    };
    try {
      await db
        .update(analyses)
        .set({ status: "en-proceso", startedAt: this.#now(), updatedAt: this.#now() })
        .where(eq(analyses.id, id));
      if (!this.#options.aiEnabled) {
        await finish({ status: "fallido", failureReason: "ai-disabled", fromCache: true });
        return;
      }
      const files = await db
        .select({ key: pliegoFiles.documentKey, sha256: pliegoFiles.sha256, pages: pliegoFiles.pages })
        .from(pliegoFiles)
        .where(and(eq(pliegoFiles.processId, processId), inArray(pliegoFiles.sha256, [...shas])))
        .orderBy(desc(pliegoFiles.documentKey));
      // Si algún PDF registrado ya no está (se reemplazó en el intermedio), el análisis no corresponde: se
      // marca interrumpido en vez de analizar otra cosa (SEC-104).
      if (files.length !== shas.length) {
        await finish({ status: "fallido", failureReason: "interrupted" });
        return;
      }
      const documents = files
        .sort((a, b) => (a.key === "pliego" ? -1 : b.key === "pliego" ? 1 : a.key.localeCompare(b.key)))
        .map((file) => ({ key: file.key, sha256: file.sha256, pages: file.pages as PliegoPage[] }));

      // El modelo configurado al empezar: si cambia la configuración en medio, el análisis queda con el que se usó.
      const requestedModel = analyzer.model;
      const outcome = await analyzer.analyze(documents, modality, { signal, beforeLlmCall });
      if (outcome.status === "failed" && signal.aborted) {
        await finishAborted();
        return;
      }
      if (outcome.status === "failed") {
        await finish({
          status: "fallido",
          failureReason: outcome.reason,
          promptVersion: analyzer.promptVersion,
          requestedModel,
        });
        return;
      }
      await finish({
        status: "completado",
        promptVersion: outcome.promptVersion,
        requestedModel,
        model: outcome.model,
        schemaVersion: outcome.schemaVersion,
        extraction: outcome.extraction,
        elements: outcome.elements,
        warnings: outcome.warnings,
        usage: outcome.usage,
        fromCache: outcome.fromCache,
      });
    } catch (error) {
      this.#options.logError?.({ analysisId: id, ...safeErrorFields(error) });
      await (
        signal.aborted ? finishAborted() : finish({ status: "fallido", failureReason: "provider-error" })
      ).catch(() => undefined);
    }
  }
}
