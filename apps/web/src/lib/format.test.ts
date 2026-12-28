import { describe, expect, it } from "vitest";
import { daysUntil, formatCop, formatDateTime } from "./format";

describe("formatos de Colombia", () => {
  it("formatea pesos sin decimales y con separador de miles", () => {
    const text = formatCop(6_867_359_166).replace(/\s/g, " ");
    expect(text).toMatch(/^\$ ?6\.867\.359\.166$/);
  });

  it("muestra la hora de Colombia aunque el servidor esté en otra zona", () => {
    expect(formatDateTime(new Date("2026-12-22T20:00:00Z"))).toContain("3:00");
  });

  it("no deja que «p. m.» se parta al final de una línea", () => {
    const text = formatDateTime(new Date("2026-12-22T20:00:00Z"));
    expect(text).toMatch(/3:00\u00a0p\.\u00a0m\./);
  });

  it("cuenta los días completos hasta el cierre", () => {
    const now = new Date("2026-12-14T12:00:00-05:00");
    expect(daysUntil(new Date("2026-12-17T12:00:00-05:00"), now)).toBe(3);
    expect(daysUntil(new Date("2026-12-13T12:00:00-05:00"), now)).toBe(-1);
  });
});
