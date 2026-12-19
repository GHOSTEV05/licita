/**
 * API real (rutas y validación de producción) con el perfil en memoria, para las pruebas de extremo a extremo
 * de la web sin PostgreSQL (apps/web/playwright.config.ts). Uso: node apps/api/test/support/e2e-server.ts <puerto>
 * Escucha solo en 127.0.0.1. No es para producción.
 */
import { buildApp } from "../../src/app.ts";
import { CompanyProfileService } from "../../src/companies/profile-service.ts";
import { SAMPLE_COMPANY_ID, sampleCompany, sampleProfile } from "../../src/infra/db/sample-company.ts";
import { registerFakeProcessRoutes } from "./e2e-processes.ts";
import { InMemoryCompanyProfileRepository } from "./in-memory-profile-repository.ts";

const port = Number(process.argv[2] ?? "3101");
const repository = new InMemoryCompanyProfileRepository();
repository.add({
  companyId: SAMPLE_COMPANY_ID,
  companyName: sampleCompany.name,
  isSample: true,
  profile: structuredClone(sampleProfile),
});

const app = buildApp({ profileService: new CompanyProfileService(repository, sampleProfile) });
// Búsqueda, ficha, carga de pliegos y análisis con datos de ejemplo ficticios (las rutas reales necesitan
// PostgreSQL); ver e2e-processes.ts.
registerFakeProcessRoutes(app);

await app.listen({ port, host: "127.0.0.1" });
console.warn(`API de pruebas e2e en http://127.0.0.1:${String(port)}`);
