import { describe, expect, it } from "vitest";
import { normalizeForCitation, verifyCitation } from "../src/index.ts";
import type { PliegoPage } from "../src/index.ts";

const pliego: PliegoPage[] = [
  {
    number: 30,
    text: "4.2 CAPACIDAD FINANCIERA\nLos proponentes deberán acreditar los siguientes indicadores",
  },
  {
    number: 31,
    text: "Índice de liquidez: mayor o igual a 1,5\nÍndice de endeudamiento: menor o igual a 0,6\nLa capacidad finan-\nciera se verificará en el RUP vigente y en firme",
  },
  {
    number: 32,
    text: "con corte a 31 de diciembre de 2025.\n4.3 EXPERIENCIA\nEl proponente acreditará “máximo tres (3) contratos”.",
  },
];
const documents = new Map([["pliego", pliego]]);

describe("verifyCitation (RF-027)", () => {
  it("verifica un fragmento literal en la página citada, sin importar espacios ni mayúsculas", () => {
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 31,
        quote: "índice de LIQUIDEZ:   mayor o igual a 1,5",
      }),
    ).toEqual({
      verified: true,
    });
  });

  it("une palabras cortadas con guion al final de la línea", () => {
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 31,
        quote: "La capacidad financiera se verificará en el RUP",
      }),
    ).toEqual({ verified: true });
  });

  it("acepta un fragmento que continúa en la página siguiente", () => {
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 31,
        quote: "vigente y en firme con corte a 31 de diciembre de 2025",
      }),
    ).toEqual({ verified: true });
  });

  it("acepta elipsis si cada parte aparece en orden", () => {
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 31,
        quote: "Índice de liquidez … menor o igual a 0,6",
      }),
    ).toEqual({ verified: true });
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 31,
        quote: "menor o igual a 0,6 … Índice de liquidez",
      }),
    ).toMatchObject({ verified: false });
  });

  it("unifica comillas tipográficas", () => {
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 32,
        quote: 'El proponente acreditará "máximo tres (3) contratos"',
      }),
    ).toEqual({ verified: true });
  });

  it("no verifica una cita con la página equivocada e indica dónde está", () => {
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 30,
        quote: "Índice de endeudamiento: menor o igual a 0,6",
      }),
    ).toEqual({ verified: false, reason: "quote-not-found", foundOnPage: 31 });
  });

  it("no verifica un fragmento inventado, demasiado corto, de otra página o de otro documento", () => {
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 31,
        quote: "Índice de liquidez: mayor o igual a 1,2",
      }),
    ).toEqual({
      verified: false,
      reason: "quote-not-found",
    });
    expect(
      verifyCitation(documents, { document: "pliego", page: 31, quote: "liquidez … 1,5" }),
    ).toMatchObject({
      reason: "quote-too-short",
    });
    expect(
      verifyCitation(documents, {
        document: "pliego",
        page: 99,
        quote: "Índice de liquidez: mayor o igual a 1,5",
      }),
    ).toMatchObject({
      reason: "page-out-of-range",
    });
    expect(
      verifyCitation(documents, {
        document: "adenda-1",
        page: 31,
        quote: "Índice de liquidez: mayor o igual a 1,5",
      }),
    ).toMatchObject({
      reason: "unknown-document",
    });
  });

  it("conserva las tildes: «más» y «mas» no son lo mismo", () => {
    expect(normalizeForCitation("MÁS de “tres”  contratosﬁnales")).toBe('más de "tres" contratosfinales');
  });
});
