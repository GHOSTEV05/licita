/**
 * Normalización de procesos y documentos de SECOP II (F4-T04) según docs/datos/ocds-mapeo.md.
 * Funciones puras: reciben una fila de la API SODA (columnas de la lista blanca) y devuelven el modelo de Licita.
 */
import { isPossiblyOutOfSector } from "./sector-keywords.ts";
import { isItSector, parseUnspscCode } from "./unspsc.ts";

export type SodaRecord = Readonly<Record<string, unknown>>;

export interface NormalizedProcess {
  readonly portfolioId: string;
  readonly secopProcessId: string;
  readonly reference: string | null;
  readonly entityName: string;
  readonly entityNit: string | null;
  readonly department: string | null;
  readonly city: string | null;
  readonly title: string;
  readonly description: string | null;
  readonly modality: string;
  readonly isSpecialRegime: boolean;
  readonly isAnalyzable: boolean;
  readonly unspscMain: string | null;
  readonly unspscAdditional: readonly string[];
  readonly isItSector: boolean;
  /** RF-006: ni el nombre ni la descripción tienen una palabra clave de TI (se marca, no se descarta). */
  readonly possiblyOutOfSector: boolean;
  readonly basePriceCop: number | null;
  readonly phase: string | null;
  readonly status: string | null;
  readonly openingStatus: string | null;
  readonly publishedAt: Date | null;
  readonly lastPublishedAt: Date | null;
  readonly closingAt: Date | null;
  readonly secopUrl: string | null;
}

export type DocumentKind =
  "pliego_definitivo" | "proyecto_pliego" | "adenda" | "estudio_previo" | "aviso" | "otro";

export interface NormalizedDocument {
  readonly portfolioId: string;
  readonly secopDocumentId: string;
  readonly fileName: string;
  readonly extension: string | null;
  readonly sizeBytes: number | null;
  readonly kind: DocumentKind;
  readonly uploadedAt: Date | null;
  readonly downloadUrl: string | null;
}

const SENTINELS = new Set(["", "no definido", "no adjudicado", "no aplica"]);
const PORTFOLIO_ID = /^CO1\.BDOS\.\d+$/;
const PROCESS_ID = /^CO1\.REQ\.\d+$/;
const SECOP_HOST = "https://community.secop.gov.co/";

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** Texto limpio o `null` si está vacío o es un valor centinela de SECOP. */
/** Longitud máxima por defecto de un texto de SECOP (los datos públicos pueden traer valores anómalos). */
const MAX_TEXT = 500;

/**
 * Texto limpio o `null` si está vacío o es un valor centinela de SECOP. Quita caracteres de control (PostgreSQL
 * rechaza NUL) y sustitutos UTF-16 sueltos, y recorta a `max` caracteres (auditoría 2026-12-18, SEC-105).
 */
function text(value: unknown, max = MAX_TEXT): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value
    .toWellFormed()
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
  return SENTINELS.has(fold(trimmed)) ? null : trimmed;
}

/** Una fila de SODA debe ser un objeto plano; si no, se descarta. */
function isRecord(row: unknown): row is SodaRecord {
  return typeof row === "object" && row !== null && !Array.isArray(row);
}

/** Fecha de SODA (sin zona) interpretada en hora de Colombia (UTC−5). */
export function parseSecopDate(value: unknown): Date | null {
  const raw = text(value);
  const match = raw === null ? null : /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?$/.exec(raw);
  if (!match) return null;
  const date = new Date(`${match[1] ?? ""}T${match[2] ?? ""}-05:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function money(value: unknown): number | null {
  const raw = typeof value === "number" ? String(value) : text(value);
  if (raw === null || !/^\d+(?:\.\d+)?$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Enlace de SODA (`{ url }`) solo si apunta al portal de SECOP. */
function secopLink(value: unknown): string | null {
  const url = typeof value === "object" && value !== null ? (value as { url?: unknown }).url : value;
  return typeof url === "string" && url.startsWith(SECOP_HOST) ? url : null;
}

/** Modalidades que se analizan en el MVP (ADR-0012), comparadas sin tildes ni mayúsculas. */
export function isAnalyzableModality(modality: string): boolean {
  const m = fold(modality);
  if (m.includes("acuerdo marco") || m.includes("subasta")) return false;
  return (
    m.startsWith("licitacion publica") ||
    m.startsWith("seleccion abreviada de menor cuantia") ||
    m.startsWith("seleccion abreviada menor cuantia") ||
    m.startsWith("concurso de meritos") ||
    m === "minima cuantia"
  );
}

export function isSpecialRegimeModality(modality: string): boolean {
  return fold(modality).includes("regimen especial");
}

/** Normaliza una fila de procesos (`p6dx-8zbt`). Devuelve `null` si faltan los datos obligatorios. */
export function normalizeSecopProcess(row: SodaRecord): NormalizedProcess | null {
  if (!isRecord(row)) return null;
  const portfolioId = text(row["id_del_portafolio"]);
  const secopProcessId = text(row["id_del_proceso"]);
  const entityName = text(row["entidad"]);
  const title = text(row["nombre_del_procedimiento"], 1_000);
  const modality = text(row["modalidad_de_contratacion"]);
  if (
    !portfolioId ||
    !PORTFOLIO_ID.test(portfolioId) ||
    !secopProcessId ||
    !PROCESS_ID.test(secopProcessId)
  ) {
    return null;
  }
  if (!entityName || !title || !modality) return null;

  const main = parseUnspscCode(text(row["codigo_principal_de_categoria"]) ?? "");
  const additional = (text(row["categorias_adicionales"]) ?? "")
    .split(/[,;]/)
    .map((code) => parseUnspscCode(code.trim()))
    .filter((code) => code !== null);
  const nit = text(row["nit_entidad"])?.replace(/\D/g, "") ?? "";
  const description = text(row["descripci_n_del_procedimiento"], 20_000);

  return {
    portfolioId,
    secopProcessId,
    reference: text(row["referencia_del_proceso"]),
    entityName,
    entityNit: nit === "" ? null : nit,
    department: text(row["departamento_entidad"]),
    city: text(row["ciudad_entidad"]),
    title,
    description,
    modality,
    isSpecialRegime: isSpecialRegimeModality(modality),
    isAnalyzable: isAnalyzableModality(modality),
    unspscMain: main?.product ?? null,
    unspscAdditional: additional.map((code) => code.product),
    isItSector: [main, ...additional].some((code) => code !== null && isItSector(code)),
    possiblyOutOfSector: isPossiblyOutOfSector(title, description),
    basePriceCop: money(row["precio_base"]),
    phase: text(row["fase"]),
    status: text(row["estado_del_procedimiento"]),
    openingStatus: text(row["estado_de_apertura_del_proceso"]),
    publishedAt: parseSecopDate(row["fecha_de_publicacion_del"]),
    lastPublishedAt: parseSecopDate(row["fecha_de_ultima_publicaci"]),
    closingAt: parseSecopDate(row["fecha_de_recepcion_de"]),
    secopUrl: secopLink(row["urlproceso"]),
  };
}

/** Tipo de documento por el nombre del archivo, en el orden del mapeo (F4-T02 §3). */
export function documentKind(fileName: string): DocumentKind {
  const name = fold(fileName);
  if (name.includes("adenda")) return "adenda";
  if (name.includes("proyecto") && name.includes("pliego")) return "proyecto_pliego";
  if (name.includes("pliego") || name.includes("condiciones") || name.includes("invitacion"))
    return "pliego_definitivo";
  if (name.includes("estudio previo") || name.includes("estudios previos")) return "estudio_previo";
  if (name.includes("aviso")) return "aviso";
  return "otro";
}

/** Normaliza una fila de documentos (`dmgg-8hin` y anteriores). Devuelve `null` si faltan datos obligatorios. */
export function normalizeSecopDocument(row: SodaRecord): NormalizedDocument | null {
  if (!isRecord(row)) return null;
  const portfolioId = text(row["proceso"]);
  const secopDocumentId = text(row["id_documento"]);
  const fileName = text(row["nombre_archivo"]);
  if (
    !portfolioId ||
    !PORTFOLIO_ID.test(portfolioId) ||
    !secopDocumentId ||
    !/^\d+$/.test(secopDocumentId) ||
    !fileName
  ) {
    return null;
  }
  const size = money(row["tamanno_archivo"]);
  const extension = text(row["extensi_n"])?.toLowerCase().replace(/^\./, "") ?? null;
  return {
    portfolioId,
    secopDocumentId,
    fileName,
    extension,
    sizeBytes: size === null ? null : Math.round(size),
    kind: documentKind(fileName),
    uploadedAt: parseSecopDate(row["fecha_carga"]),
    downloadUrl: secopLink(row["url_descarga_documento"]),
  };
}
