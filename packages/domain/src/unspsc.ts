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

/** Segmentos del sector TI en el MVP (ADR-0006): 43 (TIC y equipos) y 81 (servicios de ingeniería e informática). */
export const IT_SEGMENTS: readonly string[] = ["43", "81"];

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

/** Indica si el código pertenece a un segmento del sector TI del MVP. */
export function isItSector(code: UnspscCode): boolean {
  return IT_SEGMENTS.includes(code.segment);
}
