/**
 * Lógica pura de la ficha del proceso (F6-T04): etiquetas en español, mapeo de veredictos a estados visuales,
 * enlaces de las citas y avisos de diferencias con los metadatos de SECOP. Sin React, para probarla con Vitest.
 */
import type { Citation, Verdict } from "@licita/domain";
import type { RequirementStatus } from "@/components/ui/status-badge";
import { formatCop, formatDateTime } from "@/lib/format";
import type {
  AnalysisElement,
  AnalysisState,
  AnalysisView,
  ProcessDetail,
  ProcessDocument,
} from "@/server/licita-api";

export const DOCUMENT_KIND_LABELS: Readonly<Record<string, string>> = {
  pliego_definitivo: "Pliego definitivo",
  proyecto_pliego: "Proyecto de pliego",
  adenda: "Adenda",
  estudio_previo: "Estudio previo",
  aviso: "Aviso",
  otro: "Otro documento",
};

export function documentKindLabel(kind: string): string {
  return DOCUMENT_KIND_LABELS[kind] ?? "Otro documento";
}

/**
 * Aviso junto al resultado de la compatibilidad (RNF-040; LEG-25, ADR-0013; HU-055). Va dentro de la misma
 * sección que el resultado, no solo en el pie (WCAG 1.3.2).
 */
export const ESTIMATION_NOTICE =
  "Este resultado es una estimación de Licita: no es asesoría jurídica ni garantía de habilitación. La fuente oficial es el pliego publicado en SECOP y, ante cualquier diferencia, prevalece el pliego.";

/** Alcance del cálculo (ADR-0014; RF-038; HU-039): proponente individual, sin simular consorcios. */
export const INDIVIDUAL_BIDDER_NOTICE =
  "La compatibilidad se calcula para su empresa como proponente individual. Licita todavía no simula consorcios ni uniones temporales: esa simulación llegará en una versión posterior.";

export const ANALYSIS_STATE_LABELS: Readonly<Record<AnalysisState, string>> = {
  "en-cola": "En cola: el análisis empezará en unos segundos.",
  "en-proceso": "Analizando el pliego. Puede tardar unos minutos.",
  completado: "Análisis completado.",
  fallido: "El análisis no se pudo completar.",
};

export function isRunning(status: AnalysisState | undefined): boolean {
  return status === "en-cola" || status === "en-proceso";
}

/** Veredicto de la compatibilidad → estado del sistema de diseño (StatusBadge). */
/**
 * Veredictos que la web sabe mostrar. `no-aplica` (requisito que no aplica a la empresa, p. ej. un umbral solo para
 * empresas que no son mipyme) llega con el dominio de la auditoría; se acepta desde ya y no cuenta como pendiente.
 */
export type ShownVerdict = Verdict | "no-aplica";

export function verdictBadge(verdict: ShownVerdict): {
  readonly status: RequirementStatus;
  readonly label?: string;
} {
  switch (verdict) {
    case "cumple":
      return { status: "cumple" };
    case "no-cumple":
      return { status: "falta" };
    case "requiere-documento":
      return { status: "sin-evidencia", label: "Requiere documento" };
    case "no-determinable":
      return { status: "no-determinable" };
    case "no-aplica":
      return { status: "no-aplica" };
  }
}

export const ELIGIBILITY_LABELS: Readonly<
  Record<"habilitado" | "no-habilitado" | "por-confirmar", { title: string; detail: string }>
> = {
  habilitado: {
    title: "Habilitado (estimado)",
    detail: "Según el perfil, la empresa cumple todos los requisitos habilitantes verificados del pliego.",
  },
  "no-habilitado": {
    title: "No habilitado (estimado)",
    detail: "La empresa no cumple al menos un requisito habilitante: su oferta no sería evaluada.",
  },
  // Es el mejor resultado posible en la práctica: los requisitos jurídicos siempre se acreditan con documentos.
  "por-confirmar": {
    title: "Cumple lo verificable; faltan documentos por confirmar",
    detail:
      "No se encontró ningún incumplimiento. Quedan requisitos que se acreditan con documentos o que el perfil no permite verificar: revíselos en «Qué te falta».",
  },
};

export const REQUIREMENT_TYPE_LABELS: Readonly<Record<string, string>> = {
  juridico: "Jurídicos",
  financiero: "Financieros",
  organizacional: "Organizacionales",
  tecnico: "Técnicos",
  experiencia: "Experiencia",
};

export const FACTOR_TYPE_LABELS: Readonly<Record<string, string>> = {
  precio: "Precio",
  calidad: "Calidad",
  "industria-nacional": "Apoyo a la industria nacional",
  mujeres: "Emprendimientos y empresas de mujeres",
  mipyme: "Mipyme",
  discapacidad: "Personas con discapacidad",
  otro: "Otro factor",
};

export const DATE_KIND_LABELS: Readonly<Record<string, string>> = {
  cierre: "Cierre (presentación de ofertas)",
  "pliego-definitivo": "Publicación del pliego definitivo",
  observaciones: "Observaciones al pliego",
  audiencia: "Audiencia",
  evaluacion: "Informe de evaluación",
  adjudicacion: "Adjudicación",
  otro: "Otra fecha",
};

/** Nombre legible de un documento analizado a partir de su clave («pliego», «adenda-2»…). */
export function documentKeyLabel(documentKey: string): string {
  if (documentKey === "pliego") return "Pliego cargado";
  const adenda = /^adenda-(\d+)$/.exec(documentKey);
  if (adenda) return `Adenda ${adenda[1] ?? ""} cargada`;
  return `Documento «${documentKey}»`;
}

/**
 * Solo se enlazan URL https de SECOP II: las arma la ingesta a partir de datos abiertos, nunca el modelo, pero se
 * vuelven a validar antes de ponerlas en un `href` (AM-04).
 */
export function safeSecopUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const isSecop = host === "secop.gov.co" || host.endsWith(".secop.gov.co");
  return url.protocol === "https:" && isSecop && url.username === "" && url.password === ""
    ? url.toString()
    : null;
}

export interface CitationSource {
  readonly documentName: string;
  /** Documento de SECOP asociado al PDF citado o, si no hay, la página del proceso. `null` si no hay enlace. */
  readonly url: string | null;
}

/**
 * Dónde ver en SECOP lo que cita el análisis (ADR-0020): clave del documento citado → PDF cargado →
 * documento de la lista de SECOP que la persona asoció al cargarlo → su `downloadUrl`. Si no hay asociación,
 * se enlaza la página del proceso en SECOP.
 */
export function citationSourceResolver(
  detail: Pick<ProcessDetail, "pliegos" | "documents" | "secopUrl">,
): (documentKey: string) => CitationSource {
  const documents = new Map<string, ProcessDocument>(detail.documents.map((d) => [d.id, d]));
  const processUrl = safeSecopUrl(detail.secopUrl);
  return (documentKey) => {
    const pliego = detail.pliegos.find((p) => p.documentKey === documentKey);
    const document = pliego?.processDocumentId ? documents.get(pliego.processDocumentId) : undefined;
    return {
      documentName: document?.fileName ?? documentKeyLabel(documentKey),
      url: safeSecopUrl(document?.downloadUrl) ?? processUrl,
    };
  };
}

const citationKey = (c: Citation) => `${c.document}|${String(c.page)}|${c.quote}`;

/**
 * ¿Se verificó la cita literalmente contra la página (RF-027)? Se busca en la verificación de los elementos que
 * devuelve la API. Una cita sin verificación registrada se trata como no verificada (nunca se presume).
 */
export function citationVerifier(elements: readonly AnalysisElement[]): (citation: Citation) => boolean {
  const verified = new Map<string, boolean>();
  for (const element of elements) {
    for (const check of element.citations ?? []) {
      if (check.citation) {
        const key = citationKey(check.citation);
        verified.set(key, (verified.get(key) ?? false) || check.verified === true);
      }
    }
  }
  return (citation) => verified.get(citationKey(citation)) ?? false;
}

/** Estado de verificación de un elemento por su ruta; sin dato, se trata como no verificado. */
export function elementStatus(elements: readonly AnalysisElement[], path: string): AnalysisElement["status"] {
  return elements.find((e) => e.path === path)?.status ?? "unverified";
}

/** Fecha de cierre del cronograma del pliego, solo si su elemento está verificado (RF-016). */
export function verifiedClosing(
  analysis: Pick<AnalysisView, "extraction" | "elements"> | null,
): { readonly value: string; readonly citation: Citation | undefined } | null {
  const schedule = analysis?.extraction?.schedule ?? [];
  const index = schedule.findIndex((entry) => entry.kind === "cierre");
  const entry = schedule[index];
  if (!entry || !analysis || elementStatus(analysis.elements, `schedule.${String(index)}`) !== "verified") {
    return null;
  }
  return { value: entry.value, citation: entry.citations[0] };
}

/**
 * RF-031: avisos cuando el presupuesto o el cierre del pliego (verificados) difieren de los metadatos de SECOP.
 * Se muestran ambos valores; el cierre se compara al minuto.
 */
export function metadataDiscrepancies(
  detail: Pick<ProcessDetail, "basePriceCop" | "closingAt">,
  analysis: Pick<AnalysisView, "extraction" | "elements"> | null,
): string[] {
  const warnings: string[] = [];
  const budget = analysis?.extraction?.budget;
  if (
    budget &&
    analysis &&
    detail.basePriceCop !== null &&
    elementStatus(analysis.elements, "budget") === "verified" &&
    Math.round(budget.totalCop) !== Math.round(detail.basePriceCop)
  ) {
    warnings.push(
      `El presupuesto del pliego (${formatCop(budget.totalCop)}) difiere del publicado en SECOP (${formatCop(detail.basePriceCop)}). Prevalece el pliego; confirme en el documento.`,
    );
  }
  const closing = verifiedClosing(analysis);
  if (closing && detail.closingAt) {
    const minute = (iso: string) => Math.floor(new Date(iso).getTime() / 60_000);
    if (minute(closing.value) !== minute(detail.closingAt)) {
      warnings.push(
        `La fecha de cierre del pliego (${formatDateTime(new Date(closing.value))}) difiere de la publicada en SECOP (${formatDateTime(new Date(detail.closingAt))}). Revise el cronograma y las adendas.`,
      );
    }
  }
  return warnings;
}

const POINTS = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

export function formatPoints(value: number): string {
  return POINTS.format(value);
}

export function formatFileSize(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes < 1024 * 1024) return `${POINTS.format(Math.max(1, Math.round(bytes / 1024)))} KB`;
  return `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(bytes / (1024 * 1024))} MB`;
}
