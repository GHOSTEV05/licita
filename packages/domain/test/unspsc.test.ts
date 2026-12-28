import { describe, expect, it } from "vitest";
import { isItSector, parseUnspscCode } from "../src/index.ts";

describe("parseUnspscCode", () => {
  it("interpreta el formato de SECOP II con prefijo V1.", () => {
    expect(parseUnspscCode("V1.43233200")).toEqual({
      product: "43233200",
      segment: "43",
      family: "4323",
      class: "432332",
    });
  });

  it("acepta el código sin prefijo y con espacios alrededor", () => {
    expect(parseUnspscCode(" 81112003 ")?.class).toBe("811120");
  });

  it.each(["No definido", "V1.4323", "V2.43233200", "", "V1.43233200X"])("rechaza «%s»", (raw) => {
    expect(parseUnspscCode(raw)).toBeNull();
  });
});

describe("isItSector", () => {
  it.each([
    ["V1.43211500", true],
    ["V1.81112105", true],
    ["V1.86101802", false],
    ["V1.81161700", true],
    ["V1.81101500", false], // ingeniería civil
    ["V1.81141601", false], // logística
  ])("%s → %s", (raw, expected) => {
    const code = parseUnspscCode(raw);
    expect(code).not.toBeNull();
    if (code) expect(isItSector(code)).toBe(expected);
  });
});
