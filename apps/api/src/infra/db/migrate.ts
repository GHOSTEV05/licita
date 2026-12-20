import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { runQueueMigrations } from "../queue/graphile.ts";
import { openDatabase } from "./client.ts";

export const MIGRATIONS_FOLDER = fileURLToPath(new URL("./migrations", import.meta.url));

/** Aplica las migraciones pendientes de Licita y del esquema de la cola (ADR-0032). Es idempotente. */
export async function runMigrations(databaseUrl: string): Promise<void> {
  const handle = openDatabase(databaseUrl, { maxConnections: 1 });
  try {
    await migrate(handle.db, { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await handle.close();
  }
  await runQueueMigrations(databaseUrl);
}
