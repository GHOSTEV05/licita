/**
 * Ingesta de procesos de TI desde la API pública de datos abiertos de SECOP II (F4-T04, F4-T06):
 *   node src/cli/ingest.ts [--since AAAA-MM-DD] [--max N]
 * Sin `--since` es **incremental**: continúa desde la última ejecución completa, con un día de traslape; la
 * primera vez trae los últimos 60 días (RF-001). Después vuelve a consultar los documentos de los procesos con
 * pliego cargado e informa las adendas nuevas (ADR-0029). Es idempotente: se puede repetir.
 *
 * 🟡 PROVISIONAL: en la demo se programa con el sistema operativo (p. ej. cada 6 horas con cron o con el
 * Programador de tareas de Windows); al desplegar será un trabajo recurrente de la cola (ADR-0032, F3-T07).
 */
import { safeErrorFields } from "../app.ts";
import { ConfigError, loadConfig } from "../config.ts";
import { openDatabase } from "../infra/db/client.ts";
import { IngestionAlreadyRunningError, runIngestion } from "../infra/secop/incremental-ingestion.ts";
import { SodaClient } from "../infra/secop/soda-client.ts";

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

try {
  const config = loadConfig(process.env);
  const sinceArg = argument("since");
  const maxArg = argument("max");
  const since = sinceArg ? new Date(`${sinceArg}T00:00:00-05:00`) : undefined;
  const maxRows = maxArg === undefined ? undefined : Number(maxArg);
  if (
    (since !== undefined && Number.isNaN(since.getTime())) ||
    (maxRows !== undefined && (!Number.isInteger(maxRows) || maxRows < 1))
  ) {
    console.error("Uso: node src/cli/ingest.ts [--since AAAA-MM-DD] [--max N]");
    process.exitCode = 2;
  } else {
    const client = new SodaClient({ baseUrl: config.secop.sodaBaseUrl, appToken: config.secop.appToken });
    const handle = openDatabase(config.database.url, { maxConnections: 2 });
    try {
      const report = await runIngestion(handle.db, client, {
        ...(since === undefined ? {} : { since }),
        ...(maxRows === undefined ? {} : { maxRows }),
        onRowError: (portfolioId, error) => {
          console.error(`No se guardó ${portfolioId}:`, JSON.stringify(safeErrorFields(error)));
        },
        onFollowError: (portfolioId, error) => {
          console.error(
            `No se consultaron los documentos de ${portfolioId}:`,
            JSON.stringify(safeErrorFields(error)),
          );
        },
      });
      console.warn(
        `Desde ${report.since.toISOString()}. Leídas: ${String(report.received)}. Nuevas: ${String(report.inserted)}. Actualizadas: ${String(report.updated)}. Descartadas (fuera de TI o incompletas): ${String(report.discarded)}. Con error: ${String(report.failed)}.`,
      );
      console.warn(
        `Procesos seguidos consultados: ${String(report.followedSynced)} (con error: ${String(report.followedFailed)}). Documentos nuevos (adendas o pliego definitivo): ${String(report.newDocuments)}.`,
      );
    } finally {
      await handle.close();
    }
  }
} catch (error) {
  // Nunca el error completo: un error de la base de datos lleva la fila en sus parámetros (SEC-002, SEC-105).
  if (error instanceof IngestionAlreadyRunningError) {
    console.error(error.message);
    process.exitCode = 3;
  } else {
    console.error(error instanceof ConfigError ? error.message : JSON.stringify(safeErrorFields(error)));
    process.exitCode = 1;
  }
}
