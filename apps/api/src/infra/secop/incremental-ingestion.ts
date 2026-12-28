/**
 * Ingesta incremental y detección de documentos nuevos (F4-T06; ADR-0029).
 *
 * Cada ejecución:
 * 1. trae los procesos publicados o actualizados desde la última ejecución **completa**, menos un traslape;
 * 2. vuelve a consultar la lista de documentos de los procesos **seguidos**: los que tienen un pliego cargado
 *    y siguen abiertos. Así aparecen las adendas y el pliego definitivo que se publiquen después;
 * 3. deja constancia en `ingestion_runs`.
 *
 * Licita no descarga los PDF: SECOP los protege con un desafío antibots y la decisión es la carga manual
 * asistida (ADR-0029). La ficha avisa del documento nuevo con su enlace y la persona lo carga.
 *
 * La programación periódica la hace el sistema operativo en la demo (cron o el Programador de tareas) y un
 * trabajo recurrente de la cola de ADR-0032 al desplegar (F3-T07).
 */
import { and, desc, eq, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { FOLLOWED_KINDS } from "../../processes/new-documents.ts";
import { ingestionRuns, pliegoFiles, processDocuments, processes } from "../db/schema.ts";
import { ingestProcesses, syncProcessDocuments } from "./process-ingestion.ts";
import type { SodaClient } from "./soda-client.ts";

const DAY_MS = 86_400_000;
/**
 * 🟡 PROVISIONAL: traslape de 1 día con la ejecución anterior. SODA filtra por fecha de última publicación y
 * el *upsert* es idempotente, así que repetir un día cuesta poco y evita perder filas publicadas durante la
 * ejecución anterior.
 */
export const INGESTION_OVERLAP_MS = DAY_MS;
/** Ventana de la primera ejecución (RF-001, 🟡 60 días). */
export const FIRST_RUN_WINDOW_MS = 60 * DAY_MS;
/** 🟡 PROVISIONAL: procesos seguidos que se vuelven a consultar por ejecución (acota las consultas a SODA). */
export const MAX_FOLLOWED_PER_RUN = 200;
/** 🟡 PROVISIONAL: una ejecución «en curso» más vieja que esto se da por caída y deja de bloquear. */
export const STALE_RUN_MS = 6 * 60 * 60 * 1000;

/** Desde cuándo pedir procesos: el inicio de la última ejecución completa menos el traslape. */
export function incrementalSince(lastCompletedStartedAt: Date | null, now: Date): Date {
  if (lastCompletedStartedAt === null) return new Date(now.getTime() - FIRST_RUN_WINDOW_MS);
  return new Date(lastCompletedStartedAt.getTime() - INGESTION_OVERLAP_MS);
}

export interface IngestionRunReport {
  readonly runId: string;
  readonly since: Date;
  readonly received: number;
  readonly saved: number;
  readonly inserted: number;
  readonly updated: number;
  readonly discarded: number;
  readonly failed: number;
  readonly followedSynced: number;
  /** Procesos seguidos cuya lista de documentos no se pudo consultar. */
  readonly followedFailed: number;
  readonly newDocuments: number;
}

export class IngestionAlreadyRunningError extends Error {
  constructor() {
    super("Ya hay una ingesta en curso.");
    this.name = "IngestionAlreadyRunningError";
  }
}

/** Ejecuta una ingesta incremental completa. Sin `since`, continúa desde la última ejecución completa. */
export async function runIngestion(
  db: Database,
  client: SodaClient,
  options: {
    readonly since?: Date;
    readonly maxRows?: number;
    readonly now?: () => Date;
    readonly onRowError?: (portfolioId: string, error: unknown) => void;
    readonly onFollowError?: (portfolioId: string, error: unknown) => void;
  } = {},
): Promise<IngestionRunReport> {
  const now = options.now ?? (() => new Date());
  const startedAt = now();

  // Una ejecución que quedó «en curso» por una caída no bloquea para siempre.
  await db
    .update(ingestionRuns)
    .set({ status: "fallida", finishedAt: startedAt })
    .where(
      and(
        eq(ingestionRuns.status, "en-curso"),
        lt(ingestionRuns.startedAt, new Date(startedAt.getTime() - STALE_RUN_MS)),
      ),
    );

  const since = options.since ?? incrementalSince(await lastCompletedStart(db), startedAt);
  const run = await db
    .insert(ingestionRuns)
    .values({ startedAt, since, status: "en-curso" })
    .onConflictDoNothing()
    .returning({ id: ingestionRuns.id });
  const runId = run[0]?.id;
  if (runId === undefined) throw new IngestionAlreadyRunningError();

  try {
    const report = await ingestProcesses(db, client, {
      since,
      ...(options.maxRows === undefined ? {} : { maxRows: options.maxRows }),
      ...(options.onRowError === undefined ? {} : { onRowError: options.onRowError }),
    });

    const followed = await followedProcesses(db, startedAt);
    const followedIds = followed.map((p) => p.id);
    // Se comparan los documentos antes y después de consultar (sin depender de relojes): los que aparecen ahora
    // y son adendas o pliego definitivo son los nuevos.
    const known = new Set(await followedDocumentIds(db, followedIds));
    let followedSynced = 0;
    let followedFailed = 0;
    for (const process of followed) {
      try {
        await syncProcessDocuments(db, client, process.portfolioId);
        followedSynced++;
      } catch (error) {
        followedFailed++;
        options.onFollowError?.(process.portfolioId, error);
      }
    }
    const newDocuments = (await followedDocumentIds(db, followedIds)).filter((id) => !known.has(id)).length;

    await db
      .update(ingestionRuns)
      .set({
        status: "completada",
        finishedAt: now(),
        received: report.received,
        saved: report.saved,
        inserted: report.inserted,
        updated: report.updated,
        discarded: report.discarded,
        failed: report.failed,
        followedSynced,
        followedFailed,
        newDocuments,
      })
      .where(eq(ingestionRuns.id, runId));
    return { runId, since, ...report, followedSynced, followedFailed, newDocuments };
  } catch (error) {
    await db
      .update(ingestionRuns)
      .set({ status: "fallida", finishedAt: now() })
      .where(eq(ingestionRuns.id, runId));
    throw error;
  }
}

async function lastCompletedStart(db: Database): Promise<Date | null> {
  const [last] = await db
    .select({ startedAt: ingestionRuns.startedAt })
    .from(ingestionRuns)
    .where(eq(ingestionRuns.status, "completada"))
    .orderBy(desc(ingestionRuns.startedAt))
    .limit(1);
  return last?.startedAt ?? null;
}

/** Procesos con al menos un pliego cargado que siguen abiertos (sin fecha de cierre o con cierre futuro). */
export async function followedProcesses(db: Database, now: Date) {
  return db
    .select({ id: processes.id, portfolioId: processes.portfolioId })
    .from(processes)
    .where(
      and(
        sql`exists (select 1 from ${pliegoFiles} where ${pliegoFiles.processId} = ${processes.id})`,
        or(isNull(processes.closingAt), gte(processes.closingAt, now)),
      ),
    )
    .orderBy(processes.closingAt)
    .limit(MAX_FOLLOWED_PER_RUN);
}

/** Ids de los documentos que pueden cambiar el pliego (adendas, pliego definitivo) de los procesos dados. */
async function followedDocumentIds(db: Database, processIds: readonly string[]): Promise<string[]> {
  if (processIds.length === 0) return [];
  const rows = await db
    .select({ id: processDocuments.id })
    .from(processDocuments)
    .where(
      and(
        inArray(processDocuments.processId, [...processIds]),
        inArray(processDocuments.kind, [...FOLLOWED_KINDS]),
      ),
    );
  return rows.map((r) => r.id);
}
