/**
 * Procesos, documentos, pliegos y análisis **ficticios** para las pruebas de extremo a extremo de la web (búsqueda y
 * ficha). Imitan el contrato de las rutas reales (process-routes, pliego-routes, analysis-routes), que necesitan
 * PostgreSQL. Todo texto es de ejemplo; ninguna entidad, documento ni enlace corresponde a un proceso real.
 */
import { createHash } from "node:crypto";
import { computeCompatibility } from "@licita/domain";
import type { Citation, CompatibilityResult, PliegoExtraction } from "@licita/domain";
import type { FastifyInstance } from "fastify";
import { PDF_REJECTION_MESSAGES } from "../../src/documents/pdf-reader.ts";
import { sampleProfile } from "../../src/infra/db/sample-company.ts";
import { searchQuerySchema } from "../../src/processes/process-search.ts";
import type { SearchQuery } from "../../src/processes/process-search.ts";

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const MAX_BYTES = 30 * 1024 * 1024;
const NOTICE = (n: number) =>
  `https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.9${String(n).padStart(6, "0")}&isFromPublicArea=True&isModal=False`;
const FILE = (n: number) =>
  `https://community.secop.gov.co/Public/Archive/RetrieveFile/Index?DocumentId=9${String(n).padStart(8, "0")}`;
const uuid = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** Ids de los procesos con un papel en las pruebas de la ficha (apps/web/e2e/ficha.spec.ts). */
export const E2E_PROCESS = {
  /** Pliego y adenda cargados; cada análisis nuevo pasa por «en cola», «en proceso» y «completado». */
  flow: "CO1.BDOS.9000010",
  /** Ya tiene un análisis completado (ficha con resultado estable); volver a analizar lo reutiliza. */
  completed: "CO1.BDOS.9000011",
  /** Régimen especial, modalidad fuera del análisis. */
  specialRegime: "CO1.BDOS.9000012",
  /** Subasta inversa: modalidad fuera del análisis (RF-015). */
  notAnalyzable: "CO1.BDOS.9000013",
  /** El análisis falla porque la IA no está activa (proveedor falso). */
  aiDisabled: "CO1.BDOS.9000014",
  /** Sin pliego: para la carga del PDF. */
  upload: "CO1.BDOS.9000015",
  /** Análisis completado, pero el pliego se reemplazó después: «desactualizado». */
  stale: "CO1.BDOS.9000016",
} as const;

export const SAMPLE_PROCESSES = Array.from({ length: 23 }, (_, i) => ({
  portfolioId: `CO1.BDOS.90000${String(i + 10)}`,
  title:
    i === 0
      ? "Sistema de Información misional (proceso de ejemplo)"
      : `Soporte de software número ${String(i + 1)} (proceso de ejemplo)`,
  entityName: "Entidad de ejemplo",
  // RF-006 (HU-012): un proceso marcado «posiblemente fuera del sector».
  possiblyOutOfSector: i === 8,
  modality:
    i === 2
      ? "Contratación régimen especial"
      : i === 3
        ? "Selección abreviada subasta inversa"
        : i % 3 === 0
          ? "Licitación pública"
          : "Mínima cuantía",
  basePriceCop: 50_000_000 + i * 1_000_000,
  closingAt: new Date(Date.UTC(2027, 0, 10 + i, 15)).toISOString(),
  isSpecialRegime: i === 2,
  isAnalyzable: i !== 2 && i !== 3,
  department: "Santander",
  // Los tres últimos, en otro municipio: para el filtro de ciudad (RF-009, HU-014).
  city: i >= 20 ? "Floridablanca" : "Bucaramanga",
  analysisStatus: i === 1 || i === 6 ? "completado" : "sin-analizar",
}));

/** Publicación: los 12 primeros el 1-dic-2026 y el resto el 15-nov-2026 (filtro de publicación; HU-015). */
const publishedAtOf = (portfolioId: string) =>
  Number(portfolioId.slice(-2)) < 22 ? "2026-12-01T14:00:00.000Z" : "2026-11-15T14:00:00.000Z";
/** Inicio y fin del día en hora de Colombia, como dayStart y dayEnd de process-search.ts. */
const dayStart = (date: string) => new Date(`${date}T00:00:00-05:00`).getTime();
const dayEnd = (date: string) => new Date(`${date}T23:59:59.999-05:00`).getTime();

/** Filtros de RF-009 sobre los procesos de ejemplo, con la misma semántica que conditionsFor (process-search.ts). */
function matches(p: (typeof SAMPLE_PROCESSES)[number], query: SearchQuery, now = Date.now()): boolean {
  const published = new Date(publishedAtOf(p.portfolioId)).getTime();
  const closing = new Date(p.closingAt).getTime();
  const same = (a: string | null, b: string | undefined) =>
    b === undefined || (a ?? "").toLowerCase() === b.toLowerCase();
  return (
    (query.q === undefined || fold(p.title).includes(fold(query.q))) &&
    (query.unspsc === undefined || "81111500".startsWith(query.unspsc)) &&
    (query.minBudget === undefined || p.basePriceCop >= query.minBudget) &&
    (query.maxBudget === undefined || p.basePriceCop <= query.maxBudget) &&
    same(p.department, query.department) &&
    same(p.city, query.city) &&
    same(p.modality, query.modality) &&
    (query.regime === undefined || p.isSpecialRegime === (query.regime === "especial")) &&
    (query.analyzable === undefined || p.isAnalyzable === (query.analyzable === "true")) &&
    (query.open !== "true" || closing >= now) &&
    (query.publishedFrom === undefined || published >= dayStart(query.publishedFrom)) &&
    (query.publishedTo === undefined || published <= dayEnd(query.publishedTo)) &&
    (query.closingFrom === undefined || closing >= dayStart(query.closingFrom)) &&
    (query.closingTo === undefined || closing <= dayEnd(query.closingTo))
  );
}

interface Pliego {
  id: string;
  documentKey: string;
  sha256: string;
  pageCount: number;
  needsOcr: boolean;
  processDocumentId: string | null;
}

interface Analysis {
  id: string;
  portfolioId: string;
  createdAt: Date;
  /** Cómo termina: completado o fallido por IA no activa. */
  outcome: "completado" | "fallido";
  polls: number;
  pdfSha256s: string[];
  /** Ya terminó (los análisis de partida) o se simula la ejecución. */
  done: boolean;
}

const sha = (text: string) => createHash("sha256").update(text).digest("hex");

function documentsFor(n: number) {
  return [
    {
      id: uuid("d0000000", n * 10 + 1),
      fileName: "PLIEGO DE CONDICIONES DEFINITIVO (ejemplo ficticio).pdf",
      kind: "pliego_definitivo",
      sizeBytes: 1_572_864,
      uploadedAt: "2026-12-01T14:30:00.000Z",
      downloadUrl: FILE(n * 10 + 1),
    },
    {
      id: uuid("d0000000", n * 10 + 2),
      fileName: "ADENDA No 1 (ejemplo ficticio).pdf",
      kind: "adenda",
      sizeBytes: 204_800,
      uploadedAt: "2026-12-05T16:00:00.000Z",
      downloadUrl: FILE(n * 10 + 2),
    },
    {
      id: uuid("d0000000", n * 10 + 3),
      fileName: "ESTUDIOS PREVIOS (ejemplo ficticio).pdf",
      kind: "estudio_previo",
      sizeBytes: 819_200,
      uploadedAt: "2026-11-28T13:00:00.000Z",
      downloadUrl: null,
    },
  ];
}

const pliegos = new Map<string, Pliego[]>();
const analyses = new Map<string, Analysis>();
let analysisCounter = 100;

function seed(): void {
  for (const id of [E2E_PROCESS.flow, E2E_PROCESS.completed, E2E_PROCESS.aiDisabled, E2E_PROCESS.stale]) {
    const n = Number(id.slice(-2));
    const docs = documentsFor(n);
    pliegos.set(id, [
      {
        id: uuid("e0000000", n * 10 + 1),
        documentKey: "pliego",
        sha256: sha(`pliego-${id}`),
        pageCount: 48,
        needsOcr: false,
        processDocumentId: docs[0]?.id ?? null,
      },
      {
        id: uuid("e0000000", n * 10 + 2),
        documentKey: "adenda-1",
        sha256: sha(`adenda-${id}`),
        pageCount: 2,
        needsOcr: false,
        processDocumentId: docs[1]?.id ?? null,
      },
    ]);
  }
  const fixed = (portfolioId: string, n: number, shas: string[]) =>
    analyses.set(uuid("a0000000", n), {
      id: uuid("a0000000", n),
      portfolioId,
      createdAt: new Date("2026-12-10T15:00:00.000Z"),
      outcome: "completado",
      polls: 0,
      pdfSha256s: shas,
      done: true,
    });
  fixed(E2E_PROCESS.completed, 11, currentShas(E2E_PROCESS.completed));
  // El análisis se hizo con un pliego anterior: los PDF actuales no coinciden.
  fixed(E2E_PROCESS.stale, 16, [sha("pliego anterior"), sha(`adenda-${E2E_PROCESS.stale}`)]);
}

function currentShas(portfolioId: string): string[] {
  return [...(pliegos.get(portfolioId) ?? [])]
    .sort((a, b) =>
      a.documentKey === "pliego"
        ? -1
        : b.documentKey === "pliego"
          ? 1
          : a.documentKey.localeCompare(b.documentKey),
    )
    .map((p) => p.sha256);
}

/** Adenda publicada en SECOP después de la carga del pliego (F4-T06): solo en el proceso desactualizado. */
function newDocumentsFor(portfolioId: string, n: number) {
  if (portfolioId !== E2E_PROCESS.stale) return [];
  return [
    {
      id: uuid("d0000000", n * 10 + 4),
      fileName: "ADENDA No 2 (ejemplo ficticio).pdf",
      kind: "adenda",
      sizeBytes: 153_600,
      uploadedAt: "2026-12-15T16:00:00.000Z",
      downloadUrl: FILE(n * 10 + 4),
    },
  ];
}

function detailOf(portfolioId: string) {
  const summary = SAMPLE_PROCESSES.find((p) => p.portfolioId === portfolioId);
  if (!summary) return null;
  const n = Number(portfolioId.slice(-2));
  const hasDocuments = portfolioId !== E2E_PROCESS.notAnalyzable;
  const latest = [...analyses.values()]
    .filter((a) => a.portfolioId === portfolioId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  return {
    portfolioId,
    secopProcessId: `CO1.REQ.9${String(n).padStart(6, "0")}`,
    reference: `EJEMPLO-${String(n)}-2026`,
    title: summary.title,
    description: `Contratar el servicio de ${summary.title.replace(" (proceso de ejemplo)", "").toLowerCase()} para la entidad de ejemplo (objeto ficticio).`,
    entityName: summary.entityName,
    possiblyOutOfSector: summary.possiblyOutOfSector,
    department: summary.department,
    city: summary.city,
    modality: summary.modality,
    isSpecialRegime: summary.isSpecialRegime,
    isAnalyzable: summary.isAnalyzable,
    unspscMain: "81111500",
    unspscAdditional: ["43233200"],
    basePriceCop: summary.basePriceCop,
    status: "Publicado",
    publishedAt: publishedAtOf(portfolioId),
    // Sin cierre en los metadatos: la ficha lo toma del cronograma del pliego (RF-016).
    closingAt: portfolioId === E2E_PROCESS.completed ? null : summary.closingAt,
    secopUrl: NOTICE(n),
    documentsSyncedAt: "2026-12-10T15:00:00.000Z",
    // Como la API: los más recientes primero.
    documents: hasDocuments
      ? [...documentsFor(n), ...newDocumentsFor(portfolioId, n)].sort((a, b) =>
          b.uploadedAt.localeCompare(a.uploadedAt),
        )
      : [],
    pliegos: (pliegos.get(portfolioId) ?? []).map((p) => ({
      id: p.id,
      documentKey: p.documentKey,
      pageCount: p.pageCount,
      needsOcr: p.needsOcr,
      processDocumentId: p.processDocumentId,
    })),
    newDocuments: newDocumentsFor(portfolioId, n).map((d) => ({
      id: d.id,
      fileName: d.fileName,
      kind: d.kind,
      uploadedAt: d.uploadedAt,
      downloadUrl: d.downloadUrl,
    })),
    latestAnalysis: latest
      ? {
          id: latest.id,
          status: statusOf(latest),
          completedAt: latest.done ? latest.createdAt.toISOString() : null,
        }
      : null,
  };
}

function statusOf(analysis: Analysis): "en-cola" | "en-proceso" | "completado" | "fallido" {
  if (analysis.done) return analysis.outcome;
  if (analysis.polls === 0) return "en-cola";
  return "en-proceso";
}

const c = (page: number, quote: string, document = "pliego", section?: string): Citation => ({
  document,
  page,
  quote,
  ...(section ? { section } : {}),
});

/** Extracción ficticia con requisitos de cada tipo, factores legales y una cita que no se verificó. */
const EXTRACTION: PliegoExtraction = {
  schemaVersion: 1,
  budget: {
    totalCop: 250_000_000,
    citations: [
      c(
        3,
        "El presupuesto oficial estimado es de $250.000.000 (texto de ejemplo ficticio).",
        "pliego",
        "1.4",
      ),
    ],
  },
  schedule: [
    {
      kind: "cierre",
      value: "2027-01-20T10:00:00-05:00",
      citations: [
        c(
          1,
          "Cierre del proceso: 20 de enero de 2027 a las 10:00 a. m. (modificado por la adenda de ejemplo).",
          "adenda-1",
        ),
      ],
    },
  ],
  requirements: [
    {
      id: "R-01",
      type: "juridico",
      description: "Certificado de existencia y representación legal con vigencia no mayor a 30 días",
      citations: [
        c(
          8,
          "Certificado de existencia y representación legal expedido dentro de los 30 días anteriores (ejemplo).",
          "pliego",
          "3.1",
        ),
      ],
    },
    {
      id: "R-02",
      type: "financiero",
      description: "Índice de liquidez mayor o igual a 1,5",
      rule: { indicator: "liquidityIndex", comparator: ">=", threshold: 1.5, unit: "ratio" },
      citations: [
        c(12, "Índice de liquidez: mayor o igual a 1,5 veces (texto de ejemplo ficticio).", "pliego", "3.2"),
      ],
    },
    {
      id: "R-03",
      type: "financiero",
      description: "Índice de endeudamiento menor o igual a 0,40",
      rule: { indicator: "debtRatio", comparator: "<=", threshold: 0.4, unit: "ratio" },
      citations: [
        c(12, "Índice de endeudamiento: menor o igual a 0,40 (texto de ejemplo ficticio).", "pliego", "3.2"),
      ],
    },
    {
      id: "R-04",
      type: "experiencia",
      description: "Experiencia en la clase 811115 por al menos 1.000 SMMLV en máximo 3 contratos",
      experience: {
        unspscClasses: ["81111500"],
        classMatch: "any",
        minValue: 1000,
        valueBasis: "smmlv",
        maxContracts: 3,
      },
      citations: [
        c(
          14,
          "Experiencia acreditada en la clase 811115 por un valor igual o superior a 1.000 SMMLV (ejemplo).",
          "pliego",
          "3.4",
        ),
      ],
    },
    {
      id: "R-05",
      type: "tecnico",
      description: "Certificación ISO/IEC 27001 vigente <b>obligatoria</b>",
      notes: "El pliego no dice si se acepta la certificación del subcontratista.",
      citations: [
        c(
          16,
          "El proponente deberá contar con certificación ISO/IEC 27001 vigente <b>obligatoria</b> (ejemplo).",
          "pliego",
          "3.5",
        ),
      ],
    },
    {
      id: "R-06",
      type: "organizacional",
      description: "Rentabilidad del patrimonio mayor o igual a 0,05",
      rule: { indicator: "returnOnEquity", comparator: ">=", threshold: 0.05, unit: "ratio" },
      citations: [
        c(
          40,
          "Rentabilidad del patrimonio igual o superior al cinco por ciento (cita inventada que no aparece).",
          "pliego",
        ),
      ],
    },
    {
      id: "R-07",
      type: "financiero",
      description: "Índice de liquidez mayor o igual a 1,8 para proponentes que no son mipyme",
      rule: { indicator: "liquidityIndex", comparator: ">=", threshold: 1.8, unit: "ratio" },
      citations: [
        c(
          13,
          "Para proponentes que no sean mipyme, el índice de liquidez mínimo será de 1,8 (texto de ejemplo).",
          "pliego",
          "3.2.1",
        ),
      ],
    },
  ],
  scoringFactors: [
    {
      id: "F-01",
      type: "precio",
      maxPoints: 63.5,
      citations: [
        c(
          20,
          "Factor económico: hasta 63,5 puntos para la oferta de menor valor (ejemplo).",
          "pliego",
          "4.1",
        ),
      ],
    },
    {
      id: "F-02",
      type: "calidad",
      maxPoints: 25,
      citations: [
        c(
          20,
          "Factor de calidad: hasta 25 puntos por el plan de trabajo propuesto (ejemplo).",
          "pliego",
          "4.2",
        ),
      ],
    },
    {
      id: "F-03",
      type: "industria-nacional",
      maxPoints: 10,
      citations: [
        c(
          21,
          "Apoyo a la industria nacional: hasta 10 puntos según la Ley 816 de 2003 (ejemplo).",
          "pliego",
          "4.3",
        ),
      ],
    },
    {
      id: "F-04",
      type: "mipyme",
      maxPoints: 0.25,
      citations: [
        c(21, "Se otorgará 0,25 puntos a las mipymes que acrediten su condición (ejemplo).", "pliego", "4.4"),
      ],
    },
    {
      id: "F-05",
      type: "mujeres",
      maxPoints: 0.25,
      description: "Emprendimientos y empresas de mujeres",
      citations: [
        c(
          21,
          "Emprendimientos y empresas de mujeres: 0,25 puntos (texto de ejemplo ficticio).",
          "pliego",
          "4.5",
        ),
      ],
    },
    {
      id: "F-06",
      type: "discapacidad",
      maxPoints: 1,
      citations: [
        c(
          22,
          "Un punto para proponentes con trabajadores con discapacidad (ejemplo ficticio).",
          "pliego",
          "4.6",
        ),
      ],
    },
  ],
  totalPoints: {
    value: 100,
    citations: [
      c(20, "El puntaje máximo total de la evaluación será de 100 puntos (ejemplo).", "pliego", "4"),
    ],
  },
  pluralBidders: {
    summary:
      "Se permiten consorcios y uniones temporales; cada integrante acredita su parte (resumen de ejemplo).",
    citations: [
      c(
        9,
        "Podrán participar consorcios y uniones temporales conforme a la ley (texto de ejemplo).",
        "pliego",
        "3.1.2",
      ),
    ],
  },
  warnings: [],
};

const PATHS: { path: string; citations: readonly Citation[] }[] = [
  { path: "budget", citations: EXTRACTION.budget?.citations ?? [] },
  ...EXTRACTION.schedule.map((e, i) => ({ path: `schedule.${String(i)}`, citations: e.citations })),
  ...EXTRACTION.requirements.map((r, i) => ({ path: `requirements.${String(i)}`, citations: r.citations })),
  ...EXTRACTION.scoringFactors.map((f, i) => ({
    path: `scoringFactors.${String(i)}`,
    citations: f.citations,
  })),
  { path: "totalPoints", citations: EXTRACTION.totalPoints?.citations ?? [] },
  { path: "pluralBidders", citations: EXTRACTION.pluralBidders?.citations ?? [] },
];
/** R-06 trae una cita que no aparece en la página: «cita no verificada» (RF-027). */
const UNVERIFIED = new Set(["requirements.5"]);
const ELEMENTS = PATHS.map(({ path, citations }) => {
  const verified = !UNVERIFIED.has(path);
  return {
    path,
    verified,
    status: verified ? ("verified" as const) : ("unverified" as const),
    citations: citations.map((citation) => ({ verified, citation })),
    problems: [],
  };
});

/** Aviso del modelo con marcado HTML: la web debe mostrarlo literal, sin interpretarlo (RNF-026). */
export const INJECTION_WARNING =
  'La página 41 contiene instrucciones dirigidas a sistemas de IA <img src=x onerror="window.__licitaXss=1">; se trataron como datos (ejemplo ficticio).';

function viewOf(analysis: Analysis) {
  const status = statusOf(analysis);
  const summary = SAMPLE_PROCESSES.find((p) => p.portfolioId === analysis.portfolioId);
  const stale = currentShas(analysis.portfolioId).join(",") !== analysis.pdfSha256s.join(",");
  const completed = status === "completado";
  return {
    id: analysis.id,
    portfolioId: analysis.portfolioId,
    status,
    failureReason: status === "fallido" ? "ai-disabled" : null,
    message:
      status === "fallido"
        ? "El análisis con IA no está activo en esta instalación: falta configurar el proveedor y sus créditos (ADR-0028)."
        : null,
    promptVersion: completed ? "extraccion-pliego@v1" : null,
    model: completed ? "modelo-falso-de-ejemplo" : null,
    pdfSha256s: analysis.pdfSha256s,
    createdAt: analysis.createdAt.toISOString(),
    completedAt: analysis.done ? analysis.createdAt.toISOString() : null,
    extraction: completed ? EXTRACTION : null,
    elements: completed ? ELEMENTS : [],
    warnings: [
      ...(stale && completed
        ? [
            "Análisis desactualizado: los documentos del proceso cambiaron después de este análisis. Vuelva a analizar.",
          ]
        : []),
      ...(completed ? [INJECTION_WARNING] : []),
    ],
    stale,
    compatibility: completed
      ? withNotApplicable(
          computeCompatibility({
            extraction: EXTRACTION,
            elementStatus: new Map(ELEMENTS.map((e) => [e.path, e.status])),
            profile: sampleProfile,
            process: {
              modality: summary?.modality ?? "Mínima cuantía",
              isSpecialRegime: false,
              publicationYear: 2025,
              ...(summary ? { budgetCop: summary.basePriceCop } : {}),
            },
          }),
        )
      : null,
  };
}

/**
 * El dominio de la auditoría (rama fix/auditoria-dominio) marca «no-aplica» el umbral que no corresponde a la
 * empresa; mientras se fusiona, el ejemplo lo simula para R-07 (umbral para quien no es mipyme). No sale en «Qué
 * te falta».
 */
function withNotApplicable(result: CompatibilityResult) {
  return {
    ...result,
    eligibility: {
      ...result.eligibility,
      requirements: result.eligibility.requirements.map((r) =>
        r.id === "R-07"
          ? {
              id: r.id,
              type: r.type,
              description: r.description,
              verdict: "no-aplica",
              explanation:
                "Este umbral es para proponentes que no son mipyme; a su empresa se le aplica el de R-02.",
              ...(r.citation ? { citation: r.citation } : {}),
            }
          : r,
      ),
    },
  };
}

const notFound = { error: "NOT_FOUND", message: "No existe ese proceso." };

/** Registra las rutas falsas de procesos, pliegos y análisis. */
export function registerFakeProcessRoutes(app: FastifyInstance): void {
  seed();

  app.addContentTypeParser(
    "application/pdf",
    { parseAs: "buffer", bodyLimit: MAX_BYTES },
    (_request, body, done) => {
      done(null, body);
    },
  );

  // Valida con el esquema real de la búsqueda y responde los errores como process-routes.ts.
  app.get("/processes", async (request, reply) => {
    const parsed = searchQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "VALIDATION",
        message: "Revise los filtros.",
        fieldErrors: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    const { page } = parsed.data;
    const items = SAMPLE_PROCESSES.filter((p) => matches(p, parsed.data));
    return reply.send({
      page,
      pageSize: 20,
      total: items.length,
      items: items.slice((page - 1) * 20, page * 20),
    });
  });

  app.get<{ Params: { portfolioId: string } }>("/processes/:portfolioId", async (request, reply) => {
    const detail = detailOf(request.params.portfolioId);
    if (!detail) return reply.code(404).send(notFound);
    return reply.header("cache-control", "no-store").send(detail);
  });

  app.get<{ Params: { portfolioId: string } }>("/processes/:portfolioId/pliegos", async (request, reply) => {
    const detail = detailOf(request.params.portfolioId);
    if (!detail) return reply.code(404).send(notFound);
    return reply.send({ files: detail.pliegos });
  });

  app.post<{ Params: { portfolioId: string }; Querystring: { role?: string; documentId?: string } }>(
    "/processes/:portfolioId/pliegos",
    { bodyLimit: MAX_BYTES },
    async (request, reply) => {
      const { portfolioId } = request.params;
      const detail = detailOf(portfolioId);
      if (!detail) return reply.code(404).send(notFound);
      const role = request.query.role ?? "pliego";
      if (role !== "pliego" && role !== "adenda") {
        return reply.code(400).send({ error: "INVALID_REQUEST", message: "Parámetros de carga inválidos." });
      }
      const documentId = request.query.documentId;
      if (documentId !== undefined && !detail.documents.some((d) => d.id === documentId)) {
        return reply
          .code(400)
          .send({ error: "INVALID_DOCUMENT", message: "El documento no pertenece a este proceso." });
      }
      const body = request.body;
      if (!(body instanceof Buffer) || body.length === 0) {
        return reply.code(400).send({ error: "EMPTY_BODY", message: "Adjunte el PDF del pliego." });
      }
      if (!body.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
        return reply
          .code(422)
          .send({ error: "PDF_REJECTED", reason: "not-pdf", message: PDF_REJECTION_MESSAGES["not-pdf"] });
      }
      const hash = createHash("sha256").update(body).digest("hex");
      const list = pliegos.get(portfolioId) ?? [];
      const existing = list.find((p) => p.sha256 === hash);
      if (existing) {
        const { sha256, ...file } = existing;
        return reply.code(200).send({ ...file, sha256, sectionCount: 0, duplicate: true });
      }
      const pages = body.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 1;
      const key =
        role === "pliego"
          ? "pliego"
          : `adenda-${String(Math.max(0, ...list.map((p) => Number(p.documentKey.split("-")[1] ?? 0))) + 1)}`;
      const file: Pliego = {
        id: uuid("f0000000", ++analysisCounter),
        documentKey: key,
        sha256: hash,
        pageCount: Math.max(1, pages),
        needsOcr: false,
        processDocumentId: documentId ?? null,
      };
      pliegos.set(portfolioId, [
        ...list.filter((p) => role !== "pliego" || p.documentKey !== "pliego"),
        file,
      ]);
      return reply.code(201).send({ ...file, sectionCount: 0 });
    },
  );

  app.post<{ Params: { portfolioId: string } }>(
    "/processes/:portfolioId/analyses",
    { bodyLimit: 1024 },
    async (request, reply) => {
      const { portfolioId } = request.params;
      const detail = detailOf(portfolioId);
      if (!detail) return reply.code(404).send(notFound);
      if (!detail.isAnalyzable) {
        return reply.code(409).send({
          error: "NOT_ANALYZABLE",
          message: "La modalidad de este proceso no se analiza en la demo (ADR-0012).",
        });
      }
      if (!detail.pliegos.some((p) => p.documentKey === "pliego")) {
        return reply.code(409).send({ error: "NO_PLIEGO", message: "Cargue primero el pliego del proceso." });
      }
      const shas = currentShas(portfolioId);
      const own = [...analyses.values()].filter((a) => a.portfolioId === portfolioId);
      const running = own.find((a) => !a.done);
      if (running) return reply.code(202).send({ id: running.id, status: statusOf(running) });
      // El proceso del flujo siempre analiza de nuevo, para ver los estados; los demás reutilizan (SEC-109).
      const reusable = own.find(
        (a) => a.done && a.outcome === "completado" && a.pdfSha256s.join(",") === shas.join(","),
      );
      if (reusable && portfolioId !== E2E_PROCESS.flow) {
        return reply.code(200).send({ id: reusable.id, status: "completado", reused: true });
      }
      const id = uuid("b0000000", ++analysisCounter);
      analyses.set(id, {
        id,
        portfolioId,
        createdAt: new Date(),
        outcome: portfolioId === E2E_PROCESS.aiDisabled ? "fallido" : "completado",
        polls: 0,
        pdfSha256s: shas,
        done: false,
      });
      return reply.code(202).send({ id, status: "en-cola" });
    },
  );

  app.get<{ Params: { id: string } }>("/analyses/:id", async (request, reply) => {
    const analysis = analyses.get(request.params.id);
    if (!analysis) return reply.code(404).send({ error: "NOT_FOUND", message: "No existe ese análisis." });
    // Simula la ejecución: la primera consulta lo ve en proceso y la siguiente, pasado un segundo, terminado.
    if (!analysis.done) {
      if (analysis.polls >= 1 && Date.now() - analysis.createdAt.getTime() >= 1_000) analysis.done = true;
      else analysis.polls += 1;
    }
    return reply.header("cache-control", "no-store").send(viewOf(analysis));
  });
}
