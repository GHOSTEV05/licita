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
  const build = (
    options: {
      aiEnabled?: boolean;
      limit?: number;
      globalLimit?: number;
      model?: string;
      respondedModel?: string;
      companyId?: string;
      now?: Date;
    } = {},
  ) => {
    llm = new FakeLlmClient(() => extraction, options.model, options.respondedModel ?? options.model);
    const now = options.now;
    const service = new AnalysisService({
      db: handle.db,
      analyzer: new PliegoAnalyzer({ llm, cache: new InMemoryAnalysisCache() }),
      aiEnabled: options.aiEnabled ?? true,
      limits: { perCompanyPerDay: options.limit ?? 10, globalPerDay: options.globalLimit ?? 100 },
      ...(options.companyId === undefined ? {} : { companyId: options.companyId }),
      ...(now === undefined ? {} : { now: () => now }),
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

  it("reutiliza por el modelo configurado aunque la API responda con otro id (SEC-117)", async () => {
    const { service, app } = build({ model: "modelo-alias", respondedModel: "modelo-alias-20261201" });
    const first = await start(app);
    expect(first.statusCode).toBe(202);
    await Promise.all(service.running.values());
    const [row] = await handle.db
      .select({ requestedModel: analyses.requestedModel, model: analyses.model })
      .from(analyses);
    expect(row).toEqual({ requestedModel: "modelo-alias", model: "modelo-alias-20261201" });

    const again = await start(app);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toMatchObject({ reused: true, id: first.json<{ id: string }>().id });
    expect(llm.calls).toHaveLength(1);
    await app.close();
  });

  /** Análisis ya gastado (fallido después de llamar al LLM: cuenta para el límite) creado en `createdAt`. */
  const spent = async (createdAt: Date, companyId: string | null = null) => {
    const [process] = await handle.db
      .select({ id: processes.id })
      .from(processes)
      .where(sql`${processes.portfolioId} = 'CO1.BDOS.7001'`);
    if (!process) throw new Error("sin proceso");
    await handle.db.insert(analyses).values({
      processId: process.id,
      companyId,
      status: "fallido",
      failureReason: "provider-error",
      pdfSha256s: [],
      createdAt,
    });
  };

  it("cuenta el límite por día de calendario en Colombia, no en las últimas 24 horas (RNF-008)", async () => {
    // 00:30 del 28/12 en Colombia. El análisis de las 23:30 del 27/12 (hora de Colombia) es de ayer.
    const now = new Date("2026-12-28T05:30:00Z");
    await spent(new Date("2026-12-28T04:30:00Z"));
    const today = build({ limit: 1, now });
    expect((await start(today.app)).statusCode).toBe(202);
    await Promise.all(today.service.running.values());
    await today.app.close();

    await handle.db.execute(sql`truncate table analyses`);
    await spent(new Date("2026-12-28T05:10:00Z"));
    const full = build({ limit: 1, now });
    expect((await start(full.app)).statusCode).toBe(429);
    expect(llm.calls).toHaveLength(0);
    await full.app.close();
  });

  it("aplica el límite por empresa y el global cada uno con su propio conteo (RNF-008)", async () => {
    const mine = "11111111-1111-4111-8111-111111111111";
    const other = "22222222-2222-4222-8222-222222222222";
    const now = new Date("2026-12-28T15:00:00Z");
    const at = new Date("2026-12-28T14:00:00Z");

    // Otra empresa gastó su cupo: no cuenta para el de esta.
    await spent(at, other);
    const allowed = build({ limit: 1, globalLimit: 2, companyId: mine, now });
    expect((await start(allowed.app)).statusCode).toBe(202);
    await Promise.all(allowed.service.running.values());
    await allowed.app.close();

    // El cupo global se llena con los de todas las empresas.
    await handle.db.execute(sql`truncate table analyses`);
    await spent(at, other);
    await spent(at, other);
    const global = build({ limit: 1, globalLimit: 2, companyId: mine, now });
    expect((await start(global.app)).statusCode).toBe(429);
    await global.app.close();

    // El de la empresa se llena con los suyos aunque quede cupo global.
    await handle.db.execute(sql`truncate table analyses`);
    await spent(at, mine);
    const company = build({ limit: 1, globalLimit: 100, companyId: mine, now });
    expect((await start(company.app)).statusCode).toBe(429);
    expect(llm.calls).toHaveLength(0);
    await company.app.close();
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
    await app.close();
    // Servicio nuevo, con la caché en memoria vacía: si no, el análisis de 7001 podía salir de la caché (no gasta)
    // y terminar antes del segundo inicio, que entonces también cabía (prueba intermitente).
    const fresh = build({ limit: 1 });
    const both = await Promise.all([start(fresh.app), start(fresh.app, "CO1.BDOS.7003")]);
    expect(both.map((r) => r.statusCode).sort()).toEqual([202, 429]);
    await Promise.all(fresh.service.running.values());
    await fresh.app.close();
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
