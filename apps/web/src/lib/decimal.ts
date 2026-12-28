/**
 * Números escritos a la colombiana: coma decimal y punto de miles («1.450,5»).
 * Lo que no se puede interpretar se devuelve tal cual para que la API responda «escriba un número» en el
 * campo (RF-035), en vez de adivinar.
 */
export function parseDecimalCo(
  text: string,
  options: { readonly thousands?: boolean } = {},
): number | string | undefined {
  const value = text.trim().replace(/\s/g, "");
  if (value === "") return undefined;
  if (options.thousands && /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(value)) {
    return Number(value.replaceAll(".", "").replace(",", "."));
  }
  if (/^-?\d+(,\d+)?$/.test(value)) return Number(value.replace(",", "."));
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return text;
}

/** Entero sin separadores (p. ej. el año fiscal). */
export function parseIntegerCo(text: string): number | string | undefined {
  const value = text.trim();
  if (value === "") return undefined;
  return /^\d+$/.test(value) ? Number(value) : text;
}

/** Muestra un número con coma decimal y sin separador de miles, para que se pueda editar sin ambigüedad. */
export function formatDecimalCo(value: number): string {
  return String(value).replace(".", ",");
}
