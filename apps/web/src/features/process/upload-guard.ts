/**
 * Validación de la carga del pliego en el servidor de la web (Route Handler de /procesos/[id]/pliego; RF-017,
 * RF-018). Lógica pura para probarla sin Next.
 *
 * El Route Handler no pasa por `proxy.ts` (que guarda el cuerpo en memoria y lo corta a 10 MB), así que repite aquí
 * la lista blanca de `Host` (AM-20) y además exige que `Origin` coincida con `Host` (CSRF: un formulario de otro
 * sitio puede enviar un POST, pero no con nuestro Origin).
 */
import { isAllowedHost } from "@/lib/host";
import type { CallResult, UploadedPliego } from "@/server/licita-api";

/** 🟡 PROVISIONAL: igual al PDF_MAX_BYTES por defecto de la API (30 MB, RF-018); la API vuelve a validarlo. */
export const PLIEGO_MAX_BYTES = 30 * 1024 * 1024;

const PORTFOLIO_ID = /^CO1\.BDOS\.\d{1,20}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface UploadRequestInfo {
  readonly host: string | null;
  readonly origin: string | null;
  readonly secFetchSite: string | null;
  readonly contentType: string | null;
  readonly contentLength: string | null;
  readonly portfolioId: string;
  readonly role: string | null;
  readonly documentId: string | null;
}

export type UploadCheck =
  | {
      readonly ok: true;
      readonly role: "pliego" | "adenda";
      readonly documentId: string | undefined;
    }
  | { readonly ok: false; readonly status: number; readonly message: string };

const fail = (status: number, message: string): UploadCheck => ({ ok: false, status, message });

/** `true` si `Origin` es exactamente el mismo esquema http(s) + host + puerto que `Host`. */
export function isSameOrigin(origin: string | null, host: string | null): boolean {
  if (!origin || !host || origin === "null") return false;
  try {
    const url = new URL(origin);
    return (url.protocol === "http:" || url.protocol === "https:") && url.host === host.trim().toLowerCase();
  } catch {
    return false;
  }
}

export function checkUploadRequest(info: UploadRequestInfo, maxBytes = PLIEGO_MAX_BYTES): UploadCheck {
  if (!isAllowedHost(info.host)) return fail(421, "Host no permitido.");
  if (
    !isSameOrigin(info.origin, info.host) ||
    (info.secFetchSite !== null && info.secFetchSite !== "same-origin")
  ) {
    return fail(403, "La carga solo se acepta desde la ficha del proceso en Licita.");
  }
  if (!PORTFOLIO_ID.test(info.portfolioId)) return fail(404, "No existe ese proceso.");

  const role = info.role ?? "pliego";
  if (role !== "pliego" && role !== "adenda")
    return fail(400, "Indique si el archivo es el pliego o una adenda.");
  const documentId = info.documentId === null || info.documentId === "" ? undefined : info.documentId;
  if (documentId !== undefined && !UUID.test(documentId)) {
    return fail(400, "El documento de SECOP elegido no es válido. Recargue la página.");
  }

  if (!/^application\/pdf(\s*;|$)/i.test(info.contentType ?? "")) {
    return fail(415, "Seleccione un archivo PDF.");
  }
  if (info.contentLength !== null) {
    const length = Number(info.contentLength);
    if (!Number.isInteger(length) || length < 0) return fail(400, "La petición de carga no es válida.");
    if (length === 0) return fail(400, "El archivo está vacío. Seleccione el PDF del pliego.");
    if (length > maxBytes) return fail(413, tooLargeMessage(maxBytes));
  }
  return { ok: true, role, documentId };
}

export function tooLargeMessage(maxBytes = PLIEGO_MAX_BYTES): string {
  return `El PDF supera el tamaño máximo de ${String(Math.floor(maxBytes / (1024 * 1024)))} MB.`;
}

/**
 * Lee el cuerpo sin pasar de `maxBytes` (el `Content-Length` puede faltar o mentir). Devuelve `null` si se pasa.
 */
export async function readLimited(
  body: ReadableStream<Uint8Array> | null,
  maxBytes = PLIEGO_MAX_BYTES,
): Promise<Uint8Array<ArrayBuffer> | null> {
  if (body === null) return new Uint8Array(0);
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export interface UploadReply {
  readonly status: number;
  readonly body: { readonly ok: boolean; readonly message: string };
}

/** Respuesta de la API → mensaje claro en español para la persona. */
export function uploadReply(result: CallResult<UploadedPliego>, role: "pliego" | "adenda"): UploadReply {
  if (result.ok) {
    const file = result.data;
    const what = role === "pliego" ? "el pliego" : `la ${file.documentKey.replace("-", " ")}`;
    const pages = file.pageCount === 1 ? "1 página" : `${String(file.pageCount)} páginas`;
    if (file.duplicate) {
      return {
        status: 200,
        body: { ok: true, message: "Este archivo ya estaba cargado en el proceso; no se duplicó." },
      };
    }
    const ocr = file.needsOcr
      ? " El PDF no tiene texto seleccionable (parece escaneado): Licita aún no puede analizarlo."
      : "";
    return { status: 201, body: { ok: true, message: `Se cargó ${what} (${pages}).${ocr}` } };
  }
  switch (result.kind) {
    case "unavailable":
      return {
        status: 502,
        body: {
          ok: false,
          message:
            "No se pudo conectar con la API de Licita. Verifique que esté en ejecución y vuelva a intentar.",
        },
      };
    case "not-found":
      return { status: 404, body: { ok: false, message: result.message ?? "No existe ese proceso." } };
    case "rejected":
      // Fastify responde el exceso de tamaño con un mensaje propio en inglés.
      if (result.status === 413) return { status: 413, body: { ok: false, message: tooLargeMessage() } };
      return {
        status: result.status ?? 400,
        body: { ok: false, message: result.message ?? "La API rechazó el archivo." },
      };
    case "unexpected":
      // 503: la API está ocupada leyendo otros PDF (SEC-108); su mensaje dice cuándo reintentar.
      if (result.status === 503 && result.message !== null) {
        return { status: 503, body: { ok: false, message: result.message } };
      }
      return {
        status: 502,
        body: { ok: false, message: "La API no pudo procesar el archivo. Intente de nuevo en un momento." },
      };
  }
}
