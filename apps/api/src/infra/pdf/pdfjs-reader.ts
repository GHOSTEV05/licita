import { createRequire } from "node:module";
import { dirname } from "node:path";
import { detectSections, needsOcr } from "@licita/domain";
import type { PliegoPage } from "@licita/domain";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PdfLimits, PdfReadResult, PdfReader } from "../../documents/pdf-reader.ts";

const PDF_SIGNATURE = "%PDF-";
/** 🟡 PROVISIONAL: 60 s alcanzan para 300 páginas de texto; se ajusta con el mini conjunto dorado. */
const DEFAULT_MAX_MILLIS = 60_000;

/** Carpeta de recursos de pdfjs-dist (CMaps y fuentes estándar), para extraer bien textos con fuentes CID. */
/** pdf.js exige barras normales y «/» final; `fs` las acepta también en Windows. */
const PDFJS_DIR = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json")).replaceAll(
  "\\",
  "/",
);
const CMAP_DIR = `${PDFJS_DIR}/cmaps/`;
const STANDARD_FONTS_DIR = `${PDFJS_DIR}/standard_fonts/`;

/** Verifica la firma `%PDF-` en los primeros 1024 bytes (la especificación permite basura antes). */
export function hasPdfSignature(bytes: Uint8Array): boolean {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return head.includes(PDF_SIGNATURE);
}

/**
 * Detecta un diccionario de cifrado (`/Encrypt`) en el tráiler. pdf.js abre en silencio los PDF cifrados con
 * contraseña de usuario vacía; RF-018 pide rechazarlos igual, porque suelen restringir la copia de texto.
 */
export function hasEncryptDictionary(bytes: Uint8Array): boolean {
  const tail = new TextDecoder("latin1").decode(bytes.subarray(Math.max(0, bytes.length - 4096)));
  return /\/Encrypt\s+(\d+\s+\d+\s+R|<<)/.test(tail);
}

/** Une los fragmentos de texto de pdf.js en líneas, respetando los saltos de línea que marca el PDF. */
function joinTextItems(items: readonly unknown[]): string {
  let text = "";
  for (const item of items) {
    if (typeof item !== "object" || item === null || !("str" in item)) continue;
    const { str, hasEOL } = item as { str: string; hasEOL?: boolean };
    text += str;
    if (hasEOL) text += "\n";
  }
  return text
    .normalize("NFC")
    .replace(/­/g, "") // guiones blandos
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Adaptador de pdf.js (Mozilla, Apache-2.0). 🟡 PROVISIONAL: librería intercambiable detrás de `PdfReader`. */
export class PdfjsReader implements PdfReader {
  async read(bytes: Uint8Array, limits: PdfLimits): Promise<PdfReadResult> {
    if (!hasPdfSignature(bytes)) return { ok: false, reason: "not-pdf" };
    if (bytes.length > limits.maxBytes) return { ok: false, reason: "too-large" };
    if (hasEncryptDictionary(bytes)) return { ok: false, reason: "encrypted" };

    const deadline = Date.now() + (limits.maxMillis ?? DEFAULT_MAX_MILLIS);
    let task: ReturnType<typeof getDocument> | undefined;
    try {
      // pdf.js transfiere (y vacía) el buffer que recibe: se le pasa una copia.
      task = getDocument({
        data: bytes.slice(),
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
      if (document.numPages > limits.maxPages) return { ok: false, reason: "too-many-pages" };

      const pages: PliegoPage[] = [];
      for (let number = 1; number <= document.numPages; number++) {
        if (Date.now() > deadline) return { ok: false, reason: "too-slow" };
        const page = await document.getPage(number);
        const content = await page.getTextContent({ includeMarkedContent: false });
        pages.push({ number, text: joinTextItems(content.items) });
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
      if ((error as { name?: unknown }).name === "PasswordException")
        return { ok: false, reason: "encrypted" };
      return { ok: false, reason: "unreadable" };
    } finally {
      await task?.destroy();
    }
  }
}
