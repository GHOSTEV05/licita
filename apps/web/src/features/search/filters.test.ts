import { describe, expect, it } from "vitest";
import { filterFieldId, groupFieldErrors, readSearchParams } from "./filters";

describe("filtros de la URL (RF-009, HU-014, HU-015)", () => {
  it("reenvía ciudad, régimen y los rangos de publicación y de cierre", () => {
    expect(
      readSearchParams({
        city: "Medellín",
        regime: "general",
        publishedFrom: "2026-12-01",
        publishedTo: "2026-12-15",
        closingFrom: "2026-12-21",
        closingTo: "2026-12-31",
      }),
    ).toEqual({
      city: "Medellín",
      regime: "general",
      publishedFrom: "2026-12-01",
      publishedTo: "2026-12-15",
      closingFrom: "2026-12-21",
      closingTo: "2026-12-31",
    });
  });

  it("descarta claves desconocidas, vacías y repetidas", () => {
    expect(readSearchParams({ q: "  ", otro: "x", city: ["a", "b"], department: "Santander" })).toEqual({
      department: "Santander",
    });
  });
});

describe("errores de la API por campo (WCAG 3.3.1)", () => {
  it("asocia cada error con su filtro y conserva los que no tienen campo", () => {
    const errors = groupFieldErrors([
      { path: "publishedTo", message: "La fecha inicial de publicación no puede ser posterior a la final." },
      { path: "closingFrom", message: "Use una fecha válida (AAAA-MM-DD)." },
      { path: "closingFrom", message: "Otro error del mismo campo." },
      { path: "", message: "Error general." },
    ]);
    expect(errors.byField).toEqual({
      publishedTo: "La fecha inicial de publicación no puede ser posterior a la final.",
      closingFrom: "Use una fecha válida (AAAA-MM-DD).",
    });
    expect(errors.all.map((e) => e.key)).toEqual(["publishedTo", "closingFrom", "closingFrom", null]);
  });

  it("da un id estable a cada control", () => {
    expect(filterFieldId("closingTo")).toBe("filtro-closingTo");
  });
});
