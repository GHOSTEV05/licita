import { describe, expect, it } from "vitest";
import { ANALYZE_TASK, INGEST_TASK } from "../src/analysis/analysis-queue.ts";
import { IngestionAlreadyRunningError } from "../src/infra/secop/incremental-ingestion.ts";
import { ingestionCrontab, workerTasks } from "../src/worker/tasks.ts";

const ID = "8b2f6c1e-3d4a-4f5b-9c6d-7e8f9a0b1c2d";
const report = {
  runId: ID,
  since: new Date("2026-12-01"),
  received: 3,
  saved: 2,
  discarded: 1,
  failed: 0,
  followedSynced: 1,
  followedFailed: 0,
  newDocuments: 1,
};

function setup(ingest: () => Promise<typeof report>) {
  const analyzed: string[] = [];
  const logs: Record<string, string | number>[] = [];
  const tasks = workerTasks({
    analyze: (id) => {
      analyzed.push(id);
      return Promise.resolve();
    },
    ingest,
    log: (fields) => logs.push(fields),
  });
  // Las tareas no usan los ayudantes de graphile-worker.
  const helpers = {} as never;
  return { tasks, analyzed, logs, helpers };
}

describe("tareas del trabajador (ADR-0032)", () => {
  it("analiza el id de la carga útil y descarta una carga inválida", async () => {
    const { tasks, analyzed, logs, helpers } = setup(() => Promise.resolve(report));
    await tasks[ANALYZE_TASK]?.({ analysisId: ID }, helpers);
    await tasks[ANALYZE_TASK]?.({ analysisId: "no-es-uuid" }, helpers);
    await tasks[ANALYZE_TASK]?.(null, helpers);
    expect(analyzed).toEqual([ID]);
    expect(logs.filter((l) => l["msg"] === "trabajo de análisis inválido")).toHaveLength(2);
  });

  it("registra el resumen de la ingesta sin datos de los procesos", async () => {
    const { tasks, logs, helpers } = setup(() => Promise.resolve(report));
    await tasks[INGEST_TASK]?.(null, helpers);
    expect(logs).toEqual([
      { msg: "ingesta completada", saved: 2, failed: 0, followedSynced: 1, newDocuments: 1 },
    ]);
  });

  it("una ingesta ya en curso no es un fallo; otro error sí se propaga para reintentar", async () => {
    const busy = setup(() => Promise.reject(new IngestionAlreadyRunningError()));
    await expect(busy.tasks[INGEST_TASK]?.(null, busy.helpers)).resolves.toBeUndefined();
    const down = setup(() => Promise.reject(new Error("SODA caído")));
    await expect(down.tasks[INGEST_TASK]?.(null, down.helpers)).rejects.toThrow("SODA caído");
  });

  it("arma la línea de crontab o la desactiva", () => {
    expect(ingestionCrontab("0 */6 * * *")).toBe(`0 */6 * * * ${INGEST_TASK} ?max=2`);
    expect(ingestionCrontab(null)).toBe("");
  });
});
