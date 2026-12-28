/**
 * Cliente de la API de Licita para el **servidor** de la web (componentes de servidor y server actions).
 * El navegador nunca llama a la API: la API escucha en 127.0.0.1 y no habilita CORS (AM-05).
 */
import type {
  Citation,
  CompanyProfile,
  CompatibilityResult,
  PliegoExtraction,
  ProfileFieldError,
} from "@licita/domain";

const DEFAULT_API_URL = "http://127.0.0.1:3001";
const TIMEOUT_MS = 5_000;

/** Contrato de GET/PUT /companies/{id}/profile (apps/api/src/companies/profile-service.ts). */
export interface CompanyProfileView {
  readonly companyId: string;
  readonly companyName: string;
  readonly isSample: boolean;
  readonly version: number;
  readonly updatedAt: string;
  readonly profile: CompanyProfile;
}

export type ApiFailure =
  | { readonly ok: false; readonly kind: "validation"; readonly fieldErrors: readonly ProfileFieldError[] }
  | {
      readonly ok: false;
      readonly kind: "not-found" | "stored-invalid" | "version-conflict" | "unavailable" | "unexpected";
    };

export type ApiResult<T> = { readonly ok: true; readonly data: T } | ApiFailure;

/** URL base de la API. Solo http(s); 🟡 PROVISIONAL: variable LICITA_API_URL, por defecto la API local. */
export function apiBaseUrl(env: Record<string, string | undefined> = process.env): URL {
  const url = new URL(env["LICITA_API_URL"] ?? DEFAULT_API_URL);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("LICITA_API_URL debe ser una URL http o https.");
  }
  return url;
}

/** Llama a la API; `null` si no respondió (caída, tiempo agotado o redirección). */
async function callApi(
  path: string,
  init: RequestInit & {
    readonly extraHeaders?: Record<string, string>;
    readonly contentType?: string;
    readonly timeoutMs?: number;
  } = {},
): Promise<Response | null> {
  const { extraHeaders, contentType = "application/json", timeoutMs = TIMEOUT_MS, ...rest } = init;
  try {
    return await fetch(new URL(path, apiBaseUrl()), {
      ...rest,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        accept: "application/json",
        ...(rest.body === undefined ? {} : { "content-type": contentType }),
        ...extraHeaders,
      },
    });
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  init: RequestInit & { readonly extraHeaders?: Record<string, string> } = {},
): Promise<ApiResult<T>> {
  const response = await callApi(path, init);
  if (response === null) return { ok: false, kind: "unavailable" };

  if (response.ok) return { ok: true, data: (await response.json()) as T };
  if (response.status === 404) return { ok: false, kind: "not-found" };
  if (response.status === 409) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    return { ok: false, kind: body.error === "VERSION_CONFLICT" ? "version-conflict" : "stored-invalid" };
  }
  if (response.status === 400) {
    const body = (await response.json().catch(() => ({}))) as { fieldErrors?: ProfileFieldError[] };
    if (Array.isArray(body.fieldErrors))
      return { ok: false, kind: "validation", fieldErrors: body.fieldErrors };
  }
  return { ok: false, kind: "unexpected" };
}

const profilePath = (companyId: string) => `/companies/${encodeURIComponent(companyId)}/profile`;

export function getCompanyProfile(companyId: string): Promise<ApiResult<CompanyProfileView>> {
  return request(profilePath(companyId));
}

/** Guarda el perfil solo si la versión guardada sigue siendo `expectedVersion` (If-Match; SEC-007). */
export function saveCompanyProfile(
  companyId: string,
  profile: unknown,
  expectedVersion: number,
): Promise<ApiResult<CompanyProfileView>> {
  return request(profilePath(companyId), {
    method: "PUT",
    body: JSON.stringify(profile),
    extraHeaders: { "if-match": `"${String(expectedVersion)}"` },
  });
}

export function restoreSampleProfile(companyId: string): Promise<ApiResult<CompanyProfileView>> {
  // Cuerpo JSON vacío: la API exige application/json en toda petición que modifica datos (AM-20).
  return request(`${profilePath(companyId)}/restore`, { method: "POST", body: "{}" });
}

/** Resumen de un proceso en la búsqueda (contrato de GET /processes; apps/api/src/processes/process-search.ts). */
export interface ProcessSummary {
  readonly portfolioId: string;
  readonly title: string;
  readonly entityName: string;
  readonly modality: string;
  readonly basePriceCop: number | null;
  readonly closingAt: string | null;
  readonly isSpecialRegime: boolean;
  /** RF-006: el objeto no tiene palabras clave de TI aunque el UNSPSC sí sea de TI. */
  readonly possiblyOutOfSector: boolean;
  readonly isAnalyzable: boolean;
  readonly department: string | null;
  readonly city: string | null;
  readonly analysisStatus: string;
}

export interface SearchPage {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly items: readonly ProcessSummary[];
}

/** Filtros que la web envía a la API; solo se reenvían claves conocidas (la API rechaza las demás). */
export const SEARCH_KEYS = [
  "q",
  "unspsc",
  "minBudget",
  "maxBudget",
  "department",
  "city",
  "modality",
  "regime",
  "analyzable",
  "open",
  "publishedFrom",
  "publishedTo",
  "closingFrom",
  "closingTo",
  "page",
] as const;
export type SearchParams = Partial<Record<(typeof SEARCH_KEYS)[number], string>>;

export function searchProcesses(params: SearchParams): Promise<ApiResult<SearchPage>> {
  const query = new URLSearchParams();
  for (const key of SEARCH_KEYS) {
    const value = params[key]?.trim();
    if (value) query.set(key, value);
  }
  return request(`/processes?${query.toString()}`);
}

/** Documento de SECOP de la ficha (GET /processes/:id; apps/api/src/processes/process-search.ts). */
export interface ProcessDocument {
  readonly id: string;
  readonly fileName: string;
  /** pliego_definitivo, proyecto_pliego, adenda, estudio_previo, aviso u otro. */
  readonly kind: string;
  readonly sizeBytes: number | null;
  readonly uploadedAt: string | null;
  readonly downloadUrl: string | null;
}

/** PDF cargado por la persona (pliego o adenda); la API nunca devuelve el binario (RNF-023). */
export interface LoadedPliego {
  readonly id: string;
  /** «pliego», «adenda-1»…: es el `document` de las citas del análisis. */
  readonly documentKey: string;
  readonly pageCount: number;
  readonly needsOcr: boolean;
  readonly processDocumentId: string | null;
}

/** Adenda o pliego definitivo que apareció en SECOP después de la primera carga y aún no se ha cargado (F4-T06). */
export interface NewProcessDocument {
  readonly id: string;
  readonly fileName: string;
  readonly kind: string;
  readonly uploadedAt: string | null;
  readonly downloadUrl: string | null;
}

export type AnalysisState = "en-cola" | "en-proceso" | "completado" | "fallido";

export interface ProcessDetail {
  readonly portfolioId: string;
  readonly secopProcessId: string | null;
  readonly reference: string | null;
  readonly title: string;
  readonly description: string | null;
  readonly entityName: string;
  readonly department: string | null;
  readonly city: string | null;
  readonly modality: string;
  readonly isSpecialRegime: boolean;
  /** RF-006: el objeto no tiene palabras clave de TI aunque el UNSPSC sí sea de TI. */
  readonly possiblyOutOfSector: boolean;
  readonly isAnalyzable: boolean;
  readonly unspscMain: string | null;
  readonly unspscAdditional: readonly string[];
  readonly basePriceCop: number | null;
  readonly status: string | null;
  readonly publishedAt: string | null;
  readonly closingAt: string | null;
  readonly secopUrl: string | null;
  readonly documentsSyncedAt?: string | null;
  readonly documents: readonly ProcessDocument[];
  readonly pliegos: readonly LoadedPliego[];
  readonly newDocuments: readonly NewProcessDocument[];
  readonly latestAnalysis: {
    readonly id: string;
    readonly status: AnalysisState;
    readonly completedAt: string | null;
  } | null;
}

/** Verificación de un elemento del análisis (RF-027; apps/api/src/ai/pliego-analyzer.ts, ElementCheck). */
export interface AnalysisElement {
  /** «budget», «schedule.0», «requirements.3», «scoringFactors.1», «totalPoints», «pluralBidders». */
  readonly path: string;
  readonly status: "verified" | "citation-only" | "unverified";
  readonly citations?: readonly { readonly verified?: boolean; readonly citation?: Citation }[];
  readonly problems?: readonly string[];
}

/** Contrato de GET /analyses/:id (apps/api/src/analysis/analysis-service.ts, AnalysisView). */
export interface AnalysisView {
  readonly id: string;
  readonly portfolioId: string;
  readonly status: AnalysisState;
  readonly failureReason: string | null;
  readonly message: string | null;
  readonly createdAt: string;
  readonly completedAt: string | null;
  readonly extraction: PliegoExtraction | null;
  readonly elements: readonly AnalysisElement[];
  /** Avisos para la persona; si `stale`, el primero es «Análisis desactualizado…». */
  readonly warnings: readonly string[];
  /** Los PDF del proceso cambiaron después de este análisis (pliego reemplazado o adenda nueva). */
  readonly stale?: boolean;
  readonly compatibility: CompatibilityResult | null;
}

/**
 * Resultado de las rutas de la ficha. A diferencia de `ApiResult`, conserva el código y el `message` en español
 * que la API devuelve al rechazar (409, 422, 429…), para mostrarlo tal cual a la persona.
 */
export type CallResult<T> =
  | { readonly ok: true; readonly status: number; readonly data: T }
  | {
      readonly ok: false;
      readonly kind: "unavailable" | "not-found" | "rejected" | "unexpected";
      readonly status: number | null;
      readonly message: string | null;
    };

async function call<T>(path: string, init: Parameters<typeof callApi>[1] = {}): Promise<CallResult<T>> {
  const response = await callApi(path, init);
  if (response === null) return { ok: false, kind: "unavailable", status: null, message: null };
  const body = (await response.json().catch(() => null)) as unknown;
  if (response.ok) return { ok: true, status: response.status, data: body as T };
  const message =
    typeof body === "object" && body !== null && typeof (body as { message?: unknown }).message === "string"
      ? (body as { message: string }).message
      : null;
  const kind =
    response.status === 404
      ? "not-found"
      : response.status >= 400 && response.status < 500
        ? "rejected"
        : "unexpected";
  return { ok: false, kind, status: response.status, message };
}

/** Id del portafolio de SECOP II (CO1.BDOS.…); la API rechaza cualquier otro formato. */
const PORTFOLIO_ID_PATTERN = /^CO1\.BDOS\.\d{1,20}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isPortfolioId(value: string): boolean {
  return PORTFOLIO_ID_PATTERN.test(value);
}

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

const processPath = (portfolioId: string) => `/processes/${encodeURIComponent(portfolioId)}`;

export function getProcessDetail(portfolioId: string): Promise<CallResult<ProcessDetail>> {
  // La primera visita puede sincronizar los documentos con SECOP (F4-T04): se espera un poco más.
  return call(processPath(portfolioId), { timeoutMs: 15_000 });
}

/** Respuesta de la carga: 201 nuevo o 200 con `duplicate` si ya estaba (RF-019). */
export interface UploadedPliego extends LoadedPliego {
  readonly duplicate?: boolean;
}

/** Reenvía el PDF crudo (application/pdf) a la API; la API valida firma, tamaño, páginas y cifrado (RF-018). */
export function uploadPliego(
  portfolioId: string,
  bytes: Uint8Array<ArrayBuffer>,
  role: "pliego" | "adenda",
  documentId?: string,
): Promise<CallResult<UploadedPliego>> {
  const query = new URLSearchParams({ role });
  if (documentId !== undefined) query.set("documentId", documentId);
  return call(`${processPath(portfolioId)}/pliegos?${query.toString()}`, {
    method: "POST",
    body: bytes,
    contentType: "application/pdf",
    // Leer un PDF grande y extraer su texto puede tardar (la API corta la lectura a su propio límite, AM-06).
    timeoutMs: 120_000,
  });
}

/** 202 si empezó (o ya había uno en curso); 200 con `reused` si ya existe un análisis de los mismos PDF. */
export interface StartedAnalysis {
  readonly id: string;
  readonly status: AnalysisState;
  readonly reused?: boolean;
}

export function startAnalysis(portfolioId: string): Promise<CallResult<StartedAnalysis>> {
  // Cuerpo JSON vacío: la API exige application/json en toda petición que modifica datos (AM-20).
  return call(`${processPath(portfolioId)}/analyses`, { method: "POST", body: "{}" });
}

export function getAnalysis(id: string): Promise<CallResult<AnalysisView>> {
  return call(`/analyses/${encodeURIComponent(id)}`);
}
