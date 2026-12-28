/**
 * Ingesta incremental y aviso de documentos nuevos contra PostgreSQL real y SODA simulado (F4-T06). Solo corre
 * con TEST_DATABASE_URL apuntando a una base «_test» (ver db.integration.test.ts).
 */
import { readFileSync } from "node:fs";
import { desc, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "../src/infra/db/client.ts";
import type { DatabaseHandle } from "../src/infra/db/client.ts";
import { runMigrations } from "../src/infra/db/migrate.ts";
import { ingestionRuns, pliegoFiles, processDocuments, processes } from "../src/infra/db/schema.ts";
import {
  FIRST_RUN_WINDOW_MS,
  INGESTION_OVERLAP_MS,
  IngestionAlreadyRunningError,
  STALE_RUN_MS,
  runIngestion,
} from "../src/infra/secop/incremental-ingestion.ts";
import { syncProcessDocuments } from "../src/infra/secop/process-ingestion.ts";
import { SodaClient } from "../src/infra/secop/soda-client.ts";
import { getProcessDetail } from "../src/processes/process-search.ts";

const url = process.env["TEST_DATABASE_URL"];
const isTestDatabase = url !== undefined && new URL(url).pathname.endsWith("_test");

const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../../fixtures/secop/${name}`, import.meta.url), "utf8")) as Record<
    string,
    unknown
  >[];

/** SODA simulado; los conjuntos de `failing` no responden (sin red). */
function fakeSoda(
  datasets: Record<string, Record<string, unknown>[]>,
  failing: readonly string[] = [],
): SodaClient {
  const fakeFetch = (input: string | URL | Request): Promise<Response> => {
    const target = new URL(input instanceof Request ? input.url : input);
    const id = target.pathname.split("/").pop()?.replace(".json", "") ?? "";
    if (failing.includes(id)) return Promise.reject(new Error("sin red"));
    const limit = Number(target.searchParams.get("$limit"));
    const offset = Number(target.searchParams.get("$offset"));
    const rows = (datasets[id] ?? []).slice(offset, offset + limit);
    return Promise.resolve(
      new Response(JSON.stringify(rows), { headers: { "content-type": "application/json" } }),
    );
  };
  return new SodaClient({
    baseUrl: "https://www.datos.gov.co/resource",
    fetch: fakeFetch,
    sleep: () => Promise.resolve(),
    pageSize: 2,
  });
}

const DOCUMENTS = fixture("documentos-de-un-proceso.json");
const PORTFOLIO = String(DOCUMENTS[0]?.["proceso"]);
const PROCESS = {
  ...fixture("procesos-ti-abiertos.json")[0],
  id_del_portafolio: PORTFOLIO,
  id_del_proceso: "CO1.REQ.11201179",
  fecha_de_publicacion_del: "2026-11-06T00:00:00.000",
};
const ADENDA = {
  ...DOCUMENTS[0],
  id_documento: "999000111",
  nombre_archivo: "ADENDA No 1 PLIEGO DE CONDICIONES.pdf",
  descripci_n: "ADENDA No 1",
  fecha_carga: "2026-12-15T10:00:00.000",
  url_descarga_documento: {
    url: "https://community.secop.gov.co/Public/Archive/RetrieveFile/Index?DocumentId=999000111",
  },
};
const NOW = new Date("2026-12-19T12:00:00.000Z");
const at = (date: Date) => () => date;

describe.skipIf(!isTestDatabase)("ingesta incremental (integración, F4-T06)", () => {
  let handle: DatabaseHandle;

  beforeAll(async () => {
    if (!url) throw new Error("TEST_DATABASE_URL requerida");
    await runMigrations(url);
    handle = openDatabase(url, { maxConnections: 2 });
  });

  beforeEach(async () => {
    await handle.db.execute(
      sql`truncate table ingestion_runs, pliego_files, process_documents, processes cascade`,
    );
  });

  afterAll(async () => {
    await handle.close();
  });

  /** Proceso ingerido, con su lista de documentos y un pliego cargado: queda «seguido». */
  async function followedProcess() {
    const client = fakeSoda({ "p6dx-8zbt": [PROCESS], "dmgg-8hin": DOCUMENTS });
    await runIngestion(handle.db, client, { now: at(new Date(NOW.getTime() - 2 * 86_400_000)) });
    await syncProcessDocuments(handle.db, client, PORTFOLIO);
    const [row] = await handle.db
      .select({ id: processes.id })
      .from(processes)
      .where(eq(processes.portfolioId, PORTFOLIO));
    if (!row) throw new Error("proceso no ingerido");
    await handle.db.insert(pliegoFiles).values({
      processId: row.id,
      documentKey: "pliego",
      sha256: "a".repeat(64),
      sizeBytes: 1000,
      pageCount: 1,
      needsOcr: false,
      pages: [{ number: 1, text: "Pliego" }],
      sections: [],
    });
    return row.id;
  }

  it("la primera ejecución pide la ventana inicial y la siguiente continúa con traslape", async () => {
    const client = fakeSoda({ "p6dx-8zbt": [PROCESS] });
    const first = await runIngestion(handle.db, client, { now: at(NOW) });
    expect(first.since).toEqual(new Date(NOW.getTime() - FIRST_RUN_WINDOW_MS));
    expect(first.saved).toBe(1);

    const later = new Date(NOW.getTime() + 3_600_000);
    const second = await runIngestion(handle.db, client, { now: at(later) });
    expect(second.since).toEqual(new Date(NOW.getTime() - INGESTION_OVERLAP_MS));

    const runs = await handle.db.select().from(ingestionRuns).orderBy(desc(ingestionRuns.startedAt));
    expect(runs.map((r) => r.status)).toEqual(["completada", "completada"]);
    expect(runs[1]).toMatchObject({
      received: 1,
      saved: 1,
      inserted: 1,
      updated: 0,
      discarded: 0,
      failed: 0,
    });
    expect(runs[0]).toMatchObject({ received: 1, saved: 1, inserted: 0, updated: 1, followedFailed: 0 });
  });

  it("detecta una adenda nueva de un proceso seguido y deja de avisarla cuando se carga", async () => {
    const processId = await followedProcess();
    const client = fakeSoda({ "p6dx-8zbt": [PROCESS], "dmgg-8hin": [...DOCUMENTS, ADENDA] });

    const report = await runIngestion(handle.db, client, { now: at(NOW) });
    expect(report.followedSynced).toBe(1);
    expect(report.newDocuments).toBe(1);

    const detail = await getProcessDetail(handle.db, PORTFOLIO);
    expect(detail?.newDocuments).toEqual([
      expect.objectContaining({ fileName: ADENDA.nombre_archivo, kind: "adenda" }),
    ]);

    // Sin cambios en SECOP, la siguiente ejecución no cuenta la misma adenda otra vez.
    const again = await runIngestion(handle.db, client, { now: at(new Date(NOW.getTime() + 3_600_000)) });
    expect(again.newDocuments).toBe(0);

    const [adenda] = await handle.db
      .select({ id: processDocuments.id })
      .from(processDocuments)
      .where(eq(processDocuments.secopDocumentId, ADENDA.id_documento));
    await handle.db.insert(pliegoFiles).values({
      processId,
      processDocumentId: adenda?.id ?? null,
      documentKey: "adenda-1",
      sha256: "b".repeat(64),
      sizeBytes: 500,
      pageCount: 1,
      needsOcr: false,
      pages: [{ number: 1, text: "Adenda" }],
      sections: [],
    });
    expect((await getProcessDetail(handle.db, PORTFOLIO))?.newDocuments).toEqual([]);
  });

  it("cuenta, avisa y guarda los procesos seguidos cuya lista de documentos falla (SEC-119)", async () => {
    await followedProcess();
    // Los procesos responden; la lista de documentos no.
    const client = fakeSoda({ "p6dx-8zbt": [PROCESS] }, ["dmgg-8hin"]);
    const failures: string[] = [];
    const report = await runIngestion(handle.db, client, {
      now: at(NOW),
      onFollowError: (portfolioId) => failures.push(portfolioId),
    });
    expect(report).toMatchObject({ followedSynced: 0, followedFailed: 1 });
    expect(failures).toEqual([PORTFOLIO]);
    const [last] = await handle.db
      .select()
      .from(ingestionRuns)
      .orderBy(desc(ingestionRuns.startedAt))
      .limit(1);
    expect(last).toMatchObject({ status: "completada", followedFailed: 1 });
  });

  it("no vuelve a consultar procesos cerrados", async () => {
    await followedProcess();
    await handle.db
      .update(processes)
      .set({ closingAt: new Date(NOW.getTime() - 86_400_000) })
      .where(eq(processes.portfolioId, PORTFOLIO));
    const client = fakeSoda({ "p6dx-8zbt": [], "dmgg-8hin": [...DOCUMENTS, ADENDA] });
    const report = await runIngestion(handle.db, client, { now: at(NOW) });
    expect(report).toMatchObject({ followedSynced: 0, newDocuments: 0 });
  });

  it("rechaza una segunda ejecución simultánea y libera una ejecución caída", async () => {
    const client = fakeSoda({ "p6dx-8zbt": [] });
    await handle.db.insert(ingestionRuns).values({ startedAt: NOW, since: NOW, status: "en-curso" });
    await expect(runIngestion(handle.db, client, { now: at(NOW) })).rejects.toBeInstanceOf(
      IngestionAlreadyRunningError,
    );

    const later = new Date(NOW.getTime() + STALE_RUN_MS + 60_000);
    await expect(runIngestion(handle.db, client, { now: at(later) })).resolves.toMatchObject({ saved: 0 });
    const runs = await handle.db.select().from(ingestionRuns).orderBy(desc(ingestionRuns.startedAt));
    expect(runs.map((r) => r.status)).toEqual(["completada", "fallida"]);
  });

  it("marca la ejecución como fallida si SODA no responde", async () => {
    const client = new SodaClient({
      baseUrl: "https://www.datos.gov.co/resource",
      fetch: () => Promise.reject(new Error("sin red")),
      sleep: () => Promise.resolve(),
      pageSize: 2,
    });
    await expect(runIngestion(handle.db, client, { now: at(NOW) })).rejects.toThrow();
    const [run] = await handle.db.select().from(ingestionRuns);
    expect(run?.status).toBe("fallida");
    // Una ejecución fallida no cuenta como punto de partida de la siguiente.
    const next = await runIngestion(handle.db, fakeSoda({ "p6dx-8zbt": [] }), { now: at(NOW) });
    expect(next.since).toEqual(new Date(NOW.getTime() - FIRST_RUN_WINDOW_MS));
  });
});
