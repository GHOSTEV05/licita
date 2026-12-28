import type { FastifyInstance } from "fastify";

/**
 * Defensas de la API local sin inicio de sesión (auditoría 2026-12-15, SEC-001 y SEC-004; AM-20):
 *
 * - **Lista blanca de `Host`.** Contra el *DNS rebinding*: una página de `evil.example` que se vuelve a resolver a
 *   127.0.0.1 envía `Host: evil.example:3001` y se rechaza con 421.
 * - **`application/json` obligatorio al modificar datos.** Un sitio ajeno no puede enviar ese tipo sin una
 *   consulta previa (*preflight*) de CORS, y la API no habilita CORS. Se elimina además el parser `text/plain`,
 *   que permitía peticiones «simples» desde un formulario.
 * - **`Sec-Fetch-Site`.** Si el navegador declara que la petición viene de otro sitio, se rechaza (defensa extra).
 *
 * Quien llama legítimamente es el servidor de la web (Node), que envía `Host: 127.0.0.1:<puerto>` y JSON.
 */
export const LOOPBACK_HOSTNAMES: readonly string[] = ["127.0.0.1", "localhost", "[::1]"];

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
/** Única ruta que acepta un cuerpo application/pdf. */
const PDF_UPLOAD_PATH = /^\/processes\/CO1\.BDOS\.\d+\/pliegos(?:\?|$)/;
const ALLOWED_FETCH_SITES = new Set(["same-origin", "none"]);

/** Nombre de host de una cabecera `Host` (sin puerto), en minúsculas. Admite IPv6 entre corchetes. */
export function hostnameOf(hostHeader: string): string {
  const value = hostHeader.trim().toLowerCase();
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    return end === -1 ? value : value.slice(0, end + 1);
  }
  return value.split(":")[0] ?? value;
}

export function registerRequestGuards(
  app: FastifyInstance,
  allowedHostnames: readonly string[] = LOOPBACK_HOSTNAMES,
): void {
  const allowed = new Set(allowedHostnames.map((h) => h.toLowerCase()));
  app.removeContentTypeParser("text/plain");

  app.addHook("onRequest", async (request, reply) => {
    const host = request.headers.host;
    if (host === undefined || !allowed.has(hostnameOf(host))) {
      return reply.code(421).send({ error: "MISDIRECTED_REQUEST", message: "Host no permitido." });
    }

    const fetchSite = request.headers["sec-fetch-site"];
    if (typeof fetchSite === "string" && !ALLOWED_FETCH_SITES.has(fetchSite)) {
      return reply.code(403).send({ error: "CROSS_SITE", message: "Petición de otro sitio rechazada." });
    }

    if (MUTATING_METHODS.has(request.method)) {
      const contentType = request.headers["content-type"] ?? "";
      // La carga del pliego (F4-T05) envía el PDF crudo; application/pdf tampoco es un tipo «simple» de CORS.
      const isPdfUpload = PDF_UPLOAD_PATH.test(request.url) && /^application\/pdf(\s*;|$)/i.test(contentType);
      if (!isPdfUpload && !/^application\/json(\s*;|$)/i.test(contentType)) {
        return reply
          .code(415)
          .send({ error: "UNSUPPORTED_MEDIA_TYPE", message: "Envíe el cuerpo como application/json." });
      }
    }
    return undefined;
  });
}
