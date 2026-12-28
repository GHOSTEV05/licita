/**
 * Composición de los servicios que comparten la API (`server.ts`) y el trabajador (`cli/worker.ts`), para que los
 * dos usen el mismo analizador, los mismos límites y el mismo perfil.
 */
import { SAMPLE_COMPANY_ID } from "@licita/domain";
import { InMemoryAnalysisCache } from "./ai/analysis-cache.ts";
import { createLlmClient } from "./ai/create-llm-client.ts";
import { PliegoAnalyzer } from "./ai/pliego-analyzer.ts";
import { PostgresAnalysisQueue } from "./analysis/analysis-queue.ts";
import { AnalysisService } from "./analysis/analysis-service.ts";
import { CompanyProfileService } from "./companies/profile-service.ts";
import type { AppConfig } from "./config.ts";
import type { Database } from "./infra/db/client.ts";
import { DrizzleCompanyProfileRepository } from "./infra/db/drizzle-profile-repository.ts";
import { sampleProfile } from "./infra/db/sample-company.ts";

export function createServices(config: AppConfig, db: Database) {
  const profileService = new CompanyProfileService(new DrizzleCompanyProfileRepository(db), sampleProfile);
  // 🟡 PROVISIONAL: caché del análisis en memoria (se pierde al reiniciar); la persistente llega con ADR-0031.
  const analysisService = new AnalysisService({
    db,
    analyzer: new PliegoAnalyzer({ llm: createLlmClient(config.llm), cache: new InMemoryAnalysisCache() }),
    aiEnabled: config.llm.provider === "anthropic",
    limits: {
      perCompanyPerDay: config.limits.analysesPerCompanyPerDay,
      globalPerDay: config.limits.analysesGlobalPerDay,
    },
    // Una sola empresa en el MVP (SRS S-04); con F3-T06 la empresa sale de la sesión (ADR-0031, SEC-120).
    companyId: SAMPLE_COMPANY_ID,
    // Solo campos seguros (tipo y códigos del error, id del análisis): nunca contenido del pliego (SEC-110).
    logError: (fields) => {
      console.error(JSON.stringify({ msg: "análisis fallido", ...fields }));
    },
    profile: async () => {
      const result = await profileService.get(SAMPLE_COMPANY_ID);
      return result.kind === "ok" ? result.view.profile : null;
    },
    timeoutMs: config.analysis.timeoutMs,
    ...(config.analysis.execution === "queue" ? { queue: new PostgresAnalysisQueue(db) } : {}),
  });
  return { profileService, analysisService };
}
