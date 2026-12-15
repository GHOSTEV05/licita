/**
 * Verificación determinista de citas (SRS RF-027; dominio §8.2.11; OWASP LLM09).
 *
 * Una cita está **verificada** si su fragmento aparece en el texto de la página citada del documento citado,
 * tras normalizar lo que cambia al extraer texto de un PDF. Se admite que el fragmento continúe en la página
 * siguiente y que omita partes con «…» o «...» (cada parte debe aparecer, en orden). Si no se verifica, el
 * elemento se marca «cita no verificada» y no cuenta para la compatibilidad. El LLM nunca decide esto.
 */
import { MIN_QUOTE_LENGTH } from "./extraction.ts";
import type { Citation } from "./extraction.ts";
import type { PliegoPage } from "./pliego-text.ts";

export type CitationCheck =
  | { readonly verified: true }
  | {
      readonly verified: false;
      readonly reason: "unknown-document" | "page-out-of-range" | "quote-too-short" | "quote-not-found";
      /** Si el fragmento sí aparece en otra página del mismo documento, cuál (ayuda a depurar y a las evals). */
      readonly foundOnPage?: number;
    };

const LIGATURES: Record<string, string> = {
  "\ufb00": "ff",
  "\ufb01": "fi",
  "\ufb02": "fl",
  "\ufb03": "ffi",
  "\ufb04": "ffl",
};

/**
 * Normaliza texto para comparar citas: une palabras cortadas con guion al final de línea, unifica comillas,
 * guiones y espacios, expande ligaduras y pasa a minúsculas. Conserva las tildes: «más» y «mas» son distintas.
 */
export function normalizeForCitation(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[\ufb00-\ufb04]/g, (c) => LIGATURES[c] ?? c)
    .replace(/(\p{L})[-\u00ad]\s*\n\s*(\p{Ll})/gu, "$1$2")
    .replace(/[\u00ad\u200b]/g, "")
    .replace(/[\u201c\u201d\u00ab\u00bb\u201e]/g, '"')
    .replace(/[\u2018\u2019\u201a`\u00b4]/g, "'")
    .replace(/[\u2010-\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Partes de una cita separadas por elipsis; cada una debe aparecer en orden. */
function quoteParts(quote: string): string[] {
  return normalizeForCitation(quote)
    .split(/\s*(?:…|\.\.\.|\[\.\.\.\]|\(\.\.\.\))\s*/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * Indica si las partes aparecen en orden y la primera **empieza** antes de `startsBefore` (dentro de la página
 * citada; las demás pueden seguir en la página siguiente).
 */
function containsInOrder(haystack: string, parts: readonly string[], startsBefore: number): boolean {
  const [first, ...rest] = parts;
  if (first === undefined) return false;
  const start = haystack.indexOf(first);
  if (start === -1 || start >= startsBefore) return false;
  let from = start + first.length;
  for (const part of rest) {
    const index = haystack.indexOf(part, from);
    if (index === -1) return false;
    from = index + part.length;
  }
  return true;
}

/** Texto de una página unido al de la siguiente (las citas pueden cruzar el salto de página). */
function matchesPage(pages: readonly PliegoPage[], index: number, parts: readonly string[]): boolean {
  const current = normalizeForCitation(pages[index]?.text ?? "");
  const next = normalizeForCitation(pages[index + 1]?.text ?? "");
  return containsInOrder(`${current} ${next}`, parts, current.length);
}

/**
 * Verifica una cita contra el texto paginado de los documentos del análisis.
 * @param documents texto por página de cada documento, por su clave («pliego», «adenda-1»…).
 */
export function verifyCitation(
  documents: ReadonlyMap<string, readonly PliegoPage[]>,
  citation: Pick<Citation, "document" | "page" | "quote">,
): CitationCheck {
  const pages = documents.get(citation.document);
  if (!pages) return { verified: false, reason: "unknown-document" };

  const parts = quoteParts(citation.quote);
  const significant = parts.join(" ").length;
  if (significant < MIN_QUOTE_LENGTH) return { verified: false, reason: "quote-too-short" };

  const index = pages.findIndex((page) => page.number === citation.page);
  if (index === -1) return { verified: false, reason: "page-out-of-range" };

  if (matchesPage(pages, index, parts)) return { verified: true };

  const elsewhere = pages.findIndex((_, i) => i !== index && matchesPage(pages, i, parts));
  const foundOnPage = elsewhere === -1 ? undefined : pages[elsewhere]?.number;
  return foundOnPage === undefined
    ? { verified: false, reason: "quote-not-found" }
    : { verified: false, reason: "quote-not-found", foundOnPage };
}
