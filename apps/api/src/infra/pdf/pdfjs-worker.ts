/**
 * Worker que lee un PDF con pdf.js, aislado del proceso de la API (AM-06): el padre (PdfjsReader) lo termina
 * si se pasa del tiempo, y `resourceLimits` acota su memoria.
 */
import { parentPort, workerData } from "node:worker_threads";
import { extractWithPdfjs } from "./pdfjs-extract.ts";
import type { ExtractLimits } from "./pdfjs-extract.ts";

const { bytes, limits } = workerData as { bytes: Uint8Array; limits: ExtractLimits };
parentPort?.postMessage(await extractWithPdfjs(bytes, limits));
