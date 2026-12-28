import type { CompanyProfile } from "@licita/domain";
import type {
  CompanyProfileRepository,
  SaveProfileResult,
  StoredCompanyProfile,
} from "../../src/companies/profile-repository.ts";

/** Doble de prueba del puerto: mismas reglas que el adaptador real (solo empresas de ejemplo, control de versión). */
export class InMemoryCompanyProfileRepository implements CompanyProfileRepository {
  readonly rows = new Map<string, StoredCompanyProfile>();
  saves = 0;

  add(row: Omit<StoredCompanyProfile, "version" | "updatedAt"> & Partial<StoredCompanyProfile>): void {
    this.rows.set(row.companyId, { version: 1, updatedAt: new Date("2026-12-01T00:00:00Z"), ...row });
  }

  findSampleProfile(companyId: string): Promise<StoredCompanyProfile | null> {
    const row = this.rows.get(companyId);
    return Promise.resolve(row?.isSample ? row : null);
  }

  saveSampleProfile(
    companyId: string,
    profile: CompanyProfile,
    expectedVersion?: number,
  ): Promise<SaveProfileResult> {
    const row = this.rows.get(companyId);
    if (!row?.isSample) return Promise.resolve({ kind: "not-found" });
    if (expectedVersion !== undefined && row.version !== expectedVersion) {
      return Promise.resolve({ kind: "version-conflict" });
    }
    this.saves += 1;
    const stored = {
      ...row,
      profile: structuredClone(profile),
      version: row.version + 1,
      updatedAt: new Date(),
    };
    this.rows.set(companyId, stored);
    return Promise.resolve({ kind: "saved", stored });
  }
}
