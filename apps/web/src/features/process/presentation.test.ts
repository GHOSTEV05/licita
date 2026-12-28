import type { Citation } from "@licita/domain";
import { describe, expect, it } from "vitest";
import type { AnalysisElement, AnalysisView, ProcessDetail } from "@/server/licita-api";
import {
  citationSourceResolver,
  citationVerifier,
  documentKeyLabel,
  documentKindLabel,
  ESTIMATION_NOTICE,
  formatFileSize,
  INDIVIDUAL_BIDDER_NOTICE,
  metadataDiscrepancies,
  safeSecopUrl,
  verdictBadge,
  verifiedClosing,
} from "./presentation";

const SECOP_DOC = "https://community.secop.gov.co/Public/Archive/RetrieveFile/Index?DocumentId=900000001";
const SECOP_PROCESS =
  "https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.1";

const quote = (text: string, page: number, document = "pliego"): Citation => ({
  document,
  page,
  quote: text,
});

describe("veredicto → estado visual", () => {
  it("mapea los cuatro veredictos y rotula «Requiere documento»", () => {
    expect(verdictBadge("cumple")).toEqual({ status: "cumple" });
    expect(verdictBadge("no-cumple")).toEqual({ status: "falta" });
    expect(verdictBadge("requiere-documento")).toEqual({
      status: "sin-evidencia",
      label: "Requiere documento",
    });
    expect(verdictBadge("no-determinable")).toEqual({ status: "no-determinable" });
    expect(verdictBadge("no-aplica")).toEqual({ status: "no-aplica" });
  });
});

describe("avisos de la compatibilidad", () => {
  it("dice que es una estimación, no asesoría jurídica ni garantía, y que prevalece el pliego (RNF-040)", () => {
    expect(ESTIMATION_NOTICE).toContain("es una estimación");
    expect(ESTIMATION_NOTICE).toContain("no es asesoría jurídica ni garantía de habilitación");
    expect(ESTIMATION_NOTICE).toMatch(/fuente oficial es el pliego.*prevalece el pliego/);
  });

  it("dice que el cálculo es de proponente individual y que la simulación llegará después (ADR-0014)", () => {
    expect(INDIVIDUAL_BIDDER_NOTICE).toContain("proponente individual");
    expect(INDIVIDUAL_BIDDER_NOTICE).toContain("no simula consorcios ni uniones temporales");
    expect(INDIVIDUAL_BIDDER_NOTICE).toContain("llegará en una versión posterior");
  });
});

describe("etiquetas", () => {
  it("nombra los tipos de documento y las claves de los PDF cargados", () => {
    expect(documentKindLabel("pliego_definitivo")).toBe("Pliego definitivo");
    expect(documentKindLabel("desconocido")).toBe("Otro documento");
    expect(documentKeyLabel("pliego")).toBe("Pliego cargado");
    expect(documentKeyLabel("adenda-2")).toBe("Adenda 2 cargada");
  });

  it("formatea tamaños de archivo", () => {
    expect(formatFileSize(null)).toBeNull();
    expect(formatFileSize(2_048)).toBe("2 KB");
    expect(formatFileSize(1_572_864)).toBe("1,5 MB");
  });
});

describe("enlaces a SECOP (AM-04)", () => {
  it("solo acepta https de secop.gov.co", () => {
    expect(safeSecopUrl(SECOP_DOC)).toBe(SECOP_DOC);
    expect(safeSecopUrl("http://community.secop.gov.co/x")).toBeNull();
    expect(safeSecopUrl("https://secop.gov.co.evil.example/x")).toBeNull();
    expect(safeSecopUrl("javascript:alert(1)")).toBeNull();
    expect(safeSecopUrl("https://user:pass@community.secop.gov.co/")).toBeNull();
    expect(safeSecopUrl("no es una url")).toBeNull();
    expect(safeSecopUrl(null)).toBeNull();
  });

  const detail: Pick<ProcessDetail, "pliegos" | "documents" | "secopUrl"> = {
    secopUrl: SECOP_PROCESS,
    documents: [
      {
        id: "d1",
        fileName: "PLIEGO DEFINITIVO.pdf",
        kind: "pliego_definitivo",
        sizeBytes: 10,
        uploadedAt: null,
        downloadUrl: SECOP_DOC,
      },
      {
        id: "d2",
        fileName: "ADENDA 1.pdf",
        kind: "adenda",
        sizeBytes: 10,
        uploadedAt: null,
        downloadUrl: null,
      },
    ],
    pliegos: [
      { id: "p1", documentKey: "pliego", pageCount: 3, needsOcr: false, processDocumentId: "d1" },
      { id: "p2", documentKey: "adenda-1", pageCount: 1, needsOcr: false, processDocumentId: "d2" },
      { id: "p3", documentKey: "adenda-2", pageCount: 1, needsOcr: false, processDocumentId: null },
    ],
  };

  it("cita → PDF cargado → documento de SECOP asociado → su enlace", () => {
    const source = citationSourceResolver(detail);
    expect(source("pliego")).toEqual({ documentName: "PLIEGO DEFINITIVO.pdf", url: SECOP_DOC });
  });

  it("sin enlace del documento o sin asociación, usa la página del proceso", () => {
    const source = citationSourceResolver(detail);
    expect(source("adenda-1")).toEqual({ documentName: "ADENDA 1.pdf", url: SECOP_PROCESS });
    expect(source("adenda-2")).toEqual({ documentName: "Adenda 2 cargada", url: SECOP_PROCESS });
    expect(source("otro")).toEqual({ documentName: "Documento «otro»", url: SECOP_PROCESS });
  });

  it("sin ningún enlace válido devuelve null", () => {
    const source = citationSourceResolver({ ...detail, secopUrl: "https://evil.example/" });
    expect(source("adenda-2").url).toBeNull();
  });
});

describe("verificación de citas (RF-027)", () => {
  const ok = quote("El proponente deberá acreditar liquidez mínima", 12);
  const bad = quote("Texto que no aparece en la página citada del pliego", 40);
  const elements: AnalysisElement[] = [
    { path: "requirements.0", status: "verified", citations: [{ verified: true, citation: ok }] },
    { path: "requirements.1", status: "unverified", citations: [{ verified: false, citation: bad }] },
  ];

  it("marca como no verificada la cita que falló y la desconocida", () => {
    const verified = citationVerifier(elements);
    expect(verified(ok)).toBe(true);
    expect(verified(bad)).toBe(false);
    expect(verified(quote("Una cita que la API no verificó nunca", 3))).toBe(false);
  });
});

describe("fechas y presupuesto del pliego frente a SECOP (RF-016, RF-031)", () => {
  const closing = quote("La fecha de cierre del proceso será el 10 de enero", 5);
  const analysis: Pick<AnalysisView, "extraction" | "elements"> = {
    extraction: {
      schemaVersion: 1,
      budget: { totalCop: 250_000_000, citations: [quote("El presupuesto oficial es de 250.000.000", 3)] },
      schedule: [{ kind: "cierre", value: "2027-01-10T15:00:00-05:00", citations: [closing] }],
      requirements: [],
      scoringFactors: [],
      totalPoints: null,
      pluralBidders: null,
      warnings: [],
    },
    elements: [
      { path: "budget", status: "verified" },
      { path: "schedule.0", status: "verified" },
    ],
  };

  it("toma el cierre del cronograma solo si está verificado", () => {
    expect(verifiedClosing(analysis)).toEqual({ value: "2027-01-10T15:00:00-05:00", citation: closing });
    expect(
      verifiedClosing({ ...analysis, elements: [{ path: "schedule.0", status: "unverified" }] }),
    ).toBeNull();
    expect(verifiedClosing(null)).toBeNull();
  });

  it("avisa si el presupuesto o el cierre difieren, con ambos valores", () => {
    const warnings = metadataDiscrepancies(
      { basePriceCop: 51_000_000, closingAt: "2027-01-11T20:00:00.000Z" },
      analysis,
    );
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toMatch(/250\.000\.000.*51\.000\.000/);
    expect(warnings[1]).toMatch(/cierre del pliego/);
  });

  it("no avisa si coinciden o si el dato del pliego no está verificado", () => {
    expect(
      metadataDiscrepancies({ basePriceCop: 250_000_000, closingAt: "2027-01-10T20:00:00.000Z" }, analysis),
    ).toEqual([]);
    expect(
      metadataDiscrepancies(
        { basePriceCop: 1, closingAt: null },
        { ...analysis, elements: [{ path: "budget", status: "citation-only" }] },
      ),
    ).toEqual([]);
  });
});
