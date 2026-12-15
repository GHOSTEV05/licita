import type { Database } from "./client.ts";
import { sampleCompany } from "./sample-company.ts";
import { companies } from "./schema.ts";

/** Inserta o restablece la empresa de ejemplo. Es idempotente. */
export async function seedSampleCompany(db: Database): Promise<void> {
  const values = {
    id: sampleCompany.id,
    name: sampleCompany.name,
    nit: sampleCompany.nit,
    isSample: sampleCompany.isSample,
    profile: sampleCompany.profile,
  };
  await db
    .insert(companies)
    .values(values)
    .onConflictDoUpdate({
      target: companies.id,
      set: { name: values.name, nit: values.nit, profile: values.profile, updatedAt: new Date() },
    });
}
