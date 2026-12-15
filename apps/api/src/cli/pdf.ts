/**
 * Lee un PDF local con el mismo lector que usará el análisis (F5-T03) y muestra un resumen:
 *   node apps/api/src/cli/pdf.ts <archivo.pdf> [--json <salida.json>]
 * Con --json guarda el texto por página para revisar o pre-anotar el conjunto dorado. Esa salida contiene el
 * texto del pliego: guárdela en la carpeta privada (../licita-evals), nunca en el repositorio (ADR-0021).
 */
import { readFile, writeFile } from "node:fs/promises";
import { ConfigError, loadConfig } from "../config.ts";
import { PDF_REJECTION_MESSAGES } from "../documents/pdf-reader.ts";
import { PdfjsReader } from "../infra/pdf/pdfjs-reader.ts";

const [file, flag, output] = process.argv.slice(2);

try {
  if (!file || (flag !== undefined && (flag !== "--json" || !output))) {
    console.error("Uso: node apps/api/src/cli/pdf.ts <archivo.pdf> [--json <salida.json>]");
    process.exitCode = 2;
  } else {
    const config = loadConfig(process.env);
    const bytes = new Uint8Array(await readFile(file));
    const result = await new PdfjsReader().read(bytes, {
      maxBytes: config.pdf.maxBytes,
      maxPages: config.pdf.maxPages,
    });
    if (!result.ok) {
      console.error(PDF_REJECTION_MESSAGES[result.reason]);
      process.exitCode = 1;
    } else {
      const chars = result.pages.reduce((sum, page) => sum + page.text.length, 0);
      console.warn(`Páginas: ${String(result.pageCount)} · caracteres: ${String(chars)}`);
      console.warn(
        result.needsOcr ? "Requiere OCR: el PDF no tiene capa de texto suficiente." : "Tiene capa de texto.",
      );
      console.warn(`Secciones detectadas: ${String(result.sections.length)}`);
      for (const section of result.sections.slice(0, 40)) {
        console.warn(`  pág. ${String(section.page).padStart(3)}  ${section.number} ${section.title}`);
      }
      if (output) {
        await writeFile(output, JSON.stringify({ file, ...result }, null, 2), "utf8");
        console.warn(`Texto por página guardado en ${output}`);
      }
    }
  }
} catch (error) {
  console.error(error instanceof ConfigError ? error.message : error);
  process.exitCode = 1;
}
