import Fastify from "fastify";
import type { FastifyInstance, FastifyServerOptions } from "fastify";

export interface AppOptions {
  readonly logger?: FastifyServerOptions["logger"];
}

/**
 * Construye la aplicación Fastify sin abrir el puerto, para poder probarla con `app.inject()`.
 * Las rutas de negocio se registran aquí a medida que se implementan los casos de uso.
 */
export function buildApp(options: AppOptions = {}): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? false,
  });

  app.get("/health", () => ({ status: "ok" }));

  return app;
}
