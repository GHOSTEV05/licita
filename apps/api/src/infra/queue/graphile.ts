/**
 * Adaptador de graphile-worker (ADR-0032; 🟡 PROVISIONAL la librería): migraciones de su esquema y un registro
 * que no copia cargas útiles ni datos de los trabajos (solo el mensaje y el alcance; SEC-110).
 */
import { Logger, runMigrations } from "graphile-worker";

export const silentLogger = new Logger(() => () => undefined);

/** Registro en JSON de una línea, sin la carga útil del trabajo (`meta` puede traerla y se descarta). */
export const jsonLogger = new Logger((scope) => (level, message) => {
  const line = JSON.stringify({ level, msg: message, task: scope.taskIdentifier, jobId: scope.jobId });
  if (level === "error" || level === "warning") console.error(line);
  else console.warn(line);
});

/** Crea o actualiza el esquema `graphile_worker`. Es idempotente. */
export async function runQueueMigrations(databaseUrl: string, logger: Logger = silentLogger): Promise<void> {
  await runMigrations({ connectionString: databaseUrl, logger });
}
