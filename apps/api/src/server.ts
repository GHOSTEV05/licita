import { buildApp } from "./app.ts";
import { createServices } from "./composition.ts";
import { LocalPdfStore } from "./documents/pdf-store.ts";
import { PliegoUploadService } from "./documents/pliego-upload.ts";
import { ConfigError, loadConfig, redactConfig } from "./config.ts";
import { LOOPBACK_HOSTNAMES } from "./http/request-guards.ts";
import { openDatabase } from "./infra/db/client.ts";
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
const { profileService, analysisService } = createServices(config, database.db);

// La demo escucha solo en 127.0.0.1 por defecto: el MVP no tiene inicio de sesión (modelo de amenazas, AM-05).
const pliegoService = new PliegoUploadService(
  database.db,
  new PdfjsReader(),
  new LocalPdfStore(config.pdf.storeDir),
  { maxBytes: config.pdf.maxBytes, maxPages: config.pdf.maxPages },
  { pliegoRetentionMonths: config.retention.pliegoRetentionMonths },
);
// Sin cola, un análisis que quedó en curso se perdió con el reinicio; con la cola (ADR-0032) lo termina el trabajador.
if (config.analysis.execution === "in-process") await analysisService.recoverInterrupted();
const soda = new SodaClient({ baseUrl: config.secop.sodaBaseUrl, appToken: config.secop.appToken });
const app = buildApp({
  logger: { level: config.server.logLevel },
  allowedHostnames: [...LOOPBACK_HOSTNAMES, ...config.server.extraAllowedHosts],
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
// SEC-129: el opt-in API_ALLOW_NON_LOOPBACK solo es para la red privada de Docker Compose; avisarlo siempre.
if (!["127.0.0.1", "localhost", "::1"].includes(config.server.host)) {
  app.log.warn(
    { host: config.server.host },
    "la API escucha fuera de loopback y no tiene inicio de sesión: úsese solo en una red privada de contenedores sin puerto publicado",
  );
}

try {
  await app.listen({ port: config.server.port, host: config.server.host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
