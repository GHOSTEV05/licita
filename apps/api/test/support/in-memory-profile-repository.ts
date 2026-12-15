import type { CompanyProfile } from "@licita/domain";
import type {
  CompanyProfileRepository,
  StoredCompanyProfile,
} from "../../src/companies/profile-repository.ts";

/** Doble de prueba del puerto: mismas reglas que el adaptador real (solo empresas de ejemplo). */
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

  saveSampleProfile(companyId: string, profile: CompanyProfile): Promise<StoredCompanyProfile | null> {
    const row = this.rows.get(companyId);
    if (!row?.isSample) return Promise.resolve(null);
    this.saves += 1;
    const updated = {
      ...row,
      profile: structuredClone(profile),
      version: row.version + 1,
      updatedAt: new Date(),
    };
    this.rows.set(companyId, updated);
    return Promise.resolve(updated);
  }
}
