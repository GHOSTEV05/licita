import { describe, expect, it } from "vitest";
import {
  PreparedDocuments,
  normalizeForCitation,
  prepareDocuments,
  quoteMentionsNumber,
  verifyCitation,
} from "../src/index.ts";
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

  it("no verifica una cita con la página equivocada; con `locateElsewhere` indica dónde está", () => {
    const wrongPage = {
      document: "pliego",
      page: 30,
      quote: "Índice de endeudamiento: menor o igual a 0,6",
    };
    // Por defecto (producción) no recorre las demás páginas (SEC-102).
    expect(verifyCitation(documents, wrongPage)).toEqual({ verified: false, reason: "quote-not-found" });
    expect(verifyCitation(documents, wrongPage, { locateElsewhere: true })).toEqual({
      verified: false,
      reason: "quote-not-found",
      foundOnPage: 31,
    });
  });

  it("con documentos preparados normaliza cada página una vez y memoriza cada cita (SEC-102)", () => {
    let reads = 0;
    const counted: PliegoPage[] = pliego.map((page) => ({
      number: page.number,
      get text() {
        reads++;
        return page.text;
      },
    }));
    const prepared = new PreparedDocuments(new Map([["pliego", counted]]));
    const citation = { document: "pliego", page: 31, quote: "Índice de liquidez: mayor o igual a 1,5" };
    for (let i = 0; i < 20; i++) expect(verifyCitation(prepared, citation)).toEqual({ verified: true });
    expect(
      verifyCitation(prepared, { ...citation, quote: "Índice de endeudamiento: menor o igual a 0,6" }),
    ).toEqual({ verified: true });
    // Página 31 y su siguiente (32): una lectura de cada una, aunque se verificaron 21 citas.
    expect(reads).toBe(2);
    expect(prepareDocuments(prepared)).toBe(prepared);
    expect(prepared.check(citation)).toBe(prepared.check(citation));
  });

  it("verifica ~500 citas falsas contra 300 páginas de ~5.000 caracteres en poco tiempo (SEC-102)", () => {
    const sentence =
      "El proponente deberá acreditar la experiencia en contratos ejecutados con entidades estatales. ";
    const big: PliegoPage[] = Array.from({ length: 300 }, (_, i) => ({
      number: i + 1,
      text: `Página ${String(i + 1)}. ${sentence.repeat(52)}`,
    }));
    const prepared = new PreparedDocuments(new Map([["pliego", big]]));
    const citations = Array.from({ length: 500 }, (_, i) => ({
      document: "pliego",
      page: (i % 300) + 1,
      // La primera parte aparece decenas de veces por página; la última no existe: el peor caso razonable.
      quote: `El proponente deberá acreditar … experiencia en contratos ejecutados … cláusula inexistente ${String(i)}`,
    }));
    const started = performance.now();
    for (const citation of citations) {
      expect(verifyCitation(prepared, citation).verified).toBe(false);
    }
    const elapsed = performance.now() - started;
    // En una máquina de desarrollo tarda decenas de milisegundos; el umbral es holgado para no ser frágil.
    expect(elapsed).toBeLessThan(2000);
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

  describe("no se deja burlar por un modelo manipulado (OWASP LLM09)", () => {
    const tricky = new Map([
      [
        "pliego",
        [
          {
            number: 1,
            text:
              "Índice de liquidez: mayor o igual a 1,55\nEl índice de cobertura de intereses será de 2,15 o más\n" +
              "x".repeat(700) +
              "\nmenor o igual a 0,9 para el endeudamiento",
          },
        ],
      ],
    ]);

    it("no acepta un número que es parte de otro («1,5» dentro de «1,55»)", () => {
      expect(
        verifyCitation(tricky, {
          document: "pliego",
          page: 1,
          quote: "Índice de liquidez: mayor o igual a 1,5",
        }),
      ).toMatchObject({ verified: false, reason: "quote-not-found" });
    });

    it("no acepta partes cortas cosidas con elipsis", () => {
      expect(
        verifyCitation(tricky, {
          document: "pliego",
          page: 1,
          quote: "Índice de liquidez: mayor … 2 … ,15 o más",
        }),
      ).toMatchObject({ verified: false });
      expect(
        verifyCitation(tricky, { document: "pliego", page: 1, quote: "Índice de liquidez … a … 1 … ,55" }),
      ).toMatchObject({
        verified: false,
        reason: "quote-too-fragmented",
      });
    });

    it("no acepta partes demasiado separadas en el texto", () => {
      expect(
        verifyCitation(tricky, {
          document: "pliego",
          page: 1,
          quote: "Índice de liquidez: mayor o igual … menor o igual a 0,9 para el endeudamiento",
        }),
      ).toMatchObject({ verified: false, reason: "quote-not-found" });
    });
  });

  it("detecta si el valor extraído está en el fragmento citado", () => {
    expect(quoteMentionsNumber("Índice de liquidez: mayor o igual a 1,5", 1.5)).toBe(true);
    expect(quoteMentionsNumber("Índice de liquidez: mayor o igual a 1,55", 1.5)).toBe(false);
    expect(quoteMentionsNumber("endeudamiento menor o igual al 60 %", 0.6, { allowPercent: true })).toBe(
      true,
    );
    expect(
      quoteMentionsNumber("endeudamiento menor o igual al 60 por ciento", 0.6, { allowPercent: true }),
    ).toBe(true);
    // Sin «%» o sin permiso, 60 no equivale a 0,6 (pesos, puntos y contratos van exactos).
    expect(quoteMentionsNumber("endeudamiento menor o igual al 60 %", 0.6)).toBe(false);
    expect(quoteMentionsNumber("hasta 60 puntos para el factor técnico", 0.6, { allowPercent: true })).toBe(
      false,
    );
    expect(quoteMentionsNumber("El presupuesto es de $ 480'000.000", 480_000_000)).toBe(true);
    expect(quoteMentionsNumber("El presupuesto es de $ 480 000 000 incluido IVA", 480_000_000)).toBe(true);
    // Sin «$», los grupos separados por espacio son ambiguos: «lote 1 200 equipos» no es 1200.
    expect(quoteMentionsNumber("El presupuesto es de 480 000 000 pesos", 480_000_000)).toBe(true);
    expect(quoteMentionsNumber("se entregarán 480 000 000 unidades", 480_000_000)).toBe(false);
    expect(quoteMentionsNumber("se entregarán 480 000 000 unidades", 480)).toBe(false);
    expect(quoteMentionsNumber("lote 1 200 equipos portátiles", 1200)).toBe(false);
    expect(quoteMentionsNumber("vigencia 2025 120 SMMLV", 2_025_120)).toBe(false);
    expect(quoteMentionsNumber("El presupuesto oficial es de $480.000.000 M/CTE", 480_000_000)).toBe(true);
    expect(quoteMentionsNumber("hasta diez (10) puntos por industria nacional", 10)).toBe(true);
    expect(quoteMentionsNumber("hasta diez (10) puntos por industria nacional", 20)).toBe(false);
  });

  it("conserva las tildes: «más» y «mas» no son lo mismo", () => {
    expect(normalizeForCitation("MÁS de “tres”  contratosﬁnales")).toBe('más de "tres" contratosfinales');
  });
});
