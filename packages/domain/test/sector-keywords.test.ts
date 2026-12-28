import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isPossiblyOutOfSector, mentionsItKeyword, normalizeSecopProcess } from "../src/index.ts";
import type { SodaRecord } from "../src/index.ts";

const rows = JSON.parse(
  readFileSync(new URL("../../../fixtures/secop/procesos-ti-abiertos.json", import.meta.url), "utf8"),
) as SodaRecord[];

describe("marca «posiblemente fuera del sector» (RF-006)", () => {
  it("marca en el fixture real el lavado de llantas y la suscripción jurídica, aunque tienen código de TI", () => {
    const processes = rows.map(normalizeSecopProcess).filter((p) => p !== null);
    const marked = processes.filter((p) => p.possiblyOutOfSector).map((p) => p.unspscMain);
    expect(marked.sort()).toEqual(["43222606", "81112003"]);
    // Se marca, no se descarta: siguen siendo del sector por UNSPSC.
    expect(processes.every((p) => p.isItSector)).toBe(true);
  });

  it.each([
    ["Servicio de gestión de seguridad de la información (SOC)", false],
    ["Conexión a internet satelital", false],
    ["Mantenimiento y soporte de infraestructura tecnológica", false],
    ["Diseño, construcción y puesta en producción de SOFTWARE", false],
    ["Licenciamiento de antivirus", false],
    ["Suministro de equipos para la red de la entidad", false],
    ["Lavado de llantas", true],
    ["Reducción de redondeos en créditos", true],
    ["Aseo y cafetería", true],
  ])("«%s» → marcado: %s", (title, marked) => {
    expect(isPossiblyOutOfSector(title, null)).toBe(marked);
  });

  it("revisa también la descripción y no distingue tildes ni mayúsculas", () => {
    expect(isPossiblyOutOfSector("Contrato 12-2026", "Adquisición de COMPUTADORES portátiles")).toBe(false);
    expect(mentionsItKeyword("TECNOLOGÍA")).toBe(true);
    expect(mentionsItKeyword("titulación")).toBe(false);
  });
});
