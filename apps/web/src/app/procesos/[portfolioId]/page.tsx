import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { AnalysisPanel } from "@/features/process/analysis-panel";
import { AnalysisResult } from "@/features/process/analysis-result";
import { PliegoUploadForm } from "@/features/process/pliego-upload-form";
import {
  citationSourceResolver,
  citationVerifier,
  documentKeyLabel,
  documentKindLabel,
  formatFileSize,
  metadataDiscrepancies,
  safeSecopUrl,
  verifiedClosing,
} from "@/features/process/presentation";
import { formatCop, formatDate, formatDateTime } from "@/lib/format";
import { getAnalysis, getProcessDetail, isPortfolioId, isUuid } from "@/server/licita-api";
import type { AnalysisView, ProcessDetail } from "@/server/licita-api";

export const metadata: Metadata = { title: "Ficha del proceso" };

type PageProps = {
  readonly params: Promise<{ portfolioId: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const LINK_CLASS = "text-sello underline underline-offset-4";

/**
 * Ficha del proceso (F6-T04; SRS RF-012 a RF-017, RF-021, RF-022, RF-031, RF-032, RF-039 a RF-044). Los datos se
 * leen en cada visita dentro de Suspense (cacheComponents). `?analisis=<id>` muestra un análisis concreto del
 * proceso (p. ej. el reutilizado); si no, el último.
 */
export default function ProcessPage({ params, searchParams }: PageProps) {
  return (
    <div className="max-w-4xl">
      <p>
        <Link href="/" className={`inline-flex min-h-11 items-center font-semibold ${LINK_CLASS}`}>
          Volver a la búsqueda
        </Link>
      </p>
      <Suspense fallback={<p className="mt-6 text-tinta-suave">Cargando la ficha del proceso…</p>}>
        <ProcessSheet params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProcessSheet({ params, searchParams }: PageProps) {
  const { portfolioId } = await params;
  if (!isPortfolioId(portfolioId)) return <NotFound />;

  const result = await getProcessDetail(portfolioId);
  if (!result.ok) {
    if (result.kind === "not-found") return <NotFound />;
    return (
      <Problem title="No se pudo cargar el proceso">
        La API de Licita no respondió. Verifique que esté en ejecución y recargue la página.
      </Problem>
    );
  }
  const detail = result.data;

  const query = await searchParams;
  const requested = typeof query["analisis"] === "string" ? query["analisis"] : undefined;
  const analysis = await loadAnalysis(detail, requested);

  const cite = {
    source: citationSourceResolver(detail),
    verified: citationVerifier(analysis?.elements ?? []),
  };
  const hasPliego = detail.pliegos.some((p) => p.documentKey === "pliego");
  const blockedReason = !detail.isAnalyzable
    ? "Esta modalidad no se analiza en la versión actual de Licita."
    : !hasPliego
      ? "Cargue primero el PDF del pliego de condiciones."
      : null;

  return (
    <article className="mt-4" aria-labelledby="titulo-proceso">
      <h1
        id="titulo-proceso"
        className="text-3xl leading-tight font-bold tracking-tight text-balance [overflow-wrap:anywhere]"
      >
        {detail.title}
      </h1>
      <p className="mt-2 text-lg text-tinta-suave">{detail.entityName}</p>

      {detail.isSpecialRegime ? (
        <section
          aria-labelledby="regimen-especial"
          className="mt-6 rounded-md border-2 border-sin-evidencia bg-sin-evidencia-suave p-4"
        >
          <h2 id="regimen-especial" className="text-lg font-semibold text-tinta">
            Proceso de régimen especial
          </h2>
          <p className="mt-1 max-w-prose text-tinta">
            La entidad contrata con su propio manual de contratación y no necesariamente con el Decreto 1082
            de 2015. Licita solo aplica las reglas que cite el pliego: confirme requisitos y factores en el
            documento.
          </p>
        </section>
      ) : null}

      {detail.possiblyOutOfSector ? (
        <section
          aria-labelledby="fuera-del-sector"
          className="mt-6 rounded-md border-2 border-sin-evidencia bg-sin-evidencia-suave p-4"
        >
          <h2 id="fuera-del-sector" className="text-lg font-semibold text-tinta">
            Posiblemente fuera del sector TI
          </h2>
          <p className="mt-1 max-w-prose text-tinta">
            El código UNSPSC del proceso es de tecnología, pero su objeto no menciona ninguna palabra clave de
            TI. Revise el objeto antes de dedicarle tiempo.
          </p>
        </section>
      ) : null}

      <NewDocuments detail={detail} />
      <Facts detail={detail} analysis={analysis} />
      <Documents detail={detail} />

      <section aria-labelledby="pliego" className="mt-10">
        <h2 id="pliego" className="text-2xl font-semibold">
          Pliego para el análisis
        </h2>
        {detail.isAnalyzable ? (
          <>
            <LoadedPliegos detail={detail} />
            <DownloadHelp secopUrl={safeSecopUrl(detail.secopUrl)} />
            <PliegoUploadForm
              portfolioId={detail.portfolioId}
              documents={detail.documents.map((d) => ({
                id: d.id,
                label: `${d.fileName} (${documentKindLabel(d.kind)})`,
              }))}
            />
          </>
        ) : (
          <div className="mt-4 rounded-md border border-divisor bg-superficie p-4">
            <p className="font-semibold">El pliego de este proceso no se analiza en Licita por ahora.</p>
            <p className="mt-1 max-w-prose">
              La modalidad «{detail.modality}» está fuera del análisis de esta versión, que cubre licitación
              pública, selección abreviada de menor cuantía, concurso de méritos y mínima cuantía. La carga
              del PDF está deshabilitada; revise el proceso directamente en SECOP.
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="analisis" className="mt-10">
        <h2 id="analisis" className="text-2xl font-semibold">
          Análisis del pliego y compatibilidad
        </h2>
        <p className="mt-2 max-w-prose text-tinta-suave">
          Licita extrae los requisitos del pliego con IA, verifica cada cita contra la página y compara con el
          perfil de la empresa. Es una estimación, no asesoría jurídica ni garantía de habilitación: ante
          cualquier diferencia, prevalece el pliego.
        </p>
        <AnalysisPanel
          key={analysis ? `${analysis.id}:${analysis.status}` : "sin-analisis"}
          portfolioId={detail.portfolioId}
          canAnalyze={blockedReason === null}
          blockedReason={blockedReason}
          initial={
            analysis
              ? {
                  id: analysis.id,
                  status: analysis.status,
                  message: analysis.message,
                  stale: analysis.stale === true,
                }
              : null
          }
        >
          {analysis?.status === "completado" ? (
            <div className="mt-8">
              <AnalysisResult
                analysis={analysis}
                cite={cite}
                metadataWarnings={metadataDiscrepancies(detail, analysis)}
              />
            </div>
          ) : null}
        </AnalysisPanel>
      </section>
    </article>
  );
}

/** Análisis pedido en la URL si es de este proceso; si no, el último del proceso. */
async function loadAnalysis(
  detail: ProcessDetail,
  requested: string | undefined,
): Promise<AnalysisView | null> {
  if (requested !== undefined && isUuid(requested)) {
    const chosen = await getAnalysis(requested);
    if (chosen.ok && chosen.data.portfolioId === detail.portfolioId) return chosen.data;
  }
  if (!detail.latestAnalysis) return null;
  const latest = await getAnalysis(detail.latestAnalysis.id);
  return latest.ok ? latest.data : null;
}

function Facts({
  detail,
  analysis,
}: {
  readonly detail: ProcessDetail;
  readonly analysis: AnalysisView | null;
}) {
  const closingFromPliego = detail.closingAt ? null : verifiedClosing(analysis);
  const secopUrl = safeSecopUrl(detail.secopUrl);
  const unspsc = [detail.unspscMain, ...detail.unspscAdditional].filter((c): c is string => Boolean(c));
  const location = [detail.city, detail.department].filter(Boolean).join(", ");

  const rows: [string, ReactNode][] = [
    ["Entidad", detail.entityName],
    ["Objeto", detail.description ?? detail.title],
    ["Modalidad", detail.modality],
    [
      "Régimen",
      detail.isSpecialRegime ? "Especial (manual propio de la entidad)" : "General (Decreto 1082 de 2015)",
    ],
    [
      "Presupuesto",
      <span key="p" className="cifras">
        {detail.basePriceCop === null ? "No informado" : formatCop(detail.basePriceCop)}
      </span>,
    ],
    ["Publicación", detail.publishedAt ? formatDateTime(new Date(detail.publishedAt)) : "Sin fecha en SECOP"],
    [
      "Cierre",
      detail.closingAt
        ? formatDateTime(new Date(detail.closingAt))
        : closingFromPliego
          ? `${formatDateTime(new Date(closingFromPliego.value))} (según el cronograma del pliego${
              closingFromPliego.citation ? `, pág. ${String(closingFromPliego.citation.page)}` : ""
            })`
          : "Sin fecha en SECOP",
    ],
    ["UNSPSC", unspsc.length > 0 ? unspsc.join(", ") : "No informado"],
    ["Ubicación", location || "No informada"],
    ["Estado en SECOP", detail.status ?? "No informado"],
    [
      "Identificador",
      detail.reference ? `${detail.portfolioId} (referencia ${detail.reference})` : detail.portfolioId,
    ],
  ];

  return (
    <section aria-labelledby="datos" className="mt-8">
      <h2 id="datos" className="text-2xl font-semibold">
        Datos del proceso
      </h2>
      <dl className="mt-4 grid gap-x-6 gap-y-3 rounded-md border border-divisor bg-superficie p-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:p-6">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-semibold">{label}</dt>
            <dd className="min-w-0 [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      {secopUrl ? (
        <p className="mt-4">
          <a
            href={secopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex min-h-11 items-center font-semibold ${LINK_CLASS}`}
          >
            Ver en SECOP
            <span className="sr-only"> (abre el proceso en otra pestaña)</span>
          </a>
        </p>
      ) : (
        <p className="mt-4 text-tinta-suave">SECOP no publicó el enlace de este proceso.</p>
      )}
    </section>
  );
}

function Documents({ detail }: { readonly detail: ProcessDetail }) {
  return (
    <section aria-labelledby="documentos" className="mt-10">
      <h2 id="documentos" className="text-2xl font-semibold">
        Documentos en SECOP
      </h2>
      {detail.documents.length === 0 ? (
        <p className="mt-3 max-w-prose text-tinta-suave">
          SECOP aún no lista documentos para este proceso. Revíselos en la página del proceso en SECOP.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-divisor rounded-md border border-divisor bg-superficie">
          {detail.documents.map((document) => {
            const url = safeSecopUrl(document.downloadUrl);
            const size = formatFileSize(document.sizeBytes);
            return (
              <li
                key={document.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold [overflow-wrap:anywhere]">{document.fileName}</p>
                  <p className="text-sm text-tinta-suave">
                    {documentKindLabel(document.kind)}
                    {document.uploadedAt
                      ? ` · publicado el ${formatDate(new Date(document.uploadedAt))}`
                      : ""}
                    {size ? ` · ${size}` : ""}
                  </p>
                </div>
                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-11 items-center font-semibold ${LINK_CLASS}`}
                  >
                    Abrir en SECOP
                    <span className="sr-only">: {document.fileName} (abre en otra pestaña)</span>
                  </a>
                ) : (
                  <span className="text-sm text-tinta-suave">Sin enlace de descarga</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/**
 * Aviso de adendas o pliego definitivo publicados en SECOP después de la carga (F4-T06, ADR-0029). Licita no los
 * descarga: la persona los abre en SECOP y los carga para volver a analizar.
 */
function NewDocuments({ detail }: { readonly detail: ProcessDetail }) {
  if (detail.newDocuments.length === 0) return null;
  const single = detail.newDocuments.length === 1;
  return (
    <section
      aria-labelledby="documentos-nuevos"
      className="mt-6 rounded-md border-2 border-sin-evidencia bg-sin-evidencia-suave p-4"
    >
      <h2 id="documentos-nuevos" className="text-lg font-semibold text-tinta">
        {single ? "SECOP publicó un documento nuevo" : "SECOP publicó documentos nuevos"}
      </h2>
      <p className="mt-1 max-w-prose text-tinta">
        {single ? "Puede cambiar" : "Pueden cambiar"} los requisitos del pliego que ya cargó. Descárguelo en
        SECOP, cárguelo abajo como adenda o pliego definitivo y vuelva a analizar el proceso.
      </p>
      <ul className="mt-3 space-y-2">
        {detail.newDocuments.map((document) => {
          const url = safeSecopUrl(document.downloadUrl);
          return (
            <li key={document.id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="[overflow-wrap:anywhere]">
                <span className="font-semibold">{document.fileName}</span> ({documentKindLabel(document.kind)}
                {document.uploadedAt ? `, publicado el ${formatDate(new Date(document.uploadedAt))}` : ""})
              </span>
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-11 items-center font-semibold ${LINK_CLASS}`}
                >
                  Abrir en SECOP
                  <span className="sr-only">: {document.fileName} (abre en otra pestaña)</span>
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LoadedPliegos({ detail }: { readonly detail: ProcessDetail }) {
  if (detail.pliegos.length === 0) {
    return <p className="mt-3 max-w-prose">Aún no se ha cargado el pliego de este proceso.</p>;
  }
  const documents = new Map(detail.documents.map((d) => [d.id, d]));
  return (
    <div className="mt-4">
      <h3 className="text-lg font-semibold">Documentos cargados</h3>
      <ul className="mt-2 space-y-2">
        {detail.pliegos.map((pliego) => {
          const linked = pliego.processDocumentId ? documents.get(pliego.processDocumentId) : undefined;
          return (
            <li key={pliego.id} className="rounded-md border border-divisor bg-superficie p-3">
              <p className="[overflow-wrap:anywhere]">
                <span className="font-semibold">{documentKeyLabel(pliego.documentKey)}</span>:{" "}
                {pliego.pageCount === 1 ? "1 página" : `${String(pliego.pageCount)} páginas`}
                {linked ? `, corresponde a «${linked.fileName}»` : ", sin documento de SECOP asociado"}.
              </p>
              {pliego.needsOcr ? (
                <p className="mt-1 text-sm font-semibold text-sin-evidencia">
                  No tiene texto seleccionable (parece escaneado): Licita aún no puede analizarlo.
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Ayuda breve para descargar el pliego en el navegador (RF-021): SECOP no permite descargarlo automáticamente. */
function DownloadHelp({ secopUrl }: { readonly secopUrl: string | null }) {
  return (
    <div className="mt-6">
      <h3 className="text-lg font-semibold">Cómo obtener el pliego</h3>
      <ol className="mt-2 max-w-prose list-decimal space-y-1 pl-6">
        <li>
          Abra el proceso en SECOP
          {secopUrl ? (
            <>
              {" "}
              (
              <a href={secopUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                Ver en SECOP
                <span className="sr-only"> (abre el proceso en otra pestaña)</span>
              </a>
              )
            </>
          ) : null}{" "}
          o use «Abrir en SECOP» en la lista de documentos.
        </li>
        <li>Si SECOP muestra una verificación de seguridad, complétela en su navegador.</li>
        <li>Descargue el pliego de condiciones definitivo y, si las hay, las adendas.</li>
        <li>Cárguelos aquí, uno por uno, e indique a qué documento de la lista corresponde cada uno.</li>
      </ol>
    </div>
  );
}

function NotFound() {
  return (
    <Problem title="No encontramos ese proceso" heading="h1">
      Puede que el enlace esté incompleto o que el proceso no sea del sector de tecnología.{" "}
      <Link href="/" className={LINK_CLASS}>
        Vuelva a la búsqueda
      </Link>
      .
    </Problem>
  );
}

function Problem({
  title,
  heading = "h1",
  children,
}: {
  readonly title: string;
  readonly heading?: "h1" | "h2";
  readonly children: ReactNode;
}) {
  const Heading = heading;
  return (
    <section aria-labelledby="problema" className="mt-6 rounded-md border border-divisor bg-superficie p-6">
      <Heading id="problema" className="text-2xl font-semibold">
        {title}
      </Heading>
      <p className="mt-2 max-w-prose">{children}</p>
    </section>
  );
}
