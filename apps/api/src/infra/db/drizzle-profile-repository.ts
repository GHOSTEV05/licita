import type { CompanyProfile } from "@licita/domain";
import { and, eq, sql } from "drizzle-orm";
import type {
  CompanyProfileRepository,
  SaveProfileResult,
  StoredCompanyProfile,
} from "../../companies/profile-repository.ts";
import type { Database } from "./client.ts";
import { companies } from "./schema.ts";

const columns = {
  companyId: companies.id,
  companyName: companies.name,
  isSample: companies.isSample,
  profile: companies.profile,
  version: companies.profileVersion,
  updatedAt: companies.updatedAt,
};

/** Adaptador PostgreSQL del perfil. Filtra siempre por `is_sample = true` (ver el puerto). */
export class DrizzleCompanyProfileRepository implements CompanyProfileRepository {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  async findSampleProfile(companyId: string): Promise<StoredCompanyProfile | null> {
    const [row] = await this.#db
      .select(columns)
      .from(companies)
      .where(and(eq(companies.id, companyId), eq(companies.isSample, true)))
      .limit(1);
    return row ?? null;
  }

  async saveSampleProfile(
    companyId: string,
    profile: CompanyProfile,
    expectedVersion?: number,
  ): Promise<SaveProfileResult> {
    const [row] = await this.#db
      .update(companies)
      .set({
        profile,
        profileVersion: sql`${companies.profileVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(companies.id, companyId),
          eq(companies.isSample, true),
          expectedVersion === undefined ? undefined : eq(companies.profileVersion, expectedVersion),
        ),
      )
      .returning(columns);
    if (row) return { kind: "saved", stored: row };
    if (expectedVersion !== undefined && (await this.findSampleProfile(companyId))) {
      return { kind: "version-conflict" };
    }
    return { kind: "not-found" };
  }
}
