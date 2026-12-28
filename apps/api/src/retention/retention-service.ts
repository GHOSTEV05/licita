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
 * - **Archivos huérfanos:** un `<sha256>.pdf` del almacén sin ninguna fila en `pliego_files` y modificado hace más
 *   de `orphanGraceHours` se borra (RET-01: un proceso que murió entre el commit y el borrado del archivo).
 *
 * 🟡 PROVISIONAL (plazos): 12 meses y 30 días son supuestos ⚖ hasta que el abogado los valide (ADR-0019, F7-T06);
 * por eso son configuración (PLIEGO_RETENTION_MONTHS, STALE_ANALYSIS_RETENTION_DAYS) y no constantes. El margen de
 * los huérfanos (RETENTION_ORPHAN_GRACE_HOURS, 24 h) protege una carga en curso además del candado por huella.
 *
 * 🟡 PROVISIONAL («cierre del proceso»): la fecha de cierre es `processes.closing_at` (`fecha_de_recepcion_de`,
 * cierre de la recepción de ofertas), la única fecha de cierre que trae SECOP en el esquema actual; la ingesta la
 * actualiza si una adenda corre el cronograma. Si el proceso no la tiene, se cuenta desde la última carga de PDF o
 * el último análisis del proceso (lo más reciente): así nada se queda sin plazo. El campo `status` de SECOP no se
 * usa: sus valores no son estables ni dicen cuándo cerró.
 *
 * 🟡 PROVISIONAL (tope absoluto, RET-03): la fecha de referencia es
 * `least(coalesce(closing_at, última_actividad), última_actividad + plazo)`. Un cierre «válido» (a lo sumo un plazo
 * después de la última actividad) nunca se borra antes del plazo tras el cierre; un `closing_at` en el futuro lejano
 * (dato erróneo de SECOP) no conserva nada más de 2 × plazo desde la última actividad. Como «referencia + plazo <
 * ahora» equivale a «coalesce(…) < ahora − plazo» o «última_actividad < ahora − 2 × plazo», el SQL y `planProcess`
 * usan los mismos dos cortes calculados aquí (`pliegoBefore`, `activityBefore`).
 *
 * Borrado: las filas de cada proceso se borran en una transacción, bajo el mismo candado por proceso que la inserción
 * de una carga y el candado de inicio de análisis: no se cruzan con esas escrituras. No serializa las lecturas
 * previas: una carga que ya respondió «duplicado» o un análisis que leyó los PDF antes del borrado pueden ver filas
 * que se borran justo después (el análisis entonces termina como «interrumpido», SEC-104). Desde RET-02 a un proceso
 * vencido por su fecha de cierre ya no se le aceptan cargas ni análisis, así que esto solo pasa en el límite del
 * plazo o sin fecha de cierre. Un proceso con un análisis en curso se salta y se reintenta en la siguiente
 * ejecución. Los archivos de cada proceso se borran justo después de su commit (RET-01), bajo el candado por huella
 * y solo si ninguna fila usa ya esa huella (otro proceso pudo cargar el mismo PDF); un archivo que ya no está no es
 * un error. Un error con un archivo se cuenta y no detiene la pasada: lo recoge la conciliación de huérfanos de la
 * siguiente. El informe solo tiene conteos: ningún dato del pliego (SEC-110).
 */
import { and, eq, inArray, sql } from "drizzle-orm";
import { isStaleAnalysis } from "../analysis/analysis-service.ts";
import type { PdfStore, StoredPdf } from "../documents/pdf-store.ts";
import type { Database } from "../infra/db/client.ts";
import { analyses, pliegoFiles, processes } from "../infra/db/schema.ts";
import { subtractMonths } from "./retention-cutoff.ts";

export { subtractMonths } from "./retention-cutoff.ts";

export interface RetentionPolicy {
  /** Meses después del cierre del proceso que se conservan sus PDF, su texto y sus análisis. */
  readonly pliegoRetentionMonths: number;
  /** Días que se conserva un análisis después de quedar desactualizado. */
  readonly staleAnalysisRetentionDays: number;
  /** Horas desde la última modificación antes de borrar un archivo huérfano del almacén (RET-01). */
  readonly orphanGraceHours: number;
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
  /** Archivos del almacén borrados al liberar su huella. Con `dryRun`, siempre 0. */
  readonly storedPdfsRemoved: number;
  /** Huellas liberadas cuyo archivo ya no estaba en el almacén. Con `dryRun`, siempre 0. */
  readonly storedPdfsAbsent: number;
  /** Archivos huérfanos (sin fila y más viejos que el margen) borrados. Con `dryRun`, siempre 0. */
  readonly orphanPdfsRemoved: number;
  /** Archivos que no se pudieron borrar (se reintentan como huérfanos en la siguiente pasada). */
  readonly storedPdfErrors: number;
}

export interface RetentionServiceOptions {
  readonly db: Database;
  readonly store: PdfStore;
  readonly policy: RetentionPolicy;
  readonly now?: () => Date;
}

const ACTIVE_STATUSES = new Set(["en-cola", "en-proceso"]);
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const ORPHAN_BATCH = 500;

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
  /** Un proceso cerrado (o, sin cierre, con su última actividad) antes de esto llegó al tope. */
  readonly pliegoBefore: Date;
  /** Tope absoluto (RET-03): un proceso sin actividad desde antes de esto vence aunque su cierre sea posterior. */
  readonly activityBefore: Date;
  /** Un análisis desactualizado desde antes de esto se borra. */
  readonly staleBefore: Date;
}

const maxTime = (dates: readonly Date[]): number | null =>
  dates.length === 0 ? null : Math.max(...dates.map((d) => d.getTime()));

/** Decide qué borrar de un proceso (función pura: la usa el servicio y la prueban las unitarias). */
export function planProcess(snapshot: ProcessSnapshot, cutoffs: RetentionCutoffs): ProcessPlan {
  const lastActivity = maxTime([
    ...snapshot.files.map((f) => f.createdAt),
    ...snapshot.analyses.map((a) => a.createdAt),
  ]);
  if (lastActivity === null) return { kind: "keep" };

  // Mismo criterio que `#candidates` (ver el comentario de RET-03 arriba).
  const reference = snapshot.closingAt?.getTime() ?? lastActivity;
  if (reference < cutoffs.pliegoBefore.getTime() || lastActivity < cutoffs.activityBefore.getTime()) {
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

interface StoreCounts {
  storedPdfsRemoved: number;
  storedPdfsAbsent: number;
  orphanPdfsRemoved: number;
  storedPdfErrors: number;
}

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
      activityBefore: subtractMonths(now, 2 * this.#policy.pliegoRetentionMonths),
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
    const store: StoreCounts = {
      storedPdfsRemoved: 0,
      storedPdfsAbsent: 0,
      orphanPdfsRemoved: 0,
      storedPdfErrors: 0,
    };

    const candidates = await this.#candidates(cutoffs);
    // RET-04: con el almacén mal montado se borrarían las filas y los archivos quedarían para siempre.
    if (!dryRun && candidates.length > 0) await this.#store.assertWritable();

    for (const processId of candidates) {
      let plan: ProcessPlan;
      if (dryRun) plan = planProcess(await this.#snapshot(this.#db, processId), cutoffs);
      else {
        const released: string[] = [];
        plan = await this.#db.transaction(async (tx) => this.#apply(tx, processId, cutoffs, released));
        // RET-01: justo después del commit de este proceso (si se borrara dentro de la transacción y esta se
        // deshiciera, quedaría una fila sin su PDF; si se dejara para el final, una caída los dejaría huérfanos).
        for (const sha256 of new Set(released)) await this.#releaseStoredPdf(sha256, store);
      }
      if (plan.kind === "skip-active") counts.skippedActiveProcesses += 1;
      else if (plan.kind === "expired") {
        counts.expiredProcesses += 1;
        counts.pliegoFiles += plan.fileIds.length;
        counts.expiredAnalyses += plan.analysisIds.length;
      } else if (plan.kind === "stale") counts.staleAnalyses += plan.analysisIds.length;
    }

    if (!dryRun) await this.#removeOrphans(store);
    return { dryRun, ...counts, ...store };
  }

  /**
   * Procesos que pueden tener algo que borrar: los que llegaron al tope y los que tienen un análisis terminado
   * creado antes del plazo de desactualizados con PDF cambiados después (o borrados). `planProcess` decide.
   */
  async #candidates(cutoffs: RetentionCutoffs): Promise<string[]> {
    const pliegoBefore = cutoffs.pliegoBefore.toISOString();
    const activityBefore = cutoffs.activityBefore.toISOString();
    const staleBefore = cutoffs.staleBefore.toISOString();
    const rows = await this.#db.execute<{ id: string }>(sql`
      select p.id from processes p
      cross join lateral (
        select greatest(
          (select max(f.created_at) from pliego_files f where f.process_id = p.id),
          (select max(a.created_at) from analyses a where a.process_id = p.id)
        ) as last_activity
      ) l
      where l.last_activity is not null
        and (coalesce(p.closing_at, l.last_activity) < ${pliegoBefore}::timestamptz
             or l.last_activity < ${activityBefore}::timestamptz)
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
    released: string[],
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
        for (const row of deleted) released.push(row.sha256);
      }
    } else if (plan.kind === "stale") {
      await tx
        .delete(analyses)
        .where(and(eq(analyses.processId, processId), inArray(analyses.id, [...plan.analysisIds])));
    }
    return plan;
  }

  /**
   * Borra el archivo bajo el candado de su huella si ninguna fila la usa ya. Devuelve si se borró (`true`), si ya no
   * estaba (`false`) o si la huella sigue en uso (`null`).
   */
  async #removeIfUnused(sha256: string): Promise<boolean | null> {
    return this.#db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`licita:pdf:${sha256}`}))`);
      const [stillUsed] = await tx
        .select({ id: pliegoFiles.id })
        .from(pliegoFiles)
        .where(eq(pliegoFiles.sha256, sha256))
        .limit(1);
      if (stillUsed) return null;
      return this.#store.remove(sha256);
    });
  }

  async #releaseStoredPdf(sha256: string, counts: StoreCounts): Promise<void> {
    try {
      const removed = await this.#removeIfUnused(sha256);
      if (removed === true) counts.storedPdfsRemoved += 1;
      else if (removed === false) counts.storedPdfsAbsent += 1;
    } catch {
      // Solo se cuenta (sin la huella ni el error: SEC-110); la conciliación de huérfanos lo reintenta.
      counts.storedPdfErrors += 1;
    }
  }

  /**
   * RET-01: borra los `<sha256>.pdf` sin fila en `pliego_files` modificados antes del margen. El candado por huella
   * (el mismo que toma la carga antes de guardar el archivo y registrar la fila) evita borrar el de una carga en
   * curso; el margen cubre además cualquier escritura fuera de ese candado.
   */
  async #removeOrphans(counts: StoreCounts): Promise<void> {
    const before = this.#now().getTime() - this.#policy.orphanGraceHours * HOUR_MS;
    let stored: StoredPdf[];
    try {
      stored = await this.#store.list();
    } catch {
      counts.storedPdfErrors += 1;
      return;
    }
    const old = stored.filter((file) => file.modifiedAt.getTime() < before).map((file) => file.sha256);
    for (let i = 0; i < old.length; i += ORPHAN_BATCH) {
      const batch = old.slice(i, i + ORPHAN_BATCH);
      // Filtro previo sin candado (la mayoría de los archivos tiene fila); `#removeIfUnused` lo confirma con él.
      const used = await this.#db
        .selectDistinct({ sha256: pliegoFiles.sha256 })
        .from(pliegoFiles)
        .where(inArray(pliegoFiles.sha256, batch));
      const inUse = new Set(used.map((row) => row.sha256));
      for (const sha256 of batch) {
        if (inUse.has(sha256)) continue;
        try {
          if ((await this.#removeIfUnused(sha256)) === true) counts.orphanPdfsRemoved += 1;
        } catch {
          counts.storedPdfErrors += 1;
        }
      }
    }
  }
}
