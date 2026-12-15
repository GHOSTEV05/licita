/**
 * Integración con PostgreSQL real (F3-T04). Solo corre si TEST_DATABASE_URL apunta a una base cuyo nombre
 * termina en "_test" (protección para no borrar datos de desarrollo). En el CI la provee un contenedor de
 * servicio; en local: `docker compose exec db createdb -U licita licita_test` y
 * TEST_DATABASE_URL=postgres://licita:licita@127.0.0.1:55432/licita_test
 */
import { count, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openDatabase } from "../src/infra/db/client.ts";
import type { DatabaseHandle } from "../src/infra/db/client.ts";
import { runMigrations } from "../src/infra/db/migrate.ts";
import { DrizzleCompanyProfileRepository } from "../src/infra/db/drizzle-profile-repository.ts";
import { SAMPLE_COMPANY_ID, sampleProfile } from "../src/infra/db/sample-company.ts";
import { companies, processDocuments, processes } from "../src/infra/db/schema.ts";
import { seedSampleCompany } from "../src/infra/db/seed.ts";

const url = process.env["TEST_DATABASE_URL"];
const isTestDatabase = url !== undefined && new URL(url).pathname.endsWith("_test");

describe.skipIf(!isTestDatabase)("base de datos (integración)", () => {
  let handle: DatabaseHandle;

  beforeAll(async () => {
    if (!url) throw new Error("TEST_DATABASE_URL requerida");
    await runMigrations(url);
    handle = openDatabase(url, { maxConnections: 2 });
    await handle.db.execute(sql`truncate table process_documents, processes, companies cascade`);
  });

  afterAll(async () => {
    await handle.close();
  });

  it("las migraciones son idempotentes y activan pgvector", async () => {
    if (!url) return;
    await runMigrations(url);
    const result = await handle.db.execute<{ extname: string }>(
      sql`select extname from pg_extension where extname = 'vector'`,
    );
    expect(result.length).toBe(1);
  });

  it("la semilla deja exactamente una empresa de ejemplo aunque se ejecute dos veces", async () => {
    await seedSampleCompany(handle.db);
    await seedSampleCompany(handle.db);
    const [row] = await handle.db.select({ n: count() }).from(companies).where(eq(companies.isSample, true));
    expect(row?.n).toBe(1);
    const company = await handle.db.query.companies.findFirst({ where: eq(companies.id, SAMPLE_COMPANY_ID) });
    expect(company?.name).toContain("ficticia");
  });

  it("no admite dos procesos con el mismo id de portafolio y borra sus documentos en cascada", async () => {
    const base = {
      portfolioId: "CO1.BDOS.0000001",
      secopProcessId: "CO1.REQ.0000001",
      entityName: "Entidad de prueba",
      title: "Proceso de prueba",
      modality: "Mínima cuantía",
      isSpecialRegime: false,
      isAnalyzable: true,
      isItSector: true,
      raw: {},
    };
    const [inserted] = await handle.db.insert(processes).values(base).returning({ id: processes.id });
    if (!inserted) throw new Error("no se insertó el proceso");
    await handle.db
      .insert(processDocuments)
      .values({ processId: inserted.id, secopDocumentId: "1", fileName: "pliego.pdf" });

    await expect(handle.db.insert(processes).values(base)).rejects.toThrow();

    await handle.db.delete(processes).where(eq(processes.id, inserted.id));
    const [docs] = await handle.db.select({ n: count() }).from(processDocuments);
    expect(docs?.n).toBe(0);
  });

  it("el adaptador del perfil guarda, aumenta la versión y la semilla conserva las ediciones (RF-036)", async () => {
    await seedSampleCompany(handle.db);
    const repository = new DrizzleCompanyProfileRepository(handle.db);
    const before = await repository.findSampleProfile(SAMPLE_COMPANY_ID);
    expect(before?.profile).toEqual(sampleProfile);

    const edited = { ...structuredClone(sampleProfile), size: "mediana" as const };
    const version = before?.version ?? 0;
    const saved = await repository.saveSampleProfile(SAMPLE_COMPANY_ID, edited, version);
    expect(saved.kind === "saved" && saved.stored.version).toBe(version + 1);
    expect(await repository.saveSampleProfile(SAMPLE_COMPANY_ID, edited, version)).toEqual({
      kind: "version-conflict",
    });

    await seedSampleCompany(handle.db);
    const after = await repository.findSampleProfile(SAMPLE_COMPANY_ID);
    expect(after?.profile).toEqual(edited);
  });

  it("la semilla reemplaza un perfil guardado con un formato anterior", async () => {
    await handle.db
      .update(companies)
      .set({ profile: { size: "pequeña", unspscClasses: ["432332"] } })
      .where(eq(companies.id, SAMPLE_COMPANY_ID));
    await seedSampleCompany(handle.db);
    const repository = new DrizzleCompanyProfileRepository(handle.db);
    expect((await repository.findSampleProfile(SAMPLE_COMPANY_ID))?.profile).toEqual(sampleProfile);
  });

  it("el adaptador del perfil no lee ni modifica empresas que no son de ejemplo (AM-05)", async () => {
    const [real] = await handle.db
      .insert(companies)
      .values({ name: "Empresa real", isSample: false, profile: sampleProfile })
      .returning({ id: companies.id });
    if (!real) throw new Error("no se insertó la empresa");
    const repository = new DrizzleCompanyProfileRepository(handle.db);
    expect(await repository.findSampleProfile(real.id)).toBeNull();
    expect(await repository.saveSampleProfile(real.id, { ...sampleProfile, size: "grande" })).toEqual({
      kind: "not-found",
    });
    expect(await repository.saveSampleProfile(real.id, sampleProfile, 1)).toEqual({ kind: "not-found" });
    const row = await handle.db.query.companies.findFirst({ where: eq(companies.id, real.id) });
    expect(row?.profileVersion).toBe(1);
  });
});
