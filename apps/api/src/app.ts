import Fastify from "fastify";
import type { FastifyError, FastifyInstance, FastifyServerOptions } from "fastify";
import type { AnalysisService } from "./analysis/analysis-service.ts";
import type { CompanyProfileService } from "./companies/profile-service.ts";
import type { PliegoUploadService } from "./documents/pliego-upload.ts";
import { registerAnalysisRoutes } from "./http/analysis-routes.ts";
import { registerPliegoRoutes } from "./http/pliego-routes.ts";
import { registerProcessRoutes } from "./http/process-routes.ts";
import type { ProcessRoutesOptions } from "./http/process-routes.ts";
import { registerProfileRoutes } from "./http/profile-routes.ts";
import { LOOPBACK_HOSTNAMES, registerRequestGuards } from "./http/request-guards.ts";

export interface AppOptions {
  readonly logger?: FastifyServerOptions["logger"];
  /** Si se omite, las rutas del perfil no se registran (p. ej. en la prueba de humo). */
  readonly profileService?: CompanyProfileService;
  /** Carga de pliegos (F4-T05) y su tamaño máximo en bytes. */
  readonly pliegos?: { readonly service: PliegoUploadService; readonly maxBytes: number };
  /** Análisis del pliego y compatibilidad (F5-T06, F5-T07). */
  readonly analysisService?: AnalysisService;
  /** Búsqueda y ficha de procesos (F4-T07). */
  readonly processes?: ProcessRoutesOptions;
  /** Nombres de host aceptados en la cabecera `Host` (por defecto, solo loopback). */
  readonly allowedHostnames?: readonly string[];
}

/**
 * Construye la aplicación Fastify sin abrir el puerto, para poder probarla con `app.inject()`.
 * Las rutas de negocio se registran aquí a medida que se implementan los casos de uso.
 */
export function buildApp(options: AppOptions = {}): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? false,
  });

  registerRequestGuards(app, options.allowedHostnames ?? LOOPBACK_HOSTNAMES);

  // Los errores 5xx no exponen detalles internos (ASVS V7.4.1) y el log no recibe el mensaje ni los
  // parámetros del error: un DrizzleQueryError lleva el perfil completo en `params` (RNF-042, SEC-002).
  app.setErrorHandler((error: FastifyError, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) {
      request.log.error(safeErrorFields(error), "error no controlado");
      return reply
        .code(500)
        .send({ error: "INTERNAL", message: "Ocurrió un error interno. Intente de nuevo." });
    }
    return reply.code(status).send({ error: error.code, message: error.message });
  });

  app.get("/health", () => ({ status: "ok" }));

  if (options.profileService) registerProfileRoutes(app, options.profileService);
  if (options.processes) registerProcessRoutes(app, options.processes);
  if (options.analysisService) registerAnalysisRoutes(app, options.analysisService);
  if (options.pliegos) registerPliegoRoutes(app, options.pliegos.service, options.pliegos.maxBytes);

  return app;
}

/** Campos de un error que se pueden registrar sin riesgo: tipo y códigos, nunca mensaje, pila ni parámetros. */
export function safeErrorFields(error: unknown): Record<string, string> {
  const fields: Record<string, string> = {};
  if (error instanceof Error) fields["errorName"] = error.name;
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === "string") fields["errorCode"] = code;
  const cause = (error as { cause?: { code?: unknown; name?: unknown } } | null)?.cause;
  if (typeof cause?.code === "string") fields["causeCode"] = cause.code;
  if (typeof cause?.name === "string") fields["causeName"] = cause.name;
  return fields;
}
