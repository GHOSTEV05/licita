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
      readonly reason:
        | "unknown-document"
        | "page-out-of-range"
        | "quote-too-short"
        | "quote-too-fragmented"
        | "quote-not-found";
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

/** Límites de las citas con elipsis: evitan «coser» un fragmento con trozos sueltos del texto (OWASP LLM09). */
export const QUOTE_PART_LIMITS = { maxParts: 3, minPartLength: 12, maxGap: 600 } as const;

/** Partes de una cita separadas por elipsis; cada una debe aparecer en orden. */
function quoteParts(quote: string): string[] {
  return normalizeForCitation(quote)
    .split(/\s*(?:…|\.\.\.|\[\.\.\.\]|\(\.\.\.\))\s*/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

const WORD_CHAR = /[\p{L}\p{N}]/u;

/**
 * Busca `part` desde `from` respetando los bordes: no puede empezar ni terminar a mitad de una palabra o de un
 * número («1,5» no coincide dentro de «1,55» ni de «21,5»). Devuelve el índice o -1.
 */
function findBounded(haystack: string, part: string, from: number, until = haystack.length): number {
  let index = haystack.indexOf(part, from);
  while (index !== -1 && index <= until) {
    const before = haystack.charAt(index - 1);
    const end = index + part.length;
    const after = haystack.charAt(end);
    const startsInsideWord = WORD_CHAR.test(part.charAt(0)) && WORD_CHAR.test(before);
    const endsInsideWord = WORD_CHAR.test(part.charAt(part.length - 1)) && WORD_CHAR.test(after);
    const numberContinues = /\d$/.test(part) && /^[.,]\d/.test(haystack.slice(end, end + 2));
    const numberStartedBefore =
      /^\d/.test(part) && /\d[.,]$/.test(haystack.slice(Math.max(0, index - 2), index));
    if (!startsInsideWord && !endsInsideWord && !numberContinues && !numberStartedBefore) return index;
    index = haystack.indexOf(part, index + 1);
  }
  return -1;
}

/**
 * Indica si las partes aparecen en orden, con bordes de palabra, la primera **empieza** antes de `startsBefore`
 * (dentro de la página citada; el resto puede seguir en la siguiente) y entre partes hay como mucho `maxGap`.
 */
function containsInOrder(haystack: string, parts: readonly string[], startsBefore: number): boolean {
  const [first, ...rest] = parts;
  if (first === undefined) return false;
  let start = findBounded(haystack, first, 0, startsBefore - 1);
  while (start !== -1) {
    let from = start + first.length;
    let ok = true;
    for (const part of rest) {
      const index = findBounded(haystack, part, from, from + QUOTE_PART_LIMITS.maxGap);
      if (index === -1) {
        ok = false;
        break;
      }
      from = index + part.length;
    }
    if (ok) return true;
    start = findBounded(haystack, first, start + 1, startsBefore - 1);
  }
  return false;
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
  if (parts.length > QUOTE_PART_LIMITS.maxParts) return { verified: false, reason: "quote-too-fragmented" };
  const significant = parts.reduce((sum, part) => sum + part.length, 0);
  const shortPart = parts.length > 1 && parts.some((part) => part.length < QUOTE_PART_LIMITS.minPartLength);
  if (significant < MIN_QUOTE_LENGTH || shortPart) return { verified: false, reason: "quote-too-short" };

  const index = pages.findIndex((page) => page.number === citation.page);
  if (index === -1) return { verified: false, reason: "page-out-of-range" };

  if (matchesPage(pages, index, parts)) return { verified: true };

  const elsewhere = pages.findIndex((_, i) => i !== index && matchesPage(pages, i, parts));
  const foundOnPage = elsewhere === -1 ? undefined : pages[elsewhere]?.number;
  return foundOnPage === undefined
    ? { verified: false, reason: "quote-not-found" }
    : { verified: false, reason: "quote-not-found", foundOnPage };
}

/** Interpreta un número escrito a la colombiana o a la inglesa («480.000.000», «1,5», «1.5», «60»). */
function parseNumberToken(token: string): number {
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(token)) return Number(token.replaceAll(".", "").replace(",", "."));
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(token)) return Number(token.replaceAll(",", ""));
  return Number(token.replace(",", "."));
}

/**
 * Indica si el fragmento menciona el número `value` (o su forma en porcentaje: 0,6 ↔ «60 %»). Sirve para
 * comprobar que un umbral, un presupuesto o un puntaje extraído está **en** la cita que lo respalda, y no solo
 * que la cita exista (un modelo manipulado podría citar un texto real con otro valor).
 */
export function quoteMentionsNumber(quote: string, value: number): boolean {
  const tokens = normalizeForCitation(quote).match(/\d[\d.,]*\d|\d/g) ?? [];
  const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  return tokens.some((token) => {
    const n = parseNumberToken(token);
    return Number.isFinite(n) && (close(n, value) || close(n / 100, value));
  });
}
