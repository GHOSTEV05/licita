import type { FastifyInstance } from "fastify";
import { safeErrorFields } from "../app.ts";
import type { Database } from "../infra/db/client.ts";
import { getProcessDetail, searchProcesses, searchQuerySchema } from "../processes/process-search.ts";

const PORTFOLIO_ID = /^CO1\.BDOS\.\d+$/;
/** 🟡 PROVISIONAL: reintento si no hay documentos (10 min) y resincronización para ver adendas nuevas (6 h). */
const EMPTY_RETRY_MS = 10 * 60_000;
const RESYNC_MS = 6 * 3_600_000;
/** Sincronizaciones en curso por proceso (una sola a la vez). */
const inflight = new Map<string, Promise<number>>();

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
    // Sincroniza bajo demanda solo si nunca se intentó o el último intento es viejo, y una sola vez a la vez por
    // proceso: visitas repetidas (o una página ajena que las provoque) no multiplican consultas a SODA (SEC-106).
    const lastSync = detail?.documentsSyncedAt ? Date.parse(detail.documentsSyncedAt) : 0;
    const due = Date.now() - lastSync > (detail?.documents.length === 0 ? EMPTY_RETRY_MS : RESYNC_MS);
    if (detail && due && options.syncDocuments) {
      const sync = options.syncDocuments;
      const pending =
        inflight.get(portfolioId) ?? sync(portfolioId).finally(() => inflight.delete(portfolioId));
      inflight.set(portfolioId, pending);
      // Si SODA falla, la ficha se muestra igual, sin documentos.
      const synced = await pending.catch((error: unknown) => {
        request.log.warn(safeErrorFields(error), "no se sincronizaron los documentos");
        return 0;
      });
      if (synced > 0) detail = await getProcessDetail(options.db, portfolioId);
    }
    if (!detail) return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese proceso." });
    return reply.header("cache-control", "no-store").send(detail);
  });
}
