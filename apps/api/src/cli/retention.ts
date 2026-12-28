/**
 * Retención de pliegos y análisis (F8-T07; LEG-18, SEC-112): `npm run retention -w @licita/api [-- --dry-run]`.
 *
 * Borra los PDF (archivo y fila), su texto por página y sus análisis PLIEGO_RETENTION_MONTHS después del cierre del
 * proceso, y los análisis desactualizados STALE_ANALYSIS_RETENTION_DAYS después de que cambió el pliego (plazos 🟡
 * de la §3.1 de docs/legal/tratamiento-datos.md). Con `--dry-run` solo cuenta lo que borraría. El trabajador ya la
 * ejecuta cada día (RETENTION_SCHEDULE); esta orden sirve para revisarla o ejecutarla a mano. Es idempotente.
 * También borra los PDF huérfanos del almacén (sin fila, más viejos que RETENTION_ORPHAN_GRACE_HOURS) y aborta sin
 * borrar nada si PDF_STORE_DIR no existe o no se puede escribir (RET-01, RET-04).
 */
import { safeErrorFields } from "../app.ts";
import { ConfigError, loadConfig } from "../config.ts";
import { LocalPdfStore, PdfStoreUnavailableError } from "../documents/pdf-store.ts";
import { openDatabase } from "../infra/db/client.ts";
import { RetentionService } from "../retention/retention-service.ts";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");

try {
  if (args.some((arg) => arg !== "--dry-run")) {
    console.error("Uso: node src/cli/retention.ts [--dry-run]");
    process.exitCode = 2;
  } else {
    const config = loadConfig(process.env);
    const handle = openDatabase(config.database.url, { maxConnections: 2 });
    try {
      const service = new RetentionService({
        db: handle.db,
        store: new LocalPdfStore(config.pdf.storeDir),
        policy: config.retention,
      });
      const { pliegoBefore, staleBefore } = service.cutoffs();
      const report = await service.run({ dryRun });
      // Solo conteos y fechas de corte: ningún dato de los procesos ni de los pliegos (SEC-110).
      console.warn(
        `${dryRun ? "Simulación (no se borró nada)" : "Retención aplicada"}. Procesos cerrados antes de ${pliegoBefore.toISOString()}: ${String(report.expiredProcesses)} (saltados por un análisis en curso: ${String(report.skippedActiveProcesses)}). PDF: ${String(report.pliegoFiles)}. Análisis: ${String(report.expiredAnalyses)}.`,
      );
      console.warn(
        `Análisis desactualizados desde antes de ${staleBefore.toISOString()}: ${String(report.staleAnalyses)}. Archivos del almacén borrados: ${String(report.storedPdfsRemoved)} (ya ausentes: ${String(report.storedPdfsAbsent)}; huérfanos borrados: ${String(report.orphanPdfsRemoved)}).`,
      );
      // Un archivo que no se pudo borrar no detiene la pasada: se reintenta como huérfano en la siguiente (RET-01).
      if (report.storedPdfErrors > 0) {
        console.error(`Archivos del almacén que no se pudieron borrar: ${String(report.storedPdfErrors)}.`);
        process.exitCode = 1;
      }
    } finally {
      await handle.close();
    }
  }
} catch (error) {
  // Nunca el error completo: un error de la base de datos lleva la fila en sus parámetros (SEC-002, SEC-105).
  console.error(
    error instanceof ConfigError || error instanceof PdfStoreUnavailableError
      ? error.message
      : JSON.stringify(safeErrorFields(error)),
  );
  process.exitCode = 1;
}
