import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig, redactConfig } from "../src/config.ts";

function configError(env: Record<string, string>): ConfigError {
  try {
    loadConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error;
    throw error;
  }
  throw new Error("se esperaba ConfigError");
}

describe("loadConfig", () => {
  it("con el entorno vacío usa el cliente falso y valores seguros", () => {
    const config = loadConfig({});
    expect(config.llm.provider).toBe("fake");
    expect(config.server.host).toBe("127.0.0.1");
    expect(config.server.port).toBe(3001);
    expect(config.limits.analysesPerCompanyPerDay).toBeGreaterThan(0);
    expect(Object.isFrozen(config)).toBe(true);
  });

  it("lee el modelo, el esfuerzo y los límites del entorno", () => {
    const config = loadConfig({
      LLM_PROVIDER: "anthropic",
      LLM_MODEL_ANALYSIS: "modelo-de-prueba",
      LLM_EFFORT: "high",
      ANTHROPIC_API_KEY: "clave-falsa",
      ANALYSIS_LIMIT_PER_COMPANY_PER_DAY: "3",
      ANALYSIS_LIMIT_GLOBAL_PER_DAY: "7",
    });
    expect(config.llm).toMatchObject({ provider: "anthropic", model: "modelo-de-prueba", effort: "high" });
    expect(config.limits).toEqual({ analysesPerCompanyPerDay: 3, analysesGlobalPerDay: 7 });
  });

  it("ejecuta el análisis en el proceso por defecto y lee la cola y el trabajador (ADR-0032)", () => {
    expect(loadConfig({}).analysis.execution).toBe("in-process");
    expect(loadConfig({}).worker).toEqual({
      concurrency: 2,
      ingestionSchedule: "0 */6 * * *",
      retentionSchedule: "0 8 * * *",
    });
    const config = loadConfig({
      ANALYSIS_EXECUTION: "queue",
      WORKER_CONCURRENCY: "4",
      INGESTION_SCHEDULE: "off",
      RETENTION_SCHEDULE: "off",
    });
    expect(config.analysis.execution).toBe("queue");
    expect(config.worker).toEqual({ concurrency: 4, ingestionSchedule: null, retentionSchedule: null });
    expect(configError({ ANALYSIS_EXECUTION: "otro" }).variables).toEqual(["ANALYSIS_EXECUTION"]);
    expect(configError({ WORKER_CONCURRENCY: "50" }).variables).toEqual(["WORKER_CONCURRENCY"]);
    expect(configError({ INGESTION_SCHEDULE: "cada hora" }).variables).toEqual(["INGESTION_SCHEDULE"]);
  });

  it("rechaza un crontab con un salto de línea entre los campos (RET-08)", () => {
    // Con `\s` esto pasaba y graphile-worker lo leería como dos líneas del crontab.
    expect(configError({ INGESTION_SCHEDULE: "0 */6 * *\n*" }).variables).toEqual(["INGESTION_SCHEDULE"]);
    expect(configError({ RETENTION_SCHEDULE: "0 8 *\r\n* *" }).variables).toEqual(["RETENTION_SCHEDULE"]);
    expect(loadConfig({ RETENTION_SCHEDULE: "0\t8 * * *" }).worker.retentionSchedule).toBe("0\t8 * * *");
  });

  it("lee el plazo de cada análisis con su valor 🟡 por defecto y lo deja bajo el vigía de 45 min (SEC-118)", () => {
    expect(loadConfig({}).analysis.timeoutMs).toBe(20 * 60_000);
    expect(loadConfig({ ANALYSIS_TIMEOUT_MINUTES: "5" }).analysis.timeoutMs).toBe(5 * 60_000);
    expect(configError({ ANALYSIS_TIMEOUT_MINUTES: "0" }).variables).toEqual(["ANALYSIS_TIMEOUT_MINUTES"]);
    expect(configError({ ANALYSIS_TIMEOUT_MINUTES: "45" }).variables).toEqual(["ANALYSIS_TIMEOUT_MINUTES"]);
    expect(configError({ ANALYSIS_TIMEOUT_MINUTES: "rápido" }).variables).toEqual([
      "ANALYSIS_TIMEOUT_MINUTES",
    ]);
  });

  it("lee los plazos de retención con sus valores 🟡 por defecto (F8-T07, tratamiento-datos §3.1)", () => {
    expect(loadConfig({}).retention).toEqual({
      pliegoRetentionMonths: 12,
      staleAnalysisRetentionDays: 30,
      orphanGraceHours: 24,
    });
    expect(loadConfig({}).analysis.cacheTtlDays).toBe(7);
    const config = loadConfig({
      PLIEGO_RETENTION_MONTHS: "6",
      STALE_ANALYSIS_RETENTION_DAYS: "7",
      RETENTION_ORPHAN_GRACE_HOURS: "48",
      ANALYSIS_CACHE_TTL_DAYS: "3",
    });
    expect(config.retention).toEqual({
      pliegoRetentionMonths: 6,
      staleAnalysisRetentionDays: 7,
      orphanGraceHours: 48,
    });
    expect(config.analysis.cacheTtlDays).toBe(3);
    expect(configError({ RETENTION_ORPHAN_GRACE_HOURS: "0" }).variables).toEqual([
      "RETENTION_ORPHAN_GRACE_HOURS",
    ]);
    expect(configError({ ANALYSIS_CACHE_TTL_DAYS: "una semana" }).variables).toEqual([
      "ANALYSIS_CACHE_TTL_DAYS",
    ]);
    expect(configError({ PLIEGO_RETENTION_MONTHS: "0" }).variables).toEqual(["PLIEGO_RETENTION_MONTHS"]);
    expect(configError({ STALE_ANALYSIS_RETENTION_DAYS: "un mes" }).variables).toEqual([
      "STALE_ANALYSIS_RETENTION_DAYS",
    ]);
    expect(configError({ RETENTION_SCHEDULE: "diaria" }).variables).toEqual(["RETENTION_SCHEDULE"]);
  });

  it("con anthropic exige modelo y clave, y nombra las variables (RNF-011)", () => {
    const error = configError({ LLM_PROVIDER: "anthropic" });
    expect(error.variables).toEqual(expect.arrayContaining(["LLM_MODEL_ANALYSIS", "ANTHROPIC_API_KEY"]));
    expect(error.message).toContain("LLM_MODEL_ANALYSIS");
  });

  it.each([
    ["ANALYSIS_LIMIT_PER_COMPANY_PER_DAY", "diez"],
    ["ANALYSIS_LIMIT_GLOBAL_PER_DAY", "-1"],
    ["LLM_EFFORT", "turbo"],
    ["PORT", "70000"],
    ["SECOP_SODA_BASE_URL", "http://www.datos.gov.co/resource"],
  ])("rechaza %s=%s nombrando la variable", (variable, value) => {
    expect(configError({ [variable]: value }).variables).toContain(variable);
  });

  it("solo admite HOST de loopback mientras no haya inicio de sesión (SEC-008)", () => {
    expect(loadConfig({ HOST: "localhost" }).server.host).toBe("localhost");
    expect(configError({ HOST: "0.0.0.0" }).message).toContain("HOST");
    expect(configError({ HOST: "192.168.1.20" }).message).toContain("HOST");
  });

  it("solo escucha fuera de loopback con el opt-in explícito de contenedores", () => {
    const config = loadConfig({ HOST: "0.0.0.0", API_ALLOW_NON_LOOPBACK: "true" });
    expect(config.server.host).toBe("0.0.0.0");
    expect(configError({ HOST: "0.0.0.0", API_ALLOW_NON_LOOPBACK: "false" }).variables).toEqual(["HOST"]);
    expect(configError({ HOST: "0.0.0.0", API_ALLOW_NON_LOOPBACK: "si" }).variables).toContain(
      "API_ALLOW_NON_LOOPBACK",
    );
  });

  it("amplía la lista blanca de Host solo con nombres válidos (API_ALLOWED_HOSTS)", () => {
    expect(loadConfig({}).server.extraAllowedHosts).toEqual([]);
    expect(loadConfig({ API_ALLOWED_HOSTS: " API , web.local " }).server.extraAllowedHosts).toEqual([
      "api",
      "web.local",
    ]);
    for (const value of [
      "*",
      "api:3001",
      "evil example",
      "*.example",
      "-api",
      "api.",
      "0.0.0.0",
      "169.254.169.254",
      "192.168.1.20",
      "::1",
      "123",
    ]) {
      expect(configError({ API_ALLOWED_HOSTS: value }).variables).toEqual(["API_ALLOWED_HOSTS"]);
    }
  });

  it("trata un secreto vacío como ausente", () => {
    expect(loadConfig({ SECOP_SODA_APP_TOKEN: "" }).secop.appToken).toBeUndefined();
  });

  it("trata un modelo vacío como ausente (como lo dejan .env.example y docker-compose.yml)", () => {
    expect(loadConfig({ LLM_MODEL_ANALYSIS: "", ANTHROPIC_API_KEY: "" }).llm.provider).toBe("fake");
    expect(configError({ LLM_PROVIDER: "anthropic", LLM_MODEL_ANALYSIS: "  " }).variables).toContain(
      "LLM_MODEL_ANALYSIS",
    );
  });
});

describe("redactConfig", () => {
  it("no expone la clave de la API ni el token de SODA", () => {
    const config = loadConfig({
      LLM_PROVIDER: "anthropic",
      LLM_MODEL_ANALYSIS: "modelo-de-prueba",
      ANTHROPIC_API_KEY: "clave-secreta-123",
      SECOP_SODA_APP_TOKEN: "token-secreto-456",
    });
    const text = JSON.stringify(redactConfig(config));
    expect(text).not.toContain("clave-secreta-123");
    expect(text).not.toContain("token-secreto-456");
    expect(text).toContain("[REDACTADO]");
  });

  it("oculta la contraseña de DATABASE_URL", () => {
    const config = loadConfig({ DATABASE_URL: "postgres://usuario:contrasena-secreta@db:5432/licita" });
    const text = JSON.stringify(redactConfig(config));
    expect(text).not.toContain("contrasena-secreta");
    expect(text).toContain("usuario");
  });

  it("oculta la contraseña pasada como parámetro de DATABASE_URL", () => {
    const config = loadConfig({
      DATABASE_URL: "postgres://usuario@db:5432/licita?password=secreta-en-query&sslmode=require",
    });
    const text = JSON.stringify(redactConfig(config));
    expect(text).not.toContain("secreta-en-query");
  });
});
