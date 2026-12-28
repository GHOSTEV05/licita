import { describe, expect, it } from "vitest";
import { formatDecimalCo, parseDecimalCo, parseIntegerCo } from "./decimal";

describe("parseDecimalCo", () => {
  it.each([
    ["2,1", 2.1],
    ["2.1", 2.1],
    [" 0,45 ", 0.45],
    ["-0,03", -0.03],
    ["8", 8],
  ])("interpreta %s como %d", (text, expected) => {
    expect(parseDecimalCo(text)).toBe(expected);
  });

  it("interpreta el punto de miles solo cuando se pide (valores en SMMLV)", () => {
    expect(parseDecimalCo("1.450", { thousands: true })).toBe(1450);
    expect(parseDecimalCo("1.450,5", { thousands: true })).toBe(1450.5);
    expect(parseDecimalCo("1.450")).toBe(1.45);
  });

  it("devuelve undefined si está vacío y el texto original si no es un número", () => {
    expect(parseDecimalCo("   ")).toBeUndefined();
    expect(parseDecimalCo("dos")).toBe("dos");
    expect(parseDecimalCo("1,2,3")).toBe("1,2,3");
  });
});

describe("parseIntegerCo y formatDecimalCo", () => {
  it("acepta solo enteros", () => {
    expect(parseIntegerCo("2025")).toBe(2025);
    expect(parseIntegerCo("2025,5")).toBe("2025,5");
    expect(parseIntegerCo("")).toBeUndefined();
  });

  it("muestra coma decimal", () => {
    expect(formatDecimalCo(2.1)).toBe("2,1");
    expect(formatDecimalCo(1450)).toBe("1450");
  });
});
