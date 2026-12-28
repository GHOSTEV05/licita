import { parseCrontab } from "graphile-worker";
import { describe, expect, it } from "vitest";
import { ANALYZE_TASK, INGEST_TASK, RECOVER_TASK } from "../src/analysis/analysis-queue.ts";
import { IngestionAlreadyRunningError } from "../src/infra/secop/incremental-ingestion.ts";
import { RECOVER_SCHEDULE, WorkerShutdownError, workerCrontab, workerTasks } from "../src/worker/tasks.ts";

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

function setup(
  ingest: () => Promise<typeof report>,
  options: { analyze?: (id: string) => Promise<void>; recover?: () => Promise<number> } = {},
) {
  const analyzed: string[] = [];
  const logs: Record<string, string | number>[] = [];
  const tasks = workerTasks({
    analyze: (id) => {
      analyzed.push(id);
      return options.analyze?.(id) ?? Promise.resolve();
    },
    ingest,
    ...(options.recover ? { recover: options.recover } : {}),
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

  it("si el trabajador se apaga, aborta el análisis en curso para que se reintente", async () => {
    const controller = new AbortController();
    const { tasks } = setup(() => Promise.resolve(report), { analyze: () => new Promise(() => undefined) });
    const running = tasks[ANALYZE_TASK]?.({ analysisId: ID }, { abortSignal: controller.signal } as never);
    controller.abort();
    await expect(running).rejects.toBeInstanceOf(WorkerShutdownError);
  });

  it("un análisis que termina antes del apagado no deja oyentes en la señal del grupo", async () => {
    const controller = new AbortController();
    const removed: string[] = [];
    const signal = controller.signal;
    const original = signal.removeEventListener.bind(signal);
    signal.removeEventListener = (...args: Parameters<AbortSignal["removeEventListener"]>) => {
      removed.push(args[0]);
      original(...args);
    };
    const { tasks, analyzed } = setup(() => Promise.resolve(report));
    await tasks[ANALYZE_TASK]?.({ analysisId: ID }, { abortSignal: signal } as never);
    expect(analyzed).toEqual([ID]);
    expect(removed).toEqual(["abort"]);
  });

  it("con la señal ya abortada no empieza a esperar el análisis", async () => {
    const controller = new AbortController();
    controller.abort();
    const { tasks } = setup(() => Promise.resolve(report));
    await expect(
      tasks[ANALYZE_TASK]?.({ analysisId: ID }, { abortSignal: controller.signal } as never),
    ).rejects.toBeInstanceOf(WorkerShutdownError);
  });

  it("la recuperación registra cuántos análisis marcó y no hace nada sin cola", async () => {
    const withQueue = setup(() => Promise.resolve(report), { recover: () => Promise.resolve(2) });
    await withQueue.tasks[RECOVER_TASK]?.(null, withQueue.helpers);
    expect(withQueue.logs).toEqual([{ msg: "análisis huérfanos marcados como interrumpidos", recovered: 2 }]);

    const quiet = setup(() => Promise.resolve(report), { recover: () => Promise.resolve(0) });
    await quiet.tasks[RECOVER_TASK]?.(null, quiet.helpers);
    expect(quiet.logs).toEqual([]);

    const noQueue = setup(() => Promise.resolve(report));
    await expect(noQueue.tasks[RECOVER_TASK]?.(null, noQueue.helpers)).resolves.toBeUndefined();
  });

  it("arma el crontab con la recuperación y la ingesta, o sin ellas", () => {
    expect(workerCrontab({ ingestionSchedule: "0 */6 * * *", recover: true })).toBe(
      `${RECOVER_SCHEDULE} ${RECOVER_TASK} ?max=1\n0 */6 * * * ${INGEST_TASK} ?max=2`,
    );
    expect(workerCrontab({ ingestionSchedule: "0 */6 * * *", recover: false })).toBe(
      `0 */6 * * * ${INGEST_TASK} ?max=2`,
    );
    expect(workerCrontab({ ingestionSchedule: null, recover: false })).toBe("");
  });

  it("graphile-worker acepta el crontab que arma (tareas y reintentos)", () => {
    const items = parseCrontab(workerCrontab({ ingestionSchedule: "0 */6 * * *", recover: true }));
    expect(items.map((item) => [item.task, item.options.maxAttempts])).toEqual([
      [RECOVER_TASK, 1],
      [INGEST_TASK, 2],
    ]);
  });
});
