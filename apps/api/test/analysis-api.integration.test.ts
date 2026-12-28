/**
 * API del análisis contra PostgreSQL real (RF-015, RF-022, RF-033, RF-045). Solo con TEST_DATABASE_URL «_test».
 */
import type { CompanyProfile, PliegoExtraction } from "@licita/domain";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { InMemoryAnalysisCache } from "../src/ai/analysis-cache.ts";
import { FakeLlmClient } from "../src/ai/fake-llm-client.ts";
import { PliegoAnalyzer } from "../src/ai/pliego-analyzer.ts";
import { AnalysisService } from "../src/analysis/analysis-service.ts";
import type { AnalysisView } from "../src/analysis/analysis-service.ts";
import { buildApp } from "../src/app.ts";
import { openDatabase } from "../src/infra/db/client.ts";
import type { DatabaseHandle } from "../src/infra/db/client.ts";
import { runMigrations } from "../src/infra/db/migrate.ts";
import { sampleProfile } from "../src/infra/db/sample-company.ts";
import { analyses, pliegoFiles, processes } from "../src/infra/db/schema.ts";

const url = process.env["TEST_DATABASE_URL"];
const isTestDatabase = url !== undefined && new URL(url).pathname.endsWith("_test");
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
      citations: [{ document: "pliego", page: 4, quote: "Índice de liquidez: mayor o igual a 1,8" }],
    },
  ],
  scoringFactors: [],
  totalPoints: null,
  pluralBidders: null,
  warnings: [],
};

describe.skipIf(!isTestDatabase)("API del análisis (integración)", () => {
  let handle: DatabaseHandle;
  let llm: FakeLlmClient;
  let profile: CompanyProfile;
  const build = (options: { aiEnabled?: boolean; limit?: number; model?: string } = {}) => {
    llm = new FakeLlmClient(() => extraction, options.model);
    const service = new AnalysisService({
      db: handle.db,
      analyzer: new PliegoAnalyzer({ llm, cache: new InMemoryAnalysisCache() }),
      aiEnabled: options.aiEnabled ?? true,
      limits: { perCompanyPerDay: options.limit ?? 10, globalPerDay: 100 },
      profile: () => Promise.resolve(profile),
    });
    return { service, app: buildApp({ analysisService: service }) };
  };
  const start = (app: ReturnType<typeof buildApp>, portfolioId = "CO1.BDOS.7001") =>
    app.inject({
      method: "POST",
      url: `/processes/${portfolioId}/analyses`,
      headers: { "content-type": "application/json" },
      payload: {},
    });

  beforeAll(async () => {
    if (!url) throw new Error("TEST_DATABASE_URL requerida");
    await runMigrations(url);
    handle = openDatabase(url, { maxConnections: 2 });
  });

  beforeEach(async () => {
    profile = structuredClone(sampleProfile);
    await handle.db.execute(sql`truncate table analyses, pliego_files, process_documents, processes cascade`);
    const rows = await handle.db
      .insert(processes)
      .values([
        {
          portfolioId: "CO1.BDOS.7001",
          secopProcessId: "CO1.REQ.7001",
          entityName: "Entidad",
          title: "Software",
          modality: "Mínima cuantía",
          isSpecialRegime: false,
          isAnalyzable: true,
          isItSector: true,
          raw: {},
        },
        {
          portfolioId: "CO1.BDOS.7002",
          secopProcessId: "CO1.REQ.7002",
          entityName: "Entidad",
          title: "Subasta",
          modality: "Selección abreviada subasta inversa",
          isSpecialRegime: false,
          isAnalyzable: false,
          isItSector: true,
          raw: {},
        },
        {
          portfolioId: "CO1.BDOS.7003",
          secopProcessId: "CO1.REQ.7003",
          entityName: "Entidad",
          title: "Sin pliego",
          modality: "Mínima cuantía",
          isSpecialRegime: false,
          isAnalyzable: true,
          isItSector: true,
          raw: {},
        },
      ])
      .returning({ id: processes.id, portfolioId: processes.portfolioId });
    const first = rows.find((row) => row.portfolioId === "CO1.BDOS.7001");
    if (!first) throw new Error("sin proceso");
    await handle.db.insert(pliegoFiles).values({
      processId: first.id,
      documentKey: "pliego",
      sha256: "a".repeat(64),
      sizeBytes: 1000,
      pageCount: 1,
      needsOcr: false,
      pages: [
        { number: 4, text: `4.2 CAPACIDAD FINANCIERA\nÍndice de liquidez: mayor o igual a 1,8\n${filler}` },
      ],
      sections: [],
    });
  });

  afterAll(async () => {
    await handle.close();
  });

  it("analiza en segundo plano y recalcula la compatibilidad con el perfil actual sin volver al LLM (RF-022, RF-045)", async () => {
    const { service, app } = build();
    const started = await start(app);
    expect(started.statusCode).toBe(202);
    const { id } = started.json<{ id: string }>();
    await Promise.all(service.running.values());

    const get = async () =>
      (await app.inject({ method: "GET", url: `/analyses/${id}` })).json<AnalysisView>();
    const first = await get();
    expect(first).toMatchObject({ status: "completado", pdfSha256s: ["a".repeat(64)], model: "fake-model" });
    expect(first.promptVersion).toMatch(/^extraccion-pliego@v1#/);
    // Sin requisitos jurídicos ni de experiencia el dominio no da «habilitado» (falla cerrado, SEC-101): lo que
    // importa aquí es que el veredicto cambie al editar el perfil sin volver a llamar al LLM.
    expect(first.compatibility?.eligibility.status).not.toBe("no-habilitado");

    profile = { ...profile, financial: { ...profile.financial, liquidityIndex: 1.2 } };
    const second = await get();
    expect(second.compatibility?.eligibility.status).toBe("no-habilitado");
    expect(llm.calls).toHaveLength(1);
    await app.close();
  });

  it("falla con un mensaje claro si la IA no está activa, sin datos inventados", async () => {
    const { service, app } = build({ aiEnabled: false });
    const { id } = (await start(app)).json<{ id: string }>();
    await Promise.all(service.running.values());
    const view = (await app.inject({ method: "GET", url: `/analyses/${id}` })).json<AnalysisView>();
    expect(view).toMatchObject({
      status: "fallido",
      failureReason: "ai-disabled",
      extraction: null,
      compatibility: null,
    });
    expect(view.message).toContain("no está activo");
    expect(llm.calls).toHaveLength(0);
    await app.close();
  });

  it("rechaza modalidades fuera del análisis, procesos sin pliego y el exceso del límite diario (RF-015)", async () => {
    const { service, app } = build({ limit: 1 });
    expect((await start(app, "CO1.BDOS.7002")).statusCode).toBe(409);
    expect((await start(app, "CO1.BDOS.7003")).statusCode).toBe(409);
    expect((await start(app, "CO1.BDOS.404")).statusCode).toBe(404);

    expect((await start(app)).statusCode).toBe(202);
    await Promise.all(service.running.values());
    // Mismos PDF y mismo prompt: devuelve el análisis existente sin contar contra el límite (SEC-109).
    const again = await start(app);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toMatchObject({ reused: true, status: "completado" });
    await app.close();
  });

  it("no reutiliza un análisis hecho con otro modelo (RNF-010, UML-02)", async () => {
    const first = build();
    expect((await start(first.app)).statusCode).toBe(202);
    await Promise.all(first.service.running.values());
    await first.app.close();

    const other = build({ model: "otro-modelo" });
    const again = await start(other.app);
    expect(again.statusCode).toBe(202);
    expect(again.json()).not.toMatchObject({ reused: true });
    await Promise.all(other.service.running.values());
    expect(llm.calls).toHaveLength(1);
    await other.app.close();
  });

  it("con inicios simultáneos crea un solo análisis y respeta el límite (sin carrera entre revisar e insertar)", async () => {
    const { service, app } = build({ limit: 1 });
    const same = await Promise.all(Array.from({ length: 5 }, () => start(app)));
    expect(same.every((r) => r.statusCode === 202)).toBe(true);
    expect(new Set(same.map((r) => r.json<{ id: string }>().id)).size).toBe(1);
    await Promise.all(service.running.values());

    await handle.db.execute(sql`truncate table analyses`);
    const [other] = await handle.db
      .select({ id: processes.id })
      .from(processes)
      .where(sql`${processes.portfolioId} = 'CO1.BDOS.7003'`);
    if (!other) throw new Error("sin proceso");
    await handle.db.insert(pliegoFiles).values({
      processId: other.id,
      documentKey: "pliego",
      sha256: "b".repeat(64),
      sizeBytes: 1000,
      pageCount: 1,
      needsOcr: false,
      pages: [{ number: 4, text: `Índice de liquidez: mayor o igual a 1,8\n${filler}` }],
      sections: [],
    });
    const both = await Promise.all([start(app), start(app, "CO1.BDOS.7003")]);
    expect(both.map((r) => r.statusCode).sort()).toEqual([202, 429]);
    await Promise.all(service.running.values());
    await app.close();
  });

  it("marca como interrumpidos los análisis que quedaron en curso al reiniciar la API", async () => {
    const { service, app } = build();
    const [process] = await handle.db
      .select({ id: processes.id })
      .from(processes)
      .where(sql`${processes.portfolioId} = 'CO1.BDOS.7001'`);
    if (!process) throw new Error("sin proceso");
    await handle.db.insert(analyses).values({ processId: process.id, status: "en-proceso", pdfSha256s: [] });
    expect(await service.recoverInterrupted()).toBe(1);
    expect(await service.recoverInterrupted()).toBe(0);
    await app.close();
  });
});
