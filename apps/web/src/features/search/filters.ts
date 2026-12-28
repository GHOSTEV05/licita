/**
 * Lógica pura de los filtros de la búsqueda (F6-T03; RF-009, HU-014, HU-015). Sin React, para probarla con Vitest.
 * La validación la hace la API (apps/api/src/processes/process-search.ts); aquí solo se leen los filtros de la URL
 * y se asocia cada error que devuelve la API con su campo del formulario (WCAG 3.3.1).
 */
import type { ProfileFieldError } from "@licita/domain";
import { SEARCH_KEYS } from "@/server/licita-api";
import type { SearchParams } from "@/server/licita-api";

export type SearchKey = (typeof SEARCH_KEYS)[number];

/** Filtros de la URL que la web reenvía a la API: solo claves conocidas y con texto. */
export function readSearchParams(raw: Record<string, string | string[] | undefined>): SearchParams {
  const params: SearchParams = {};
  for (const key of SEARCH_KEYS) {
    const value = raw[key];
    if (typeof value === "string" && value.trim() !== "") params[key] = value;
  }
  return params;
}

/** Id del control de cada filtro: lo usan el campo y los enlaces del resumen de errores. */
export function filterFieldId(key: SearchKey): string {
  return `filtro-${key}`;
}

const isSearchKey = (value: string): value is SearchKey => (SEARCH_KEYS as readonly string[]).includes(value);

export interface SearchFieldErrors {
  /** Primer error de cada campo del formulario. */
  readonly byField: Partial<Record<SearchKey, string>>;
  /** Todos los errores en el orden de la API, con el campo si lo tiene (para el resumen). */
  readonly all: readonly { readonly key: SearchKey | null; readonly message: string }[];
}

export function groupFieldErrors(fieldErrors: readonly ProfileFieldError[]): SearchFieldErrors {
  const byField: Partial<Record<SearchKey, string>> = {};
  const all = fieldErrors.map((error) => {
    const key = isSearchKey(error.path) ? error.path : null;
    if (key !== null && byField[key] === undefined) byField[key] = error.message;
    return { key, message: error.message };
  });
  return { byField, all };
}
