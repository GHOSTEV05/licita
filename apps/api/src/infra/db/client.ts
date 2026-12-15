import { drizzle } from "drizzle-orm/postgres-js";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

export type Database = PostgresJsDatabase<typeof schema>;

export interface DatabaseHandle {
  readonly db: Database;
  close(): Promise<void>;
}

/** Abre un pool de conexiones a PostgreSQL. Quien lo abre debe cerrarlo con `close()`. */
export function openDatabase(
  url: string,
  options: { readonly maxConnections?: number } = {},
): DatabaseHandle {
  const sql = postgres(url, { max: options.maxConnections ?? 10, onnotice: () => undefined });
  return {
    db: drizzle(sql, { schema }),
    close: () => sql.end({ timeout: 5 }),
  };
}
