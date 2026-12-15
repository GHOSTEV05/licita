import { describe, expect, it } from "vitest";
import { detectSections, needsOcr, sectionAt } from "../src/index.ts";
import type { PliegoPage } from "../src/index.ts";

const page = (number: number, text: string): PliegoPage => ({ number, text });
const words = (n: number) => "texto ".repeat(n);

describe("needsOcr (RF-020)", () => {
  it("no pide OCR si la mayoría de páginas tiene texto", () => {
    expect(needsOcr([page(1, words(20)), page(2, ""), page(3, words(20))])).toBe(false);
  });

  it("pide OCR si más de la mitad de las páginas tiene menos de 50 caracteres", () => {
    expect(needsOcr([page(1, "Escaneado"), page(2, "  "), page(3, words(20))])).toBe(true);
  });

  it("pide OCR para un PDF sin páginas", () => {
    expect(needsOcr([])).toBe(true);
  });

  it("la mitad exacta no basta para pedir OCR", () => {
    expect(needsOcr([page(1, ""), page(2, words(20))])).toBe(false);
  });
});

describe("detectSections", () => {
  const pages = [
    page(
      2,
      ["TABLA DE CONTENIDO", "4.2 CAPACIDAD FINANCIERA .................... 31", "4.3 EXPERIENCIA 34"].join(
        "\n",
      ),
    ),
    page(
      31,
      [
        "CAPÍTULO IV - REQUISITOS HABILITANTES",
        "4.2 CAPACIDAD FINANCIERA",
        "El proponente deberá acreditar los siguientes indicadores:",
        "1. El índice de liquidez será mayor o igual a 1,5.",
        "4.2.1 Índice de liquidez",
      ].join("\n"),
    ),
    page(34, "4.3   EXPERIENCIA DEL PROPONENTE\nSe verificará en el RUP."),
  ];

  it("encuentra capítulos y encabezados numerados con su página", () => {
    expect(detectSections(pages)).toEqual([
      { number: "IV", title: "REQUISITOS HABILITANTES", page: 31 },
      { number: "4.2", title: "CAPACIDAD FINANCIERA", page: 31 },
      { number: "4.2.1", title: "Índice de liquidez", page: 31 },
      { number: "4.3", title: "EXPERIENCIA DEL PROPONENTE", page: 34 },
    ]);
  });

  it("omite el índice y los ítems de lista que son frases", () => {
    const titles = detectSections(pages).map((s) => s.title);
    expect(titles).not.toContain("El índice de liquidez será mayor o igual a 1,5.");
    expect(detectSections(pages.slice(0, 1))).toEqual([]);
  });

  it("ubica la sección vigente de una página", () => {
    const sections = detectSections(pages);
    expect(sectionAt(sections, 33)?.number).toBe("4.2.1");
    expect(sectionAt(sections, 34)?.number).toBe("4.3");
    expect(sectionAt(sections, 1)).toBeUndefined();
  });
});
