/**
 * Texto paginado de un pliego y reglas puras sobre él (F5-T03; SRS RF-020).
 * La extracción del PDF vive en la API (adaptador de pdf.js); aquí solo hay lógica sin E/S.
 */

/** Texto de una página física del PDF. `number` empieza en 1, como lo muestra el visor. */
export interface PliegoPage {
  readonly number: number;
  readonly text: string;
}

/** Encabezado de sección detectado en el texto (p. ej. «4.2.1 CAPACIDAD FINANCIERA», pág. 31). */
export interface PliegoSection {
  /** Numeración tal como aparece («4.2.1», «IV»); vacía si el encabezado no tiene número. */
  readonly number: string;
  readonly title: string;
  readonly page: number;
}

/**
 * 🟡 PROVISIONAL (RF-020): una página «sin texto» tiene menos de 50 caracteres visibles, y el PDF necesita OCR
 * si más de la mitad de sus páginas están así. Se calibra con el mini conjunto dorado (F5-T01).
 */
export const OCR_THRESHOLDS = { minCharsPerPage: 50, maxEmptyPageRatio: 0.5 } as const;

/** Cuenta los caracteres visibles (sin espacios) de un texto. */
function visibleChars(text: string): number {
  return text.replace(/\s+/g, "").length;
}

/** Indica si el PDF parece escaneado (sin capa de texto) y requiere OCR, que no está en el MVP (F5-T13). */
export function needsOcr(pages: readonly PliegoPage[], thresholds = OCR_THRESHOLDS): boolean {
  if (pages.length === 0) return true;
  const empty = pages.filter((page) => visibleChars(page.text) < thresholds.minCharsPerPage).length;
  return empty / pages.length > thresholds.maxEmptyPageRatio;
}

/** Numeración decimal («4», «4.2», «4.2.1.») o romana tras «CAPÍTULO»/«TÍTULO». */
const NUMBERED_HEADING = /^(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s+(\S.{2,118})$/u;
const CHAPTER_HEADING = /^(CAP[ÍI]TULO|T[ÍI]TULO|SECCI[ÓO]N)\s+([IVXLC]+|\d{1,2})\b[.:\-–\s]*(.{0,110})$/iu;
/** Líneas de índice: puntos guía o un número de página al final («4.2 CAPACIDAD ........ 34»). */
const TABLE_OF_CONTENTS_LINE = /(\.{4,}|…{2,}|\s\d{1,3}\s*$)/u;

function uppercaseRatio(text: string): number {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length === 0) return 0;
  return letters.filter((c) => c === c.toUpperCase() && c !== c.toLowerCase()).length / letters.length;
}

/** Decide si el título de una línea numerada parece un encabezado y no una frase de una lista. */
function looksLikeHeadingTitle(number: string, title: string): boolean {
  if (TABLE_OF_CONTENTS_LINE.test(title)) return false;
  if (uppercaseRatio(title) >= 0.6) return true;
  // Títulos en tipo oración: cortos, sin punto final y con numeración de al menos dos niveles («4.2 Garantías»).
  return (
    number.includes(".") &&
    title.length <= 80 &&
    !/[.;:,]$/.test(title) &&
    !/^(el|la|los|las|un|una)\s/i.test(title)
  );
}

/**
 * Detecta encabezados de sección por línea. Es una heurística: sirve para ubicar citas («sección 4.2.1»), no
 * para estructurar el documento. Omite las líneas del índice (puntos guía o número de página al final).
 */
export function detectSections(pages: readonly PliegoPage[]): PliegoSection[] {
  const sections: PliegoSection[] = [];
  for (const page of pages) {
    for (const rawLine of page.text.split("\n")) {
      const line = rawLine.replace(/\s+/g, " ").trim();
      if (line.length < 4 || line.length > 130) continue;

      const chapter = CHAPTER_HEADING.exec(line);
      if (chapter) {
        if (TABLE_OF_CONTENTS_LINE.test(line)) continue;
        const [, kind = "", number = "", rest = ""] = chapter;
        sections.push({
          number: number.toUpperCase(),
          title: rest.trim() || `${kind} ${number}`,
          page: page.number,
        });
        continue;
      }

      const numbered = NUMBERED_HEADING.exec(line);
      const [, number, title] = numbered ?? [];
      if (number !== undefined && title !== undefined && looksLikeHeadingTitle(number, title.trim())) {
        sections.push({ number, title: title.trim(), page: page.number });
      }
    }
  }
  return sections;
}

/** Sección vigente en una página: el último encabezado que aparece en esa página o antes. */
export function sectionAt(sections: readonly PliegoSection[], page: number): PliegoSection | undefined {
  let current: PliegoSection | undefined;
  for (const section of sections) {
    if (section.page > page) break;
    current = section;
  }
  return current;
}
