import type { NextRequest } from "next/server";
import {
  checkUploadRequest,
  readLimited,
  tooLargeMessage,
  uploadReply,
} from "@/features/process/upload-guard";
import { uploadPliego } from "@/server/licita-api";

/**
 * Carga del pliego o de una adenda desde la ficha (F6-T04; RF-017, RF-018). El navegador envía el PDF crudo
 * (`application/pdf`) y este manejador lo reenvía a la API, que nunca se expone al navegador (AM-05).
 *
 * No es una server action porque esas limitan el cuerpo a 1 MB; y está excluido de `proxy.ts`, que guarda el
 * cuerpo en memoria y lo corta a 10 MB, así que aquí se validan el `Host`, el `Origin` y el tamaño.
 */
export async function POST(
  request: NextRequest,
  ctx: { readonly params: Promise<{ readonly portfolioId: string }> },
) {
  const { portfolioId } = await ctx.params;
  const headers = request.headers;
  const check = checkUploadRequest({
    host: headers.get("host"),
    origin: headers.get("origin"),
    secFetchSite: headers.get("sec-fetch-site"),
    contentType: headers.get("content-type"),
    contentLength: headers.get("content-length"),
    portfolioId,
    role: request.nextUrl.searchParams.get("role"),
    documentId: request.nextUrl.searchParams.get("documentId"),
  });
  if (!check.ok) return reply(check.status, { ok: false, message: check.message });

  const bytes = await readLimited(request.body);
  if (bytes === null) return reply(413, { ok: false, message: tooLargeMessage() });
  if (bytes.byteLength === 0) {
    return reply(400, { ok: false, message: "El archivo está vacío. Seleccione el PDF del pliego." });
  }

  const result = await uploadPliego(portfolioId, bytes, check.role, check.documentId);
  const { status, body } = uploadReply(result, check.role);
  return reply(status, body);
}

function reply(status: number, body: { readonly ok: boolean; readonly message: string }) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}
