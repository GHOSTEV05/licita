/**
 * Conjunto dorado de evals (F5-T01, F5-T08; evals/guia-anotacion.md; ADR-0021): formato de las anotaciones y
 * carga de los casos desde una carpeta.
 *
 * Estructura de un conjunto (`<base>/<conjunto>/`):
 *
 * ```text
 * anotaciones/<portafolio>.json          respuesta correcta (formatVersion 1, bloque `extraction`)
 * pdf/<portafolio>/<fileName>            PDF del pliego y sus adendas (solo en la carpeta privada)
 * texto/<portafolio>/<key>.json          opcional: texto por página ya extraído ({ pages: [{ number, text }] },
 *                                        p. ej. la salida de `npm run pdf:inspect -- --json`); si existe, se usa
 *                                        en lugar del PDF (así el ejemplo ficticio del repo no necesita PDF)
 * predicciones/<portafolio>.json         opcional: salida que devuelve el cliente falso (`FakeLlmClient`); si no
 *                                        existe, el cliente falso devuelve la anotación (modo «oráculo»)
 * ```
 */
import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { pliegoExtractionSchema } from "@licita/domain";
import type { PliegoExtraction, PliegoPage } from "@licita/domain";
import { z } from "zod";
import type { PdfLimits, PdfReader } from "../documents/pdf-reader.ts";

export const ANNOTATION_FORMAT_VERSION = 1;

/** Mismas reglas que la clave de documento del análisis (pliego-input.ts). */
const DOCUMENT_KEY = /^[a-z0-9-]{1,40}$/;
const PORTFOLIO_ID = /^[A-Za-z0-9.-]{1,60}$/;

export const ANNOTATION_ORIGINS = ["humana", "preanotada-verificada"] as const;

export const annotationSchema = z
  .object({
    formatVersion: z.literal(ANNOTATION_FORMAT_VERSION),
    /** Comentario libre del archivo (el ejemplo ficticio lo usa para avisar que no es real). */
    _comment: z.string().max(400).optional(),
    process: z
      .object({
        portfolioId: z.string().regex(PORTFOLIO_ID),
        modality: z.string().min(3).max(120),
        secopUrl: z.url({ protocol: /^https$/ }).optional(),
      })
      .strict(),
    documents: z
      .array(
        z
          .object({
            key: z.string().regex(DOCUMENT_KEY),
            role: z.enum(["pliego-definitivo", "invitacion", "adenda"]),
            secopDocumentId: z.string().max(40).optional(),
            fileName: z.string().min(1).max(200),
            sha256: z.string().regex(/^[0-9a-f]{64}$/),
            pages: z.number().int().min(1).max(5000),
          })
          .strict(),
      )
      .min(1)
      .max(10),
    extraction: pliegoExtractionSchema,
    annotation: z
      .object({
        annotator: z.string().min(1).max(10),
        date: z.iso.date(),
        minutes: z.number().int().min(0),
        origin: z.enum(ANNOTATION_ORIGINS),
      })
      .strict(),
    notes: z.string().max(2000).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const keys = new Set(value.documents.map((document) => document.key));
    if (keys.size !== value.documents.length) {
      ctx.addIssue({ code: "custom", path: ["documents"], message: "hay claves de documento repetidas" });
    }
    for (const { path, citation } of citationsOf(value.extraction)) {
      if (!keys.has(citation.document)) {
        ctx.addIssue({
          code: "custom",
          path: ["extraction", ...path.split(".")],
          message: `la cita usa el documento «${citation.document}», que no está en «documents»`,
        });
      }
    }
  });

export type Annotation = z.infer<typeof annotationSchema>;

/** Todas las citas de una extracción con la ruta de su elemento. */
export function citationsOf(
  extraction: PliegoExtraction,
): { path: string; citation: PliegoExtraction["schedule"][number]["citations"][number] }[] {
  const items: { path: string; citations: PliegoExtraction["schedule"][number]["citations"] }[] = [
    ...(extraction.budget ? [{ path: "budget", citations: extraction.budget.citations }] : []),
    ...extraction.schedule.map((e, i) => ({ path: `schedule.${String(i)}`, citations: e.citations })),
    ...extraction.requirements.map((r, i) => ({ path: `requirements.${String(i)}`, citations: r.citations })),
    ...extraction.scoringFactors.map((f, i) => ({
      path: `scoringFactors.${String(i)}`,
      citations: f.citations,
    })),
    ...(extraction.totalPoints ? [{ path: "totalPoints", citations: extraction.totalPoints.citations }] : []),
    ...(extraction.pluralBidders
      ? [{ path: "pluralBidders", citations: extraction.pluralBidders.citations }]
      : []),
  ];
  return items.flatMap(({ path, citations }) => citations.map((citation) => ({ path, citation })));
}

/** Texto por página de un documento, guardado en `texto/<portafolio>/<key>.json`. */
const pagesFileSchema = z.object({
  pages: z
    .array(z.object({ number: z.number().int().min(1), text: z.string() }))
    .min(1)
    .max(5000),
});

export interface LoadedDocument {
  readonly key: string;
  readonly sha256: string;
  readonly pages: readonly PliegoPage[];
  /** De dónde salió el texto. */
  readonly source: "texto" | "pdf";
}

export interface GoldenCase {
  readonly file: string;
  readonly annotation: Annotation;
  readonly documents: readonly LoadedDocument[];
  /** Salida preparada para el cliente falso, si existe `predicciones/<portafolio>.json` (sin validar). */
  readonly prediction: unknown;
  /** Avisos de carga que no impiden evaluar (p. ej. el SHA-256 del PDF no coincide con la anotación). */
  readonly warnings: readonly string[];
}

export interface CaseLoadError {
  readonly file: string;
  readonly message: string;
}

export interface LoadedSet {
  readonly directory: string;
  readonly cases: readonly GoldenCase[];
  readonly errors: readonly CaseLoadError[];
}

export interface LoadOptions {
  /** Lector de PDF (el mismo del producto); solo se usa si no hay texto ya extraído. */
  readonly pdfReader?: PdfReader;
  readonly pdfLimits?: PdfLimits;
}

const exists = async (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8")) as unknown;
}

function formatIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 8)
    .map((issue) => `${issue.path.join(".") || "(raíz)"}: ${issue.message}`)
    .join("; ");
}

/** Carga y valida todas las anotaciones de un conjunto con el texto de sus documentos. */
export async function loadGoldenSet(directory: string, options: LoadOptions = {}): Promise<LoadedSet> {
  const annotationsDir = join(directory, "anotaciones");
  if (!(await exists(annotationsDir))) {
    return {
      directory,
      cases: [],
      errors: [{ file: annotationsDir, message: "no existe la carpeta «anotaciones»" }],
    };
  }
  const files = (await readdir(annotationsDir)).filter((name) => name.endsWith(".json")).sort();
  const cases: GoldenCase[] = [];
  const errors: CaseLoadError[] = [];
  for (const name of files) {
    const file = join(annotationsDir, name);
    try {
      cases.push(await loadCase(directory, file, options));
    } catch (error) {
      errors.push({ file, message: error instanceof Error ? error.message : String(error) });
    }
  }
  return { directory, cases, errors };
}

async function loadCase(directory: string, file: string, options: LoadOptions): Promise<GoldenCase> {
  const parsed = annotationSchema.safeParse(await readJson(file));
  if (!parsed.success) throw new Error(`anotación inválida: ${formatIssues(parsed.error)}`);
  const annotation = parsed.data;
  const id = annotation.process.portfolioId;
  const warnings: string[] = [];

  const documents: LoadedDocument[] = [];
  for (const document of annotation.documents) {
    const textFile = join(directory, "texto", id, `${document.key}.json`);
    if (await exists(textFile)) {
      const pages = pagesFileSchema.safeParse(await readJson(textFile));
      if (!pages.success) throw new Error(`texto inválido en ${textFile}: ${formatIssues(pages.error)}`);
      documents.push({
        key: document.key,
        sha256: document.sha256,
        pages: pages.data.pages,
        source: "texto",
      });
      continue;
    }
    const pdfFile = join(directory, "pdf", id, document.fileName);
    if (!(await exists(pdfFile))) {
      throw new Error(`falta el texto o el PDF del documento «${document.key}» (${pdfFile})`);
    }
    if (!options.pdfReader || !options.pdfLimits) {
      throw new Error(`el documento «${document.key}» es un PDF y no se configuró el lector de PDF`);
    }
    const bytes = new Uint8Array(await readFile(pdfFile));
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== document.sha256) {
      warnings.push(`El SHA-256 de «${document.fileName}» no coincide con la anotación.`);
    }
    const result = await options.pdfReader.read(bytes, options.pdfLimits);
    if (!result.ok) throw new Error(`no se pudo leer «${document.fileName}»: ${result.reason}`);
    if (result.pageCount !== document.pages) {
      warnings.push(
        `«${document.fileName}» tiene ${String(result.pageCount)} páginas; la anotación dice ${String(document.pages)}.`,
      );
    }
    documents.push({ key: document.key, sha256, pages: result.pages, source: "pdf" });
  }

  const predictionFile = join(directory, "predicciones", `${id}.json`);
  const prediction = (await exists(predictionFile)) ? await readJson(predictionFile) : undefined;
  return { file, annotation, documents, prediction, warnings };
}
