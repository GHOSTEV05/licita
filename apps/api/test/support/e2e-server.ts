/**
 * API real (rutas y validación de producción) con el perfil en memoria, para las pruebas de extremo a extremo
 * de la web sin PostgreSQL (apps/web/playwright.config.ts). Uso: node apps/api/test/support/e2e-server.ts <puerto>
 * Escucha solo en 127.0.0.1. No es para producción.
 */
import { buildApp } from "../../src/app.ts";
import { CompanyProfileService } from "../../src/companies/profile-service.ts";
import { SAMPLE_COMPANY_ID, sampleCompany, sampleProfile } from "../../src/infra/db/sample-company.ts";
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
// Búsqueda de procesos con datos de ejemplo ficticios (la ruta real necesita PostgreSQL).
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const SAMPLE_PROCESSES = Array.from({ length: 23 }, (_, i) => ({
  portfolioId: `CO1.BDOS.90000${String(i + 10)}`,
  title:
    i === 0
      ? "Sistema de Información misional (proceso de ejemplo)"
      : `Soporte de software número ${String(i + 1)} (proceso de ejemplo)`,
  entityName: "Entidad de ejemplo",
  modality: i % 3 === 0 ? "Licitación pública" : "Mínima cuantía",
  basePriceCop: 50_000_000 + i * 1_000_000,
  closingAt: new Date(Date.UTC(2027, 0, 10 + i, 15)).toISOString(),
  isSpecialRegime: i === 2,
  isAnalyzable: i !== 2,
  department: "Santander",
  city: "Bucaramanga",
  analysisStatus: i === 1 ? "completado" : "sin-analizar",
}));
app.get<{ Querystring: { q?: string; page?: string } }>("/processes", (request) => {
  const q = fold(request.query.q ?? "").trim();
  const page = Number(request.query.page ?? "1") || 1;
  const items = SAMPLE_PROCESSES.filter((p) => q === "" || fold(p.title).includes(q));
  return { page, pageSize: 20, total: items.length, items: items.slice((page - 1) * 20, page * 20) };
});

await app.listen({ port, host: "127.0.0.1" });
console.warn(`API de pruebas e2e en http://127.0.0.1:${String(port)}`);
