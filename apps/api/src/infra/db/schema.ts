/**
 * Esquema de base de datos del MVP (F3-T04). Fuente de los campos: docs/datos/fuentes-secop.md §3.
 * El mapeo completo SECOP → dominio es F4-T02; el esquema del perfil y del análisis se afina en F5-T02.
 * Nombres de tablas y columnas en inglés (CLAUDE.md §5).
 */

import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

/** Proceso de contratación de SECOP II (un registro de p6dx-8zbt por portafolio). */
export const processes = pgTable(
  "processes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** `id_del_portafolio` (CO1.BDOS.n): clave para unir con los documentos. */
    portfolioId: text("portfolio_id").notNull(),
    /** `id_del_proceso` (CO1.REQ.n). */
    secopProcessId: text("secop_process_id").notNull(),
    reference: text("reference"),
    entityName: text("entity_name").notNull(),
    entityNit: text("entity_nit"),
    department: text("department"),
    city: text("city"),
    title: text("title").notNull(),
    description: text("description"),
    /** Valor original de `modalidad_de_contratacion`. */
    modality: text("modality").notNull(),
    /** Régimen especial (ADR-0016): se marca, no se excluye. */
    isSpecialRegime: boolean("is_special_regime").notNull(),
    /** Si la modalidad se analiza en el MVP (ADR-0012). */
    isAnalyzable: boolean("is_analyzable").notNull(),
    unspscMain: text("unspsc_main"),
    unspscAdditional: text("unspsc_additional").array(),
    isItSector: boolean("is_it_sector").notNull(),
    /** RF-006: ni el nombre ni la descripción tienen una palabra clave de TI (🟡 lista en `@licita/domain`). */
    possiblyOutOfSector: boolean("possibly_out_of_sector").notNull().default(false),
    basePriceCop: numeric("base_price_cop", { precision: 18, scale: 2 }),
    phase: text("phase"),
    status: text("status"),
    openingStatus: text("opening_status"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    lastPublishedAt: timestamp("last_published_at", { withTimezone: true }),
    /** `fecha_de_recepcion_de`: cierre de la recepción de ofertas. */
    closingAt: timestamp("closing_at", { withTimezone: true }),
    secopUrl: text("secop_url"),
    /** Último intento de sincronizar los documentos desde SODA (caché, también de fallos; SEC-106). */
    documentsSyncedAt: timestamp("documents_synced_at", { withTimezone: true }),
    /** Registro original de SODA, sin campos personales (LEG-19). */
    raw: jsonb("raw").notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("processes_portfolio_id_uq").on(t.portfolioId),
    index("processes_closing_at_idx").on(t.closingAt),
    index("processes_unspsc_main_idx").on(t.unspscMain),
    // Índice de texto sin tildes: se crea en la migración 0003 (función licita_unaccent), no aquí.
  ],
);

/** Documento publicado de un proceso (dmgg-8hin y sus históricos). Solo metadatos y enlace. */
export const processDocuments = pgTable(
  "process_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    processId: uuid("process_id")
      .notNull()
      .references(() => processes.id, { onDelete: "cascade" }),
    secopDocumentId: text("secop_document_id").notNull(),
    fileName: text("file_name").notNull(),
    extension: text("extension"),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    /** Tipo inferido por el nombre: pliego_definitivo, proyecto_pliego, adenda, estudio_previo, aviso, otro. */
    kind: text("kind").notNull().default("otro"),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }),
    downloadUrl: text("download_url"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("process_documents_secop_id_uq").on(t.secopDocumentId),
    index("process_documents_process_idx").on(t.processId),
  ],
);

/**
 * Empresa cuyo perfil se compara con los pliegos. En el MVP hay una sola, de ejemplo y editable sin
 * inicio de sesión (SRS S-04). La relación con cuentas y usuarios depende de D-026 y se agrega en F7-T01.
 */
export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nit: text("nit"),
  isSample: boolean("is_sample").notNull().default(false),
  /** Perfil RUP (UNSPSC, indicadores, experiencia, atributos de factores). Esquema validado en F5-T02. */
  profile: jsonb("profile").notNull(),
  profileVersion: integer("profile_version").notNull().default(1),
  ...timestamps,
});

/**
 * PDF de un pliego cargado por la persona (F4-T05; RF-017 a RF-020). El archivo vive en el almacén local con
 * nombre generado (la huella), fuera de cualquier carpeta servida (RNF-022); aquí se guardan la huella y el
 * texto por página para analizar y verificar citas sin volver a leer el PDF.
 */
export const pliegoFiles = pgTable(
  "pliego_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    processId: uuid("process_id")
      .notNull()
      .references(() => processes.id, { onDelete: "cascade" }),
    /** Documento de la lista de SECOP al que corresponde; `null` si no aparece en la lista (RF-017). */
    processDocumentId: uuid("process_document_id").references(() => processDocuments.id, {
      onDelete: "set null",
    }),
    /** Clave del documento en el análisis: «pliego», «adenda-1»… */
    documentKey: text("document_key").notNull(),
    sha256: text("sha256").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    pageCount: integer("page_count").notNull(),
    needsOcr: boolean("needs_ocr").notNull(),
    /** Texto por página: [{ number, text }]. */
    pages: jsonb("pages").notNull(),
    sections: jsonb("sections").notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("pliego_files_process_sha_uq").on(t.processId, t.sha256),
    uniqueIndex("pliego_files_process_key_uq").on(t.processId, t.documentKey),
  ],
);

/** Análisis de un pliego (F5-T06; RF-022 estado asíncrono, RF-033 trazabilidad). */
export const analyses = pgTable(
  "analyses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    processId: uuid("process_id")
      .notNull()
      .references(() => processes.id, { onDelete: "cascade" }),
    /** en-cola, en-proceso, completado o fallido. */
    status: text("status").notNull(),
    failureReason: text("failure_reason"),
    /** Huellas de los PDF analizados, en orden de clave de documento (RF-033). */
    pdfSha256s: text("pdf_sha256s").array().notNull(),
    /**
     * Empresa que pidió el análisis, para su límite diario (RNF-008). 🟡 PROVISIONAL: sin llave foránea ni
     * `not null` hasta F3-T06 (ADR-0031, SEC-120); en el MVP es la empresa de ejemplo.
     */
    companyId: uuid("company_id"),
    promptVersion: text("prompt_version"),
    /** Modelo configurado al pedir el análisis: es el que decide si se reutiliza (SEC-117). */
    requestedModel: text("requested_model"),
    /** Modelo que respondió según el proveedor (puede ser un id con fecha si se configuró un alias). */
    model: text("model"),
    schemaVersion: integer("schema_version"),
    extraction: jsonb("extraction"),
    elements: jsonb("elements"),
    warnings: jsonb("warnings"),
    usage: jsonb("usage"),
    fromCache: boolean("from_cache"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    /**
     * Cuándo un intento llamó al LLM por primera vez (SEC-118). Con ella, un reintento de la cola no vuelve a
     * llamar: el análisis queda «interrumpido», y cada análisis del cupo diario gasta como mucho un intento.
     */
    llmCalledAt: timestamp("llm_called_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("analyses_process_idx").on(t.processId, t.createdAt),
    // Como mucho un análisis en curso por proceso (barrera final contra inicios simultáneos).
    uniqueIndex("analyses_one_active_uq")
      .on(t.processId)
      .where(sql`${t.status} in ('en-cola', 'en-proceso')`),
  ],
);

/**
 * Ejecución de la ingesta (F4-T06). La última ejecución **completa** fija desde cuándo trae datos la siguiente
 * (ingesta incremental) y deja constancia de lo que encontró, incluidos los documentos nuevos de los procesos
 * con pliego cargado (adendas, ADR-0029).
 */
export const ingestionRuns = pgTable(
  "ingestion_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    /** Desde qué fecha de publicación se pidieron los procesos. */
    since: timestamp("since", { withTimezone: true }).notNull(),
    /** en-curso, completada o fallida. */
    status: text("status").notNull(),
    received: integer("received").notNull().default(0),
    /** Nuevos más actualizados. */
    saved: integer("saved").notNull().default(0),
    /** Procesos que no estaban guardados (RF-007). */
    inserted: integer("inserted").notNull().default(0),
    /** Procesos que ya estaban y se actualizaron (RF-007). */
    updated: integer("updated").notNull().default(0),
    discarded: integer("discarded").notNull().default(0),
    failed: integer("failed").notNull().default(0),
    /** Procesos con pliego cargado cuya lista de documentos se volvió a consultar. */
    followedSynced: integer("followed_synced").notNull().default(0),
    /** Procesos seguidos cuya lista de documentos no se pudo consultar (SEC-119). */
    followedFailed: integer("followed_failed").notNull().default(0),
    /** Documentos nuevos (pliego definitivo o adenda) encontrados en esos procesos. */
    newDocuments: integer("new_documents").notNull().default(0),
  },
  (t) => [
    index("ingestion_runs_started_idx").on(t.status, t.startedAt),
    // Como mucho una ingesta en curso (dos ejecuciones programadas que se solapan no duplican el trabajo).
    uniqueIndex("ingestion_runs_one_running_uq")
      .on(t.status)
      .where(sql`status = 'en-curso'`),
  ],
);
