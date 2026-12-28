/**
 * Reglas de la retención (F8-T07; LEG-18, SEC-112; tratamiento-datos §3.1): qué se borra de un proceso según su
 * fecha de cierre y qué análisis desactualizados vencen. Sin base de datos: `planProcess` es pura.
 */
import { describe, expect, it } from "vitest";
import { isPastRetention } from "../src/retention/retention-cutoff.ts";
import { planProcess, subtractMonths } from "../src/retention/retention-service.ts";
import type { ProcessSnapshot, RetentionCutoffs } from "../src/retention/retention-service.ts";

const A = "a".repeat(64);
const B = "b".repeat(64);
const C = "c".repeat(64);
const d = (iso: string) => new Date(iso);
// Hoy = 2027-06-01; tope de 12 meses (tope absoluto: 24 meses desde la última actividad) y 30 días.
const cutoffs: RetentionCutoffs = {
  pliegoBefore: d("2026-06-01"),
  activityBefore: d("2025-06-01"),
  staleBefore: d("2027-05-02"),
};

const file = (id: string, key: string, sha256: string, createdAt: string) => ({
  id,
  key,
  sha256,
  createdAt: d(createdAt),
});
const analysis = (id: string, status: string, pdfSha256s: string[], createdAt: string) => ({
  id,
  status,
  pdfSha256s,
  createdAt: d(createdAt),
});

describe("subtractMonths", () => {
  it("resta meses de calendario y ajusta el día al último del mes", () => {
    expect(subtractMonths(d("2027-06-01T10:00:00Z"), 12).toISOString()).toBe("2026-06-01T10:00:00.000Z");
    expect(subtractMonths(d("2027-03-31T00:00:00Z"), 1).toISOString()).toBe("2027-02-28T00:00:00.000Z");
    expect(subtractMonths(d("2028-03-31T00:00:00Z"), 1).toISOString()).toBe("2028-02-29T00:00:00.000Z");
    expect(subtractMonths(d("2027-01-15T00:00:00Z"), 13).toISOString()).toBe("2025-12-15T00:00:00.000Z");
  });
});

describe("planProcess (retención)", () => {
  const closedLongAgo: ProcessSnapshot = {
    closingAt: d("2026-05-31T23:59:59Z"),
    files: [file("f1", "pliego", A, "2026-04-01"), file("f2", "adenda-1", B, "2026-04-10")],
    analyses: [analysis("a1", "completado", [A, B], "2026-04-11")],
  };

  it("borra PDF y análisis de un proceso cerrado antes del tope (valor límite)", () => {
    expect(planProcess(closedLongAgo, cutoffs)).toEqual({
      kind: "expired",
      fileIds: ["f1", "f2"],
      analysisIds: ["a1"],
    });
    // Cerrado justo en el corte: todavía no vence.
    expect(planProcess({ ...closedLongAgo, closingAt: d("2026-06-01") }, cutoffs)).toEqual({ kind: "keep" });
  });

  it("salta un proceso vencido con un análisis en curso", () => {
    const active = { ...closedLongAgo, analyses: [analysis("a1", "en-proceso", [A, B], "2026-04-11")] };
    expect(planProcess(active, cutoffs)).toEqual({ kind: "skip-active" });
  });

  it("sin fecha de cierre cuenta desde la última carga o el último análisis (🟡)", () => {
    const noClosing = { ...closedLongAgo, closingAt: null };
    expect(planProcess(noClosing, cutoffs).kind).toBe("expired");
    const recentUpload = {
      ...noClosing,
      files: [...noClosing.files, file("f3", "adenda-2", C, "2026-07-01")],
    };
    // No vence el proceso; el análisis, que no incluye la adenda nueva, sí quedó desactualizado.
    expect(planProcess(recentUpload, cutoffs)).toEqual({ kind: "stale", analysisIds: ["a1"] });
  });

  it("borra los análisis desactualizados hace más de 30 días y conserva el vigente", () => {
    const snapshot: ProcessSnapshot = {
      closingAt: d("2027-01-15"),
      files: [file("f1", "pliego", B, "2027-04-01")],
      analyses: [
        analysis("viejo", "completado", [A], "2027-01-01"),
        analysis("fallido-viejo", "fallido", [A], "2027-01-02"),
        analysis("vigente", "completado", [B], "2027-04-02"),
      ],
    };
    expect(planProcess(snapshot, cutoffs)).toEqual({
      kind: "stale",
      analysisIds: ["viejo", "fallido-viejo"],
    });
  });

  it("cuenta los 30 días desde el cambio del pliego, no desde el análisis", () => {
    const snapshot: ProcessSnapshot = {
      closingAt: d("2027-01-15"),
      // El pliego se reemplazó hace 20 días: el análisis de enero lleva 20 días desactualizado.
      files: [file("f1", "pliego", B, "2027-05-12")],
      analyses: [analysis("viejo", "completado", [A], "2027-01-01")],
    };
    expect(planProcess(snapshot, cutoffs)).toEqual({ kind: "keep" });
  });

  it("compara las huellas en el orden del análisis (pliego primero)", () => {
    const snapshot: ProcessSnapshot = {
      closingAt: d("2027-01-15"),
      files: [file("f2", "adenda-1", B, "2027-01-02"), file("f1", "pliego", A, "2027-01-01")],
      analyses: [analysis("vigente", "completado", [A, B], "2027-01-03")],
    };
    expect(planProcess(snapshot, cutoffs)).toEqual({ kind: "keep" });
  });

  it("tope absoluto: un cierre en el futuro lejano no conserva más de 2 × plazo desde la última actividad (RET-03)", () => {
    const farFuture = (lastUpload: string): ProcessSnapshot => ({
      closingAt: d("2099-01-01"),
      files: [file("f1", "pliego", A, lastUpload)],
      analyses: [],
    });
    // Valor límite: 24 meses justos desde la última carga todavía se conserva; un instante antes, vence.
    expect(planProcess(farFuture("2025-06-01"), cutoffs)).toEqual({ kind: "keep" });
    expect(planProcess(farFuture("2025-05-31T23:59:59Z"), cutoffs)).toEqual({
      kind: "expired",
      fileIds: ["f1"],
      analysisIds: [],
    });
    // Un análisis posterior es actividad: aplaza el tope.
    const withAnalysis = {
      ...farFuture("2025-01-01"),
      analyses: [analysis("a1", "completado", [A], "2025-07-01")],
    };
    expect(planProcess(withAnalysis, cutoffs)).toEqual({ kind: "keep" });
  });

  it("tope absoluto: no borra antes del plazo tras un cierre válido (RET-03)", () => {
    // Cerró 12 meses después de la última carga (cierre «válido» en el límite): vence a los 12 meses del cierre.
    const valid = (closingAt: string): ProcessSnapshot => ({
      closingAt: d(closingAt),
      files: [file("f1", "pliego", A, "2025-06-01")],
      analyses: [],
    });
    expect(planProcess(valid("2026-06-01"), cutoffs)).toEqual({ kind: "keep" });
    expect(planProcess(valid("2026-05-31T23:59:59Z"), cutoffs).kind).toBe("expired");
  });

  it("isPastRetention: solo con fecha de cierre y estrictamente antes del corte (RET-02)", () => {
    const now = d("2027-06-01T12:00:00Z");
    expect(isPastRetention(d("2026-06-01T11:59:59Z"), now, 12)).toBe(true);
    expect(isPastRetention(d("2026-06-01T12:00:00Z"), now, 12)).toBe(false);
    expect(isPastRetention(null, now, 12)).toBe(false);
  });

  it("no hace nada en un proceso sin PDF ni análisis", () => {
    expect(planProcess({ closingAt: d("2020-01-01"), files: [], analyses: [] }, cutoffs)).toEqual({
      kind: "keep",
    });
  });
});
