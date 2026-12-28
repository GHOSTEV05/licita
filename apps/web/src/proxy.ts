import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isCrossSiteSubresource } from "@/lib/fetch-metadata";
import { isAllowedHost } from "@/lib/host";

const text = (body: string, status: number) =>
  new NextResponse(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

/**
 * Antes de renderizar o ejecutar server actions:
 * - rechaza cualquier `Host` que no sea local (AM-20);
 * - rechaza los subrecursos que una página ajena pide a Licita (`Sec-Fetch-Site: cross-site` sin navegación de
 *   nivel superior; SEC-106).
 */
export function proxy(request: NextRequest) {
  const headers = request.headers;
  if (!isAllowedHost(headers.get("host"))) return text("Host no permitido.", 421);
  if (isCrossSiteSubresource(headers.get("sec-fetch-site"), headers.get("sec-fetch-mode"))) {
    return text("Petición de otro sitio rechazada.", 403);
  }
  return NextResponse.next();
}

/**
 * Todo menos la carga del pliego: con proxy, Next guarda el cuerpo en memoria y lo corta a 10 MB, y el pliego
 * llega hasta 30 MB. Ese Route Handler valida `Host`, `Origin` y `Sec-Fetch-Site` por su cuenta
 * (src/features/process/upload-guard.ts).
 */
export const config = {
  matcher: ["/((?!procesos/[^/]+/pliego$).*)"],
};
