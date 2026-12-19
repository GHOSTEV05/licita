import { SAMPLE_COMPANY_ID } from "@licita/domain";
import { InMemoryAnalysisCache } from "./ai/analysis-cache.ts";
import { createLlmClient } from "./ai/create-llm-client.ts";
import { PliegoAnalyzer } from "./ai/pliego-analyzer.ts";
import { AnalysisService } from "./analysis/analysis-service.ts";
import { buildApp } from "./app.ts";
import { CompanyProfileService } from "./companies/profile-service.ts";
import { LocalPdfStore } from "./documents/pdf-store.ts";
import { PliegoUploadService } from "./documents/pliego-upload.ts";
import { ConfigError, loadConfig, redactConfig } from "./config.ts";
import { openDatabase } from "./infra/db/client.ts";
import { DrizzleCompanyProfileRepository } from "./infra/db/drizzle-profile-repository.ts";
import { sampleProfile } from "./infra/db/sample-company.ts";
import { PdfjsReader } from "./infra/pdf/pdfjs-reader.ts";
import { syncProcessDocuments } from "./infra/secop/process-ingestion.ts";
import { SodaClient } from "./infra/secop/soda-client.ts";

let config;
try {
  config = loadConfig(process.env);
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

const database = openDatabase(config.database.url);
const profileService = new CompanyProfileService(
  new DrizzleCompanyProfileRepository(database.db),
  sampleProfile,
);

// La demo escucha solo en 127.0.0.1 por defecto: el MVP no tiene inicio de sesión (modelo de amenazas, AM-05).
const pliegoService = new PliegoUploadService(
  database.db,
  new PdfjsReader(),
  new LocalPdfStore(config.pdf.storeDir),
  { maxBytes: config.pdf.maxBytes, maxPages: config.pdf.maxPages },
);
// 🟡 PROVISIONAL: caché del análisis en memoria (se pierde al reiniciar); la persistente llega con la API real (ADR-0028, ADR-0031).
const analysisService = new AnalysisService({
  db: database.db,
  analyzer: new PliegoAnalyzer({ llm: createLlmClient(config.llm), cache: new InMemoryAnalysisCache() }),
  aiEnabled: config.llm.provider === "anthropic",
  limits: {
    perCompanyPerDay: config.limits.analysesPerCompanyPerDay,
    globalPerDay: config.limits.analysesGlobalPerDay,
  },
  // Solo campos seguros (tipo y códigos del error, id del análisis): nunca contenido del pliego (SEC-110).
  logError: (fields) => {
    console.error(JSON.stringify({ msg: "análisis fallido", ...fields }));
  },
  profile: async () => {
    const result = await profileService.get(SAMPLE_COMPANY_ID);
    return result.kind === "ok" ? result.view.profile : null;
  },
});
await analysisService.recoverInterrupted();
const soda = new SodaClient({ baseUrl: config.secop.sodaBaseUrl, appToken: config.secop.appToken });
const app = buildApp({
  logger: { level: config.server.logLevel },
  profileService,
  pliegos: { service: pliegoService, maxBytes: config.pdf.maxBytes },
  analysisService,
  processes: {
    db: database.db,
    syncDocuments: (portfolioId) => syncProcessDocuments(database.db, soda, portfolioId),
  },
});
app.addHook("onClose", () => database.close());
app.log.info({ config: redactConfig(config) }, "configuración cargada");

try {
  await app.listen({ port: config.server.port, host: config.server.host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
