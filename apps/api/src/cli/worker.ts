/**
 * Trabajador de la cola (ADR-0032, F3-T07): `npm run worker -w @licita/api`.
 *
 * Ejecuta los análisis que la API encola con ANALYSIS_EXECUTION=queue, busca cada 5 min los análisis huérfanos
 * y lanza la ingesta incremental según INGESTION_SCHEDULE. Al arrancar, graphile-worker aplica las migraciones de
 * su esquema. Con SIGINT o SIGTERM deja de tomar trabajos y, 5 s después, aborta los análisis en curso para que
 * se reintenten en el siguiente arranque (`unlessAborted` en `worker/tasks.ts`). Si el proceso muere de golpe, el
 * análisis se da por perdido a los 45 min (🟡 `DEFAULT_STUCK_AFTER_MS`).
 */
import { run } from "graphile-worker";
import { safeErrorFields } from "../app.ts";
import { createServices } from "../composition.ts";
import { ConfigError, loadConfig } from "../config.ts";
import { openDatabase } from "../infra/db/client.ts";
import { jsonLogger } from "../infra/queue/graphile.ts";
import { runIngestion } from "../infra/secop/incremental-ingestion.ts";
import { SodaClient } from "../infra/secop/soda-client.ts";
import { workerCrontab, workerTasks } from "../worker/tasks.ts";

let config;
try {
  config = loadConfig(process.env);
} catch (error) {
  console.error(error instanceof ConfigError ? error.message : error);
  process.exit(1);
}

const log = (fields: Record<string, string | number>) => {
  console.warn(JSON.stringify(fields));
};

const queueMode = config.analysis.execution === "queue";
// Sin cola, la API ejecuta los análisis en su proceso: recuperar «huérfanos» aquí marcaría los suyos.
if (!queueMode)
  log({ level: "warning", msg: "ANALYSIS_EXECUTION=in-process: el trabajador solo hace la ingesta" });

const database = openDatabase(config.database.url, { maxConnections: config.worker.concurrency + 2 });
const { analysisService } = createServices(config, database.db);
const soda = new SodaClient({ baseUrl: config.secop.sodaBaseUrl, appToken: config.secop.appToken });
const recover = queueMode ? () => analysisService.recoverOrphaned() : undefined;

const runner = await run({
  connectionString: config.database.url,
  concurrency: config.worker.concurrency,
  logger: jsonLogger,
  // 🟡 PROVISIONAL: sondeo cada 2 s además de LISTEN/NOTIFY (que entrega casi al instante).
  pollInterval: 2000,
  taskList: workerTasks({
    analyze: (analysisId) => analysisService.execute(analysisId),
    ingest: (handlers) => runIngestion(database.db, soda, handlers),
    ...(recover ? { recover } : {}),
    log,
  }),
  crontab: workerCrontab({ ingestionSchedule: config.worker.ingestionSchedule, recover: queueMode }),
});

// Una pasada al arrancar (run ya migró el esquema de la cola), sin esperar al primer disparo del crontab.
if (recover) {
  try {
    const recovered = await recover();
    if (recovered > 0) log({ msg: "análisis huérfanos marcados como interrumpidos", recovered });
  } catch (error) {
    log({ level: "error", msg: "recuperación de análisis fallida", ...safeErrorFields(error) });
  }
}

try {
  await runner.promise;
} finally {
  await database.close();
}
