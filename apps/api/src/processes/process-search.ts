/**
 * Búsqueda y ficha de procesos (F4-T07; SRS RF-008 a RF-013).
 *
 * - Texto libre sin distinguir mayúsculas ni tildes (índice `licita_unaccent`, migración 0003).
 * - Filtros combinables: UNSPSC por prefijo (segmento, familia o clase), presupuesto, departamento, ciudad,
 *   modalidad, régimen y rangos de publicación y de cierre (RF-009).
 * - 20 por página, por cierre ascendente y con desempate estable (RF-010).
 * Los parámetros se validan con Zod; los valores van siempre como parámetros de SQL (AM-10).
 */
import { newDocumentsAfterUpload } from "./new-documents.ts";
import { and, asc, desc, eq, gte, ilike, isNotNull, lte, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../infra/db/client.ts";
import { analyses, pliegoFiles, processDocuments, processes } from "../infra/db/schema.ts";

export const PAGE_SIZE = 20;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value === "" ? undefined : value));
/** Fecha de calendario real (rechaza 2026-13-45; antes daba 500 al convertirla; SEC-107). */
const optionalDate = z.iso.date({ error: "Use una fecha válida (AAAA-MM-DD)." }).optional();
const optionalAmount = z.coerce.number().min(0).max(1e15).optional();

export const searchQuerySchema = z
  .object({
    q: optionalText(200),
    unspsc: z
      .string()
      .regex(/^\d{2}(?:\d{2}){0,3}$/, {
        error: "UNSPSC: segmento, familia, clase o producto (2, 4, 6 u 8 dígitos).",
      })
      .optional(),
    minBudget: optionalAmount,
    maxBudget: optionalAmount,
    department: optionalText(80),
    city: optionalText(80),
    modality: optionalText(120),
    regime: z.enum(["general", "especial"]).optional(),
    analyzable: z.enum(["true", "false"]).optional(),
    /** Solo procesos con cierre desde hoy. */
    open: z.enum(["true", "false"]).optional(),
    publishedFrom: optionalDate,
    publishedTo: optionalDate,
    closingFrom: optionalDate,
    closingTo: optionalDate,
    page: z.coerce.number().int().min(1).max(500).default(1),
  })
  .strict()
  .superRefine((query, ctx) => {
    const ranges: [keyof typeof query, keyof typeof query, string][] = [
      ["minBudget", "maxBudget", "El presupuesto mínimo no puede ser mayor que el máximo."],
      ["publishedFrom", "publishedTo", "La fecha inicial de publicación no puede ser posterior a la final."],
      ["closingFrom", "closingTo", "La fecha inicial de cierre no puede ser posterior a la final."],
    ];
    for (const [from, to, message] of ranges) {
      const a = query[from];
      const b = query[to];
      if (a !== undefined && b !== undefined && a > b) ctx.addIssue({ code: "custom", path: [to], message });
    }
  });

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export interface ProcessSummary {
  readonly portfolioId: string;
  readonly title: string;
  readonly entityName: string;
  readonly modality: string;
  readonly basePriceCop: number | null;
  readonly closingAt: string | null;
  readonly isSpecialRegime: boolean;
  readonly isAnalyzable: boolean;
  /** RF-006: el objeto no tiene palabras clave de TI aunque el UNSPSC sí sea del sector. */
  readonly possiblyOutOfSector: boolean;
  readonly department: string | null;
  readonly city: string | null;
  /** Estado del último análisis (RF-010): sin-analizar, en-cola, en-proceso, completado o fallido. */
  readonly analysisStatus: string;
}

export interface SearchPage {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly items: readonly ProcessSummary[];
}

/** Escapa los comodines de LIKE en un texto del usuario. */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);
/** Inicio del día en hora de Colombia. */
const dayStart = (date: string) => new Date(`${date}T00:00:00-05:00`);
const dayEnd = (date: string) => new Date(`${date}T23:59:59.999-05:00`);

const searchDocument = sql`to_tsvector('spanish', licita_unaccent(coalesce(${processes.title}, '') || ' ' || coalesce(${processes.description}, '')))`;

export function conditionsFor(query: SearchQuery, now = new Date()): SQL[] {
  const conditions: (SQL | undefined)[] = [
    query.q === undefined
      ? undefined
      : sql`${searchDocument} @@ plainto_tsquery('spanish', licita_unaccent(${query.q}))`,
    query.unspsc === undefined
      ? undefined
      : sql`(${processes.unspscMain} like ${`${query.unspsc}%`} or exists (select 1 from unnest(${processes.unspscAdditional}) as code where code like ${`${query.unspsc}%`}))`,
    query.minBudget === undefined ? undefined : gte(processes.basePriceCop, String(query.minBudget)),
    query.maxBudget === undefined ? undefined : lte(processes.basePriceCop, String(query.maxBudget)),
    query.department === undefined ? undefined : ilike(processes.department, escapeLike(query.department)),
    query.city === undefined ? undefined : ilike(processes.city, escapeLike(query.city)),
    query.modality === undefined ? undefined : eq(processes.modality, query.modality),
    query.regime === undefined ? undefined : eq(processes.isSpecialRegime, query.regime === "especial"),
    query.analyzable === undefined ? undefined : eq(processes.isAnalyzable, query.analyzable === "true"),
    query.open === "true" ? gte(processes.closingAt, now) : undefined,
    query.publishedFrom === undefined ? undefined : gte(processes.publishedAt, dayStart(query.publishedFrom)),
    query.publishedTo === undefined ? undefined : lte(processes.publishedAt, dayEnd(query.publishedTo)),
    query.closingFrom === undefined ? undefined : gte(processes.closingAt, dayStart(query.closingFrom)),
    query.closingTo === undefined ? undefined : lte(processes.closingAt, dayEnd(query.closingTo)),
  ];
  return [eq(processes.isItSector, true), ...conditions.filter((c) => c !== undefined)];
}

/**
 * Estado del último análisis de cada proceso. Las columnas van calificadas a mano: dentro de una subconsulta
 * Drizzle las escribe sin tabla y «id» se resolvería contra «analyses».
 */
const latestAnalysisStatus = sql<
  string | null
>`(select a.status from analyses a where a.process_id = "processes"."id" order by a.created_at desc limit 1)`;

export async function searchProcesses(
  db: Database,
  query: SearchQuery,
  now = new Date(),
): Promise<SearchPage> {
  const where = and(...conditionsFor(query, now));
  const [counted] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(processes)
    .where(where);
  const rows = await db
    .select({
      portfolioId: processes.portfolioId,
      title: processes.title,
      entityName: processes.entityName,
      modality: processes.modality,
      basePriceCop: processes.basePriceCop,
      closingAt: processes.closingAt,
      isSpecialRegime: processes.isSpecialRegime,
      isAnalyzable: processes.isAnalyzable,
      possiblyOutOfSector: processes.possiblyOutOfSector,
      department: processes.department,
      city: processes.city,
      analysisStatus: latestAnalysisStatus,
    })
    .from(processes)
    .where(where)
    .orderBy(sql`${processes.closingAt} asc nulls last`, asc(processes.portfolioId))
    .limit(PAGE_SIZE)
    .offset((query.page - 1) * PAGE_SIZE);

  return {
    page: query.page,
    pageSize: PAGE_SIZE,
    total: counted?.n ?? 0,
    items: rows.map((row) => ({
      ...row,
      basePriceCop: row.basePriceCop === null ? null : Number(row.basePriceCop),
      closingAt: row.closingAt?.toISOString() ?? null,
      analysisStatus: row.analysisStatus ?? "sin-analizar",
    })),
  };
}

/** Ficha del proceso (RF-012, RF-013): datos, documentos sin duplicados por (nombre, tamaño) y pliegos cargados. */
export async function getProcessDetail(db: Database, portfolioId: string) {
  const [process] = await db.select().from(processes).where(eq(processes.portfolioId, portfolioId)).limit(1);
  if (!process) return null;

  const documents = await db
    .select()
    .from(processDocuments)
    .where(eq(processDocuments.processId, process.id))
    .orderBy(desc(processDocuments.uploadedAt), asc(processDocuments.fileName));
  const seen = new Set<string>();
  const uniqueDocuments = documents.filter((document) => {
    const key = `${document.fileName.toLowerCase()}|${String(document.sizeBytes ?? "")}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const files = await db
    .select({
      id: pliegoFiles.id,
      documentKey: pliegoFiles.documentKey,
      sha256: pliegoFiles.sha256,
      pageCount: pliegoFiles.pageCount,
      needsOcr: pliegoFiles.needsOcr,
      processDocumentId: pliegoFiles.processDocumentId,
      createdAt: pliegoFiles.createdAt,
    })
    .from(pliegoFiles)
    .where(eq(pliegoFiles.processId, process.id))
    .orderBy(asc(pliegoFiles.documentKey));
  const [analysis] = await db
    .select({ id: analyses.id, status: analyses.status, completedAt: analyses.completedAt })
    .from(analyses)
    .where(and(eq(analyses.processId, process.id), isNotNull(analyses.status)))
    .orderBy(desc(analyses.createdAt))
    .limit(1);

  return {
    portfolioId: process.portfolioId,
    secopProcessId: process.secopProcessId,
    reference: process.reference,
    title: process.title,
    description: process.description,
    entityName: process.entityName,
    department: process.department,
    city: process.city,
    modality: process.modality,
    isSpecialRegime: process.isSpecialRegime,
    isAnalyzable: process.isAnalyzable,
    possiblyOutOfSector: process.possiblyOutOfSector,
    unspscMain: process.unspscMain,
    unspscAdditional: process.unspscAdditional ?? [],
    basePriceCop: process.basePriceCop === null ? null : Number(process.basePriceCop),
    status: process.status,
    publishedAt: process.publishedAt?.toISOString() ?? null,
    closingAt: process.closingAt?.toISOString() ?? null,
    secopUrl: process.secopUrl,
    documentsSyncedAt: process.documentsSyncedAt?.toISOString() ?? null,
    documents: uniqueDocuments.map((document) => ({
      id: document.id,
      fileName: document.fileName,
      kind: document.kind,
      sizeBytes: document.sizeBytes,
      uploadedAt: document.uploadedAt?.toISOString() ?? null,
      downloadUrl: document.downloadUrl,
    })),
    pliegos: files.map((file) => ({
      id: file.id,
      documentKey: file.documentKey,
      sha256: file.sha256,
      pageCount: file.pageCount,
      needsOcr: file.needsOcr,
      processDocumentId: file.processDocumentId,
    })),
    // Adendas o pliego definitivo que aparecieron en SECOP después de la primera carga (F4-T06, ADR-0029).
    newDocuments: newDocumentsAfterUpload(uniqueDocuments, files).map((document) => ({
      id: document.id,
      fileName: document.fileName,
      kind: document.kind,
      uploadedAt: document.uploadedAt?.toISOString() ?? null,
      downloadUrl: document.downloadUrl,
    })),
    latestAnalysis: analysis
      ? { id: analysis.id, status: analysis.status, completedAt: analysis.completedAt?.toISOString() ?? null }
      : null,
  };
}

export type ProcessDetail = NonNullable<Awaited<ReturnType<typeof getProcessDetail>>>;
