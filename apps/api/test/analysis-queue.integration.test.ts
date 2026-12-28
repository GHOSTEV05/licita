/**
 * Cola del análisis en PostgreSQL con graphile-worker (ADR-0032, F3-T07). Confirmación del ADR: la API encola,
 * se «reinicia» con el análisis en cola y el trabajador lo completa sin intervención. Solo con TEST_DATABASE_URL
 * «_test».
 */
import type { PliegoExtraction } from "@licita/domain";
import { eq, sql } from "drizzle-orm";
import { runOnce } from "graphile-worker";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { InMemoryAnalysisCache } from "../src/ai/analysis-cache.ts";
import { FakeLlmClient } from "../src/ai/fake-llm-client.ts";
import { PliegoAnalyzer } from "../src/ai/pliego-analyzer.ts";
import { ANALYZE_TASK, PostgresAnalysisQueue } from "../src/analysis/analysis-queue.ts";
import { AnalysisService } from "../src/analysis/analysis-service.ts";
import { openDatabase } from "../src/infra/db/client.ts";
import type { DatabaseHandle } from "../src/infra/db/client.ts";
import { runMigrations } from "../src/infra/db/migrate.ts";
import { sampleProfile } from "../src/infra/db/sample-company.ts";
import { analyses, pliegoFiles, processes } from "../src/infra/db/schema.ts";
import { silentLogger } from "../src/infra/queue/graphile.ts";
import { IngestionAlreadyRunningError } from "../src/infra/secop/incremental-ingestion.ts";
import { workerTasks } from "../src/worker/tasks.ts";

const url = process.env["TEST_DATABASE_URL"];
const isTestDatabase = url !== undefined && new URL(url).pathname.endsWith("_test");
const quote = "Índice de liquidez: mayor o igual a 1,8";
const filler = "Condiciones generales del proceso de contratación y del contrato a celebrar. ".repeat(3);

const extraction: PliegoExtraction = {
  schemaVersion: 1,
  budget: null,
  schedule: [],
  requirements: [
    {
      id: "R-01",
      type: "financiero",
      description: "Liquidez mayor o igual a 1,8",
      rule: { indicator: "liquidityIndex", comparator: ">=", threshold: 1.8, unit: "ratio" },
      citations: [{ document: "pliego", page: 4, quote }],
    },
  ],
  scoringFactors: [],
  totalPoints: null,
  pluralBidders: null,
  warnings: [],
};

describe.skipIf(!isTestDatabase)("cola del análisis (integración, ADR-0032)", () => {
  let handle: DatabaseHandle;
  let llm: FakeLlmClient;
  const service = (queue = true) => {
    llm = new FakeLlmClient(() => extraction);
    return new AnalysisService({
      db: handle.db,
      analyzer: new PliegoAnalyzer({ llm, cache: new InMemoryAnalysisCache() }),
      aiEnabled: true,
      limits: { perCompanyPerDay: 10, globalPerDay: 100 },
      profile: () => Promise.resolve(sampleProfile),
      ...(queue ? { queue: new PostgresAnalysisQueue() } : {}),
    });
  };
  const jobs = async () =>
    (
      await handle.db.execute<{ task: string }>(
        sql`select t.identifier as task from graphile_worker._private_jobs j
            join graphile_worker._private_tasks t on t.id = j.task_id`,
      )
    ).map((row) => row.task);
  const work = (worker: AnalysisService) =>
    runOnce({
      connectionString: url ?? "",
      logger: silentLogger,
      taskList: workerTasks({
        analyze: (id) => worker.execute(id),
        ingest: () => Promise.reject(new IngestionAlreadyRunningError()),
        log: () => undefined,
      }),
    });

  beforeAll(async () => {
    if (!url) throw new Error("TEST_DATABASE_URL requerida");
    await runMigrations(url);
    handle = openDatabase(url, { maxConnections: 2 });
  });

  beforeEach(async () => {
    await handle.db.execute(sql`delete from graphile_worker._private_jobs`);
    await handle.db.execute(sql`truncate table analyses, pliego_files, process_documents, processes cascade`);
    const [process] = await handle.db
      .insert(processes)
      .values({
        portfolioId: "CO1.BDOS.7101",
        secopProcessId: "CO1.REQ.7101",
        entityName: "Entidad",
        title: "Software",
        modality: "Mínima cuantía",
        isSpecialRegime: false,
        isAnalyzable: true,
        isItSector: true,
        raw: {},
      })
      .returning({ id: processes.id });
    if (!process) throw new Error("sin proceso");
    await handle.db.insert(pliegoFiles).values({
      processId: process.id,
      documentKey: "pliego",
      sha256: "c".repeat(64),
      sizeBytes: 1000,
      pageCount: 1,
      needsOcr: false,
      pages: [{ number: 4, text: `4.2 CAPACIDAD FINANCIERA\n${quote}\n${filler}` }],
      sections: [],
    });
  });

  afterAll(async () => {
    await handle.close();
  });

  it("la API encola en la misma transacción y no ejecuta el análisis", async () => {
    const api = service();
    const started = await api.start("CO1.BDOS.7101");
    expect(started).toMatchObject({ kind: "started", status: "en-cola" });
    expect(api.running.size).toBe(0);
    expect(await jobs()).toEqual([ANALYZE_TASK]);
    expect(llm.calls).toHaveLength(0);
  });

  it("tras reiniciar la API, el trabajador completa el análisis encolado", async () => {
    const started = await service().start("CO1.BDOS.7101");
    if (started.kind !== "started") throw new Error("no se encoló");

    // «Reinicio»: otra instancia del servicio, sin recoverInterrupted (modo cola). El trabajo sigue en la tabla.
    const worker = service();
    await work(worker);

    const view = await worker.get(started.id);
    expect(view).toMatchObject({ status: "completado", stale: false });
    expect(view?.extraction?.requirements).toHaveLength(1);
    expect(llm.calls).toHaveLength(1);
    expect(await jobs()).toEqual([]);
  });

  it("ejecutar dos veces el mismo análisis no repite el trabajo (idempotente)", async () => {
    const started = await service().start("CO1.BDOS.7101");
    if (started.kind !== "started") throw new Error("no se encoló");
    const worker = service();
    await work(worker);
    await worker.execute(started.id);
    expect(llm.calls).toHaveLength(1);
  });

  it("si la transacción no crea el análisis, no queda un trabajo huérfano", async () => {
    const api = service();
    await handle.db
      .update(processes)
      .set({ isAnalyzable: false })
      .where(eq(processes.portfolioId, "CO1.BDOS.7101"));
    expect(await api.start("CO1.BDOS.7101")).toEqual({ kind: "not-analyzable" });
    expect(await jobs()).toEqual([]);
    expect(await handle.db.select().from(analyses)).toEqual([]);
  });

  it("descarta una carga útil inválida sin fallar", async () => {
    await handle.db.execute(sql`select graphile_worker.add_job(${ANALYZE_TASK}, '{"analysisId":"x"}'::json)`);
    await work(service());
    expect(await jobs()).toEqual([]);
  });
});
