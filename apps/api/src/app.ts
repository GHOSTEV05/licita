import Fastify from "fastify";
import type { FastifyError, FastifyInstance, FastifyServerOptions } from "fastify";
import type { CompanyProfileService } from "./companies/profile-service.ts";
import { registerProfileRoutes } from "./http/profile-routes.ts";

export interface AppOptions {
  readonly logger?: FastifyServerOptions["logger"];
  /** Si se omite, las rutas del perfil no se registran (p. ej. en la prueba de humo). */
  readonly profileService?: CompanyProfileService;
}

/**
 * Construye la aplicación Fastify sin abrir el puerto, para poder probarla con `app.inject()`.
 * Las rutas de negocio se registran aquí a medida que se implementan los casos de uso.
 */
export function buildApp(options: AppOptions = {}): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? false,
  });

  // Los errores 5xx no exponen detalles internos (mensajes de PostgreSQL, rutas; ASVS V7.4.1).
  app.setErrorHandler((error: FastifyError, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) {
      request.log.error({ err: error }, "error no controlado");
      return reply
        .code(500)
        .send({ error: "INTERNAL", message: "Ocurrió un error interno. Intente de nuevo." });
    }
    return reply.code(status).send({ error: error.code, message: error.message });
  });

  app.get("/health", () => ({ status: "ok" }));

  if (options.profileService) registerProfileRoutes(app, options.profileService);

  return app;
}
