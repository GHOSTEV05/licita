/**
 * Retención de los pliegos cargados y de lo que se deriva de ellos (F8-T07; LEG-18, SEC-112). Aplica los plazos de
 * la §3.1 de `docs/legal/tratamiento-datos.md`:
 *
 * - **Tope por proceso:** `pliegoRetentionMonths` después del cierre del proceso se borran sus PDF (archivo del
 *   almacén y fila de `pliego_files`, con el texto por página) y todos sus análisis (con la extracción y los
 *   fragmentos citados). Quedan el proceso y la lista de documentos de SECOP: metadatos públicos sin el contenido
 *   del pliego (LEG-19).
 * - **Análisis desactualizados:** `staleAnalysisRetentionDays` después de que cambiaron los documentos del proceso
 *   (pliego reemplazado o adenda nueva) se borra el análisis viejo.
 *
 * 🟡 PROVISIONAL (plazos): 12 meses y 30 días son supuestos ⚖ hasta que el abogado los valide (ADR-0019, F7-T06);
 * por eso son configuración (PLIEGO_RETENTION_MONTHS, STALE_ANALYSIS_RETENTION_DAYS) y no constantes.
 *
 * 🟡 PROVISIONAL («cierre del proceso»): la fecha de cierre es `processes.closing_at` (`fecha_de_recepcion_de`,
 * cierre de la recepción de ofertas), la única fecha de cierre que trae SECOP en el esquema actual; la ingesta la
 * actualiza si una adenda corre el cronograma. Si el proceso no la tiene, se cuenta desde la última carga de PDF o
 * el último análisis del proceso (lo más reciente): así nada se queda sin plazo y nunca se borra antes de lo debido.
 * El campo `status` de SECOP no se usa: sus valores no son estables ni dicen cuándo cerró.
 *
 * Borrado: las filas de cada proceso se borran en una transacción, bajo el mismo candado por proceso que la carga
 * del pliego y el candado de inicio de análisis (no se cruza con una carga ni con un análisis que empieza). Un
 * proceso con un análisis en curso se salta y se reintenta en la siguiente ejecución. Los archivos se borran después
 * del commit, bajo el candado por huella y solo si ninguna fila usa ya esa huella (otro proceso pudo cargar el mismo
 * PDF); un archivo que ya no está no es un error. El informe solo tiene conteos: ningún dato del pliego (SEC-110).
 */
import { and, eq, inArray, sql } from "drizzle-orm";
import { isStaleAnalysis } from "../analysis/analysis-service.ts";
import type { PdfStore } from "../documents/pdf-store.ts";
import type { Database } from "../infra/db/client.ts";
import { analyses, pliegoFiles, processes } from "../infra/db/schema.ts";

export interface RetentionPolicy {
  /** Meses después del cierre del proceso que se conservan sus PDF, su texto y sus análisis. */
  readonly pliegoRetentionMonths: number;
  /** Días que se conserva un análisis después de quedar desactualizado. */
  readonly staleAnalysisRetentionDays: number;
}

export interface RetentionReport {
  readonly dryRun: boolean;
  /** Procesos que llegaron al tope (sin contar los saltados). */
  readonly expiredProcesses: number;
  /** Procesos con el tope vencido que se saltaron por tener un análisis en curso. */
  readonly skippedActiveProcesses: number;
  /** Filas de `pliego_files` borradas (o que se borrarían con `dryRun`). */
  readonly pliegoFiles: number;
  /** Análisis borrados por el tope del proceso. */
  readonly expiredAnalyses: number;
  /** Análisis desactualizados borrados por su plazo. */
  readonly staleAnalyses: number;
  /** Archivos del almacén liberados: borrados o que ya no estaban. Con `dryRun`, siempre 0. */
  readonly storedPdfsRemoved: number;
}

export interface RetentionServiceOptions {
  readonly db: Database;
  readonly store: PdfStore;
  readonly policy: RetentionPolicy;
  readonly now?: () => Date;
}

const ACTIVE_STATUSES = new Set(["en-cola", "en-proceso"]);
const DAY_MS = 86_400_000;

/** Resta meses de calendario en UTC; si el día no existe en el mes de destino, usa el último (31-mar → 28/29-feb). */
export function subtractMonths(date: Date, months: number): Date {
  const total = date.getUTCFullYear() * 12 + date.getUTCMonth() - months;
  const year = Math.floor(total / 12);
  const month = total - year * 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const result = new Date(date);
  result.setUTCFullYear(year, month, Math.min(date.getUTCDate(), lastDay));
  return result;
}

export interface ProcessSnapshot {
  readonly closingAt: Date | null;
  readonly files: readonly {
    readonly id: string;
    readonly key: string;
    readonly sha256: string;
    readonly createdAt: Date;
  }[];
  readonly analyses: readonly {
    readonly id: string;
    readonly status: string;
    readonly pdfSha256s: readonly string[];
    readonly createdAt: Date;
  }[];
}

export type ProcessPlan =
  | { readonly kind: "keep" }
  | { readonly kind: "skip-active" }
  | { readonly kind: "expired"; readonly fileIds: readonly string[]; readonly analysisIds: readonly string[] }
  | { readonly kind: "stale"; readonly analysisIds: readonly string[] };

export interface RetentionCutoffs {
  /** Un proceso cerrado antes de esto llegó al tope. */
  readonly pliegoBefore: Date;
  /** Un análisis desactualizado desde antes de esto se borra. */
  readonly staleBefore: Date;
}

const maxTime = (dates: readonly Date[]): number | null =>
  dates.length === 0 ? null : Math.max(...dates.map((d) => d.getTime()));

/** Decide qué borrar de un proceso (función pura: la usa el servicio y la prueban las unitarias). */
export function planProcess(snapshot: ProcessSnapshot, cutoffs: RetentionCutoffs): ProcessPlan {
  if (snapshot.files.length === 0 && snapshot.analyses.length === 0) return { kind: "keep" };

  const lastActivity = maxTime([
    ...snapshot.files.map((f) => f.createdAt),
    ...snapshot.analyses.map((a) => a.createdAt),
  ]);
  const reference = snapshot.closingAt?.getTime() ?? lastActivity;
  if (reference !== null && reference < cutoffs.pliegoBefore.getTime()) {
    if (snapshot.analyses.some((a) => ACTIVE_STATUSES.has(a.status))) return { kind: "skip-active" };
    return {
      kind: "expired",
      fileIds: snapshot.files.map((f) => f.id),
      analysisIds: snapshot.analyses.map((a) => a.id),
    };
  }

  // Desactualizado desde: la carga más antigua de los PDF actuales posterior al análisis (o el propio análisis si
  // no hay ninguna). Si un PDF intermedio se reemplazó, su fila ya no está y la fecha sale más tarde que la real:
  // conserva de más, nunca de menos.
  const stale = snapshot.analyses.filter((a) => {
    if (ACTIVE_STATUSES.has(a.status) || !isStaleAnalysis(a.pdfSha256s, snapshot.files)) return false;
    const created = a.createdAt.getTime();
    const changes = snapshot.files.map((f) => f.createdAt.getTime()).filter((t) => t > created);
    const staleSince = changes.length > 0 ? Math.min(...changes) : created;
    return staleSince < cutoffs.staleBefore.getTime();
  });
  return stale.length > 0 ? { kind: "stale", analysisIds: stale.map((a) => a.id) } : { kind: "keep" };
}

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Reader = Pick<Database, "select">;

export class RetentionService {
  readonly #db: Database;
  readonly #store: PdfStore;
  readonly #policy: RetentionPolicy;
  readonly #now: () => Date;

  constructor(options: RetentionServiceOptions) {
    this.#db = options.db;
    this.#store = options.store;
    this.#policy = options.policy;
    this.#now = options.now ?? (() => new Date());
  }

  cutoffs(): RetentionCutoffs {
    const now = this.#now();
    return {
      pliegoBefore: subtractMonths(now, this.#policy.pliegoRetentionMonths),
      staleBefore: new Date(now.getTime() - this.#policy.staleAnalysisRetentionDays * DAY_MS),
    };
  }

  /** Aplica la retención. Con `dryRun` solo cuenta lo que borraría, sin tocar filas ni archivos. */
  async run(options: { readonly dryRun?: boolean } = {}): Promise<RetentionReport> {
    const dryRun = options.dryRun ?? false;
    const cutoffs = this.cutoffs();
    const counts = {
      expiredProcesses: 0,
      skippedActiveProcesses: 0,
      pliegoFiles: 0,
      expiredAnalyses: 0,
      staleAnalyses: 0,
    };
    const releasedShas = new Set<string>();

    for (const processId of await this.#candidates(cutoffs)) {
      const plan = dryRun
        ? planProcess(await this.#snapshot(this.#db, processId), cutoffs)
        : await this.#db.transaction(async (tx) => this.#apply(tx, processId, cutoffs, releasedShas));
      if (plan.kind === "skip-active") counts.skippedActiveProcesses += 1;
      else if (plan.kind === "expired") {
        counts.expiredProcesses += 1;
        counts.pliegoFiles += plan.fileIds.length;
        counts.expiredAnalyses += plan.analysisIds.length;
      } else if (plan.kind === "stale") counts.staleAnalyses += plan.analysisIds.length;
    }

    // Después del commit: si se borrara el archivo dentro de la transacción y esta se deshiciera, quedaría una fila
    // sin su PDF.
    let storedPdfsRemoved = 0;
    for (const sha256 of releasedShas) {
      if (await this.#releaseStoredPdf(sha256)) storedPdfsRemoved += 1;
    }
    return { dryRun, ...counts, storedPdfsRemoved };
  }

  /**
   * Procesos que pueden tener algo que borrar: los que llegaron al tope y los que tienen un análisis terminado
   * creado antes del plazo de desactualizados con PDF cambiados después (o borrados). `planProcess` decide.
   */
  async #candidates(cutoffs: RetentionCutoffs): Promise<string[]> {
    const pliegoBefore = cutoffs.pliegoBefore.toISOString();
    const staleBefore = cutoffs.staleBefore.toISOString();
    const rows = await this.#db.execute<{ id: string }>(sql`
      select p.id from processes p
      where (exists (select 1 from pliego_files f where f.process_id = p.id)
             or exists (select 1 from analyses a where a.process_id = p.id))
        and coalesce(
              p.closing_at,
              greatest(
                (select max(f.created_at) from pliego_files f where f.process_id = p.id),
                (select max(a.created_at) from analyses a where a.process_id = p.id)
              )
            ) < ${pliegoBefore}::timestamptz
      union
      select a.process_id from analyses a
      where a.status in ('completado', 'fallido')
        and a.created_at < ${staleBefore}::timestamptz
        and (
          exists (select 1 from pliego_files f where f.process_id = a.process_id and f.created_at > a.created_at)
          or cardinality(a.pdf_sha256s)
             <> (select count(*) from pliego_files f where f.process_id = a.process_id)
        )
    `);
    return rows.map((row) => row.id);
  }

  async #snapshot(db: Reader, processId: string): Promise<ProcessSnapshot> {
    const [process] = await db
      .select({ closingAt: processes.closingAt })
      .from(processes)
      .where(eq(processes.id, processId))
      .limit(1);
    const files = await db
      .select({
        id: pliegoFiles.id,
        key: pliegoFiles.documentKey,
        sha256: pliegoFiles.sha256,
        createdAt: pliegoFiles.createdAt,
      })
      .from(pliegoFiles)
      .where(eq(pliegoFiles.processId, processId));
    const rows = await db
      .select({
        id: analyses.id,
        status: analyses.status,
        pdfSha256s: analyses.pdfSha256s,
        createdAt: analyses.createdAt,
      })
      .from(analyses)
      .where(eq(analyses.processId, processId));
    return { closingAt: process?.closingAt ?? null, files, analyses: rows };
  }

  async #apply(
    tx: Tx,
    processId: string,
    cutoffs: RetentionCutoffs,
    releasedShas: Set<string>,
  ): Promise<ProcessPlan> {
    // Mismo orden de candados que la carga (proceso y luego huella) y que el inicio de un análisis.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`licita:pliego:${processId}`}))`);
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('licita:analyses:start'))`);
    // Se vuelve a leer con los candados tomados: la decisión se toma sobre el estado actual.
    const plan = planProcess(await this.#snapshot(tx, processId), cutoffs);
    if (plan.kind === "expired") {
      if (plan.analysisIds.length > 0)
        await tx
          .delete(analyses)
          .where(and(eq(analyses.processId, processId), inArray(analyses.id, [...plan.analysisIds])));
      if (plan.fileIds.length > 0) {
        const deleted = await tx
          .delete(pliegoFiles)
          .where(and(eq(pliegoFiles.processId, processId), inArray(pliegoFiles.id, [...plan.fileIds])))
          .returning({ sha256: pliegoFiles.sha256 });
        for (const row of deleted) releasedShas.add(row.sha256);
      }
    } else if (plan.kind === "stale") {
      await tx
        .delete(analyses)
        .where(and(eq(analyses.processId, processId), inArray(analyses.id, [...plan.analysisIds])));
    }
    return plan;
  }

  /** Borra el archivo si ninguna fila usa ya la huella. Devuelve si se liberó (borrado o ya ausente). */
  async #releaseStoredPdf(sha256: string): Promise<boolean> {
    return this.#db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`licita:pdf:${sha256}`}))`);
      const [stillUsed] = await tx
        .select({ id: pliegoFiles.id })
        .from(pliegoFiles)
        .where(eq(pliegoFiles.sha256, sha256))
        .limit(1);
      if (stillUsed) return false;
      // `remove` tolera un archivo que ya no está (rm con force).
      await this.#store.remove(sha256);
      return true;
    });
  }
}
