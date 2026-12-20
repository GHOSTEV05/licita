/**
 * Configuración por entorno, validada al arrancar (F3-T05; SRS RNF-007, RNF-008, RNF-011).
 *
 * - Ningún nombre de modelo está en el código: el modelo sale de LLM_MODEL_ANALYSIS (D-027 pendiente).
 * - El proveedor por defecto es "fake": sin credenciales ni gasto. Para usar Claude hay que pedirlo de
 *   forma explícita con LLM_PROVIDER=anthropic, y entonces el modelo y la clave son obligatorios.
 * - Si falta o es inválida una variable, `loadConfig` lanza `ConfigError` con el nombre de cada variable.
 */
import { z } from "zod";

const LLM_EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;

const intFromEnv = (min: number) => z.coerce.number().int().min(min);
const optionalSecret = z
  .string()
  .trim()
  .min(1)
  .optional()
  .or(z.literal("").transform(() => undefined));

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // Sin inicio de sesión (AM-05) la API solo puede escuchar en loopback (auditoría 2026-12-15, SEC-008).
    // Cambiará con F6-T07, que agrega autenticación.
    HOST: z
      .string()
      .min(1)
      .default("127.0.0.1")
      .refine((host) => ["127.0.0.1", "localhost", "::1"].includes(host), {
        error: "debe ser 127.0.0.1, localhost o ::1 mientras la API no tenga inicio de sesión",
      }),
    PORT: intFromEnv(1).max(65535).default(3001),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),

    // Base de datos. 🟡 PROVISIONAL: el valor por defecto apunta al contenedor local de docker-compose.yml.
    DATABASE_URL: z
      .url({ protocol: /^postgres(ql)?$/ })
      .default("postgres://licita:licita@127.0.0.1:55432/licita"),

    // Motor de IA (D-027: los valores por defecto de límites son 🟡 PROVISIONALES hasta que se decida).
    LLM_PROVIDER: z.enum(["fake", "anthropic"]).default("fake"),
    LLM_MODEL_ANALYSIS: z.string().trim().min(1).optional(),
    LLM_EFFORT: z.enum(LLM_EFFORTS).default("medium"),
    LLM_MAX_OUTPUT_TOKENS: intFromEnv(256).max(128_000).default(16_000),
    ANTHROPIC_API_KEY: optionalSecret,
    ANALYSIS_LIMIT_PER_COMPANY_PER_DAY: intFromEnv(0).default(10),
    ANALYSIS_LIMIT_GLOBAL_PER_DAY: intFromEnv(0).default(100),

    // Ejecución del análisis (ADR-0032). 🟡 PROVISIONAL: «in-process» por defecto para la demo local (un solo
    // proceso); «queue» encola en PostgreSQL y lo ejecuta el trabajador (`npm run worker`).
    ANALYSIS_EXECUTION: z.enum(["in-process", "queue"]).default("in-process"),
    // 🟡 PROVISIONAL: trabajos simultáneos del trabajador (bajo: limita costo y carga sobre PostgreSQL).
    WORKER_CONCURRENCY: intFromEnv(1).max(8).default(2),
    // 🟡 PROVISIONAL: ingesta incremental cada 6 horas (formato crontab de 5 campos); «off» la desactiva.
    INGESTION_SCHEDULE: z
      .string()
      .trim()
      .default("0 */6 * * *")
      .refine((value) => value === "off" || /^(\S+\s+){4}\S+$/.test(value), {
        error: "debe ser una expresión crontab de 5 campos o «off»",
      }),

    // Pliegos (SRS: valores 🟡 PROVISIONALES).
    PDF_MAX_BYTES: intFromEnv(1).default(30 * 1024 * 1024),
    PDF_MAX_PAGES: intFromEnv(1).default(300),
    // 🟡 PROVISIONAL: almacén local de los PDF cargados (fuera de cualquier carpeta servida; RNF-022).
    PDF_STORE_DIR: z.string().trim().min(1).default("data/pliegos"),

    // Datos abiertos de SECOP II (docs/datos/fuentes-secop.md).
    SECOP_SODA_BASE_URL: z.url({ protocol: /^https$/ }).default("https://www.datos.gov.co/resource"),
    SECOP_SODA_APP_TOKEN: optionalSecret,
  })
  .superRefine((env, ctx) => {
    if (env.LLM_PROVIDER === "anthropic") {
      if (!env.LLM_MODEL_ANALYSIS) {
        ctx.addIssue({
          code: "custom",
          path: ["LLM_MODEL_ANALYSIS"],
          message: "es obligatoria con LLM_PROVIDER=anthropic",
        });
      }
      if (!env.ANTHROPIC_API_KEY) {
        ctx.addIssue({
          code: "custom",
          path: ["ANTHROPIC_API_KEY"],
          message: "es obligatoria con LLM_PROVIDER=anthropic",
        });
      }
    }
  });

export type LlmEffort = (typeof LLM_EFFORTS)[number];

export interface AppConfig {
  readonly env: "development" | "test" | "production";
  readonly server: { readonly host: string; readonly port: number; readonly logLevel: string };
  readonly database: { readonly url: string };
  readonly llm:
    | { readonly provider: "fake"; readonly effort: LlmEffort; readonly maxOutputTokens: number }
    | {
        readonly provider: "anthropic";
        readonly model: string;
        readonly effort: LlmEffort;
        readonly maxOutputTokens: number;
        readonly apiKey: string;
      };
  readonly limits: { readonly analysesPerCompanyPerDay: number; readonly analysesGlobalPerDay: number };
  readonly pdf: { readonly maxBytes: number; readonly maxPages: number; readonly storeDir: string };
  readonly secop: { readonly sodaBaseUrl: string; readonly appToken: string | undefined };
  readonly analysis: { readonly execution: "in-process" | "queue" };
  readonly worker: { readonly concurrency: number; readonly ingestionSchedule: string | null };
}

export class ConfigError extends Error {
  readonly variables: readonly string[];

  constructor(issues: readonly { variable: string; message: string }[]) {
    super("Configuración inválida:\n" + issues.map((i) => `  - ${i.variable}: ${i.message}`).join("\n"));
    this.name = "ConfigError";
    this.variables = issues.map((i) => i.variable);
  }
}

/** Valida las variables de entorno y devuelve la configuración tipada e inmutable. */
export function loadConfig(source: Readonly<Record<string, string | undefined>>): AppConfig {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new ConfigError(
      parsed.error.issues.map((issue) => ({
        variable: issue.path.map(String).join(".") || "(entorno)",
        message: issue.message,
      })),
    );
  }
  const e = parsed.data;
  const base = { effort: e.LLM_EFFORT, maxOutputTokens: e.LLM_MAX_OUTPUT_TOKENS };
  // La validación de superRefine garantiza modelo y clave cuando el proveedor es anthropic.
  const llm: AppConfig["llm"] =
    e.LLM_PROVIDER === "anthropic" && e.LLM_MODEL_ANALYSIS && e.ANTHROPIC_API_KEY
      ? { provider: "anthropic", model: e.LLM_MODEL_ANALYSIS, apiKey: e.ANTHROPIC_API_KEY, ...base }
      : { provider: "fake", ...base };

  return Object.freeze({
    env: e.NODE_ENV,
    server: { host: e.HOST, port: e.PORT, logLevel: e.LOG_LEVEL },
    database: { url: e.DATABASE_URL },
    llm,
    limits: {
      analysesPerCompanyPerDay: e.ANALYSIS_LIMIT_PER_COMPANY_PER_DAY,
      analysesGlobalPerDay: e.ANALYSIS_LIMIT_GLOBAL_PER_DAY,
    },
    pdf: { maxBytes: e.PDF_MAX_BYTES, maxPages: e.PDF_MAX_PAGES, storeDir: e.PDF_STORE_DIR },
    secop: { sodaBaseUrl: e.SECOP_SODA_BASE_URL, appToken: e.SECOP_SODA_APP_TOKEN },
    analysis: { execution: e.ANALYSIS_EXECUTION },
    worker: {
      concurrency: e.WORKER_CONCURRENCY,
      ingestionSchedule: e.INGESTION_SCHEDULE === "off" ? null : e.INGESTION_SCHEDULE,
    },
  });
}

/** Versión de la configuración apta para logs: oculta los secretos (modelo de amenazas, AM-12). */
export function redactConfig(config: AppConfig): unknown {
  const llm = config.llm.provider === "anthropic" ? { ...config.llm, apiKey: "[REDACTADO]" } : config.llm;
  return {
    ...config,
    database: { url: redactUrlPassword(config.database.url) },
    llm,
    secop: { ...config.secop, appToken: config.secop.appToken ? "[REDACTADO]" : undefined },
  };
}

/** Deja solo protocolo, usuario, host, puerto y base: sin contraseña ni parámetros (p. ej. ?password=). */
function redactUrlPassword(raw: string): string {
  const url = new URL(raw);
  if (url.password) url.password = "REDACTADO";
  url.search = "";
  url.hash = "";
  return url.toString();
}
