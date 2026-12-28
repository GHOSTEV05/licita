import type { FastifyInstance, FastifyReply } from "fastify";
import type { CompanyProfileService, ProfileResult } from "../companies/profile-service.ts";

/** El perfil es un formulario: 64 KiB sobran y acotan el abuso (ASVS V13.1.3). */
const PROFILE_BODY_LIMIT = 64 * 1024;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `If-Match: "3"` (o `3`) → 3. Cualquier otro valor es inválido. */
const IF_MATCH = /^\s*"?(\d{1,9})"?\s*$/;

interface Params {
  companyId: string;
}

/**
 * Rutas del perfil de la empresa (CU-06):
 * - `GET  /companies/:companyId/profile` (responde con `ETag: "<versión>"`)
 * - `PUT  /companies/:companyId/profile` (cuerpo: el perfil completo; `If-Match` opcional con la versión)
 * - `POST /companies/:companyId/profile/restore` (cuerpo `{}`; valores de ejemplo, RF-037)
 *
 * Sin inicio de sesión en el MVP: solo responden para empresas de ejemplo (ver CompanyProfileRepository).
 * Las defensas de la API local (Host, JSON obligatorio) están en request-guards.ts (AM-20).
 * Nunca se escribe el perfil en los logs (RNF-042).
 */
export function registerProfileRoutes(app: FastifyInstance, service: CompanyProfileService): void {
  app.get<{ Params: Params }>("/companies/:companyId/profile", async (request, reply) => {
    if (!UUID.test(request.params.companyId)) return sendResult(reply, { kind: "not-found" });
    return sendResult(reply, await service.get(request.params.companyId));
  });

  app.put<{ Params: Params; Body: unknown }>(
    "/companies/:companyId/profile",
    { bodyLimit: PROFILE_BODY_LIMIT },
    async (request, reply) => {
      if (!UUID.test(request.params.companyId)) return sendResult(reply, { kind: "not-found" });
      const ifMatch = request.headers["if-match"];
      let expectedVersion: number | undefined;
      if (ifMatch !== undefined) {
        const match = IF_MATCH.exec(ifMatch);
        if (!match?.[1]) {
          return reply
            .code(400)
            .send({ error: "INVALID_IF_MATCH", message: "If-Match debe ser la versión del perfil." });
        }
        expectedVersion = Number(match[1]);
      }
      return sendResult(reply, await service.update(request.params.companyId, request.body, expectedVersion));
    },
  );

  app.post<{ Params: Params }>(
    "/companies/:companyId/profile/restore",
    { bodyLimit: 1024 },
    async (request, reply) => {
      if (!UUID.test(request.params.companyId)) return sendResult(reply, { kind: "not-found" });
      return sendResult(reply, await service.restoreSample(request.params.companyId));
    },
  );
}

function sendResult(reply: FastifyReply, result: ProfileResult): FastifyReply {
  switch (result.kind) {
    case "ok":
      return reply
        .code(200)
        .header("etag", `"${String(result.view.version)}"`)
        .header("cache-control", "no-store")
        .send(result.view);
    case "not-found":
      return reply
        .code(404)
        .send({ error: "NOT_FOUND", message: "No existe una empresa de ejemplo con ese identificador." });
    case "invalid-input":
      return reply.code(400).send({
        error: "VALIDATION",
        message: "Revise los campos marcados.",
        fieldErrors: result.errors,
      });
    case "version-conflict":
      return reply.code(409).send({
        error: "VERSION_CONFLICT",
        message: "Otra edición guardó cambios en el perfil. Recargue para ver la versión actual.",
      });
    case "stored-invalid":
      return reply.code(409).send({
        error: "STORED_PROFILE_INVALID",
        message: "El perfil guardado no cumple el formato actual. Restaure los valores de ejemplo.",
      });
  }
}
