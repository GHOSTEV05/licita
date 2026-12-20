/**
 * Trabajador de la cola (ADR-0032, F3-T07): `npm run worker -w @licita/api`.
 *
 * Ejecuta los análisis que la API encola con ANALYSIS_EXECUTION=queue y la ingesta incremental según
 * INGESTION_SCHEDULE. Al arrancar aplica las migraciones del esquema de la cola. Con SIGINT o SIGTERM termina los
 * trabajos en curso y libera los demás (graphile-worker); si el proceso muere de golpe, el trabajo bloqueado se
 * libera solo después de 4 horas y se reintenta (🟡 aceptable con un solo trabajador en la demo).
 */
import { run } from "graphile-worker";
import { createServices } from "../composition.ts";
import { ConfigError, loadConfig } from "../config.ts";
import { openDatabase } from "../infra/db/client.ts";
import { jsonLogger } from "../infra/queue/graphile.ts";
import { runIngestion } from "../infra/secop/incremental-ingestion.ts";
import { SodaClient } from "../infra/secop/soda-client.ts";
import { ingestionCrontab, workerTasks } from "../worker/tasks.ts";

let config;
try {
  config = loadConfig(process.env);
} catch (error) {
  console.error(error instanceof ConfigError ? error.message : error);
  process.exit(1);
}

const database = openDatabase(config.database.url, { maxConnections: config.worker.concurrency + 2 });
const { analysisService } = createServices(config, database.db);
const soda = new SodaClient({ baseUrl: config.secop.sodaBaseUrl, appToken: config.secop.appToken });

const runner = await run({
  connectionString: config.database.url,
  concurrency: config.worker.concurrency,
  logger: jsonLogger,
  // 🟡 PROVISIONAL: sondeo cada 2 s además de LISTEN/NOTIFY (que entrega casi al instante).
  pollInterval: 2000,
  taskList: workerTasks({
    analyze: (analysisId) => analysisService.execute(analysisId),
    ingest: () => runIngestion(database.db, soda),
    log: (fields) => {
      console.warn(JSON.stringify(fields));
    },
  }),
  crontab: ingestionCrontab(config.worker.ingestionSchedule),
});

try {
  await runner.promise;
} finally {
  await database.close();
}
