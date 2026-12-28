import { describe, expect, it } from "vitest";
import { bogotaDayStart } from "../src/analysis/analysis-service.ts";

describe("día de calendario de los límites de análisis (RNF-008)", () => {
  it.each([
    // [ahora (UTC), inicio del día en Colombia (UTC)]
    ["2026-12-28T05:30:00.000Z", "2026-12-28T05:00:00.000Z"], // 00:30 del 28/12 en Colombia
    ["2026-12-28T04:59:59.999Z", "2026-12-27T05:00:00.000Z"], // 23:59 del 27/12 en Colombia
    ["2026-12-28T05:00:00.000Z", "2026-12-28T05:00:00.000Z"], // medianoche exacta
    ["2027-01-01T03:00:00.000Z", "2026-12-31T05:00:00.000Z"], // 22:00 del 31/12: aún es 2026
    ["2028-03-01T12:00:00.000Z", "2028-03-01T05:00:00.000Z"], // después de un 29 de febrero
  ])("ahora %s → el día empieza %s", (now, start) => {
    expect(bogotaDayStart(new Date(now)).toISOString()).toBe(start);
  });
});
