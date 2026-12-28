import type { FastifyInstance } from "fastify";
import type { AnalysisService } from "../analysis/analysis-service.ts";

const PORTFOLIO_ID = /^CO1\.BDOS\.\d+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Análisis del pliego (RF-022):
 * - `POST /processes/:portfolioId/analyses` (cuerpo `{}`): inicia el análisis y responde 202 con su id.
 * - `GET /analyses/:id`: estado y, si está completo, extracción, verificación y compatibilidad actual.
 */
export function registerAnalysisRoutes(app: FastifyInstance, service: AnalysisService): void {
  app.post<{ Params: { portfolioId: string } }>(
    "/processes/:portfolioId/analyses",
    { bodyLimit: 1024 },
    async (request, reply) => {
      if (!PORTFOLIO_ID.test(request.params.portfolioId)) {
        return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese proceso." });
      }
      const result = await service.start(request.params.portfolioId);
      switch (result.kind) {
        case "started":
        case "already-running":
          return reply.code(202).send({ id: result.id, status: result.status });
        case "existing":
          return reply.code(200).send({ id: result.id, status: result.status, reused: true });
        case "not-found":
          return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese proceso." });
        case "not-analyzable":
          return reply.code(409).send({
            error: "NOT_ANALYZABLE",
            message: "La modalidad de este proceso no se analiza en la demo (ADR-0012).",
          });
        case "retention-expired":
          return reply.code(409).send({
            error: "RETENTION_EXPIRED",
            message:
              "Este proceso cerró hace más tiempo del que Licita conserva los pliegos y sus análisis: ya no se analiza.",
          });
        case "no-pliego":
          return reply
            .code(409)
            .send({ error: "NO_PLIEGO", message: "Cargue primero el pliego del proceso." });
        case "limit-reached":
          return reply.code(429).send({
            error: "LIMIT_REACHED",
            message: "Se alcanzó el límite diario de análisis. Intente de nuevo mañana.",
          });
      }
    },
  );

  app.get<{ Params: { id: string } }>("/analyses/:id", async (request, reply) => {
    const view = UUID.test(request.params.id) ? await service.get(request.params.id) : null;
    if (!view) return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese análisis." });
    return reply.header("cache-control", "no-store").send(view);
  });
}
