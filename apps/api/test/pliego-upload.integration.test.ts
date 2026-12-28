/**
 * Carga del pliego por HTTP contra PostgreSQL real (F4-T05). Solo corre con TEST_DATABASE_URL «_test».
 */
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.ts";
import { LocalPdfStore } from "../src/documents/pdf-store.ts";
import { PliegoUploadService } from "../src/documents/pliego-upload.ts";
import { openDatabase } from "../src/infra/db/client.ts";
import type { DatabaseHandle } from "../src/infra/db/client.ts";
import { runMigrations } from "../src/infra/db/migrate.ts";
import { pliegoFiles, processDocuments, processes } from "../src/infra/db/schema.ts";
import { PdfjsReader } from "../src/infra/pdf/pdfjs-reader.ts";

const url = process.env["TEST_DATABASE_URL"];
const isTestDatabase = url !== undefined && new URL(url).pathname.endsWith("_test");
const PORTFOLIO = "CO1.BDOS.5550001";
const MAX_BYTES = 2 * 1024 * 1024;
const NOW = new Date("2027-06-01T12:00:00Z");

async function makePdf(lines: string[]): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage();
  lines.forEach((line, i) => {
    page.drawText(line, { x: 50, y: 780 - i * 16, size: 11, font });
  });
  return Buffer.from(await pdf.save());
}

describe.skipIf(!isTestDatabase)("carga del pliego (integración, F4-T05)", () => {
  let handle: DatabaseHandle;
  let storeDir: string;
  let app: ReturnType<typeof buildApp>;
  let documentId: string;

  beforeAll(async () => {
    if (!url) throw new Error("TEST_DATABASE_URL requerida");
    await runMigrations(url);
    handle = openDatabase(url, { maxConnections: 2 });
    storeDir = mkdtempSync(join(tmpdir(), "licita-pliegos-"));
    const service = new PliegoUploadService(
      handle.db,
      new PdfjsReader(),
      new LocalPdfStore(storeDir),
      { maxBytes: MAX_BYTES, maxPages: 50 },
      { pliegoRetentionMonths: 12, now: () => NOW },
    );
    app = buildApp({ pliegos: { service, maxBytes: MAX_BYTES } });
  });

  beforeEach(async () => {
    await handle.db.execute(sql`truncate table analyses, pliego_files, process_documents, processes cascade`);
    const [process] = await handle.db
      .insert(processes)
      .values({
        portfolioId: PORTFOLIO,
        secopProcessId: "CO1.REQ.5550001",
        entityName: "Entidad de prueba",
        title: "Proceso de prueba",
        modality: "Mínima cuantía",
        isSpecialRegime: false,
        isAnalyzable: true,
        isItSector: true,
        raw: {},
      })
      .returning({ id: processes.id });
    if (!process) throw new Error("no se creó el proceso");
    const [document] = await handle.db
      .insert(processDocuments)
      .values({
        processId: process.id,
        secopDocumentId: "1",
        fileName: "INVITACION.pdf",
        kind: "pliego_definitivo",
      })
      .returning({ id: processDocuments.id });
    documentId = document?.id ?? "";
  });

  afterAll(async () => {
    await app.close();
    await handle.close();
    rmSync(storeDir, { recursive: true, force: true });
  });

  const upload = (body: Buffer | string, query = "role=pliego", type = "application/pdf") =>
    app.inject({
      method: "POST",
      url: `/processes/${PORTFOLIO}/pliegos?${query}`,
      headers: { "content-type": type },
      payload: body,
    });

  it("rechaza la carga en una modalidad que no se analiza (RF-015, UML-10)", async () => {
    await handle.db.execute(sql`update processes set is_analyzable = false`);
    const stored = readdirSync(storeDir).length;
    const response = await upload(await makePdf(["INVITACION PUBLICA"]));
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ error: "NOT_ANALYZABLE" });
    expect(readdirSync(storeDir)).toHaveLength(stored);
  });

  it("rechaza la carga de un proceso que cerró antes del tope de retención (RET-02)", async () => {
    const pdf = await makePdf(["INVITACION PUBLICA"]);
    // Cerró hace 12 meses y un día: la retención lo borraría en la próxima pasada.
    await handle.db.update(processes).set({ closingAt: new Date("2026-05-31T12:00:00Z") });
    const stored = readdirSync(storeDir).length;
    const response = await upload(pdf);
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ error: "RETENTION_EXPIRED" });
    expect(readdirSync(storeDir)).toHaveLength(stored);
    expect(await handle.db.select().from(pliegoFiles)).toEqual([]);

    // Justo en el corte todavía se acepta.
    await handle.db.update(processes).set({ closingAt: new Date("2026-06-01T12:00:00Z") });
    const before = new Set(readdirSync(storeDir));
    expect((await upload(pdf)).statusCode).toBe(201);
    // Las demás pruebas cuentan los archivos del almacén: se quita el que se guardó aquí.
    for (const name of readdirSync(storeDir)) if (!before.has(name)) rmSync(join(storeDir, name));
  });

  it("carga el PDF, extrae las páginas, guarda con la huella como nombre y no duplica (RF-019, RF-020, RNF-022)", async () => {
    const pdf = await makePdf([
      "INVITACION PUBLICA",
      "4.2 CAPACIDAD FINANCIERA",
      "Indice de liquidez: mayor o igual a 1,5",
    ]);
    const first = await upload(pdf, `role=pliego&documentId=${documentId}`);
    expect(first.statusCode).toBe(201);
    expect(first.json()).toMatchObject({
      documentKey: "pliego",
      pageCount: 1,
      processDocumentId: documentId,
    });
    const { sha256 } = first.json<{ sha256: string }>();
    expect(readdirSync(storeDir)).toEqual([`${sha256}.pdf`]);

    const again = await upload(pdf);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toMatchObject({ duplicate: true, sha256 });
  });

  it("numera las adendas y lista los archivos sin devolver el PDF (RNF-023)", async () => {
    await upload(await makePdf(["PLIEGO"]));
    const adenda1 = await upload(await makePdf(["ADENDA 1"]), "role=adenda");
    const adenda2 = await upload(await makePdf(["ADENDA 2"]), "role=adenda");
    expect([
      adenda1.json<{ documentKey: string }>().documentKey,
      adenda2.json<{ documentKey: string }>().documentKey,
    ]).toEqual(["adenda-1", "adenda-2"]);
    const list = await app.inject({ method: "GET", url: `/processes/${PORTFOLIO}/pliegos` });
    expect(list.headers["content-type"]).toContain("application/json");
    expect(list.json<{ files: unknown[] }>().files).toHaveLength(3);
    expect(list.body).not.toContain("%PDF");
  });

  it("rechaza con mensaje lo que no es PDF, documentos ajenos y otros tipos de contenido (RF-018)", async () => {
    const docx = await upload(Buffer.from("PK\u0003\u0004 word/document.xml"));
    expect(docx.statusCode).toBe(422);
    expect(docx.json()).toMatchObject({ reason: "not-pdf" });

    const foreign = await upload(
      await makePdf(["PLIEGO"]),
      "role=pliego&documentId=00000000-0000-4000-8000-000000000000",
    );
    expect(foreign.statusCode).toBe(400);

    const asJson = await upload(JSON.stringify({ pdf: "x" }), "role=pliego", "application/json");
    expect(asJson.statusCode).toBe(400);
    const asText = await upload("hola", "role=pliego", "text/plain");
    expect(asText.statusCode).toBe(415);

    const unknown = await app.inject({
      method: "POST",
      url: "/processes/CO1.BDOS.404/pliegos?role=pliego",
      headers: { "content-type": "application/pdf" },
      payload: await makePdf(["PLIEGO"]),
    });
    expect(unknown.statusCode).toBe(404);
  });

  it("reemplazar el pliego borra el PDF huérfano y dos adendas simultáneas no chocan (SEC-103, SEC-112)", async () => {
    const first = (await upload(await makePdf(["PLIEGO V1"]))).json<{ sha256: string }>();
    const second = (await upload(await makePdf(["PLIEGO V2"]))).json<{ sha256: string }>();
    expect(readdirSync(storeDir)).toContain(`${second.sha256}.pdf`);
    expect(readdirSync(storeDir)).not.toContain(`${first.sha256}.pdf`);

    const [a, b] = await Promise.all([
      upload(await makePdf(["ADENDA A"]), "role=adenda"),
      upload(await makePdf(["ADENDA B"]), "role=adenda"),
    ]);
    expect([a.statusCode, b.statusCode]).toEqual([201, 201]);
    const keys = [
      a.json<{ documentKey: string }>().documentKey,
      b.json<{ documentKey: string }>().documentKey,
    ].sort();
    expect(keys).toEqual(["adenda-1", "adenda-2"]);
  });

  it("con el lector ocupado responde 503 con Retry-After y no guarda nada (SEC-108)", async () => {
    const busyReader = { read: () => Promise.resolve({ ok: false as const, reason: "busy" as const }) };
    const busyDir = mkdtempSync(join(tmpdir(), "licita-pliegos-ocupado-"));
    const service = new PliegoUploadService(handle.db, busyReader, new LocalPdfStore(busyDir), {
      maxBytes: MAX_BYTES,
      maxPages: 50,
    });
    const busyApp = buildApp({ pliegos: { service, maxBytes: MAX_BYTES } });
    try {
      const response = await busyApp.inject({
        method: "POST",
        url: `/processes/${PORTFOLIO}/pliegos?role=pliego`,
        headers: { "content-type": "application/pdf" },
        payload: await makePdf(["PLIEGO"]),
      });
      expect(response.statusCode).toBe(503);
      expect(response.headers["retry-after"]).toBe("60");
      expect(response.json()).toMatchObject({ error: "PDF_READER_BUSY", reason: "busy" });
      expect(response.json<{ message: string }>().message).toMatch(/en un minuto/);
      expect((await handle.db.select().from(pliegoFiles)).length).toBe(0);
    } finally {
      await busyApp.close();
      rmSync(busyDir, { recursive: true, force: true });
    }
  });

  it("rechaza archivos más grandes que el límite", async () => {
    const big = Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.alloc(MAX_BYTES + 10, 0x20)]);
    expect((await upload(big)).statusCode).toBe(413);
  });
});
