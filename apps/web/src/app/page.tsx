import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { formatCop, formatDateTime } from "@/lib/format";
import { SEARCH_KEYS, searchProcesses } from "@/server/licita-api";
import type { ProcessSummary, SearchParams } from "@/server/licita-api";

/**
 * Búsqueda de procesos de TI (F6-T03; SRS RF-008 a RF-011). Es un formulario GET: funciona sin JavaScript y los
 * filtros quedan en la URL. Los resultados se leen en cada visita, dentro de Suspense (cacheComponents).
 */
const MODALITIES = [
  "Mínima cuantía",
  "Selección Abreviada de Menor Cuantía",
  "Licitación pública",
  "Concurso de méritos abierto",
  "Contratación régimen especial",
  "Contratación directa",
  "Selección abreviada subasta inversa",
];

const ANALYSIS_LABELS: Record<string, string> = {
  "sin-analizar": "Sin analizar",
  "en-cola": "Análisis en cola",
  "en-proceso": "Analizando",
  completado: "Analizado",
  fallido: "Análisis fallido",
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function SearchPage({ searchParams }: PageProps) {
  return (
    <div className="max-w-4xl">
      <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance">
        Procesos de tecnología en SECOP II
      </h1>
      <p className="mt-4 max-w-prose text-lg text-tinta-suave">
        Busque por palabras del objeto y filtre por modalidad, presupuesto o ubicación. Abra un proceso para
        cargar su pliego y ver si su empresa cumple.
      </p>
      <Suspense fallback={<p className="mt-8 text-tinta-suave">Cargando la búsqueda…</p>}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({ searchParams }: PageProps) {
  const raw = await searchParams;
  const params: SearchParams = {};
  for (const key of SEARCH_KEYS) {
    const value = raw[key];
    if (typeof value === "string" && value.trim() !== "") params[key] = value;
  }
  const result = await searchProcesses(params);

  return (
    <>
      <SearchForm params={params} />
      {!result.ok ? (
        <section
          aria-labelledby="sin-resultados"
          className="mt-8 rounded-md border border-divisor bg-superficie p-6"
        >
          <h2 id="sin-resultados" className="text-lg font-semibold">
            {result.kind === "validation" ? "Revise los filtros" : "No se pudo consultar la búsqueda"}
          </h2>
          <p className="mt-2 text-tinta-suave">
            {result.kind === "validation"
              ? result.fieldErrors.map((e) => e.message).join(" ")
              : "La API de Licita no respondió. Verifique que esté en ejecución y vuelva a intentar."}
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-11 items-center font-semibold text-sello underline underline-offset-4"
          >
            Limpiar filtros
          </Link>
        </section>
      ) : (
        <Results
          params={params}
          total={result.data.total}
          page={result.data.page}
          pageSize={result.data.pageSize}
          items={result.data.items}
        />
      )}
    </>
  );
}

function SearchForm({ params }: { readonly params: SearchParams }) {
  return (
    <form
      method="get"
      action="/"
      role="search"
      aria-label="Buscar procesos"
      className="mt-8 space-y-6 rounded-md border border-divisor bg-superficie p-4 sm:p-6"
    >
      <TextField
        name="q"
        type="search"
        label="Palabras del objeto"
        hint="Por ejemplo: software, licencias, mesa de ayuda. No importan las tildes."
        defaultValue={params.q ?? ""}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <SelectField
          name="modality"
          label="Modalidad"
          defaultValue={params.modality ?? ""}
          options={[{ value: "", label: "Todas" }, ...MODALITIES.map((m) => ({ value: m, label: m }))]}
        />
        <TextField
          name="department"
          label="Departamento"
          autoComplete="off"
          defaultValue={params.department ?? ""}
        />
        <TextField
          name="minBudget"
          inputMode="numeric"
          label="Presupuesto mínimo (COP)"
          hint="Solo números, sin puntos."
          defaultValue={params.minBudget ?? ""}
        />
        <TextField
          name="maxBudget"
          inputMode="numeric"
          label="Presupuesto máximo (COP)"
          hint="Solo números, sin puntos."
          defaultValue={params.maxBudget ?? ""}
        />
        <TextField
          name="unspsc"
          inputMode="numeric"
          label="Código UNSPSC"
          hint="Segmento (43), familia (4323), clase (432332) o producto."
          defaultValue={params.unspsc ?? ""}
        />
        <SelectField
          name="open"
          label="Fecha de cierre"
          defaultValue={params.open ?? ""}
          options={[
            { value: "", label: "Todas" },
            { value: "true", label: "Solo con cierre desde hoy" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit">Buscar procesos</Button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-semibold text-sello underline underline-offset-4"
        >
          Limpiar filtros
        </Link>
      </div>
    </form>
  );
}

function Results(props: {
  readonly params: SearchParams;
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly items: readonly ProcessSummary[];
}) {
  const { params, total, page, pageSize, items } = props;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const linkTo = (target: number) => {
    const query = new URLSearchParams(
      Object.entries({ ...params, page: String(target) }).filter(([, v]) => v !== undefined) as [
        string,
        string,
      ][],
    );
    return `/?${query.toString()}`;
  };

  if (items.length === 0) {
    return (
      <section
        aria-labelledby="sin-resultados"
        className="mt-8 rounded-md border border-divisor bg-superficie p-6"
      >
        <h2 id="sin-resultados" className="text-lg font-semibold">
          No hay procesos con estos filtros
        </h2>
        <p className="mt-2 max-w-prose text-tinta-suave">
          Pruebe con menos palabras o quite algún filtro. Si la base está vacía, cargue procesos con{" "}
          <code>npm run ingest -w @licita/api</code>.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-11 items-center font-semibold text-sello underline underline-offset-4"
        >
          Limpiar filtros
        </Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="resultados" className="mt-10">
      <h2 id="resultados" className="text-xl font-semibold">
        {total === 1 ? "1 proceso" : `${total.toLocaleString("es-CO")} procesos`}
        {pages > 1 ? `, página ${String(page)} de ${String(pages)}` : ""}
      </h2>
      <ol className="mt-4 space-y-4">
        {items.map((item) => (
          <li key={item.portfolioId}>
            <article className="rounded-md border border-divisor bg-superficie p-4 sm:p-6">
              <h3 className="text-lg font-semibold">
                <Link
                  href={`/procesos/${item.portfolioId}`}
                  className="text-tinta underline-offset-4 hover:underline"
                >
                  {item.title}
                </Link>
              </h3>
              <p className="mt-1 text-tinta-suave">
                {item.entityName}
                {item.city ? `, ${item.city}` : ""}
              </p>
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="font-semibold">Modalidad</dt>
                <dd>{item.modality}</dd>
                <dt className="font-semibold">Presupuesto</dt>
                <dd className="cifras">
                  {item.basePriceCop === null ? "No informado" : formatCop(item.basePriceCop)}
                </dd>
                <dt className="font-semibold">Cierre</dt>
                <dd>{item.closingAt ? formatDateTime(new Date(item.closingAt)) : "Sin fecha en SECOP"}</dd>
                <dt className="font-semibold">Análisis</dt>
                <dd>{ANALYSIS_LABELS[item.analysisStatus] ?? item.analysisStatus}</dd>
              </dl>
              {item.isSpecialRegime ? (
                <p className="mt-3 inline-block rounded border border-sin-evidencia bg-sin-evidencia-suave px-2 py-0.5 text-sm font-semibold text-sin-evidencia">
                  Régimen especial
                </p>
              ) : null}
              {item.possiblyOutOfSector ? (
                <p className="mt-3 ml-2 inline-block rounded border border-sin-evidencia bg-sin-evidencia-suave px-2 py-0.5 text-sm font-semibold text-sin-evidencia">
                  Posiblemente fuera del sector TI
                </p>
              ) : null}
            </article>
          </li>
        ))}
      </ol>
      {pages > 1 ? (
        <nav aria-label="Páginas de resultados" className="mt-6 flex gap-4">
          {page > 1 ? (
            <Link
              href={linkTo(page - 1)}
              className="inline-flex min-h-11 items-center font-semibold text-sello underline underline-offset-4"
            >
              Página anterior
            </Link>
          ) : null}
          {page < pages ? (
            <Link
              href={linkTo(page + 1)}
              className="inline-flex min-h-11 items-center font-semibold text-sello underline underline-offset-4"
            >
              Página siguiente
            </Link>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}
