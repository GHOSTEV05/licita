/**
 * Ingesta de procesos de TI desde la API pública de datos abiertos de SECOP II (F4-T04):
 *   node src/cli/ingest.ts [--since AAAA-MM-DD] [--max N]
 * Por defecto trae lo publicado o actualizado en los últimos 60 días (RF-001). Es idempotente: se puede repetir.
 */
import { safeErrorFields } from "../app.ts";
import { ConfigError, loadConfig } from "../config.ts";
import { openDatabase } from "../infra/db/client.ts";
import { ingestProcesses } from "../infra/secop/process-ingestion.ts";
import { SodaClient } from "../infra/secop/soda-client.ts";

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

try {
  const config = loadConfig(process.env);
  const sinceArg = argument("since");
  const maxArg = argument("max");
  const since = sinceArg ? new Date(`${sinceArg}T00:00:00-05:00`) : new Date(Date.now() - 60 * 86_400_000);
  const maxRows = maxArg === undefined ? undefined : Number(maxArg);
  if (
    Number.isNaN(since.getTime()) ||
    (maxRows !== undefined && (!Number.isInteger(maxRows) || maxRows < 1))
  ) {
    console.error("Uso: node src/cli/ingest.ts [--since AAAA-MM-DD] [--max N]");
    process.exitCode = 2;
  } else {
    const client = new SodaClient({ baseUrl: config.secop.sodaBaseUrl, appToken: config.secop.appToken });
    const handle = openDatabase(config.database.url, { maxConnections: 2 });
    try {
      const report = await ingestProcesses(handle.db, client, {
        since,
        ...(maxRows === undefined ? {} : { maxRows }),
        onRowError: (portfolioId, error) => {
          console.error(`No se guardó ${portfolioId}:`, JSON.stringify(safeErrorFields(error)));
        },
      });
      console.warn(
        `Recibidas: ${String(report.received)}. Guardadas: ${String(report.saved)}. Descartadas (fuera de TI o incompletas): ${String(report.discarded)}. Con error: ${String(report.failed)}.`,
      );
    } finally {
      await handle.close();
    }
  }
} catch (error) {
  // Nunca el error completo: un error de la base de datos lleva la fila en sus parámetros (SEC-002, SEC-105).
  console.error(error instanceof ConfigError ? error.message : JSON.stringify(safeErrorFields(error)));
  process.exitCode = 1;
}
