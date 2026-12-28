import type { Citation as CitationData, PliegoExtraction } from "@licita/domain";
import type { ReactNode } from "react";
import { Citation } from "@/components/ui/citation";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCop, formatDateTime } from "@/lib/format";
import type { AnalysisElement, AnalysisView } from "@/server/licita-api";
import {
  DATE_KIND_LABELS,
  ELIGIBILITY_LABELS,
  ESTIMATION_NOTICE,
  FACTOR_TYPE_LABELS,
  INDIVIDUAL_BIDDER_NOTICE,
  REQUIREMENT_TYPE_LABELS,
  elementStatus,
  formatPoints,
  verdictBadge,
} from "./presentation";
import type { CitationSource, ShownVerdict } from "./presentation";

/**
 * Resultado del análisis en la ficha (F6-T04; RF-032, RF-039 a RF-044). Componente de servidor: todo texto del
 * pliego o del modelo se muestra como texto de React, que lo escapa (RNF-026); nunca como HTML ni como enlace.
 */
export interface CitationContext {
  readonly source: (documentKey: string) => CitationSource;
  readonly verified: (citation: CitationData) => boolean;
}

const STALE_PREFIX = "Análisis desactualizado";

export function AnalysisResult(props: {
  readonly analysis: AnalysisView;
  readonly cite: CitationContext;
  /** Avisos de Licita sobre los metadatos de SECOP (RF-031). */
  readonly metadataWarnings: readonly string[];
}) {
  const { analysis, cite, metadataWarnings } = props;
  const compatibility = analysis.compatibility;
  // El aviso de análisis desactualizado se muestra aparte, con el botón para volver a analizar.
  const analysisWarnings = analysis.warnings.filter((w) => !w.startsWith(STALE_PREFIX));
  const licitaWarnings = [...metadataWarnings, ...(compatibility?.warnings ?? [])];

  return (
    <div className="space-y-10">
      {compatibility ? (
        <>
          <Eligibility compatibility={compatibility} extraction={analysis.extraction} cite={cite} />
          <LegalScore legalScore={compatibility.legalScore} cite={cite} />
          <Missing missing={compatibility.missing} cite={cite} />
        </>
      ) : (
        <p className="rounded-md border border-divisor bg-superficie p-4">
          No se pudo calcular la compatibilidad: falta el perfil de la empresa. Revíselo en «Perfil de la
          empresa».
        </p>
      )}

      {licitaWarnings.length > 0 || analysisWarnings.length > 0 ? (
        <section aria-labelledby="avisos" className="space-y-4">
          <h3 id="avisos" className="text-xl font-semibold">
            Avisos
          </h3>
          {licitaWarnings.length > 0 ? (
            <ul className="list-disc space-y-2 pl-6">
              {licitaWarnings.map((warning) => (
                <li key={warning} className="max-w-prose [overflow-wrap:anywhere]">
                  {warning}
                </li>
              ))}
            </ul>
          ) : null}
          {analysisWarnings.length > 0 ? (
            <div>
              <h4 className="font-semibold">Avisos del análisis</h4>
              <GeneratedLabel />
              <ul className="mt-2 list-disc space-y-2 pl-6">
                {analysisWarnings.map((warning) => (
                  <li key={warning} className="max-w-prose [overflow-wrap:anywhere]">
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {analysis.extraction ? (
        <ExtractionView extraction={analysis.extraction} elements={analysis.elements} cite={cite} />
      ) : null}
    </div>
  );
}

/** Rótulo de los textos libres del modelo (descripciones, notas, avisos): no se verifican contra el pliego. */
export function GeneratedLabel() {
  return (
    <p className="mt-1 inline-block rounded border border-dashed border-borde-control px-1.5 text-sm text-tinta-suave">
      Texto generado por el análisis, no verificado
    </p>
  );
}

function Cite({ citation, cite }: { readonly citation: CitationData; readonly cite: CitationContext }) {
  const source = cite.source(citation.document);
  return (
    <Citation
      fragment={citation.quote}
      page={citation.page}
      documentName={
        citation.section ? `${source.documentName}, sección ${citation.section}` : source.documentName
      }
      secopUrl={source.url}
      unverified={!cite.verified(citation)}
    />
  );
}

type Compatibility = NonNullable<AnalysisView["compatibility"]>;

function Eligibility({
  compatibility,
  extraction,
  cite,
}: {
  readonly compatibility: Compatibility;
  readonly extraction: PliegoExtraction | null;
  readonly cite: CitationContext;
}) {
  const { status, requirements } = compatibility.eligibility;
  const summary = ELIGIBILITY_LABELS[status];
  const notes = new Map((extraction?.requirements ?? []).map((r) => [r.id, r.notes]));
  const notApplicable = requirements.filter((r) => (r.verdict as ShownVerdict) === "no-aplica");
  const applicable = requirements.filter((r) => (r.verdict as ShownVerdict) !== "no-aplica");
  return (
    <section aria-labelledby="habilitacion" className="space-y-4">
      <h3 id="habilitacion" className="text-xl font-semibold">
        Habilitación estimada
      </h3>
      <div className="space-y-2 rounded-md border border-divisor bg-papel p-4">
        <p className="max-w-prose">
          <strong>Aviso:</strong> {ESTIMATION_NOTICE}
        </p>
        <p className="max-w-prose">{INDIVIDUAL_BIDDER_NOTICE}</p>
      </div>
      <div
        className={`rounded-md border-2 p-4 ${
          status === "habilitado"
            ? "border-cumple bg-cumple-suave"
            : status === "no-habilitado"
              ? "border-falta bg-falta-suave"
              : "border-sello bg-sello-suave"
        }`}
      >
        <p className="text-lg font-bold text-tinta">
          <span className="sr-only">Resultado: </span>
          {summary.title}
        </p>
        <p className="mt-1 text-tinta">{summary.detail}</p>
      </div>
      {applicable.length === 0 ? (
        <p className="text-tinta-suave">
          El análisis no encontró requisitos habilitantes que apliquen a la empresa.
        </p>
      ) : (
        <ul className="space-y-4">
          {applicable.map((requirement) => (
            <RequirementItem
              key={requirement.id}
              requirement={requirement}
              note={notes.get(requirement.id)}
              cite={cite}
            />
          ))}
        </ul>
      )}
      {notApplicable.length > 0 ? (
        <div className="space-y-3">
          <h4 className="text-lg font-semibold">Requisitos que no aplican a su empresa</h4>
          <p className="max-w-prose text-tinta-suave">
            No cuentan para la habilitación ni para «Qué te falta». Se muestran para que pueda revisarlos en
            el pliego.
          </p>
          <ul className="space-y-4">
            {notApplicable.map((requirement) => (
              <RequirementItem
                key={requirement.id}
                requirement={requirement}
                note={notes.get(requirement.id)}
                cite={cite}
                muted
              />
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function RequirementItem(props: {
  readonly requirement: Compatibility["eligibility"]["requirements"][number];
  readonly note: string | undefined;
  readonly cite: CitationContext;
  readonly muted?: boolean;
}) {
  const { requirement, note, cite, muted = false } = props;
  // Bajo «Requisitos que no aplican» (h4) cada requisito es h5; en la lista principal, h4.
  const Heading = muted ? "h5" : "h4";
  const badge = verdictBadge(requirement.verdict as ShownVerdict);
  return (
    <li
      className={`rounded-md border p-4 sm:p-5 ${muted ? "border-dashed border-borde-control bg-papel" : "border-divisor bg-superficie"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <Heading className="min-w-0 font-semibold [overflow-wrap:anywhere]">
          <span className="text-tinta-suave">
            {requirement.id} · {REQUIREMENT_TYPE_LABELS[requirement.type] ?? requirement.type}:
          </span>{" "}
          {requirement.description}
        </Heading>
        <StatusBadge status={badge.status} label={badge.label} />
      </div>
      <GeneratedLabel />
      <p className="mt-3 max-w-prose">{requirement.explanation}</p>
      {requirement.profileData || requirement.gap ? (
        <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
          {requirement.profileData ? (
            <>
              <dt className="font-semibold">Dato del perfil usado</dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">{requirement.profileData}</dd>
            </>
          ) : null}
          {requirement.gap ? (
            <>
              <dt className="font-semibold">Brecha</dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">{requirement.gap}</dd>
            </>
          ) : null}
        </dl>
      ) : null}
      {note ? (
        <p className="mt-3 max-w-prose text-sm text-tinta-suave [overflow-wrap:anywhere]">
          Nota del análisis: {note}
        </p>
      ) : null}
      {requirement.citation ? (
        <div className="mt-4">
          <Cite citation={requirement.citation} cite={cite} />
        </div>
      ) : null}
    </li>
  );
}

function LegalScore({
  legalScore,
  cite,
}: {
  readonly legalScore: Compatibility["legalScore"];
  readonly cite: CitationContext;
}) {
  return (
    <section aria-labelledby="puntaje-legal" className="space-y-4">
      <h3 id="puntaje-legal" className="text-xl font-semibold">
        Puntaje legal estimado{" "}
        <span className="block text-base font-semibold text-tinta-suave sm:inline">— {legalScore.label}</span>
      </h3>
      <p className="cifras text-2xl font-bold">
        {formatPoints(legalScore.obtained)} de {formatPoints(legalScore.max)} puntos
      </p>
      <p className="max-w-prose text-tinta-suave">
        Suma solo los factores que fija la ley (industria nacional, mipyme, mujeres, discapacidad). El precio
        y la calidad dependen de su oferta y de la evaluación de la entidad.
      </p>
      {legalScore.deduction > 0 ? (
        <p className="max-w-prose">
          Incluye una resta de {formatPoints(legalScore.deduction)} puntos (2 %) por multas o cláusulas
          penales en el último año (Ley 2195 de 2022, art. 58).
        </p>
      ) : null}
      {legalScore.factors.length === 0 ? (
        <p className="text-tinta-suave">El pliego no trae factores legales en el análisis.</p>
      ) : (
        <ul className="space-y-4">
          {legalScore.factors.map((factor) => (
            <li key={factor.id} className="rounded-md border border-divisor bg-superficie p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h4 className="font-semibold">
                  <span className="text-tinta-suave">{factor.id} ·</span>{" "}
                  {FACTOR_TYPE_LABELS[factor.type] ?? factor.type}
                </h4>
                <p className="cifras font-semibold">
                  {formatPoints(factor.obtained)} de {formatPoints(factor.maxPoints)} puntos
                  <span className="sr-only">{factor.obtained > 0 ? " (obtenido)" : " (no obtenido)"}</span>
                </p>
              </div>
              <p className="mt-2 max-w-prose">{factor.explanation}</p>
              {factor.norm ? <p className="mt-1 text-sm text-tinta-suave">Norma: {factor.norm}</p> : null}
              {factor.citation ? (
                <div className="mt-4">
                  <Cite citation={factor.citation} cite={cite} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Missing({
  missing,
  cite,
}: {
  readonly missing: Compatibility["missing"];
  readonly cite: CitationContext;
}) {
  return (
    <section aria-labelledby="que-te-falta" className="space-y-4">
      <h3 id="que-te-falta" className="text-xl font-semibold">
        Qué te falta
      </h3>
      {missing.length === 0 ? (
        <p>Según el perfil, no le falta nada de lo que Licita puede verificar en este pliego.</p>
      ) : (
        <>
          <p className="max-w-prose text-tinta-suave">
            Primero lo que no cumple, luego lo que pide documentos, lo que no se pudo determinar y los
            factores legales no obtenidos. Las descripciones de los requisitos son texto generado por el
            análisis, no verificado.
          </p>
          <ol className="list-decimal space-y-4 pl-6">
            {missing.map((item, index) => (
              <li key={`${String(index)}-${item.text}`} className="pl-1">
                <p className="max-w-prose [overflow-wrap:anywhere]">{item.text}</p>
                {item.citation ? (
                  <div className="mt-3">
                    <Cite citation={item.citation} cite={cite} />
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

/** Lo que el análisis extrajo del pliego, agrupado por tipo, con todas sus citas (RF-032, RF-027). */
function ExtractionView({
  extraction,
  elements,
  cite,
}: {
  readonly extraction: PliegoExtraction;
  readonly elements: readonly AnalysisElement[];
  readonly cite: CitationContext;
}) {
  const byType = new Map<
    string,
    { requirement: PliegoExtraction["requirements"][number]; index: number }[]
  >();
  extraction.requirements.forEach((requirement, index) => {
    const list = byType.get(requirement.type) ?? [];
    list.push({ requirement, index });
    byType.set(requirement.type, list);
  });

  return (
    <section aria-labelledby="lo-que-dice" className="space-y-6">
      <div>
        <h3 id="lo-que-dice" className="text-xl font-semibold">
          Lo que dice el pliego
        </h3>
        <p className="mt-1 max-w-prose text-tinta-suave">
          Cada dato extraído con su fragmento literal y la página. Los marcados «cita no verificada» no
          cuentan para la compatibilidad.
        </p>
      </div>

      {extraction.budget ? (
        <Group title="Presupuesto">
          <Element path="budget" elements={elements} citations={extraction.budget.citations} cite={cite}>
            <p className="cifras font-semibold">{formatCop(extraction.budget.totalCop)}</p>
            {extraction.budget.lots?.length ? (
              <ul className="mt-1 text-sm">
                {extraction.budget.lots.map((lot) => (
                  <li key={lot.lot}>
                    Lote {lot.lot}: <span className="cifras">{formatCop(lot.amountCop)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Element>
        </Group>
      ) : null}

      {extraction.schedule.length > 0 ? (
        <Group title="Cronograma">
          {extraction.schedule.map((entry, index) => (
            <Element
              key={`${entry.kind}-${String(index)}`}
              path={`schedule.${String(index)}`}
              elements={elements}
              citations={entry.citations}
              cite={cite}
            >
              <p>
                <span className="font-semibold">{DATE_KIND_LABELS[entry.kind] ?? entry.kind}:</span>{" "}
                {formatDateTime(new Date(entry.value))}
              </p>
            </Element>
          ))}
        </Group>
      ) : null}

      {[...byType.entries()].map(([type, list]) => (
        <Group
          key={type}
          title={`Requisitos habilitantes: ${(REQUIREMENT_TYPE_LABELS[type] ?? type).toLowerCase()}`}
        >
          {list.map(({ requirement, index }) => (
            <Element
              key={requirement.id}
              path={`requirements.${String(index)}`}
              elements={elements}
              citations={requirement.citations}
              cite={cite}
            >
              <p className="[overflow-wrap:anywhere]">
                <span className="font-semibold">{requirement.id}:</span> {requirement.description}
                {requirement.appliesTo === "mipyme" ? " (umbral diferencial para mipymes)" : ""}
              </p>
              {requirement.notes ? (
                <p className="mt-1 text-sm [overflow-wrap:anywhere]">Nota: {requirement.notes}</p>
              ) : null}
              <GeneratedLabel />
              {requirement.ambiguous ? (
                <p className="mt-1 text-sm font-semibold text-sin-evidencia">
                  El texto admite más de una lectura.
                </p>
              ) : null}
            </Element>
          ))}
        </Group>
      ))}

      {extraction.scoringFactors.length > 0 ? (
        <Group title="Factores de ponderación">
          {extraction.scoringFactors.map((factor, index) => (
            <Element
              key={factor.id}
              path={`scoringFactors.${String(index)}`}
              elements={elements}
              citations={factor.citations}
              cite={cite}
            >
              <p>
                <span className="font-semibold">
                  {factor.id}: {FACTOR_TYPE_LABELS[factor.type] ?? factor.type}
                </span>
                , hasta <span className="cifras">{formatPoints(factor.maxPoints)}</span> puntos
              </p>
              {factor.description ? (
                <>
                  <p className="mt-1 text-sm [overflow-wrap:anywhere]">{factor.description}</p>
                  <GeneratedLabel />
                </>
              ) : null}
            </Element>
          ))}
        </Group>
      ) : null}

      {extraction.totalPoints ? (
        <Group title="Puntaje total del pliego">
          <Element
            path="totalPoints"
            elements={elements}
            citations={extraction.totalPoints.citations}
            cite={cite}
          >
            <p className="cifras font-semibold">{formatPoints(extraction.totalPoints.value)} puntos</p>
          </Element>
        </Group>
      ) : null}

      {extraction.pluralBidders ? (
        <Group title="Proponentes plurales (consorcios y uniones temporales)" note={INDIVIDUAL_BIDDER_NOTICE}>
          <Element
            path="pluralBidders"
            elements={elements}
            citations={extraction.pluralBidders.citations}
            cite={cite}
          >
            <p className="[overflow-wrap:anywhere]">{extraction.pluralBidders.summary}</p>
            <GeneratedLabel />
          </Element>
        </Group>
      ) : null}
    </section>
  );
}

function Group(props: { readonly title: string; readonly note?: string; readonly children: ReactNode }) {
  const { title, note, children } = props;
  return (
    <div className="space-y-3">
      <h4 className="text-lg font-semibold">{title}</h4>
      <ul className="space-y-4">{children}</ul>
      {note ? <p className="max-w-prose text-tinta-suave">{note}</p> : null}
    </div>
  );
}

function Element(props: {
  readonly path: string;
  readonly elements: readonly AnalysisElement[];
  readonly citations: readonly CitationData[];
  readonly cite: CitationContext;
  readonly children: ReactNode;
}) {
  const { path, elements, citations, cite, children } = props;
  const status = elementStatus(elements, path);
  const problems = elements.find((e) => e.path === path)?.problems ?? [];
  return (
    <li className="rounded-md border border-divisor bg-superficie p-4 sm:p-5">
      {children}
      {status === "unverified" ? (
        <p className="mt-2 text-sm font-semibold text-sin-evidencia">
          Cita no verificada: no cuenta para la compatibilidad.
        </p>
      ) : null}
      {status === "citation-only" ? (
        <div className="mt-2 text-sm text-sin-evidencia">
          <p className="font-semibold">
            El valor extraído no aparece en el texto citado: no cuenta para la compatibilidad.
          </p>
          {problems.length > 0 ? (
            <ul className="mt-1 list-disc pl-5">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <div className="mt-4 space-y-4">
        {citations.map((citation, index) => (
          <Cite
            key={`${citation.document}-${String(citation.page)}-${String(index)}`}
            citation={citation}
            cite={cite}
          />
        ))}
      </div>
    </li>
  );
}
