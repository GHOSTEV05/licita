import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PliegoExtraction } from "@licita/domain";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FakeLlmClient } from "../src/ai/fake-llm-client.ts";
import type { PdfReader } from "../src/documents/pdf-reader.ts";
import { EXAMPLE_BASE_DIR, REPO_ROOT, resolveBaseDir, runEvalsCli } from "../src/evals/cli.ts";
import { annotationSchema, loadGoldenSet } from "../src/evals/golden-set.ts";
import type { LoadedSet } from "../src/evals/golden-set.ts";
import { compareExtraction, scores, sumMetrics } from "../src/evals/metrics.ts";
import { renderReport } from "../src/evals/report.ts";
import { runEvals } from "../src/evals/runner.ts";

const EXAMPLE_SET = join(EXAMPLE_BASE_DIR, "mini");
const fixedNow = () => new Date("2026-12-28T12:00:00Z");

let example: LoadedSet;
beforeAll(async () => {
  example = await loadGoldenSet(EXAMPLE_SET);
});

const caseById = (set: LoadedSet, id: string) => {
  const found = set.cases.find((c) => c.annotation.process.portfolioId === id);
  if (!found) throw new Error(`no está el caso ${id}`);
  return found;
};

describe("conjunto dorado: formato y carga (F5-T08)", () => {
  it("carga el ejemplo ficticio del repositorio con su texto y su predicción", () => {
    expect(example.errors).toEqual([]);
    expect(example.cases.map((c) => c.annotation.process.portfolioId)).toEqual([
      "CO1.BDOS.0000001",
      "CO1.BDOS.0000002",
    ]);
    const first = caseById(example, "CO1.BDOS.0000001");
    expect(first.documents.map((d) => [d.key, d.source, d.pages.length])).toEqual([
      ["pliego", "texto", 9],
      ["adenda-1", "texto", 1],
    ]);
    expect(first.prediction).toBeDefined();
    expect(caseById(example, "CO1.BDOS.0000002").prediction).toBeUndefined();
  });

  it("el ejemplo de formato de la guía de anotación es una anotación válida", async () => {
    const file = join(REPO_ROOT, "evals", "mini", "ejemplo-anotacion.json");
    const parsed = annotationSchema.safeParse(JSON.parse(await readFile(file, "utf8")));
    expect(parsed.success).toBe(true);
  });

  it("rechaza una cita a un documento que la anotación no declara", () => {
    const base = structuredClone(caseById(example, "CO1.BDOS.0000002").annotation);
    const citation = base.extraction.budget?.citations[0];
    if (citation) citation.document = "adenda-9";
    const parsed = annotationSchema.safeParse(base);
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toContain("adenda-9");
  });

  describe("con PDF en la carpeta privada", () => {
    let dir: string;
    beforeAll(async () => {
      dir = await mkdtemp(join(tmpdir(), "licita-evals-"));
      const annotation = structuredClone(caseById(example, "CO1.BDOS.0000002").annotation);
      await mkdir(join(dir, "anotaciones"));
      await mkdir(join(dir, "pdf", "CO1.BDOS.0000002"), { recursive: true });
      await writeFile(join(dir, "anotaciones", "CO1.BDOS.0000002.json"), JSON.stringify(annotation));
      await writeFile(join(dir, "anotaciones", "roto.json"), JSON.stringify({ formatVersion: 1 }));
      await writeFile(join(dir, "pdf", "CO1.BDOS.0000002", "INVITACION EJEMPLO.pdf"), "%PDF-1.7 falso");
    });
    afterAll(async () => {
      await rm(dir, { recursive: true, force: true });
    });

    it("lee el PDF con el lector del producto, avisa si el SHA-256 no coincide y reporta anotaciones inválidas", async () => {
      const pages = caseById(example, "CO1.BDOS.0000002").documents[0]?.pages ?? [];
      const reader: PdfReader = {
        read: () =>
          Promise.resolve({ ok: true, pageCount: pages.length, pages, sections: [], needsOcr: false }),
      };
      const set = await loadGoldenSet(dir, {
        pdfReader: reader,
        pdfLimits: { maxBytes: 1000, maxPages: 10 },
      });
      expect(set.cases).toHaveLength(1);
      expect(set.cases[0]?.documents[0]?.source).toBe("pdf");
      expect(set.cases[0]?.warnings[0]).toContain("SHA-256");
      expect(set.errors).toHaveLength(1);
      expect(set.errors[0]?.message).toContain("anotación inválida");
    });

    it("sin lector de PDF ni texto extraído, el caso queda como error de carga", async () => {
      const set = await loadGoldenSet(dir);
      expect(set.cases).toEqual([]);
      expect(set.errors.map((e) => e.message).join(" ")).toContain("lector de PDF");
    });
  });

  it("una carpeta sin anotaciones es un error de carga, no un éxito silencioso", async () => {
    const set = await loadGoldenSet(join(EXAMPLE_BASE_DIR, "no-existe"));
    expect(set.errors[0]?.message).toContain("anotaciones");
  });
});

describe("métricas por campo y de citas", () => {
  const gold = (): PliegoExtraction =>
    structuredClone(caseById(example, "CO1.BDOS.0000001").annotation.extraction);

  it("una salida idéntica a la anotación da 100 % y ninguna discrepancia", () => {
    const m = compareExtraction(gold(), gold(), []);
    expect(m.discrepancies).toEqual([]);
    expect(scores(m.requirements)).toEqual({ precision: 1, recall: 1, f1: 1 });
    expect(m.budget).toEqual({ hits: 1, total: 1 });
    expect(m.citationPage).toEqual({ hits: 14, total: 14 });
  });

  it("un análisis fallido cuenta todo como faltante", () => {
    const m = compareExtraction(gold(), null, []);
    expect(m.requirements).toEqual({ tp: 0, fp: 0, fn: 6 });
    expect(m.scoringFactors.fn).toBe(4);
    expect(m.budget).toEqual({ hits: 0, total: 1 });
  });

  it("un requisito acierta solo si coinciden indicador, comparador y umbral", () => {
    const predicted = gold();
    const rule = predicted.requirements[1]?.rule;
    if (rule) rule.comparator = ">";
    const m = compareExtraction(gold(), predicted, []);
    expect(m.requirements).toEqual({ tp: 5, fp: 1, fn: 1 });
    expect(m.requirementFields.comparador).toEqual({ hits: 3, total: 4 });
    expect(m.discrepancies[0]?.detail).toContain("comparador: esperado >=, obtenido >");
  });

  it("no empareja indicadores distintos y compara la experiencia campo por campo", () => {
    const predicted = gold();
    const liquidity = predicted.requirements[1]?.rule;
    if (liquidity) liquidity.indicator = "workingCapital";
    const experience = predicted.requirements[5]?.experience;
    if (experience) experience.unspscClasses = ["81111500"];
    const m = compareExtraction(gold(), predicted, []);
    expect(m.discrepancies.map((d) => d.kind).sort()).toEqual(["faltante", "sobrante", "valor"]);
    expect(m.requirementFields.clasesUnspsc).toEqual({ hits: 0, total: 1 });
  });

  it("las fechas se comparan como instantes y la página de la cita admite tolerancia", () => {
    const predicted = gold();
    const entry = predicted.schedule[0];
    if (entry) {
      entry.value = "2026-12-01T23:00:00Z"; // mismo instante que 18:00 −05:00
      const citation = entry.citations[0];
      if (citation) citation.page = 4;
    }
    expect(compareExtraction(gold(), predicted, []).scheduleValues).toEqual({ hits: 2, total: 2 });
    expect(compareExtraction(gold(), predicted, []).citationPage.hits).toBe(13);
    expect(compareExtraction(gold(), predicted, [], { pageTolerance: 1 }).citationPage.hits).toBe(14);
  });
});

describe("runner con el cliente falso (sin red ni costo)", () => {
  it("mide los errores deliberados de la predicción ficticia y el oráculo da 100 %", async () => {
    const run = await runEvals(example, { now: fixedNow });
    expect(run.provider).toBe("fake");
    expect(run.promptVersion).toMatch(/^extraccion-pliego@v1#/);
    const [first, second] = run.cases;
    expect(first).toMatchObject({ source: "predicciones", status: "completed", annotationIssues: [] });
    expect(second).toMatchObject({ source: "oraculo", status: "completed", annotationIssues: [] });
    expect(second?.metrics.discrepancies).toEqual([]);

    const m = first?.metrics;
    expect(m?.budget).toEqual({ hits: 1, total: 1 });
    expect(m?.scheduleValues).toEqual({ hits: 1, total: 2 });
    expect(m?.requirements).toEqual({ tp: 4, fp: 2, fn: 2 });
    expect(m?.requirementsByType["financiero"]).toEqual({ tp: 1, fp: 1, fn: 2 });
    expect(m?.scoringFactors).toEqual({ tp: 3, fp: 0, fn: 1 });
    expect(m?.citationPage).toEqual({ hits: 10, total: 12 });
    expect(m?.citationVerifiable).toEqual({ hits: 11, total: 13 });
    expect(m?.citationFoundElsewhere).toBe(1);
    expect(m?.elementStatus).toEqual({ verified: 10, citationOnly: 1, unverified: 2 });

    const total = sumMetrics(run.cases.map((c) => c.metrics));
    expect(total.requirements).toEqual({ tp: 5, fp: 2, fn: 2 });
  });

  it("una predicción que no cumple el esquema deja el caso como fallido", async () => {
    const broken: LoadedSet = {
      ...example,
      cases: [{ ...caseById(example, "CO1.BDOS.0000001"), prediction: {} }],
    };
    const run = await runEvals(broken);
    expect(run.cases[0]).toMatchObject({ status: "failed", failure: "invalid-output" });
    expect(run.cases[0]?.metrics.requirements.fn).toBe(6);
  });

  it("detecta una anotación cuya cita no está en la página indicada", async () => {
    const original = caseById(example, "CO1.BDOS.0000002");
    const annotation = structuredClone(original.annotation);
    const citation = annotation.extraction.budget?.citations[0];
    if (citation) citation.page = 3;
    const run = await runEvals({ ...example, cases: [{ ...original, annotation }] });
    expect(run.cases[0]?.annotationIssues[0]).toContain("está en la p. 2");
  });

  it("el informe es Markdown legible y no copia los fragmentos del pliego", async () => {
    const run = await runEvals(example, { now: fixedNow });
    const report = renderReport(run, { directory: EXAMPLE_SET });
    expect(report).toContain("# Informe de evals de extracción (F5-T08)");
    expect(report).toContain("## Por modalidad");
    expect(report).toContain("## Por origen de la anotación");
    expect(report).toContain("R-03 (financiero): umbral: esperado 0.6, obtenido 0.7");
    expect(report).not.toContain("ISO 27001 vigente");
  });
});

describe("línea de comandos", () => {
  const capture = () => {
    const out: string[] = [];
    const err: string[] = [];
    return { io: { out: (t: string) => out.push(t), err: (t: string) => err.push(t) }, out, err };
  };

  it("corre el ejemplo con el cliente falso y guarda el informe y el JSON", async () => {
    const dir = await mkdtemp(join(tmpdir(), "licita-evals-out-"));
    try {
      const { io, out } = capture();
      const code = await runEvalsCli(
        ["--dir", EXAMPLE_BASE_DIR, "--informe", "informe.md", "--json", "metricas.json"],
        { INIT_CWD: dir },
        io,
        { now: fixedNow },
      );
      expect(code).toBe(0);
      expect(out.join("\n")).toContain("Casos evaluados: 2");
      expect(await readFile(join(dir, "informe.md"), "utf8")).toContain("## Resumen");
      const json = JSON.parse(await readFile(join(dir, "metricas.json"), "utf8")) as { cases: unknown[] };
      expect(json.cases).toHaveLength(2);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("no llama a la API real sin --confirmar-costo", async () => {
    const { io, err } = capture();
    let created = false;
    const code = await runEvalsCli(["--proveedor", "anthropic"], {}, io, {
      createRealClient: () => {
        created = true;
        return new FakeLlmClient([]);
      },
    });
    expect(code).toBe(2);
    expect(created).toBe(false);
    expect(err.join(" ")).toContain("--confirmar-costo");
  });

  it("con --confirmar-costo y sin modelo ni clave en el entorno, falla antes de llamar a la red", async () => {
    const { io, err } = capture();
    const code = await runEvalsCli(["--proveedor", "anthropic", "--confirmar-costo"], {}, io);
    expect(code).toBe(2);
    expect(err.join(" ")).toContain("ANTHROPIC_API_KEY");
  });

  it("con el proveedor real usa el cliente que reciba (aquí, uno falso) para todos los casos", async () => {
    const { io, out } = capture();
    const llm = new FakeLlmClient(
      () => caseById(example, "CO1.BDOS.0000002").annotation.extraction,
      "modelo-x",
    );
    const code = await runEvalsCli(
      ["--dir", EXAMPLE_BASE_DIR, "--proveedor", "anthropic", "--confirmar-costo"],
      {},
      io,
      { createRealClient: () => llm },
    );
    expect(code).toBe(0);
    expect(llm.calls).toHaveLength(2);
    expect(out.join("\n")).toContain("modelo `modelo-x`");
  });

  it("valida las opciones y resuelve la carpeta desde LICITA_EVALS_DIR", async () => {
    expect(await runEvalsCli(["--desconocida"], {}, capture().io)).toBe(2);
    expect(await runEvalsCli(["--tolerancia-paginas", "x"], {}, capture().io)).toBe(2);
    expect(await runEvalsCli(["--proveedor", "otro"], {}, capture().io)).toBe(2);
    expect(await resolveBaseDir(undefined, { LICITA_EVALS_DIR: "/datos/evals" })).toEqual({
      base: "/datos/evals",
      fallback: false,
    });
  });
});
