/**
 * Tareas del trabajador (ADR-0032, F3-T07): el análisis encolado por la API, la recuperación de análisis
 * huérfanos, la ingesta incremental periódica y la retención diaria de pliegos y análisis (F8-T07). La carga útil se valida: en la cola solo hay ids, pero una fila
 * de la tabla de trabajos no es de confianza.
 */
import type { JobHelpers, Task, TaskList } from "graphile-worker";
import { z } from "zod";
import { ANALYZE_TASK, INGEST_TASK, RECOVER_TASK, RETENTION_TASK } from "../analysis/analysis-queue.ts";
import { safeErrorFields } from "../app.ts";
import { IngestionAlreadyRunningError } from "../infra/secop/incremental-ingestion.ts";
import type { IngestionRunReport } from "../infra/secop/incremental-ingestion.ts";
import type { RetentionReport } from "../retention/retention-service.ts";

const analyzePayload = z.object({ analysisId: z.uuid() });

/** 🟡 PROVISIONAL: cada cuánto se buscan análisis huérfanos (QS-08 pide resolverlos en ≤ 10 min). */
export const RECOVER_SCHEDULE = "*/5 * * * *";

export class WorkerShutdownError extends Error {
  constructor() {
    super("El trabajador se está apagando: el análisis se reintentará.");
    this.name = "WorkerShutdownError";
  }
}

/** Avisos de la ingesta por fila y por proceso seguido (los de `runIngestion`). */
export interface IngestionErrorHandlers {
  readonly onRowError: (portfolioId: string, error: unknown) => void;
  readonly onFollowError: (portfolioId: string, error: unknown) => void;
}

export interface WorkerDependencies {
  /**
   * Ejecuta el análisis (`AnalysisService.execute`). `signal` se aborta al apagarse el trabajador y debe llegar
   * hasta la llamada al LLM (SEC-118).
   */
  readonly analyze: (analysisId: string, signal?: AbortSignal) => Promise<void>;
  /** Ejecuta la ingesta incremental pasándole los avisos de error (`runIngestion`). */
  readonly ingest: (handlers: IngestionErrorHandlers) => Promise<IngestionRunReport>;
  /** Marca los análisis huérfanos (`AnalysisService.recoverOrphaned`). Sin ella, la tarea no hace nada. */
  readonly recover?: () => Promise<number>;
  /** Aplica la retención (`RetentionService.run`). Sin ella, la tarea no hace nada. */
  readonly retention?: () => Promise<RetentionReport>;
  readonly log: (fields: Record<string, string | number>) => void;
}

/**
 * Espera `work`, pero rechaza si graphile-worker aborta los trabajos al apagarse (SIGTERM de un despliegue: aborta
 * 5 s después de empezar el apagado ordenado). Así el trabajo se marca fallido y se reintenta en otro arranque, en
 * vez de quedar bloqueado 4 horas si el PaaS mata el proceso antes de que el análisis termine.
 */
async function unlessAborted(work: Promise<void>, signal: AbortSignal | undefined): Promise<void> {
  if (!signal) return work;
  if (signal.aborted) {
    work.catch(() => undefined);
    throw new WorkerShutdownError();
  }
  let onAbort: () => void = () => undefined;
  const aborted = new Promise<never>((_resolve, reject) => {
    onAbort = () => {
      reject(new WorkerShutdownError());
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    await Promise.race([work, aborted]);
  } finally {
    // La señal es del grupo de trabajadores y dura todo el proceso: no se dejan oyentes de cada trabajo.
    signal.removeEventListener("abort", onAbort);
  }
}

export function workerTasks(deps: WorkerDependencies): TaskList {
  const analyze: Task = async (payload, helpers) => {
    const parsed = analyzePayload.safeParse(payload);
    // Una carga útil inválida no se reintenta: se registra y se descarta.
    if (!parsed.success) {
      deps.log({ msg: "trabajo de análisis inválido" });
      return;
    }
    // La señal llega al cliente del LLM y corta la llamada; `execute` deja el análisis reintentable (si aún no llamó
    // al LLM) o «interrumpido» (si ya llamó), y es idempotente: el reintento nunca vuelve a llamar (SEC-118).
    const { abortSignal } = helpers as Partial<JobHelpers>;
    await unlessAborted(deps.analyze(parsed.data.analysisId, abortSignal), abortSignal);
  };

  const recover: Task = async () => {
    if (!deps.recover) return;
    const recovered = await deps.recover();
    if (recovered > 0) deps.log({ msg: "análisis huérfanos marcados como interrumpidos", recovered });
  };

  // Como `cli/ingest.ts`: el id público del proceso y solo campos seguros del error, nunca la fila; un error de la
  // base de datos lleva la fila en sus parámetros (SEC-002, SEC-105, SEC-119).
  const handlers: IngestionErrorHandlers = {
    onRowError: (portfolioId, error) => {
      deps.log({ level: "error", msg: "proceso no guardado", portfolioId, ...safeErrorFields(error) });
    },
    onFollowError: (portfolioId, error) => {
      deps.log({
        level: "error",
        msg: "documentos del proceso seguido no consultados",
        portfolioId,
        ...safeErrorFields(error),
      });
    },
  };

  const ingest: Task = async () => {
    try {
      const report = await deps.ingest(handlers);
      deps.log({
        msg: "ingesta completada",
        received: report.received,
        inserted: report.inserted,
        updated: report.updated,
        discarded: report.discarded,
        failed: report.failed,
        followedSynced: report.followedSynced,
        followedFailed: report.followedFailed,
        newDocuments: report.newDocuments,
      });
    } catch (error) {
      // Otra ingesta en curso (p. ej. lanzada a mano): no es un fallo y no se reintenta.
      if (error instanceof IngestionAlreadyRunningError) {
        deps.log({ msg: "ingesta omitida: ya hay una en curso" });
        return;
      }
      throw error;
    }
  };

  // Solo conteos: ningún id, huella ni contenido de los pliegos borrados (SEC-110).
  const retention: Task = async () => {
    if (!deps.retention) return;
    const report = await deps.retention();
    deps.log({
      msg: "retención aplicada",
      expiredProcesses: report.expiredProcesses,
      skippedActiveProcesses: report.skippedActiveProcesses,
      pliegoFiles: report.pliegoFiles,
      expiredAnalyses: report.expiredAnalyses,
      staleAnalyses: report.staleAnalyses,
      storedPdfsRemoved: report.storedPdfsRemoved,
      storedPdfsAbsent: report.storedPdfsAbsent,
      orphanPdfsRemoved: report.orphanPdfsRemoved,
      storedPdfErrors: report.storedPdfErrors,
    });
  };

  return {
    [ANALYZE_TASK]: analyze,
    [RECOVER_TASK]: recover,
    [INGEST_TASK]: ingest,
    [RETENTION_TASK]: retention,
  };
}

/**
 * Crontab del trabajador: la recuperación de análisis huérfanos (si `recover` está activo), la ingesta (si
 * `ingestionSchedule` no es `null`) y la retención (si `retentionSchedule` no es `null` ni falta).
 */
export function workerCrontab(options: {
  readonly ingestionSchedule: string | null;
  readonly recover: boolean;
  readonly retentionSchedule?: string | null;
}): string {
  const lines: string[] = [];
  // ?max=1: si falla, la siguiente ejecución programada (5 min después) lo vuelve a intentar.
  if (options.recover) lines.push(`${RECOVER_SCHEDULE} ${RECOVER_TASK} ?max=1`);
  // ?max=2: si falla (SODA caído), un reintento; la siguiente ejecución programada continúa donde quedó.
  if (options.ingestionSchedule !== null) lines.push(`${options.ingestionSchedule} ${INGEST_TASK} ?max=2`);
  // ?max=2: es idempotente; si falla, un reintento, y lo que quede lo borra la ejecución del día siguiente.
  if (options.retentionSchedule) lines.push(`${options.retentionSchedule} ${RETENTION_TASK} ?max=2`);
  return lines.join("\n");
}
