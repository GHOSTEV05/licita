import { parseCrontab } from "graphile-worker";
import { describe, expect, it } from "vitest";
import { ANALYZE_TASK, INGEST_TASK, RECOVER_TASK, RETENTION_TASK } from "../src/analysis/analysis-queue.ts";
import { IngestionAlreadyRunningError } from "../src/infra/secop/incremental-ingestion.ts";
import { RECOVER_SCHEDULE, WorkerShutdownError, workerCrontab, workerTasks } from "../src/worker/tasks.ts";
import type { IngestionErrorHandlers } from "../src/worker/tasks.ts";
import type { RetentionReport } from "../src/retention/retention-service.ts";

const ID = "8b2f6c1e-3d4a-4f5b-9c6d-7e8f9a0b1c2d";
const report = {
  runId: ID,
  since: new Date("2026-12-01"),
  received: 3,
  saved: 2,
  inserted: 1,
  updated: 1,
  discarded: 1,
  failed: 0,
  followedSynced: 1,
  followedFailed: 0,
  newDocuments: 1,
};

function setup(
  ingest: (handlers: IngestionErrorHandlers) => Promise<typeof report>,
  options: {
    analyze?: (id: string, signal?: AbortSignal) => Promise<void>;
    recover?: () => Promise<number>;
    retention?: () => Promise<RetentionReport>;
  } = {},
) {
  const analyzed: string[] = [];
  const logs: Record<string, string | number>[] = [];
  const tasks = workerTasks({
    analyze: (id, signal) => {
      analyzed.push(id);
      return options.analyze?.(id, signal) ?? Promise.resolve();
    },
    ingest,
    ...(options.recover ? { recover: options.recover } : {}),
    ...(options.retention ? { retention: options.retention } : {}),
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
      {
        msg: "ingesta completada",
        received: 3,
        inserted: 1,
        updated: 1,
        discarded: 1,
        failed: 0,
        followedSynced: 1,
        followedFailed: 0,
        newDocuments: 1,
      },
    ]);
  });

  it("registra los errores por fila y de los procesos seguidos solo con campos seguros (SEC-119)", async () => {
    // Un error de la base de datos lleva la fila en el mensaje y en los parámetros: no debe llegar al registro.
    const dbError = Object.assign(new Error("insert into processes values ('dato privado')"), {
      code: "22P05",
      parameters: ["dato privado"],
    });
    const { tasks, logs, helpers } = setup((handlers) => {
      handlers.onRowError("CO1.BDOS.1", dbError);
      handlers.onFollowError("CO1.BDOS.2", new TypeError("fetch failed", { cause: { code: "ECONNRESET" } }));
      return Promise.resolve({ ...report, failed: 1, followedFailed: 1 });
    });
    await tasks[INGEST_TASK]?.(null, helpers);
    expect(logs.slice(0, 2)).toEqual([
      {
        level: "error",
        msg: "proceso no guardado",
        portfolioId: "CO1.BDOS.1",
        errorName: "Error",
        errorCode: "22P05",
      },
      {
        level: "error",
        msg: "documentos del proceso seguido no consultados",
        portfolioId: "CO1.BDOS.2",
        errorName: "TypeError",
        causeCode: "ECONNRESET",
      },
    ]);
    expect(logs[2]).toMatchObject({ msg: "ingesta completada", failed: 1, followedFailed: 1 });
    expect(JSON.stringify(logs)).not.toContain("dato privado");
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

  it("pasa la señal del trabajador al análisis para que llegue al cliente del LLM (SEC-118)", async () => {
    const controller = new AbortController();
    let received: AbortSignal | undefined;
    const { tasks } = setup(() => Promise.resolve(report), {
      analyze: (_id, signal) => {
        received = signal;
        return Promise.resolve();
      },
    });
    await tasks[ANALYZE_TASK]?.({ analysisId: ID }, { abortSignal: controller.signal } as never);
    expect(received).toBe(controller.signal);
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

  it("la retención registra solo conteos y no hace nada sin servicio (F8-T07, SEC-110)", async () => {
    const retentionReport: RetentionReport = {
      dryRun: false,
      expiredProcesses: 1,
      skippedActiveProcesses: 0,
      pliegoFiles: 2,
      expiredAnalyses: 1,
      staleAnalyses: 3,
      storedPdfsRemoved: 2,
      storedPdfsAbsent: 1,
      orphanPdfsRemoved: 1,
      storedPdfErrors: 0,
    };
    const withService = setup(() => Promise.resolve(report), {
      retention: () => Promise.resolve(retentionReport),
    });
    await withService.tasks[RETENTION_TASK]?.(null, withService.helpers);
    expect(withService.logs).toEqual([
      {
        msg: "retención aplicada",
        expiredProcesses: 1,
        skippedActiveProcesses: 0,
        pliegoFiles: 2,
        expiredAnalyses: 1,
        staleAnalyses: 3,
        storedPdfsRemoved: 2,
        storedPdfsAbsent: 1,
        orphanPdfsRemoved: 1,
        storedPdfErrors: 0,
      },
    ]);

    const without = setup(() => Promise.resolve(report));
    await expect(without.tasks[RETENTION_TASK]?.(null, without.helpers)).resolves.toBeUndefined();
    expect(without.logs).toEqual([]);
  });

  it("agrega la retención diaria al crontab y graphile-worker la acepta", () => {
    const crontab = workerCrontab({
      ingestionSchedule: null,
      recover: false,
      retentionSchedule: "0 8 * * *",
    });
    expect(crontab).toBe(`0 8 * * * ${RETENTION_TASK} ?max=2`);
    expect(parseCrontab(crontab).map((item) => [item.task, item.options.maxAttempts])).toEqual([
      [RETENTION_TASK, 2],
    ]);
    expect(workerCrontab({ ingestionSchedule: null, recover: false, retentionSchedule: null })).toBe("");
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
