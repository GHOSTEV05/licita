/**
 * Retención de pliegos y análisis contra PostgreSQL real y el almacén local (F8-T07; LEG-18, SEC-112; criterio de
 * aceptación: al vencer el tope se borran el PDF, sus filas y el archivo del almacén). Solo corre con
 * TEST_DATABASE_URL «_test».
 */
import { existsSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { InMemoryAnalysisCache } from "../src/ai/analysis-cache.ts";
import { FakeLlmClient } from "../src/ai/fake-llm-client.ts";
import { PliegoAnalyzer } from "../src/ai/pliego-analyzer.ts";
import { AnalysisService } from "../src/analysis/analysis-service.ts";
import { buildApp } from "../src/app.ts";
import { LocalPdfStore, PdfStoreUnavailableError } from "../src/documents/pdf-store.ts";
import { openDatabase } from "../src/infra/db/client.ts";
import type { DatabaseHandle } from "../src/infra/db/client.ts";
import { runMigrations } from "../src/infra/db/migrate.ts";
import { analyses, pliegoFiles, processDocuments, processes } from "../src/infra/db/schema.ts";
import { RetentionService } from "../src/retention/retention-service.ts";

const url = process.env["TEST_DATABASE_URL"];
const isTestDatabase = url !== undefined && new URL(url).pathname.endsWith("_test");
const NOW = new Date("2027-06-01T12:00:00Z");
const sha = (char: string) => char.repeat(64);
const SHARED = sha("a");
const ADENDA = sha("b");
const OLD = sha("c");
const CURRENT = sha("d");
const ACTIVE = sha("e");
const NO_CLOSING = sha("f");
const MISSING = sha("9");
const ORPHAN_OLD = sha("1");
const ORPHAN_RECENT = sha("2");
const POLICY = { pliegoRetentionMonths: 12, staleAnalysisRetentionDays: 30, orphanGraceHours: 24 };
const HOUR_MS = 3_600_000;

describe.skipIf(!isTestDatabase)("retención de pliegos y análisis (integración, F8-T07)", () => {
  let handle: DatabaseHandle;
  let storeDir: string;
  let store: LocalPdfStore;
  let service: RetentionService;

  beforeAll(async () => {
    if (!url) throw new Error("TEST_DATABASE_URL requerida");
    await runMigrations(url);
    handle = openDatabase(url, { maxConnections: 2 });
    storeDir = mkdtempSync(join(tmpdir(), "licita-retencion-"));
    store = new LocalPdfStore(storeDir);
    service = new RetentionService({
      db: handle.db,
      store,
      policy: POLICY,
      now: () => NOW,
    });
  });

  afterAll(async () => {
    await handle.close();
    rmSync(storeDir, { recursive: true, force: true });
  });

  async function addProcess(n: number, closingAt: string | null): Promise<string> {
    const [row] = await handle.db
      .insert(processes)
      .values({
        portfolioId: `CO1.BDOS.777000${String(n)}`,
        secopProcessId: `CO1.REQ.777000${String(n)}`,
        entityName: "Entidad de prueba",
        title: `Proceso de prueba ${String(n)}`,
        modality: "Mínima cuantía",
        isSpecialRegime: false,
        isAnalyzable: true,
        isItSector: true,
        closingAt: closingAt === null ? null : new Date(closingAt),
        raw: {},
      })
      .returning({ id: processes.id });
    if (!row) throw new Error("no se creó el proceso");
    return row.id;
  }

  async function addFile(processId: string, documentKey: string, sha256: string, createdAt: string) {
    await handle.db.insert(pliegoFiles).values({
      processId,
      documentKey,
      sha256,
      sizeBytes: 10,
      pageCount: 1,
      needsOcr: false,
      pages: [{ number: 1, text: "Texto de ejemplo con el nombre de un funcionario ficticio." }],
      sections: [],
      createdAt: new Date(createdAt),
    });
  }

  async function addAnalysis(processId: string, status: string, shas: string[], createdAt: string) {
    const [row] = await handle.db
      .insert(analyses)
      .values({
        processId,
        status,
        pdfSha256s: shas,
        extraction: status === "completado" ? { fragmento: "cita de ejemplo" } : null,
        createdAt: new Date(createdAt),
      })
      .returning({ id: analyses.id });
    if (!row) throw new Error("no se creó el análisis");
    return row.id;
  }

  const stored = (sha256: string) => existsSync(store.pathFor(sha256));
  const filesOf = (processId: string) =>
    handle.db.select().from(pliegoFiles).where(eq(pliegoFiles.processId, processId));
  const analysesOf = (processId: string) =>
    handle.db.select({ id: analyses.id }).from(analyses).where(eq(analyses.processId, processId));

  let expired: string;
  let sharing: string;
  let withStale: string;
  let busy: string;
  let noClosing: string;
  let staleId: string;
  let currentId: string;
  let recentStaleId: string;

  beforeEach(async () => {
    await handle.db.execute(sql`truncate table analyses, pliego_files, process_documents, processes cascade`);
    rmSync(storeDir, { recursive: true, force: true });

    // Cerrado hace 13 meses: vence. La adenda ya no está en el almacén (se tolera).
    expired = await addProcess(1, "2026-05-01T15:00:00Z");
    await handle.db.insert(processDocuments).values({
      processId: expired,
      secopDocumentId: "77701",
      fileName: "PLIEGO.pdf",
      kind: "pliego_definitivo",
    });
    await addFile(expired, "pliego", SHARED, "2026-04-01T00:00:00Z");
    await addFile(expired, "adenda-1", MISSING, "2026-04-10T00:00:00Z");
    await addAnalysis(expired, "completado", [SHARED, MISSING], "2026-04-11T00:00:00Z");
    await store.save(SHARED, new Uint8Array([1]));

    // Otro proceso, vigente, cargó el mismo PDF: el archivo se conserva.
    sharing = await addProcess(2, "2027-03-01T15:00:00Z");
    await addFile(sharing, "pliego", SHARED, "2027-02-01T00:00:00Z");

    // Vigente con un análisis desactualizado hace más de 30 días y otro hace menos.
    withStale = await addProcess(3, "2027-01-15T15:00:00Z");
    await addFile(withStale, "pliego", CURRENT, "2027-04-01T00:00:00Z");
    await addFile(withStale, "adenda-1", ADENDA, "2027-05-20T00:00:00Z");
    staleId = await addAnalysis(withStale, "completado", [OLD], "2027-01-01T00:00:00Z");
    recentStaleId = await addAnalysis(withStale, "completado", [CURRENT], "2027-04-02T00:00:00Z");
    currentId = await addAnalysis(withStale, "completado", [CURRENT, ADENDA], "2027-05-21T00:00:00Z");
    await store.save(CURRENT, new Uint8Array([2]));

    // Vencido, pero con un análisis en curso: se salta.
    busy = await addProcess(4, "2026-01-01T15:00:00Z");
    await addFile(busy, "pliego", ACTIVE, "2025-12-01T00:00:00Z");
    await addAnalysis(busy, "en-proceso", [ACTIVE], "2025-12-02T00:00:00Z");
    await store.save(ACTIVE, new Uint8Array([3]));

    // Sin fecha de cierre: cuenta desde la carga (hace 15 meses).
    noClosing = await addProcess(5, null);
    await addFile(noClosing, "pliego", NO_CLOSING, "2026-03-01T00:00:00Z");
    await store.save(NO_CLOSING, new Uint8Array([4]));
  });

  it("con --dry-run solo cuenta: no borra filas ni archivos", async () => {
    const report = await service.run({ dryRun: true });
    expect(report).toEqual({
      dryRun: true,
      expiredProcesses: 2,
      skippedActiveProcesses: 1,
      pliegoFiles: 3,
      expiredAnalyses: 1,
      staleAnalyses: 1,
      storedPdfsRemoved: 0,
      storedPdfsAbsent: 0,
      orphanPdfsRemoved: 0,
      storedPdfErrors: 0,
    });
    expect(await filesOf(expired)).toHaveLength(2);
    expect(await analysesOf(withStale)).toHaveLength(3);
    expect(stored(SHARED) && stored(NO_CLOSING)).toBe(true);
  });

  it("borra las filas y el archivo del almacén al vencer el tope, y los análisis desactualizados", async () => {
    const report = await service.run();
    expect(report).toEqual({
      dryRun: false,
      expiredProcesses: 2,
      skippedActiveProcesses: 1,
      pliegoFiles: 3,
      expiredAnalyses: 1,
      staleAnalyses: 1,
      // NO_CLOSING borrado y MISSING, que ya no estaba (RET-04: se cuentan aparte); SHARED lo usa otro proceso.
      storedPdfsRemoved: 1,
      storedPdfsAbsent: 1,
      orphanPdfsRemoved: 0,
      storedPdfErrors: 0,
    });

    // Proceso vencido: sin PDF, texto por página ni análisis; quedan el proceso y la lista de SECOP.
    expect(await filesOf(expired)).toEqual([]);
    expect(await analysesOf(expired)).toEqual([]);
    expect(await handle.db.select().from(processes).where(eq(processes.id, expired))).toHaveLength(1);
    expect(
      await handle.db.select().from(processDocuments).where(eq(processDocuments.processId, expired)),
    ).toHaveLength(1);
    expect(await filesOf(noClosing)).toEqual([]);
    expect(stored(NO_CLOSING)).toBe(false);

    // La huella compartida sigue en el almacén y en el otro proceso.
    expect(stored(SHARED)).toBe(true);
    expect(await filesOf(sharing)).toHaveLength(1);

    // Solo el análisis desactualizado hace más de 30 días.
    const remaining = (await analysesOf(withStale)).map((row) => row.id).sort();
    expect(remaining).toEqual([currentId, recentStaleId].sort());
    expect(remaining).not.toContain(staleId);
    expect(await filesOf(withStale)).toHaveLength(2);
    expect(stored(CURRENT)).toBe(true);

    // El proceso con un análisis en curso queda intacto.
    expect(await filesOf(busy)).toHaveLength(1);
    expect(await analysesOf(busy)).toHaveLength(1);
    expect(stored(ACTIVE)).toBe(true);

    // Es idempotente: la segunda pasada no encuentra nada más.
    expect(await service.run()).toMatchObject({
      expiredProcesses: 0,
      skippedActiveProcesses: 1,
      pliegoFiles: 0,
      staleAnalyses: 0,
      storedPdfsRemoved: 0,
      storedPdfsAbsent: 0,
      orphanPdfsRemoved: 0,
    });
  });

  it("borra el archivo cuando el último proceso que lo usaba vence", async () => {
    await handle.db.delete(pliegoFiles).where(eq(pliegoFiles.processId, sharing));
    await service.run();
    expect(stored(SHARED)).toBe(false);
  });

  const touch = (sha256: string, ageMs: number) => {
    const time = new Date(NOW.getTime() - ageMs);
    utimesSync(store.pathFor(sha256), time, time);
  };

  it("concilia los huérfanos: borra el viejo sin fila, no el reciente ni el que tiene fila (RET-01)", async () => {
    await store.save(ORPHAN_OLD, new Uint8Array([5]));
    await store.save(ORPHAN_RECENT, new Uint8Array([6]));
    touch(ORPHAN_OLD, 25 * HOUR_MS);
    touch(ORPHAN_RECENT, 23 * HOUR_MS);
    touch(CURRENT, 1000 * HOUR_MS);
    // Un nombre que no es una huella no se toca.
    writeFileSync(join(storeDir, "notas.txt"), "x");

    expect((await service.run({ dryRun: true })).orphanPdfsRemoved).toBe(0);
    expect(stored(ORPHAN_OLD)).toBe(true);

    const report = await service.run();
    expect(report).toMatchObject({ orphanPdfsRemoved: 1, storedPdfErrors: 0 });
    expect(stored(ORPHAN_OLD)).toBe(false);
    expect(stored(ORPHAN_RECENT)).toBe(true);
    expect(stored(CURRENT)).toBe(true);
    expect(existsSync(join(storeDir, "notas.txt"))).toBe(true);
  });

  it("libera los archivos de cada proceso tras su commit; un error se cuenta y lo recoge la conciliación (RET-01)", async () => {
    const failing = new RetentionService({
      db: handle.db,
      store: {
        save: (sha256, bytes) => store.save(sha256, bytes),
        assertWritable: () => store.assertWritable(),
        list: () => store.list(),
        remove: (sha256) =>
          sha256 === NO_CLOSING ? Promise.reject(new Error("disco")) : store.remove(sha256),
      },
      policy: POLICY,
      now: () => NOW,
    });
    // El archivo es «viejo» respecto de NOW: la conciliación lo puede borrar.
    touch(NO_CLOSING, 1000 * HOUR_MS);
    const report = await failing.run();
    // Las filas se borraron igual y la pasada siguió con los demás procesos.
    expect(report).toMatchObject({ expiredProcesses: 2, storedPdfErrors: 2, storedPdfsAbsent: 1 });
    expect(await filesOf(noClosing)).toEqual([]);
    expect(stored(NO_CLOSING)).toBe(true);

    // La siguiente pasada, con el almacén sano, lo borra como huérfano.
    expect(await service.run()).toMatchObject({ orphanPdfsRemoved: 1, storedPdfErrors: 0 });
    expect(stored(NO_CLOSING)).toBe(false);
  });

  it("aborta sin borrar filas si el almacén no existe o no se puede escribir (RET-04)", async () => {
    const broken = new RetentionService({
      db: handle.db,
      store: new LocalPdfStore(join(storeDir, "no-existe")),
      policy: POLICY,
      now: () => NOW,
    });
    await expect(broken.run()).rejects.toBeInstanceOf(PdfStoreUnavailableError);
    expect(await filesOf(expired)).toHaveLength(2);
    expect(await filesOf(noClosing)).toHaveLength(1);
    // La simulación no necesita escribir.
    expect((await broken.run({ dryRun: true })).expiredProcesses).toBe(2);
  });

  it("aplica el tope absoluto a un proceso con cierre en el futuro lejano (RET-03)", async () => {
    const farFuture = await addProcess(6, "2099-01-01T00:00:00Z");
    // Última actividad hace más de 24 meses: vence aunque el cierre sea en 2099.
    await addFile(farFuture, "pliego", ORPHAN_OLD, "2025-05-31T00:00:00Z");
    const recent = await addProcess(7, "2099-01-01T00:00:00Z");
    await addFile(recent, "pliego", ORPHAN_RECENT, "2025-06-02T00:00:00Z");
    await service.run();
    expect(await filesOf(farFuture)).toEqual([]);
    expect(await filesOf(recent)).toHaveLength(1);
  });

  it("no inicia el análisis de un proceso que cerró antes del tope de retención (RET-02)", async () => {
    const analysisService = new AnalysisService({
      db: handle.db,
      analyzer: new PliegoAnalyzer({ llm: new FakeLlmClient([]), cache: new InMemoryAnalysisCache() }),
      aiEnabled: false,
      limits: { perCompanyPerDay: 10, globalPerDay: 100 },
      pliegoRetentionMonths: 12,
      now: () => NOW,
      profile: () => Promise.resolve(null),
    });
    const app = buildApp({ analysisService });
    try {
      // El proceso 1 cerró el 2026-05-01: más de 12 meses antes de NOW.
      const response = await app.inject({
        method: "POST",
        url: "/processes/CO1.BDOS.7770001/analyses",
        headers: { "content-type": "application/json" },
        payload: {},
      });
      expect(response.statusCode).toBe(409);
      expect(response.json()).toMatchObject({ error: "RETENTION_EXPIRED" });
      expect(await analysesOf(expired)).toHaveLength(1);
      // Un proceso vigente sí se analiza (aquí falla enseguida porque la IA está apagada).
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/processes/CO1.BDOS.7770003/analyses",
            headers: { "content-type": "application/json" },
            payload: {},
          })
        ).statusCode,
      ).toBe(202);
      await Promise.all(analysisService.running.values());
    } finally {
      await app.close();
    }
  });
});
