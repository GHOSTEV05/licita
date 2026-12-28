/**
 * Línea de comandos del runner de evals (F5-T08). Ver `evals/README.md`.
 *
 *   npm run evals -- [--dir <carpeta>] [--conjunto mini] [--proveedor fake|anthropic] [--confirmar-costo]
 *                    [--informe <archivo.md>] [--json <archivo.json>] [--tolerancia-paginas <n>]
 *
 * Carpeta del conjunto: `--dir`, o `LICITA_EVALS_DIR`, o `../licita-evals` (hermana del repositorio, ADR-0021).
 * Si ninguna existe, usa el ejemplo ficticio del repositorio (`evals/ejemplo`) y lo avisa.
 *
 * Por defecto usa el cliente falso: sin red ni costo. Con `--proveedor anthropic` usa el modelo y la clave de las
 * variables de entorno (`LLM_MODEL_ANALYSIS`, `ANTHROPIC_API_KEY`; ADR-0028) y exige `--confirmar-costo`, porque
 * cada caso es una llamada paga a la API.
 */
import { stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createLlmClient } from "../ai/create-llm-client.ts";
import type { LlmClient } from "../ai/llm-client.ts";
import { loadConfig } from "../config.ts";
import type { PdfReader } from "../documents/pdf-reader.ts";
import { loadGoldenSet } from "./golden-set.ts";
import { renderReport } from "./report.ts";
import { runEvals } from "./runner.ts";

/** Raíz del repositorio (apps/api/src/evals → ../../../..). */
export const REPO_ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
/** Conjunto ficticio incluido en el repositorio, para pruebas y para ver el runner funcionando. */
export const EXAMPLE_BASE_DIR = join(REPO_ROOT, "evals", "ejemplo");
/** 🟡 PROVISIONAL (evals/README.md): carpeta privada por defecto, hermana del repositorio. */
export const DEFAULT_PRIVATE_DIR = join(REPO_ROOT, "..", "licita-evals");

export const USAGE = `Uso: npm run evals -- [opciones]
  --dir <carpeta>            carpeta base del conjunto dorado (por defecto LICITA_EVALS_DIR o ../licita-evals)
  --conjunto <nombre>        subcarpeta del conjunto (por defecto «mini»)
  --proveedor fake|anthropic cliente LLM (por defecto «fake», sin red ni costo)
  --confirmar-costo          obligatorio con --proveedor anthropic: cada caso es una llamada paga
  --informe <archivo.md>     guarda el informe en Markdown
  --json <archivo.json>      guarda las métricas en JSON
  --tolerancia-paginas <n>   diferencia de páginas admitida en las citas (por defecto 0)`;

export interface CliIo {
  readonly out: (text: string) => void;
  readonly err: (text: string) => void;
}

export interface CliDeps {
  /** Lector de PDF para los casos sin texto extraído (en el binario, pdf.js). */
  readonly pdfReader?: PdfReader;
  /** Crea el cliente real; inyectable para pruebas (nunca se llama a la red en pruebas). */
  readonly createRealClient?: (env: NodeJS.ProcessEnv) => LlmClient;
  readonly now?: () => Date;
}

const isDirectory = (path: string) =>
  stat(path).then(
    (s) => s.isDirectory(),
    () => false,
  );

/**
 * Resuelve una ruta relativa desde la carpeta donde se escribió el comando: `npm run -w` cambia la carpeta de
 * trabajo a apps/api, pero deja la original en INIT_CWD.
 */
function fromCaller(path: string, env: NodeJS.ProcessEnv): string {
  return resolve(env["INIT_CWD"] ?? process.cwd(), path);
}

/** Resuelve la carpeta base y si se cayó al ejemplo ficticio. */
export async function resolveBaseDir(
  explicit: string | undefined,
  env: NodeJS.ProcessEnv,
): Promise<{ base: string; fallback: boolean }> {
  if (explicit) return { base: fromCaller(explicit, env), fallback: false };
  const fromEnv = env["LICITA_EVALS_DIR"]?.trim();
  if (fromEnv) return { base: fromCaller(fromEnv, env), fallback: false };
  if (await isDirectory(DEFAULT_PRIVATE_DIR)) return { base: DEFAULT_PRIVATE_DIR, fallback: false };
  return { base: EXAMPLE_BASE_DIR, fallback: true };
}

/** Límites del lector de PDF de la configuración (PDF_MAX_BYTES, PDF_MAX_PAGES), o los de por defecto. */
function pdfLimits(env: NodeJS.ProcessEnv): { maxBytes: number; maxPages: number } {
  try {
    const { maxBytes, maxPages } = loadConfig({ ...env, LLM_PROVIDER: "fake" }).pdf;
    return { maxBytes, maxPages };
  } catch {
    return { maxBytes: 30 * 1024 * 1024, maxPages: 300 };
  }
}

function defaultRealClient(env: NodeJS.ProcessEnv): LlmClient {
  const config = loadConfig({ ...env, LLM_PROVIDER: "anthropic" });
  return createLlmClient(config.llm);
}

/** Ejecuta el runner y devuelve el código de salida (0 bien, 1 errores de carga o de análisis, 2 uso). */
export async function runEvalsCli(
  argv: readonly string[],
  env: NodeJS.ProcessEnv,
  io: CliIo,
  deps: CliDeps = {},
): Promise<number> {
  let values;
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: {
        dir: { type: "string" },
        conjunto: { type: "string", default: "mini" },
        proveedor: { type: "string", default: "fake" },
        "confirmar-costo": { type: "boolean", default: false },
        informe: { type: "string" },
        json: { type: "string" },
        "tolerancia-paginas": { type: "string", default: "0" },
        ayuda: { type: "boolean", default: false },
      },
      strict: true,
    }));
  } catch (error) {
    io.err(`${error instanceof Error ? error.message : String(error)}\n${USAGE}`);
    return 2;
  }
  if (values.ayuda) {
    io.err(USAGE);
    return 0;
  }
  const tolerance = Number(values["tolerancia-paginas"]);
  if (!Number.isInteger(tolerance) || tolerance < 0 || tolerance > 5) {
    io.err(`--tolerancia-paginas debe ser un entero entre 0 y 5.\n${USAGE}`);
    return 2;
  }
  if (!/^[a-z0-9-]{1,40}$/.test(values.conjunto)) {
    io.err(`--conjunto inválido: ${values.conjunto}`);
    return 2;
  }

  let llm: LlmClient | undefined;
  if (values.proveedor === "anthropic") {
    if (!values["confirmar-costo"]) {
      io.err(
        "Con --proveedor anthropic cada caso es una llamada paga a la API (ADR-0028). " +
          "Revise el presupuesto y repita con --confirmar-costo.",
      );
      return 2;
    }
    try {
      llm = (deps.createRealClient ?? defaultRealClient)(env);
    } catch (error) {
      io.err(error instanceof Error ? error.message : String(error));
      return 2;
    }
  } else if (values.proveedor !== "fake") {
    io.err(`--proveedor debe ser «fake» o «anthropic».\n${USAGE}`);
    return 2;
  }

  const { base, fallback } = await resolveBaseDir(values.dir, env);
  const directory = join(base, values.conjunto);
  const note = fallback
    ? "No se encontró la carpeta privada del conjunto dorado: se usó el ejemplo FICTICIO del repositorio. " +
      "Para medir con pliegos reales, ponga las anotaciones y los PDF en ../licita-evals/<conjunto>/ " +
      "(o defina LICITA_EVALS_DIR, o pase --dir); ver evals/README.md."
    : undefined;
  if (note) io.err(note);

  const set = await loadGoldenSet(directory, {
    ...(deps.pdfReader ? { pdfReader: deps.pdfReader } : {}),
    pdfLimits: pdfLimits(env),
  });
  if (llm) io.err(`Se analizarán ${String(set.cases.length)} casos con el modelo ${llm.model}.`);
  const run = await runEvals(set, {
    pageTolerance: tolerance,
    ...(llm ? { llm } : {}),
    ...(deps.now ? { now: deps.now } : {}),
  });
  const report = renderReport(run, { directory, ...(note ? { note } : {}) });
  io.out(report);
  if (values.informe) await writeFile(fromCaller(values.informe, env), report, "utf8");
  if (values.json) {
    await writeFile(fromCaller(values.json, env), JSON.stringify({ directory, ...run }, null, 2), "utf8");
  }

  const failed = run.cases.filter((c) => c.status === "failed").length;
  if (set.cases.length === 0 && set.errors.length === 0) io.err(`No hay anotaciones en ${directory}.`);
  return set.errors.length > 0 || failed > 0 ? 1 : 0;
}
