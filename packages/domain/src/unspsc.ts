/**
 * Códigos UNSPSC tal como los publica SECOP II (p. ej. "V1.43233200").
 * Jerarquía: segmento (2 dígitos) > familia (4) > clase (6) > producto (8).
 * Ver docs/datos/fuentes-secop.md §3 y docs/negocio/dominio.md.
 */
export interface UnspscCode {
  /** Código de 8 dígitos sin prefijo, p. ej. "43233200". */
  readonly product: string;
  readonly segment: string;
  readonly family: string;
  readonly class: string;
}

const SECOP_CODE = /^(?:V1\.)?(\d{8})$/;

/** Segmentos que se consultan en SECOP para el sector TI del MVP (ADR-0006): 43 (TIC) y 81 (servicios). */
export const IT_SEGMENTS: readonly string[] = ["43", "81"];

/**
 * 🟡 PROVISIONAL: del segmento 81 solo son TI las familias 8111 (servicios informáticos) y 8116 (entrega de
 * servicios de TI y telecomunicaciones). El resto del 81 es ingeniería, economía, estadística, manufactura y
 * ciencias de la tierra (evidencia en evals/mini/seleccion.md).
 */
export const IT_FAMILIES_81: readonly string[] = ["8111", "8116"];

/** Interpreta un código UNSPSC de SECOP II. Devuelve `null` si no es un código válido de 8 dígitos. */
export function parseUnspscCode(raw: string): UnspscCode | null {
  const match = SECOP_CODE.exec(raw.trim());
  const product = match?.[1];
  if (product === undefined) return null;
  return {
    product,
    segment: product.slice(0, 2),
    family: product.slice(0, 4),
    class: product.slice(0, 6),
  };
}

/** Indica si el código es del sector TI del MVP: segmento 43 completo, o familias 8111 y 8116 del 81. */
export function isItSector(code: UnspscCode): boolean {
  return code.segment === "43" || IT_FAMILIES_81.includes(code.family);
}
