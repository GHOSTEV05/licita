/**
 * Tareas del trabajador (ADR-0032, F3-T07): el análisis encolado por la API y la ingesta incremental periódica.
 * La carga útil se valida: en la cola solo hay ids, pero una fila de la tabla de trabajos no es de confianza.
 */
import type { Task, TaskList } from "graphile-worker";
import { z } from "zod";
import { ANALYZE_TASK, INGEST_TASK } from "../analysis/analysis-queue.ts";
import { IngestionAlreadyRunningError } from "../infra/secop/incremental-ingestion.ts";
import type { IngestionRunReport } from "../infra/secop/incremental-ingestion.ts";

const analyzePayload = z.object({ analysisId: z.uuid() });

export interface WorkerDependencies {
  readonly analyze: (analysisId: string) => Promise<void>;
  readonly ingest: () => Promise<IngestionRunReport>;
  readonly log: (fields: Record<string, string | number>) => void;
}

export function workerTasks(deps: WorkerDependencies): TaskList {
  const analyze: Task = async (payload) => {
    const parsed = analyzePayload.safeParse(payload);
    // Una carga útil inválida no se reintenta: se registra y se descarta.
    if (!parsed.success) {
      deps.log({ msg: "trabajo de análisis inválido" });
      return;
    }
    await deps.analyze(parsed.data.analysisId);
  };

  const ingest: Task = async () => {
    try {
      const report = await deps.ingest();
      deps.log({
        msg: "ingesta completada",
        saved: report.saved,
        failed: report.failed,
        followedSynced: report.followedSynced,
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

  return { [ANALYZE_TASK]: analyze, [INGEST_TASK]: ingest };
}

/** Línea de crontab de la ingesta, o `null` si está desactivada. */
export function ingestionCrontab(schedule: string | null): string {
  // ?max=2: si falla (SODA caído), un reintento; la siguiente ejecución programada continúa donde quedó.
  return schedule === null ? "" : `${schedule} ${INGEST_TASK} ?max=2`;
}
