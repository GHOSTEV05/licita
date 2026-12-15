/**
 * Comandos de base de datos: `node src/cli/db.ts migrate` y `node src/cli/db.ts seed`.
 * Leen DATABASE_URL de la configuración validada (src/config.ts).
 */
import { ConfigError, loadConfig } from "../config.ts";
import { openDatabase } from "../infra/db/client.ts";
import { runMigrations } from "../infra/db/migrate.ts";
import { seedSampleCompany } from "../infra/db/seed.ts";

const command = process.argv[2];

try {
  const config = loadConfig(process.env);
  if (command === "migrate") {
    await runMigrations(config.database.url);
    console.warn("Migraciones aplicadas.");
  } else if (command === "seed") {
    const handle = openDatabase(config.database.url, { maxConnections: 1 });
    try {
      await seedSampleCompany(handle.db);
    } finally {
      await handle.close();
    }
    console.warn("Empresa de ejemplo cargada.");
  } else {
    console.error("Uso: node src/cli/db.ts <migrate|seed>");
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error instanceof ConfigError ? error.message : error);
  process.exitCode = 1;
}
