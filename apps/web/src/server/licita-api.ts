/**
 * Cliente de la API de Licita para el **servidor** de la web (componentes de servidor y server actions).
 * El navegador nunca llama a la API: la API escucha en 127.0.0.1 y no habilita CORS (AM-05).
 */
import type { CompanyProfile, ProfileFieldError } from "@licita/domain";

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

async function request<T>(
  path: string,
  init: RequestInit & { readonly extraHeaders?: Record<string, string> } = {},
): Promise<ApiResult<T>> {
  const { extraHeaders, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(new URL(path, apiBaseUrl()), {
      ...rest,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        accept: "application/json",
        ...(rest.body === undefined ? {} : { "content-type": "application/json" }),
        ...extraHeaders,
      },
    });
  } catch {
    return { ok: false, kind: "unavailable" };
  }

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
