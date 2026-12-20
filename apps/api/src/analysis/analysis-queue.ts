/**
 * Cola del análisis en PostgreSQL (ADR-0032, F3-T07).
 *
 * El trabajo se encola **en la misma transacción** que crea el análisis: si la transacción se deshace, no queda
 * un trabajo huérfano, y si se confirma, el trabajo existe aunque la API se reinicie enseguida. La cola es la de
 * graphile-worker (🟡 PROVISIONAL, MIT, sin costo; se eligió frente a pg-boss porque `add_job` es una función SQL
 * que se puede llamar dentro de la transacción de Drizzle). El resto del código solo conoce este puerto.
 */
import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

export const ANALYZE_TASK = "analizar-pliego";
export const INGEST_TASK = "ingesta-incremental";
/** 🟡 PROVISIONAL: intentos de un análisis. Solo se repite si el trabajador se cae a mitad de camino. */
export const ANALYZE_MAX_ATTEMPTS = 3;

/** Lo mínimo de una transacción de Drizzle que necesita la cola. */
export interface SqlExecutor {
  execute(query: SQL): PromiseLike<unknown>;
}

export interface AnalysisQueue {
  /** Encola el análisis dentro de la transacción `tx` que lo crea. */
  enqueue(tx: SqlExecutor, analysisId: string): Promise<void>;
}

export class PostgresAnalysisQueue implements AnalysisQueue {
  async enqueue(tx: SqlExecutor, analysisId: string): Promise<void> {
    // job_key evita dos trabajos del mismo análisis; la carga útil es solo el id (nada del pliego; SEC-110).
    await tx.execute(
      sql`select graphile_worker.add_job(
        ${ANALYZE_TASK},
        json_build_object('analysisId', ${analysisId}::text),
        max_attempts => ${ANALYZE_MAX_ATTEMPTS},
        job_key => ${`analisis:${analysisId}`}
      )`,
    );
  }
}
