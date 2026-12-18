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
const soda = new SodaClient({ baseUrl: config.secop.sodaBaseUrl, appToken: config.secop.appToken });
const app = buildApp({
  logger: { level: config.server.logLevel },
  profileService,
  pliegos: { service: pliegoService, maxBytes: config.pdf.maxBytes },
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
