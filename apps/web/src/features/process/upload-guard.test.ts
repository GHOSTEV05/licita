import { describe, expect, it } from "vitest";
import { checkUploadRequest, isSameOrigin, readLimited, uploadReply } from "./upload-guard";
import type { UploadRequestInfo } from "./upload-guard";

const VALID: UploadRequestInfo = {
  host: "127.0.0.1:3000",
  origin: "http://127.0.0.1:3000",
  secFetchSite: "same-origin",
  contentType: "application/pdf",
  contentLength: "1024",
  portfolioId: "CO1.BDOS.9000010",
  role: "pliego",
  documentId: null,
};

const status = (info: Partial<UploadRequestInfo>, max?: number) => {
  const result = checkUploadRequest({ ...VALID, ...info }, max);
  return result.ok ? 200 : result.status;
};

describe("carga del pliego en el servidor de la web", () => {
  it("acepta una carga válida del mismo origen", () => {
    expect(checkUploadRequest(VALID)).toEqual({ ok: true, role: "pliego", documentId: undefined });
    expect(
      checkUploadRequest({ ...VALID, role: "adenda", documentId: "0b5c3c3e-1f0a-4d3e-9c1b-2a6f5e4d3c2b" }),
    ).toEqual({ ok: true, role: "adenda", documentId: "0b5c3c3e-1f0a-4d3e-9c1b-2a6f5e4d3c2b" });
  });

  it("rechaza un Host ajeno (DNS rebinding, AM-20)", () => {
    expect(status({ host: "evil.example:3000", origin: "http://evil.example:3000" })).toBe(421);
  });

  it("rechaza Origin distinto, ausente o de otro sitio (CSRF)", () => {
    expect(status({ origin: "http://evil.example" })).toBe(403);
    expect(status({ origin: "http://127.0.0.1:4000" })).toBe(403);
    expect(status({ origin: null })).toBe(403);
    expect(status({ origin: "null" })).toBe(403);
    expect(status({ secFetchSite: "cross-site" })).toBe(403);
    expect(status({ secFetchSite: "same-site" })).toBe(403);
    expect(status({ secFetchSite: null })).toBe(200);
  });

  it("valida el proceso, el rol y el documento", () => {
    expect(status({ portfolioId: "../../admin" })).toBe(404);
    expect(status({ role: "contrato" })).toBe(400);
    expect(status({ documentId: "1; drop table" })).toBe(400);
    expect(status({ role: null, documentId: "" })).toBe(200);
  });

  it("exige application/pdf y respeta el tamaño máximo", () => {
    expect(status({ contentType: "multipart/form-data; boundary=x" })).toBe(415);
    expect(status({ contentType: null })).toBe(415);
    expect(status({ contentType: "application/pdf; charset=binary" })).toBe(200);
    expect(status({ contentLength: "2048" }, 1024)).toBe(413);
    expect(status({ contentLength: "0" })).toBe(400);
    expect(status({ contentLength: "-1" })).toBe(400);
    expect(status({ contentLength: null })).toBe(200);
  });

  it("compara el origen completo (esquema, host y puerto)", () => {
    expect(isSameOrigin("http://localhost:3100", "localhost:3100")).toBe(true);
    expect(isSameOrigin("ftp://localhost:3100", "localhost:3100")).toBe(false);
  });
});

const stream = (...chunks: number[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const size of chunks) controller.enqueue(new Uint8Array(size).fill(1));
      controller.close();
    },
  });

describe("lectura acotada del cuerpo", () => {
  it("une los fragmentos y corta si se pasa del máximo aunque Content-Length mienta", async () => {
    expect((await readLimited(stream(3, 4), 10))?.byteLength).toBe(7);
    expect(await readLimited(stream(6, 6), 10)).toBeNull();
    expect((await readLimited(null, 10))?.byteLength).toBe(0);
  });
});

describe("mensajes de la carga", () => {
  const file = { id: "p1", documentKey: "pliego", pageCount: 3, needsOcr: false, processDocumentId: null };

  it("informa lo cargado, los duplicados y el PDF escaneado", () => {
    expect(uploadReply({ ok: true, status: 201, data: file }, "pliego").body.message).toBe(
      "Se cargó el pliego (3 páginas).",
    );
    expect(
      uploadReply(
        { ok: true, status: 201, data: { ...file, documentKey: "adenda-2", pageCount: 1 } },
        "adenda",
      ).body.message,
    ).toBe("Se cargó la adenda 2 (1 página).");
    expect(
      uploadReply({ ok: true, status: 200, data: { ...file, duplicate: true } }, "pliego").body.message,
    ).toMatch(/ya estaba cargado/);
    expect(
      uploadReply({ ok: true, status: 201, data: { ...file, needsOcr: true } }, "pliego").body.message,
    ).toMatch(/escaneado/);
  });

  it("muestra el motivo de rechazo de la API y traduce los errores técnicos", () => {
    const rejected = uploadReply(
      { ok: false, kind: "rejected", status: 422, message: "El archivo no es un PDF." },
      "pliego",
    );
    expect(rejected).toEqual({ status: 422, body: { ok: false, message: "El archivo no es un PDF." } });
    expect(
      uploadReply(
        { ok: false, kind: "rejected", status: 413, message: "Request body is too large" },
        "pliego",
      ).body.message,
    ).toMatch(/30 MB/);
    expect(
      uploadReply({ ok: false, kind: "unavailable", status: null, message: null }, "pliego").status,
    ).toBe(502);
    // Lector ocupado (SEC-108): se muestra el mensaje de la API, que dice cuándo reintentar.
    expect(
      uploadReply(
        { ok: false, kind: "unexpected", status: 503, message: "Vuelva a cargar el archivo en un minuto." },
        "pliego",
      ),
    ).toEqual({ status: 503, body: { ok: false, message: "Vuelva a cargar el archivo en un minuto." } });
    expect(
      uploadReply({ ok: false, kind: "unexpected", status: 500, message: "Internal" }, "pliego").status,
    ).toBe(502);
  });
});
