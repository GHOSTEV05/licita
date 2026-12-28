import { validateCompanyProfile } from "@licita/domain";
import { eq } from "drizzle-orm";
import type { Database } from "./client.ts";
import { sampleCompany } from "./sample-company.ts";
import { companies } from "./schema.ts";

/**
 * Crea la empresa de ejemplo si no existe. Es idempotente y **conserva las ediciones** del perfil (RF-036):
 * solo reemplaza el perfil guardado si ya no cumple el esquema actual (p. ej. tras un cambio de formato).
 * Para volver a los valores de ejemplo está «Restaurar valores de ejemplo» (RF-037).
 */
export async function seedSampleCompany(db: Database): Promise<void> {
  await db
    .insert(companies)
    .values({
      id: sampleCompany.id,
      name: sampleCompany.name,
      nit: sampleCompany.nit,
      isSample: sampleCompany.isSample,
      profile: sampleCompany.profile,
    })
    .onConflictDoNothing({ target: companies.id });

  const stored = await db.query.companies.findFirst({ where: eq(companies.id, sampleCompany.id) });
  if (stored && !validateCompanyProfile(stored.profile).ok) {
    await db
      .update(companies)
      .set({ profile: sampleCompany.profile, updatedAt: new Date() })
      .where(eq(companies.id, sampleCompany.id));
  }
}
