/**
 * Carga manual del pliego (F4-T05; SRS RF-017 a RF-020). SECOP no permite descargar los PDF de forma automática
 * (firewall con desafío JavaScript; fuentes-secop §5): la persona los descarga en su navegador y los sube aquí.
 *
 * - Valida firma, tamaño, páginas y cifrado, y extrae el texto por página (`PdfReader`, RF-018 y RF-020).
 * - La huella SHA-256 evita duplicados por proceso (RF-019) y es parte de la clave de caché del análisis.
 * - El PDF se guarda con nombre generado y nunca se devuelve por la API (RNF-022, RNF-023).
 */
import { createHash } from "node:crypto";
import { and, eq, like } from "drizzle-orm";
import type { Database } from "../infra/db/client.ts";
import { pliegoFiles, processDocuments, processes } from "../infra/db/schema.ts";
import type { PdfLimits, PdfReader, PdfRejection } from "./pdf-reader.ts";
import { PDF_REJECTION_MESSAGES } from "./pdf-reader.ts";
import type { PdfStore } from "./pdf-store.ts";

export type PliegoRole = "pliego" | "adenda";

export interface UploadedPliego {
  readonly id: string;
  readonly documentKey: string;
  readonly sha256: string;
  readonly pageCount: number;
  readonly needsOcr: boolean;
  readonly sectionCount: number;
  readonly processDocumentId: string | null;
}

export type UploadResult =
  | { readonly kind: "created" | "duplicate"; readonly file: UploadedPliego }
  | { readonly kind: "not-found" }
  | { readonly kind: "invalid-document" }
  | { readonly kind: "rejected"; readonly reason: PdfRejection; readonly message: string };

export interface UploadRequest {
  readonly portfolioId: string;
  readonly role: PliegoRole;
  /** Documento de la lista de SECOP al que corresponde el archivo (opcional, RF-017). */
  readonly processDocumentId?: string | undefined;
  readonly bytes: Uint8Array;
}

const view = (row: typeof pliegoFiles.$inferSelect): UploadedPliego => ({
  id: row.id,
  documentKey: row.documentKey,
  sha256: row.sha256,
  pageCount: row.pageCount,
  needsOcr: row.needsOcr,
  sectionCount: Array.isArray(row.sections) ? row.sections.length : 0,
  processDocumentId: row.processDocumentId,
});

export class PliegoUploadService {
  readonly #db: Database;
  readonly #reader: PdfReader;
  readonly #store: PdfStore;
  readonly #limits: PdfLimits;

  constructor(db: Database, reader: PdfReader, store: PdfStore, limits: PdfLimits) {
    this.#db = db;
    this.#reader = reader;
    this.#store = store;
    this.#limits = limits;
  }

  async upload(request: UploadRequest): Promise<UploadResult> {
    const [process] = await this.#db
      .select({ id: processes.id })
      .from(processes)
      .where(eq(processes.portfolioId, request.portfolioId))
      .limit(1);
    if (!process) return { kind: "not-found" };

    if (request.processDocumentId !== undefined) {
      const [document] = await this.#db
        .select({ id: processDocuments.id })
        .from(processDocuments)
        .where(
          and(eq(processDocuments.id, request.processDocumentId), eq(processDocuments.processId, process.id)),
        )
        .limit(1);
      if (!document) return { kind: "invalid-document" };
    }

    const sha256 = createHash("sha256").update(request.bytes).digest("hex");
    const [existing] = await this.#db
      .select()
      .from(pliegoFiles)
      .where(and(eq(pliegoFiles.processId, process.id), eq(pliegoFiles.sha256, sha256)))
      .limit(1);
    if (existing) return { kind: "duplicate", file: view(existing) };

    const read = await this.#reader.read(request.bytes, this.#limits);
    if (!read.ok)
      return { kind: "rejected", reason: read.reason, message: PDF_REJECTION_MESSAGES[read.reason] };

    await this.#store.save(sha256, request.bytes);

    const documentKey = await this.#nextKey(process.id, request.role);
    const values = {
      processId: process.id,
      processDocumentId: request.processDocumentId ?? null,
      documentKey,
      sha256,
      sizeBytes: request.bytes.length,
      pageCount: read.pageCount,
      needsOcr: read.needsOcr,
      pages: read.pages,
      sections: read.sections,
    };
    // Un pliego nuevo reemplaza al anterior del mismo proceso; las adendas se suman (adenda-1, adenda-2…).
    if (request.role === "pliego") {
      await this.#db
        .delete(pliegoFiles)
        .where(and(eq(pliegoFiles.processId, process.id), eq(pliegoFiles.documentKey, "pliego")));
    }
    const [row] = await this.#db.insert(pliegoFiles).values(values).returning();
    if (!row) throw new Error("No se guardó el pliego.");
    return { kind: "created", file: view(row) };
  }

  async list(portfolioId: string): Promise<UploadedPliego[] | null> {
    const [process] = await this.#db
      .select({ id: processes.id })
      .from(processes)
      .where(eq(processes.portfolioId, portfolioId))
      .limit(1);
    if (!process) return null;
    const rows = await this.#db
      .select()
      .from(pliegoFiles)
      .where(eq(pliegoFiles.processId, process.id))
      .orderBy(pliegoFiles.documentKey);
    return rows.map(view);
  }

  async #nextKey(processId: string, role: PliegoRole): Promise<string> {
    if (role === "pliego") return "pliego";
    const adendas = await this.#db
      .select({ key: pliegoFiles.documentKey })
      .from(pliegoFiles)
      .where(and(eq(pliegoFiles.processId, processId), like(pliegoFiles.documentKey, "adenda-%")));
    const numbers = adendas.map((a) => Number(a.key.slice("adenda-".length))).filter(Number.isInteger);
    return `adenda-${String(Math.max(0, ...numbers) + 1)}`;
  }
}
