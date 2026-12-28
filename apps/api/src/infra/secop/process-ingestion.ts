/**
 * Ingesta de procesos de SECOP II (F4-T04): consulta SODA, normaliza (docs/datos/ocds-mapeo.md), filtra el
 * sector TI y guarda con *upsert* idempotente por `portfolio_id`.
 *
 * - Una fila vieja nunca pisa una más reciente: el *upsert* solo actualiza si `last_published_at` de la fila que
 *   llega es igual o posterior a la guardada.
 * - Los documentos se sincronizan **bajo demanda** (al abrir un proceso, F4-T05/F6-T04) para no hacer miles de
 *   consultas a SODA en cada ingesta.
 */
import { normalizeSecopDocument, normalizeSecopProcess } from "@licita/domain";
import type { NormalizedProcess } from "@licita/domain";
import { eq, sql } from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { processDocuments, processes } from "../db/schema.ts";
import { documentsOfProcess, itProcessesSince } from "./secop-datasets.ts";
import type { SodaClient } from "./soda-client.ts";

/** Resumen de la ingesta (RF-007): leídos, nuevos, actualizados, descartados y errores. */
export interface IngestionReport {
  /** Filas recibidas (leídas) de SODA. */
  readonly received: number;
  /** Procesos de TI guardados: nuevos más actualizados. */
  readonly saved: number;
  /** Procesos que no estaban guardados. */
  readonly inserted: number;
  /** Procesos que ya estaban y se actualizaron. */
  readonly updated: number;
  /** Filas descartadas: incompletas o fuera del sector TI. */
  readonly discarded: number;
  /** Filas que fallaron al guardarse; no detienen la ingesta (SEC-105). */
  readonly failed: number;
}

/** Columnas que se actualizan en un upsert (todas menos la clave `portfolio_id`). */
function processFields(p: NormalizedProcess, raw: Readonly<Record<string, unknown>>) {
  return {
    secopProcessId: p.secopProcessId,
    reference: p.reference,
    entityName: p.entityName,
    entityNit: p.entityNit,
    department: p.department,
    city: p.city,
    title: p.title,
    description: p.description,
    modality: p.modality,
    isSpecialRegime: p.isSpecialRegime,
    isAnalyzable: p.isAnalyzable,
    unspscMain: p.unspscMain,
    unspscAdditional: [...p.unspscAdditional],
    isItSector: p.isItSector,
    possiblyOutOfSector: p.possiblyOutOfSector,
    basePriceCop: p.basePriceCop === null ? null : String(p.basePriceCop),
    phase: p.phase,
    status: p.status,
    openingStatus: p.openingStatus,
    publishedAt: p.publishedAt,
    lastPublishedAt: p.lastPublishedAt,
    closingAt: p.closingAt,
    secopUrl: p.secopUrl,
    raw,
  };
}

/** Resultado de un *upsert*: fila nueva, fila actualizada o fila ignorada por ser más vieja que la guardada. */
export type UpsertOutcome = "inserted" | "updated" | "stale";

/** Guarda o actualiza un proceso normalizado. */
export async function upsertProcess(
  db: Database,
  process: NormalizedProcess,
  raw: Readonly<Record<string, unknown>>,
): Promise<UpsertOutcome> {
  const updatable = processFields(process, raw);
  const values = { portfolioId: process.portfolioId, ...updatable };
  const rows = await db
    .insert(processes)
    .values(values)
    .onConflictDoUpdate({
      target: processes.portfolioId,
      set: { ...updatable, updatedAt: new Date() },
      setWhere: sql`${processes.lastPublishedAt} is null or excluded.last_published_at is null or excluded.last_published_at >= ${processes.lastPublishedAt}`,
    })
    // `xmax = 0` solo en la versión de fila recién insertada: distingue nuevo de actualizado (RF-007).
    .returning({ inserted: sql<boolean>`(xmax = 0)` });
  const [row] = rows;
  if (!row) return "stale";
  return row.inserted ? "inserted" : "updated";
}

/** Ingesta los procesos de TI publicados o actualizados desde `since`. */
export async function ingestProcesses(
  db: Database,
  client: SodaClient,
  options: {
    readonly since: Date;
    readonly maxRows?: number;
    /** Aviso por fila fallida (el llamador registra solo campos seguros, nunca la fila). */
    readonly onRowError?: (portfolioId: string, error: unknown) => void;
  },
): Promise<IngestionReport> {
  let received = 0;
  let inserted = 0;
  let updated = 0;
  let discarded = 0;
  let failed = 0;
  for await (const row of itProcessesSince(client, options.since, options.maxRows)) {
    received++;
    const process = normalizeSecopProcess(row);
    if (!process?.isItSector) {
      discarded++;
      continue;
    }
    // Una fila que la base rechaza no debe bloquear la ingesta de todas las siguientes (SEC-105).
    try {
      const outcome = await upsertProcess(db, process, row);
      if (outcome === "inserted") inserted++;
      else if (outcome === "updated") updated++;
    } catch (error) {
      failed++;
      options.onRowError?.(process.portfolioId, error);
    }
  }
  return { received, saved: inserted + updated, inserted, updated, discarded, failed };
}

/** Sincroniza la lista de documentos de un proceso desde SODA. Devuelve cuántos documentos quedaron guardados. */
export async function syncProcessDocuments(
  db: Database,
  client: SodaClient,
  portfolioId: string,
): Promise<number> {
  const [process] = await db
    .select({ id: processes.id, publishedAt: processes.publishedAt })
    .from(processes)
    .where(eq(processes.portfolioId, portfolioId))
    .limit(1);
  if (!process) return 0;

  // Se marca el intento antes de consultar: si SODA falla, no se reintenta en cada visita (caché negativa).
  await db.update(processes).set({ documentsSyncedAt: new Date() }).where(eq(processes.id, process.id));
  const year = (process.publishedAt ?? new Date()).getFullYear();
  let count = 0;
  for (const row of await documentsOfProcess(client, portfolioId, year)) {
    const document = normalizeSecopDocument(row);
    if (document?.portfolioId !== portfolioId) continue;
    const updatable = {
      fileName: document.fileName,
      extension: document.extension,
      sizeBytes: document.sizeBytes,
      kind: document.kind,
      uploadedAt: document.uploadedAt,
      downloadUrl: document.downloadUrl,
    };
    const values = { processId: process.id, secopDocumentId: document.secopDocumentId, ...updatable };
    await db
      .insert(processDocuments)
      .values(values)
      .onConflictDoUpdate({
        target: processDocuments.secopDocumentId,
        set: { ...updatable, updatedAt: new Date() },
      });
    count++;
  }
  return count;
}
