import type { FastifyInstance } from "fastify";
import type { PliegoUploadService } from "../documents/pliego-upload.ts";

const PORTFOLIO_ID = /^CO1\.BDOS\.\d+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Params {
  portfolioId: string;
}
interface Query {
  role?: string;
  documentId?: string;
}

/**
 * Carga del pliego (F4-T05):
 * - `POST /processes/:portfolioId/pliegos?role=pliego|adenda[&documentId=<uuid>]` con el PDF como
 *   `application/pdf` (límite PDF_MAX_BYTES).
 * - `GET /processes/:portfolioId/pliegos`: lista sin el binario (RNF-023: ninguna ruta devuelve PDF).
 */
export function registerPliegoRoutes(
  app: FastifyInstance,
  service: PliegoUploadService,
  maxBytes: number,
): void {
  app.addContentTypeParser(
    "application/pdf",
    { parseAs: "buffer", bodyLimit: maxBytes },
    (_request, body, done) => {
      done(null, body);
    },
  );

  app.post<{ Params: Params; Querystring: Query }>(
    "/processes/:portfolioId/pliegos",
    { bodyLimit: maxBytes },
    async (request, reply) => {
      const { portfolioId } = request.params;
      const role = request.query.role ?? "pliego";
      const documentId = request.query.documentId;
      if (!PORTFOLIO_ID.test(portfolioId)) {
        return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese proceso." });
      }
      if ((role !== "pliego" && role !== "adenda") || (documentId !== undefined && !UUID.test(documentId))) {
        return reply.code(400).send({ error: "INVALID_REQUEST", message: "Parámetros de carga inválidos." });
      }
      if (!(request.body instanceof Buffer) || request.body.length === 0) {
        return reply.code(400).send({ error: "EMPTY_BODY", message: "Adjunte el PDF del pliego." });
      }

      const result = await service.upload({
        portfolioId,
        role,
        processDocumentId: documentId,
        // Vista sobre el mismo buffer, sin copiar 30 MB (el lector hace la única copia que necesita; SEC-108).
        bytes: new Uint8Array(
          request.body.buffer as ArrayBuffer,
          request.body.byteOffset,
          request.body.byteLength,
        ),
      });
      switch (result.kind) {
        case "created":
          return reply.code(201).send(result.file);
        case "duplicate":
          return reply.code(200).send({ ...result.file, duplicate: true });
        case "not-found":
          return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese proceso." });
        case "not-analyzable":
          return reply.code(409).send({
            error: "NOT_ANALYZABLE",
            message:
              "La modalidad de este proceso no se analiza en esta versión de Licita: no se carga el pliego.",
          });
        case "retention-expired":
          return reply.code(409).send({
            error: "RETENTION_EXPIRED",
            message:
              "Este proceso cerró hace más tiempo del que Licita conserva los pliegos: no se carga el pliego.",
          });
        case "invalid-document":
          return reply
            .code(400)
            .send({ error: "INVALID_DOCUMENT", message: "El documento no pertenece a este proceso." });
        case "rejected":
          // Con la cola de lecturas llena el archivo no tiene nada malo: 503 y se reintenta (SEC-108).
          if (result.reason === "busy") {
            return reply
              .code(503)
              .header("retry-after", "60")
              .send({ error: "PDF_READER_BUSY", reason: result.reason, message: result.message });
          }
          return reply
            .code(422)
            .send({ error: "PDF_REJECTED", reason: result.reason, message: result.message });
      }
    },
  );

  app.get<{ Params: Params }>("/processes/:portfolioId/pliegos", async (request, reply) => {
    const files = PORTFOLIO_ID.test(request.params.portfolioId)
      ? await service.list(request.params.portfolioId)
      : null;
    if (files === null)
      return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese proceso." });
    return reply.code(200).header("cache-control", "no-store").send({ files });
  });
}
