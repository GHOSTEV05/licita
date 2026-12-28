import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Lee los tokens de color de globals.css (fuente única del sistema de diseño). */
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const tokens = Object.fromEntries(
  [...css.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1] ?? "", (m[2] ?? "").toLowerCase()]),
);

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((v) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

function token(name: string): string {
  const value = tokens[name];
  if (!value) throw new Error(`Token --${name} no encontrado en globals.css`);
  return value;
}

// Pares de texto que usa la interfaz: WCAG 1.4.3 exige 4,5:1.
const TEXT_PAIRS: [string, string][] = [
  ["tinta", "papel"],
  ["tinta", "superficie"],
  ["tinta-suave", "papel"],
  ["tinta-suave", "superficie"],
  ["sello", "papel"],
  ["sello", "superficie"],
  ["sello", "sello-suave"],
  ["superficie", "sello"],
  ["cumple", "cumple-suave"],
  ["falta", "falta-suave"],
  ["falta", "superficie"],
  ["sin-evidencia", "sin-evidencia-suave"],
  ["sin-evidencia", "superficie"],
  ["tinta-suave", "papel"],
];

// Componentes de interfaz y foco: WCAG 1.4.11 exige 3:1.
const UI_PAIRS: [string, string][] = [
  ["borde-control", "superficie"],
  ["borde-control", "papel"],
  ["sello", "papel"],
  ["falta", "superficie"],
];

describe("contraste de los tokens (WCAG 2.2 AA)", () => {
  it.each(TEXT_PAIRS)("texto %s sobre %s ≥ 4,5:1", (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(UI_PAIRS)("componente %s sobre %s ≥ 3:1", (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(3);
  });
});
