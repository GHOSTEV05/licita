import type { FastifyInstance } from "fastify";
import type { Database } from "../infra/db/client.ts";
import { getProcessDetail, searchProcesses, searchQuerySchema } from "../processes/process-search.ts";

const PORTFOLIO_ID = /^CO1\.BDOS\.\d+$/;

export interface ProcessRoutesOptions {
  readonly db: Database;
  /** Sincroniza los documentos de SECOP si el proceso aún no tiene (bajo demanda; F4-T04). */
  readonly syncDocuments?: (portfolioId: string) => Promise<number>;
}

/**
 * Búsqueda y ficha (F4-T07): `GET /processes?…filtros` y `GET /processes/:portfolioId`.
 * Los errores de validación devuelven el campo y el mensaje; las consultas son parametrizadas.
 */
export function registerProcessRoutes(app: FastifyInstance, options: ProcessRoutesOptions): void {
  app.get("/processes", async (request, reply) => {
    const parsed = searchQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "VALIDATION",
        message: "Revise los filtros.",
        fieldErrors: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    return reply.header("cache-control", "no-store").send(await searchProcesses(options.db, parsed.data));
  });

  app.get<{ Params: { portfolioId: string } }>("/processes/:portfolioId", async (request, reply) => {
    const { portfolioId } = request.params;
    if (!PORTFOLIO_ID.test(portfolioId))
      return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese proceso." });
    let detail = await getProcessDetail(options.db, portfolioId);
    if (detail?.documents.length === 0 && options.syncDocuments) {
      // Si SODA falla, la ficha se muestra igual, sin documentos.
      const synced = await options.syncDocuments(portfolioId).catch(() => 0);
      if (synced > 0) detail = await getProcessDetail(options.db, portfolioId);
    }
    if (!detail) return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese proceso." });
    return reply.header("cache-control", "no-store").send(detail);
  });
}
