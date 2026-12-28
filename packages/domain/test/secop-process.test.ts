import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  documentKind,
  isAnalyzableModality,
  normalizeSecopDocument,
  normalizeSecopProcess,
  parseSecopDate,
} from "../src/index.ts";
import type { SodaRecord } from "../src/index.ts";

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`../../../fixtures/secop/${name}`, import.meta.url), "utf8"),
  ) as SodaRecord[];

describe("normalizeSecopProcess (F4-T04)", () => {
  it("normaliza todos los procesos reales del fixture de TI", () => {
    const rows = fixture("procesos-ti-abiertos.json");
    const processes = rows.map(normalizeSecopProcess);
    expect(processes.every((p) => p !== null)).toBe(true);
    for (const p of processes) {
      expect(p?.portfolioId).toMatch(/^CO1\.BDOS\.\d+$/);
      expect(p?.unspscMain).toMatch(/^\d{8}$/);
      expect(p?.isItSector).toBe(true);
    }
  });

  it("convierte fechas a hora de Colombia, dinero a número y vacíos a null", () => {
    const p = normalizeSecopProcess({
      id_del_portafolio: "CO1.BDOS.11136224",
      id_del_proceso: "CO1.REQ.11201179",
      entidad: " DEPARTAMENTO   DE SANTANDER ",
      nit_entidad: "890.201.235",
      nombre_del_procedimiento: "Seguridad de la información",
      modalidad_de_contratacion: "Licitación pública",
      codigo_principal_de_categoria: "V1.81111800",
      categorias_adicionales: "No definido",
      precio_base: "6867359166",
      fecha_de_recepcion_de: "2026-12-10T10:00:00.000",
      referencia_del_proceso: "No Aplica",
      urlproceso: {
        url: "https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.1",
      },
    });
    expect(p).toMatchObject({
      entityName: "DEPARTAMENTO DE SANTANDER",
      entityNit: "890201235",
      reference: null,
      basePriceCop: 6_867_359_166,
      unspscAdditional: [],
      isAnalyzable: true,
      isSpecialRegime: false,
      isItSector: true,
    });
    expect(p?.closingAt?.toISOString()).toBe("2026-12-10T15:00:00.000Z");
  });

  it("marca el régimen especial sin excluirlo y descarta filas incompletas o enlaces ajenos a SECOP", () => {
    const base = {
      id_del_portafolio: "CO1.BDOS.1",
      id_del_proceso: "CO1.REQ.1",
      entidad: "Entidad",
      nombre_del_procedimiento: "Proceso",
      modalidad_de_contratacion: "Contratación régimen especial (con ofertas)",
      codigo_principal_de_categoria: "V1.81101500",
      urlproceso: { url: "https://evil.example/" },
    };
    expect(normalizeSecopProcess(base)).toMatchObject({
      isSpecialRegime: true,
      isAnalyzable: false,
      isItSector: false,
      secopUrl: null,
    });
    expect(normalizeSecopProcess({ ...base, id_del_portafolio: "CO1.BDOS.x" })).toBeNull();
    expect(normalizeSecopProcess({ ...base, entidad: "No Definido" })).toBeNull();
  });

  it.each([
    ["Licitación pública", true],
    ["Licitación pública Obra Publica", true],
    ["Selección Abreviada de Menor Cuantía", true],
    ["Seleccion Abreviada Menor Cuantia Sin Manifestacion Interes", true],
    ["Concurso de méritos abierto", true],
    ["Mínima cuantía", true],
    ["Selección abreviada subasta inversa", false],
    ["Licitación Pública Acuerdo Marco de Precios", false],
    ["Contratación directa", false],
  ])("modalidad «%s» analizable: %s (ADR-0012)", (modality, expected) => {
    expect(isAnalyzableModality(modality)).toBe(expected);
  });

  it("rechaza fechas con formato inesperado", () => {
    expect(parseSecopDate("10/12/2026")).toBeNull();
    expect(parseSecopDate(undefined)).toBeNull();
  });
});

describe("documentos", () => {
  it("normaliza los documentos reales del fixture y reconoce el pliego definitivo", () => {
    const docs = fixture("documentos-de-un-proceso.json").map(normalizeSecopDocument);
    expect(docs.every((d) => d !== null)).toBe(true);
    const kinds = docs.map((d) => d?.kind);
    expect(kinds).toContain("pliego_definitivo");
    expect(kinds).toContain("proyecto_pliego");
    expect(docs[0]?.downloadUrl).toMatch(/^https:\/\/community\.secop\.gov\.co\//);
  });

  it.each([
    ["Adenda_SAMC-242_proyecto.pdf", "adenda"],
    ["PROYECTO DE PLIEGOS SOC 2026.pdf", "proyecto_pliego"],
    ["PLIEGOS DEFINITIVOS SOC 2026.pdf", "pliego_definitivo"],
    ["03_Invitacion_Publica_final.pdf", "pliego_definitivo"],
    ["ESTUDIO PREVIO vf.pdf", "estudio_previo"],
    ["AVISO LICITACION.pdf", "aviso"],
    ["CDP Y VIGENCIAS FUTURAS.pdf", "otro"],
  ] as const)("«%s» → %s", (name, kind) => {
    expect(documentKind(name)).toBe(kind);
  });
});
