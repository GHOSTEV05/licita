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
import type { Database } from "../infra/db/client.ts";

export const ANALYZE_TASK = "analizar-pliego";
export const INGEST_TASK = "ingesta-incremental";
export const RECOVER_TASK = "recuperar-analisis";
/** Retención de pliegos y análisis (F8-T07); la tarea vive en `worker/tasks.ts`. */
export const RETENTION_TASK = "retencion-pliegos";
/** 🟡 PROVISIONAL: intentos de un análisis. Solo se repite si el trabajador se cae o se apaga a mitad de camino. */
export const ANALYZE_MAX_ATTEMPTS = 3;
const JOB_KEY_PREFIX = "analisis:";

/** Lo mínimo de una transacción de Drizzle que necesita la cola. */
export interface SqlExecutor {
  execute(query: SQL): PromiseLike<unknown>;
}

export interface AnalysisQueue {
  /** Encola el análisis dentro de la transacción `tx` que lo crea. */
  enqueue(tx: SqlExecutor, analysisId: string): Promise<void>;
  /**
   * De los análisis dados, los que tienen un trabajo vivo en la cola: pendiente, en ejecución o con reintentos
   * por delante. Un análisis activo sin trabajo vivo quedó huérfano y nadie lo va a terminar.
   */
  liveJobs(analysisIds: readonly string[]): Promise<ReadonlySet<string>>;
  /** Borra los trabajos de análisis que agotaron sus intentos (limpieza de ADR-0032). Devuelve cuántos. */
  pruneFailed(): Promise<number>;
}

export class PostgresAnalysisQueue implements AnalysisQueue {
  readonly #db: Database | undefined;

  /** `db` solo hace falta para `liveJobs` y `pruneFailed` (el trabajador); la API solo encola. */
  constructor(db?: Database) {
    this.#db = db;
  }

  async enqueue(tx: SqlExecutor, analysisId: string): Promise<void> {
    // job_key evita dos trabajos del mismo análisis; la carga útil es solo el id (nada del pliego; SEC-110).
    await tx.execute(
      sql`select graphile_worker.add_job(
        ${ANALYZE_TASK},
        json_build_object('analysisId', ${analysisId}::text),
        max_attempts => ${ANALYZE_MAX_ATTEMPTS},
        job_key => ${JOB_KEY_PREFIX + analysisId}
      )`,
    );
  }

  async liveJobs(analysisIds: readonly string[]): Promise<ReadonlySet<string>> {
    if (analysisIds.length === 0) return new Set();
    const keys = analysisIds.map((id) => JOB_KEY_PREFIX + id);
    const rows = await this.#database().execute<{ key: string }>(
      sql`select key from graphile_worker.jobs
          where key = any(${sql.param(keys)}::text[])
            and (attempts < max_attempts or locked_at is not null)`,
    );
    return new Set(rows.map((row) => row.key.slice(JOB_KEY_PREFIX.length)));
  }

  async pruneFailed(): Promise<number> {
    // remove_job no borra un trabajo bloqueado por un trabajador vivo.
    const rows = await this.#database().execute<{ id: string | null }>(
      sql`select (graphile_worker.remove_job(key)).id::text as id from graphile_worker.jobs
          where task_identifier = ${ANALYZE_TASK}
            and key like ${JOB_KEY_PREFIX + "%"}
            and attempts >= max_attempts
            and locked_at is null`,
    );
    return rows.filter((row) => row.id !== null).length;
  }

  #database(): Database {
    if (!this.#db) throw new Error("PostgresAnalysisQueue sin base de datos: pásela al construirla.");
    return this.#db;
  }
}
