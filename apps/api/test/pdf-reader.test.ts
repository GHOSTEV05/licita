import { deflateSync } from "node:zlib";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { beforeAll, describe, expect, it } from "vitest";
import { joinTextItems } from "../src/infra/pdf/pdfjs-extract.ts";
import { PdfjsReader, hasEncryptDictionary, hasPdfSignature } from "../src/infra/pdf/pdfjs-reader.ts";

const LIMITS = { maxBytes: 5 * 1024 * 1024, maxPages: 10 };
const reader = new PdfjsReader();

/** Genera un PDF con una lista de líneas por página. Una página vacía (`[]`) simula una página escaneada. */
async function makePdf(pages: readonly (readonly string[])[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const lines of pages) {
    const page = pdf.addPage([595, 842]);
    page.drawRectangle({ x: 40, y: 40, width: 515, height: 762, borderWidth: 1 });
    lines.forEach((line, i) => {
      page.drawText(line, { x: 60, y: 780 - i * 18, size: 11, font });
    });
  }
  return pdf.save();
}

const LONG = "El proponente deberá acreditar la capacidad financiera con el RUP vigente y en firme.";

describe("PdfjsReader (F5-T03; RF-018, RF-020)", () => {
  let threePages: Uint8Array;

  beforeAll(async () => {
    threePages = await makePdf([
      ["PLIEGO DE CONDICIONES DEFINITIVO", LONG],
      [
        "CAPÍTULO IV - REQUISITOS HABILITANTES",
        "4.2 CAPACIDAD FINANCIERA",
        "Índice de liquidez: mayor o igual a 1,5",
        LONG,
      ],
      ["4.3 EXPERIENCIA", "Máximo tres (3) contratos en la clase 811115.", LONG],
    ]);
  });

  it("devuelve el texto de cada página con su número físico (1 a 3)", async () => {
    const result = await reader.read(threePages, LIMITS);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.pageCount).toBe(3);
    expect(result.pages.map((p) => p.number)).toEqual([1, 2, 3]);
    expect(result.pages[1]?.text).toContain("Índice de liquidez: mayor o igual a 1,5");
    expect(result.pages[1]?.text.split("\n")).toContain("4.2 CAPACIDAD FINANCIERA");
    expect(result.needsOcr).toBe(false);
  });

  it("detecta las secciones con su página", async () => {
    const result = await reader.read(threePages, LIMITS);
    if (!result.ok) throw new Error("se esperaba lectura");
    expect(result.sections).toEqual([
      { number: "IV", title: "REQUISITOS HABILITANTES", page: 2 },
      { number: "4.2", title: "CAPACIDAD FINANCIERA", page: 2 },
      { number: "4.3", title: "EXPERIENCIA", page: 3 },
    ]);
  });

  it("no modifica el buffer que recibe", async () => {
    const copy = threePages.slice();
    await reader.read(threePages, LIMITS);
    expect(threePages).toEqual(copy);
  });

  it("marca como «requiere OCR» un PDF sin capa de texto", async () => {
    const scanned = await makePdf([[], [], ["Folio 3"]]);
    const result = await reader.read(scanned, LIMITS);
    expect(result).toMatchObject({ ok: true, needsOcr: true, pageCount: 3 });
  });

  it("rechaza lo que no es PDF, aunque tenga la extensión", async () => {
    const docx = new TextEncoder().encode("PK\u0003\u0004 word/document.xml");
    expect(await reader.read(docx, LIMITS)).toEqual({ ok: false, reason: "not-pdf" });
  });

  it("rechaza un PDF que supera el tamaño o las páginas permitidas", async () => {
    expect(await reader.read(threePages, { ...LIMITS, maxBytes: 100 })).toEqual({
      ok: false,
      reason: "too-large",
    });
    expect(await reader.read(threePages, { ...LIMITS, maxPages: 2 })).toEqual({
      ok: false,
      reason: "too-many-pages",
    });
  });

  it("abandona la lectura si se agota el tiempo (AM-06)", async () => {
    expect(await reader.read(threePages, { ...LIMITS, maxMillis: -1 })).toEqual({
      ok: false,
      reason: "too-slow",
    });
  });

  it("aborta la lectura si la memoria del proceso crece demasiado (bomba de descompresión, AM-06)", async () => {
    let calls = 0;
    const probe = () => (calls++ === 0 ? 100 * 1024 * 1024 : 4 * 1024 * 1024 * 1024);
    const guarded = new PdfjsReader({ maxMemoryGrowthMb: 256, memoryProbe: probe });
    expect(await guarded.read(threePages, LIMITS)).toEqual({ ok: false, reason: "too-heavy" });
  });

  it("detiene un PDF real con una bomba de descompresión (256 MB en pocos KB)", async () => {
    const bomb = deflateSync(Buffer.alloc(256 * 1024 * 1024, 0x20), { level: 9 });
    const head = Buffer.from(
      "%PDF-1.4\n1 0 obj <</Type/Catalog/Pages 2 0 R>> endobj\n" +
        "2 0 obj <</Type/Pages/Kids[3 0 R]/Count 1>> endobj\n" +
        "3 0 obj <</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R>> endobj\n" +
        `4 0 obj <</Length ${String(bomb.length)}/Filter/FlateDecode>> stream\n`,
      "latin1",
    );
    const tail = Buffer.from("\nendstream endobj\ntrailer <</Root 1 0 R>>\n%%EOF\n", "latin1");
    const pdf = new Uint8Array(Buffer.concat([head, bomb, tail]));
    expect(pdf.length).toBeLessThan(1024 * 1024);

    const guarded = new PdfjsReader({ maxMemoryGrowthMb: 160 });
    const result = await guarded.read(pdf, { ...LIMITS, maxMillis: 30_000 });
    expect(result).toEqual({ ok: false, reason: "too-heavy" });
  }, 40_000);

  it("atiende lecturas simultáneas de una en una sin mezclar resultados", async () => {
    const scanned = await makePdf([[], []]);
    const [a, b] = await Promise.all([reader.read(threePages, LIMITS), reader.read(scanned, LIMITS)]);
    expect(a).toMatchObject({ ok: true, pageCount: 3, needsOcr: false });
    expect(b).toMatchObject({ ok: true, pageCount: 2, needsOcr: true });
  });

  it("rechaza un PDF dañado sin lanzar excepciones", async () => {
    const broken = new TextEncoder().encode("%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF");
    expect(await reader.read(broken, LIMITS)).toEqual({ ok: false, reason: "unreadable" });
  });
});

describe("joinTextItems", () => {
  it("une los fragmentos por línea y quita caracteres de control, como secuencias de escape de terminal", () => {
    const text = joinTextItems([
      { str: "4.2 CAPACIDAD\u001b[31m FINANCIERA", hasEOL: true },
      { str: "Índice  de   liquidez\u0000", hasEOL: false },
      { str: " ≥ 1,5", hasEOL: true },
      { type: "beginMarkedContent" },
    ]);
    expect(text).toBe("4.2 CAPACIDAD[31m FINANCIERA\nÍndice de liquidez ≥ 1,5");
  });
});

describe("comprobaciones de bytes", () => {
  it("encuentra la firma %PDF- aunque haya bytes antes", () => {
    expect(hasPdfSignature(new TextEncoder().encode("\n\n%PDF-1.4\n"))).toBe(true);
    expect(hasPdfSignature(new TextEncoder().encode("<html>"))).toBe(false);
  });

  it("detecta el diccionario /Encrypt del tráiler", () => {
    const encrypted = new TextEncoder().encode(
      "%PDF-1.7\n...\ntrailer\n<< /Root 1 0 R /Encrypt 9 0 R >>\n%%EOF",
    );
    expect(hasEncryptDictionary(encrypted)).toBe(true);
    expect(
      hasEncryptDictionary(new TextEncoder().encode("%PDF-1.7\ntrailer\n<< /Root 1 0 R >>\n%%EOF")),
    ).toBe(false);
  });

  it("rechaza un PDF cifrado (RF-018)", async () => {
    const encrypted = new TextEncoder().encode(
      "%PDF-1.7\n...\ntrailer\n<< /Root 1 0 R /Encrypt 9 0 R >>\n%%EOF",
    );
    expect(await reader.read(encrypted, LIMITS)).toEqual({ ok: false, reason: "encrypted" });
  });

  it("con la cola de lecturas llena rechaza con «busy» y vuelve a admitir al terminar (SEC-108)", async () => {
    const small = new PdfjsReader({ maxPendingReads: 2 });
    const pdf = await makePdf([["PLIEGO DE CONDICIONES"]]);
    const first = small.read(pdf, LIMITS);
    const second = small.read(pdf, LIMITS);
    // La tercera llega con una leyendo y otra en espera: se rechaza sin encolarse ni retener el PDF.
    expect(await small.read(pdf, LIMITS)).toEqual({ ok: false, reason: "busy" });
    expect(await first).toMatchObject({ ok: true, pageCount: 1 });
    expect(await second).toMatchObject({ ok: true, pageCount: 1 });
    expect(await small.read(pdf, LIMITS)).toMatchObject({ ok: true, pageCount: 1 });
  });

  it("los rechazos previos (firma, tamaño, cifrado) no ocupan la cola", async () => {
    const one = new PdfjsReader({ maxPendingReads: 1 });
    const pdf = await makePdf([["PLIEGO"]]);
    const running = one.read(pdf, LIMITS);
    expect(await one.read(new TextEncoder().encode("no es un PDF"), LIMITS)).toEqual({
      ok: false,
      reason: "not-pdf",
    });
    expect(await one.read(pdf, LIMITS)).toEqual({ ok: false, reason: "busy" });
    expect(await running).toMatchObject({ ok: true });
  });
});
