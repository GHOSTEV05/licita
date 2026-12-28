/**
 * Ingesta de procesos contra PostgreSQL real y SODA simulado (F4-T04). Solo corre con TEST_DATABASE_URL
 * apuntando a una base «_test» (ver db.integration.test.ts).
 */
import { readFileSync } from "node:fs";
import { count, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "../src/infra/db/client.ts";
import type { DatabaseHandle } from "../src/infra/db/client.ts";
import { runMigrations } from "../src/infra/db/migrate.ts";
import { processDocuments, processes } from "../src/infra/db/schema.ts";
import { ingestProcesses, syncProcessDocuments } from "../src/infra/secop/process-ingestion.ts";
import { getProcessDetail } from "../src/processes/process-search.ts";
import { SodaClient } from "../src/infra/secop/soda-client.ts";

const url = process.env["TEST_DATABASE_URL"];
const isTestDatabase = url !== undefined && new URL(url).pathname.endsWith("_test");

const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../../fixtures/secop/${name}`, import.meta.url), "utf8")) as Record<
    string,
    unknown
  >[];

/** SODA simulado: responde según el conjunto de datos de la URL, con paginación por $limit/$offset. */
function fakeSoda(datasets: Record<string, Record<string, unknown>[]>): SodaClient {
  const fakeFetch = (input: string | URL | Request): Promise<Response> => {
    const target = new URL(input instanceof Request ? input.url : input);
    const id = target.pathname.split("/").pop()?.replace(".json", "") ?? "";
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
    pageSize: 2,
  });
}

const PROCESSES = fixture("procesos-ti-abiertos.json");
const NOT_IT = {
  ...PROCESSES[0],
  id_del_portafolio: "CO1.BDOS.999",
  id_del_proceso: "CO1.REQ.999",
  codigo_principal_de_categoria: "V1.81101500",
};

describe.skipIf(!isTestDatabase)("ingesta de procesos (integración, F4-T04)", () => {
  let handle: DatabaseHandle;

  beforeAll(async () => {
    if (!url) throw new Error("TEST_DATABASE_URL requerida");
    await runMigrations(url);
    handle = openDatabase(url, { maxConnections: 2 });
  });

  beforeEach(async () => {
    await handle.db.execute(sql`truncate table process_documents, processes cascade`);
  });

  afterAll(async () => {
    await handle.close();
  });

  it("guarda los procesos de TI, descarta los que no lo son, es idempotente y separa nuevos de actualizados (RF-007)", async () => {
    const client = fakeSoda({ "p6dx-8zbt": [...PROCESSES, NOT_IT] });
    const first = await ingestProcesses(handle.db, client, { since: new Date("2026-01-01") });
    expect(first).toEqual({
      received: PROCESSES.length + 1,
      saved: PROCESSES.length,
      inserted: PROCESSES.length,
      updated: 0,
      discarded: 1,
      failed: 0,
    });

    const second = await ingestProcesses(handle.db, client, { since: new Date("2026-01-01") });
    expect(second).toMatchObject({ saved: PROCESSES.length, inserted: 0, updated: PROCESSES.length });
    const [row] = await handle.db.select({ n: count() }).from(processes);
    expect(row?.n).toBe(PROCESSES.length);
  });

  it("guarda y expone la marca «posiblemente fuera del sector» (RF-006)", async () => {
    await ingestProcesses(handle.db, fakeSoda({ "p6dx-8zbt": PROCESSES }), { since: new Date("2026-01-01") });
    const marked = await handle.db
      .select({ unspsc: processes.unspscMain })
      .from(processes)
      .where(eq(processes.possiblyOutOfSector, true));
    // Lavado de llantas (43222606) y suscripción a noticias jurídicas (81112003), con códigos de TI.
    expect(marked.map((r) => r.unspsc).sort()).toEqual(["43222606", "81112003"]);
    const llantas = PROCESSES.find((p) => p["codigo_principal_de_categoria"] === "V1.43222606");
    const detail = await getProcessDetail(handle.db, String(llantas?.["id_del_portafolio"]));
    expect(detail?.possiblyOutOfSector).toBe(true);
  });

  it("una versión más vieja no pisa una más reciente", async () => {
    const base = PROCESSES[0] ?? {};
    const newer = {
      ...base,
      nombre_del_procedimiento: "Título nuevo",
      fecha_de_ultima_publicaci: "2026-12-10T00:00:00.000",
    };
    const older = {
      ...base,
      nombre_del_procedimiento: "Título viejo",
      fecha_de_ultima_publicaci: "2026-11-01T00:00:00.000",
    };
    await ingestProcesses(handle.db, fakeSoda({ "p6dx-8zbt": [newer] }), { since: new Date("2026-01-01") });
    const stale = await ingestProcesses(handle.db, fakeSoda({ "p6dx-8zbt": [older] }), {
      since: new Date("2026-01-01"),
    });
    // Ni nueva ni actualizada: no cuenta como guardada.
    expect(stale).toMatchObject({ received: 1, saved: 0, inserted: 0, updated: 0 });
    const [saved] = await handle.db
      .select({ title: processes.title })
      .from(processes)
      .where(eq(processes.portfolioId, String(base["id_del_portafolio"])));
    expect(saved?.title).toBe("Título nuevo");
  });

  it("sincroniza los documentos de un proceso bajo demanda", async () => {
    const documents = fixture("documentos-de-un-proceso.json");
    const portfolioId = String(documents[0]?.["proceso"]);
    const process = {
      ...PROCESSES[0],
      id_del_portafolio: portfolioId,
      id_del_proceso: "CO1.REQ.11201179",
      fecha_de_publicacion_del: "2026-11-06T00:00:00.000",
    };
    const client = fakeSoda({ "p6dx-8zbt": [process], "dmgg-8hin": documents });
    await ingestProcesses(handle.db, client, { since: new Date("2026-01-01") });

    expect(await syncProcessDocuments(handle.db, client, portfolioId)).toBe(documents.length);
    expect(await syncProcessDocuments(handle.db, client, portfolioId)).toBe(documents.length);
    const [row] = await handle.db.select({ n: count() }).from(processDocuments);
    expect(row?.n).toBe(documents.length);
    expect(await syncProcessDocuments(handle.db, client, "CO1.BDOS.404")).toBe(0);
  });
});
