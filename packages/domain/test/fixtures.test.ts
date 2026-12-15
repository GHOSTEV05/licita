import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isItSector, parseUnspscCode } from "../src/index.ts";

interface SecopProcessRow {
  readonly id_del_portafolio: string;
  readonly codigo_principal_de_categoria: string;
}

const rows = JSON.parse(
  readFileSync(new URL("../../../fixtures/secop/procesos-ti-abiertos.json", import.meta.url), "utf8"),
) as SecopProcessRow[];

describe("fixtures reales de SECOP II", () => {
  it("todos los procesos del fixture de TI tienen un UNSPSC válido del sector TI", () => {
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const code = parseUnspscCode(row.codigo_principal_de_categoria);
      expect(code, row.id_del_portafolio).not.toBeNull();
      if (code) expect(isItSector(code), row.codigo_principal_de_categoria).toBe(true);
    }
  });
});

describe("bloqueo de red en pruebas", () => {
  it("rechaza llamadas a hosts externos", async () => {
    await expect(fetch("https://api.anthropic.com/v1/messages")).rejects.toThrow(/Red bloqueada/);
  });
});
