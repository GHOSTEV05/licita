import { describe, expect, it } from "vitest";
import {
  FIRST_RUN_WINDOW_MS,
  INGESTION_OVERLAP_MS,
  incrementalSince,
} from "../src/infra/secop/incremental-ingestion.ts";
import { newDocumentsAfterUpload } from "../src/processes/new-documents.ts";

const t = (iso: string) => new Date(iso);

describe("incrementalSince", () => {
  const now = t("2026-12-19T12:00:00Z");
  it("sin ejecuciones previas usa la ventana inicial", () => {
    expect(incrementalSince(null, now)).toEqual(new Date(now.getTime() - FIRST_RUN_WINDOW_MS));
  });
  it("con una ejecución previa resta el traslape a su inicio", () => {
    const last = t("2026-12-18T06:00:00Z");
    expect(incrementalSince(last, now)).toEqual(new Date(last.getTime() - INGESTION_OVERLAP_MS));
  });
});

describe("newDocumentsAfterUpload", () => {
  const docs = [
    { id: "d1", kind: "proyecto_pliego", createdAt: t("2026-12-01") },
    { id: "d2", kind: "adenda", createdAt: t("2026-12-01") },
    { id: "d3", kind: "adenda", createdAt: t("2026-12-10") },
    { id: "d4", kind: "pliego_definitivo", createdAt: t("2026-12-12") },
    { id: "d5", kind: "aviso", createdAt: t("2026-12-12") },
  ];

  it("sin pliegos cargados no avisa nada", () => {
    expect(newDocumentsAfterUpload(docs, [])).toEqual([]);
  });

  it("avisa adendas y pliego definitivo vistos después de la primera carga", () => {
    const files = [{ processDocumentId: "d1", createdAt: t("2026-12-05") }];
    expect(newDocumentsAfterUpload(docs, files).map((d) => d.id)).toEqual(["d3", "d4"]);
  });

  it("no avisa los documentos que ya se cargaron", () => {
    const files = [
      { processDocumentId: null, createdAt: t("2026-12-05") },
      { processDocumentId: "d3", createdAt: t("2026-12-11") },
    ];
    expect(newDocumentsAfterUpload(docs, files).map((d) => d.id)).toEqual(["d4"]);
  });
});
