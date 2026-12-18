/**
 * Búsqueda y ficha de procesos contra PostgreSQL real (F4-T07; RF-008 a RF-013).
 */
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.ts";
import { openDatabase } from "../src/infra/db/client.ts";
import type { DatabaseHandle } from "../src/infra/db/client.ts";
import { runMigrations } from "../src/infra/db/migrate.ts";
import { analyses, processDocuments, processes } from "../src/infra/db/schema.ts";
import type { SearchPage } from "../src/processes/process-search.ts";

const url = process.env["TEST_DATABASE_URL"];
const isTestDatabase = url !== undefined && new URL(url).pathname.endsWith("_test");

const base = {
  entityName: "Entidad",
  modality: "Mínima cuantía",
  isSpecialRegime: false,
  isAnalyzable: true,
  isItSector: true,
  raw: {},
};

describe.skipIf(!isTestDatabase)("búsqueda de procesos (integración, F4-T07)", () => {
  let handle: DatabaseHandle;
  let app: ReturnType<typeof buildApp>;
  const synced: string[] = [];

  const search = async (query: string) => {
    const response = await app.inject({ method: "GET", url: `/processes?${query}` });
    expect(response.statusCode).toBe(200);
    return response.json<SearchPage>();
  };
  const ids = (page: SearchPage) => page.items.map((item) => item.portfolioId);

  beforeAll(async () => {
    if (!url) throw new Error("TEST_DATABASE_URL requerida");
    await runMigrations(url);
    handle = openDatabase(url, { maxConnections: 2 });
    await handle.db.execute(sql`truncate table analyses, pliego_files, process_documents, processes cascade`);
    const rows = await handle.db
      .insert(processes)
      .values([
        {
          ...base,
          portfolioId: "CO1.BDOS.1",
          secopProcessId: "CO1.REQ.1",
          title: "Sistema de Información misional",
          unspscMain: "81111500",
          basePriceCop: "50000000",
          department: "Santander",
          city: "Bucaramanga",
          publishedAt: new Date("2026-12-01T10:00:00-05:00"),
          closingAt: new Date("2027-01-10T10:00:00-05:00"),
        },
        {
          ...base,
          portfolioId: "CO1.BDOS.2",
          secopProcessId: "CO1.REQ.2",
          title: "Compra de computadores portátiles",
          unspscMain: "43211500",
          basePriceCop: "300000000",
          department: "Antioquia",
          city: "Medellín",
          modality: "Licitación pública",
          publishedAt: new Date("2026-11-15T10:00:00-05:00"),
          closingAt: new Date("2027-01-05T10:00:00-05:00"),
        },
        {
          ...base,
          portfolioId: "CO1.BDOS.3",
          secopProcessId: "CO1.REQ.3",
          title: "Licenciamiento de antivirus",
          unspscMain: "43233200",
          unspscAdditional: ["81111800"],
          basePriceCop: "29000000",
          department: "Santander",
          city: "San Gil",
          isSpecialRegime: true,
          modality: "Contratación régimen especial",
          isAnalyzable: false,
          closingAt: null,
        },
        {
          ...base,
          portfolioId: "CO1.BDOS.4",
          secopProcessId: "CO1.REQ.4",
          title: "Interventoría de alcantarillado",
          unspscMain: "81101500",
          isItSector: false,
        },
      ])
      .returning({ id: processes.id, portfolioId: processes.portfolioId });
    const first = rows.find((r) => r.portfolioId === "CO1.BDOS.1");
    if (first) {
      await handle.db.insert(analyses).values({ processId: first.id, status: "completado", pdfSha256s: [] });
      await handle.db.insert(processDocuments).values([
        {
          processId: first.id,
          secopDocumentId: "10",
          fileName: "PLIEGO.pdf",
          sizeBytes: 100,
          kind: "pliego_definitivo",
        },
        {
          processId: first.id,
          secopDocumentId: "11",
          fileName: "pliego.pdf",
          sizeBytes: 100,
          kind: "pliego_definitivo",
        },
      ]);
    }
    app = buildApp({
      processes: {
        db: handle.db,
        syncDocuments: (portfolioId) => {
          synced.push(portfolioId);
          return Promise.resolve(0);
        },
      },
    });
  });

  afterAll(async () => {
    await app.close();
    await handle.close();
  });

  it("busca sin distinguir mayúsculas ni tildes y solo en el sector TI (RF-008)", async () => {
    expect(ids(await search("q=INFORMACION"))).toEqual(["CO1.BDOS.1"]);
    expect(ids(await search("q=alcantarillado"))).toEqual([]);
  });

  it("filtra por UNSPSC con prefijo, también en los códigos adicionales (RF-009)", async () => {
    expect(ids(await search("unspsc=43"))).toEqual(["CO1.BDOS.2", "CO1.BDOS.3"]);
    expect(ids(await search("unspsc=811118"))).toEqual(["CO1.BDOS.3"]);
  });

  it("filtra por presupuesto, ubicación, modalidad, régimen y fechas, y combina filtros (RF-009)", async () => {
    expect(ids(await search("minBudget=40000000&maxBudget=100000000"))).toEqual(["CO1.BDOS.1"]);
    expect(ids(await search("department=santander"))).toEqual(["CO1.BDOS.1", "CO1.BDOS.3"]);
    expect(ids(await search("city=Medellín"))).toEqual(["CO1.BDOS.2"]);
    expect(ids(await search(`modality=${encodeURIComponent("Licitación pública")}`))).toEqual(["CO1.BDOS.2"]);
    expect(ids(await search("regime=especial"))).toEqual(["CO1.BDOS.3"]);
    expect(ids(await search("publishedFrom=2026-11-20"))).toEqual(["CO1.BDOS.1"]);
    expect(ids(await search("closingTo=2027-01-06"))).toEqual(["CO1.BDOS.2"]);
    expect(ids(await search("department=Santander&regime=general&q=sistema"))).toEqual(["CO1.BDOS.1"]);
  });

  it("ordena por cierre ascendente con los que no tienen cierre al final y muestra el estado del análisis (RF-010)", async () => {
    const page = await search("");
    expect(ids(page)).toEqual(["CO1.BDOS.2", "CO1.BDOS.1", "CO1.BDOS.3"]);
    expect(page.items.find((item) => item.portfolioId === "CO1.BDOS.1")?.analysisStatus).toBe("completado");
    expect(page.items[0]).toMatchObject({
      basePriceCop: 300_000_000,
      entityName: "Entidad",
      isSpecialRegime: false,
    });
    expect(page.total).toBe(3);
  });

  it("valida los filtros y no acepta parámetros desconocidos", async () => {
    for (const query of [
      "unspsc=4",
      "minBudget=-1",
      "closingFrom=10/01/2027",
      "closingFrom=2026-13-45",
      "closingFrom=2027-02-01&closingTo=2027-01-01",
      "minBudget=10&maxBudget=5",
      "page=0",
      "orden=desc",
    ]) {
      expect((await app.inject({ method: "GET", url: `/processes?${query}` })).statusCode, query).toBe(400);
    }
  });

  it("trata los comodines de LIKE como texto", async () => {
    expect(ids(await search("department=%25"))).toEqual([]);
  });

  it("muestra la ficha con documentos sin duplicados y sincroniza bajo demanda si no hay (RF-012, RF-013)", async () => {
    const detail = await app.inject({ method: "GET", url: "/processes/CO1.BDOS.1" });
    expect(detail.statusCode).toBe(200);
    expect(detail.json()).toMatchObject({
      title: "Sistema de Información misional",
      documents: [{ fileName: expect.stringMatching(/pliego\.pdf/i) as unknown }],
      latestAnalysis: { status: "completado" },
    });
    expect(detail.json<{ documents: unknown[] }>().documents).toHaveLength(1);

    await app.inject({ method: "GET", url: "/processes/CO1.BDOS.2" });
    // Ambos se sincronizan: nunca se había intentado (el 1 para ver adendas nuevas, el 2 porque no tiene).
    expect(synced).toEqual(["CO1.BDOS.1", "CO1.BDOS.2"]);

    // Con un intento reciente no se vuelve a consultar SODA en cada visita (SEC-106).
    await handle.db.execute(sql`update processes set documents_synced_at = now()`);
    await app.inject({ method: "GET", url: "/processes/CO1.BDOS.1" });
    await app.inject({ method: "GET", url: "/processes/CO1.BDOS.2" });
    expect(synced).toHaveLength(2);
    expect((await app.inject({ method: "GET", url: "/processes/CO1.BDOS.404" })).statusCode).toBe(404);
  });
});
