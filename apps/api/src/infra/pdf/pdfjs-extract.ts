import { createRequire } from "node:module";
import { dirname } from "node:path";
import { detectSections, needsOcr } from "@licita/domain";
import type { PliegoPage } from "@licita/domain";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PdfReadResult } from "../../documents/pdf-reader.ts";

/** pdf.js exige barras normales y «/» final; `fs` las acepta también en Windows. */
const PDFJS_DIR = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json")).replaceAll(
  "\\",
  "/",
);
const CMAP_DIR = `${PDFJS_DIR}/cmaps/`;
const STANDARD_FONTS_DIR = `${PDFJS_DIR}/standard_fonts/`;

/**
 * Une los fragmentos de texto de pdf.js en líneas y limpia el resultado: quita caracteres de control (salvo
 * el salto de línea), que podrían ser secuencias de escape de terminal o romper el JSON y la base de datos.
 */
export function joinTextItems(items: readonly unknown[]): string {
  let text = "";
  for (const item of items) {
    if (typeof item !== "object" || item === null || !("str" in item)) continue;
    const { str, hasEOL } = item as { str: string; hasEOL?: boolean };
    text += str;
    if (hasEOL) text += "\n";
  }
  return text
    .toWellFormed()
    .normalize("NFC")
    .replace(/­/g, "") // guiones blandos
    .replace(/[^\S\n]+/g, " ")
    .replace(/[^\P{Cc}\n]/gu, "")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface ExtractLimits {
  readonly maxPages: number;
  /** Tope de caracteres del documento completo (defensa ante PDF con texto inflado). */
  readonly maxChars: number;
}

/**
 * Extrae el texto por página con pdf.js. Se ejecuta dentro de un worker (pdfjs-worker.ts) para poder
 * terminarlo si se pasa del tiempo o de la memoria: el análisis del PDF es trabajo síncrono de CPU.
 */
export async function extractWithPdfjs(bytes: Uint8Array, limits: ExtractLimits): Promise<PdfReadResult> {
  let task: ReturnType<typeof getDocument> | undefined;
  try {
    task = getDocument({
      data: bytes,
      cMapUrl: CMAP_DIR,
      cMapPacked: true,
      standardFontDataUrl: STANDARD_FONTS_DIR,
      // Contenido no confiable: sin formularios XFA, sin fuentes del sistema ni descargas, sin registros ruidosos.
      enableXfa: false,
      disableFontFace: true,
      useSystemFonts: false,
      useWorkerFetch: false,
      stopAtErrors: false,
      verbosity: 0,
    });
    const document = await task.promise;

    // El cifrado se decide con la lectura de pdf.js, no solo con bytes crudos (pdf.js abre en silencio los PDF
    // cifrados con contraseña de usuario vacía; RF-018 los rechaza igual).
    const { info } = await document.getMetadata();
    if ((info as { EncryptFilterName?: unknown }).EncryptFilterName)
      return { ok: false, reason: "encrypted" };
    if (document.numPages > limits.maxPages) return { ok: false, reason: "too-many-pages" };

    const pages: PliegoPage[] = [];
    let chars = 0;
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const content = await page.getTextContent({ includeMarkedContent: false });
      const text = joinTextItems(content.items);
      chars += text.length;
      if (chars > limits.maxChars) return { ok: false, reason: "unreadable" };
      pages.push({ number, text });
      page.cleanup();
    }
    return {
      ok: true,
      pageCount: document.numPages,
      pages,
      sections: detectSections(pages),
      needsOcr: needsOcr(pages),
    };
  } catch (error) {
    if ((error as { name?: unknown }).name === "PasswordException") return { ok: false, reason: "encrypted" };
    return { ok: false, reason: "unreadable" };
  } finally {
    await task?.destroy();
  }
}
