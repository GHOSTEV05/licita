import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { formatCop, formatDateTime } from "@/lib/format";
import { filterFieldId, groupFieldErrors, readSearchParams } from "@/features/search/filters";
import type { SearchKey } from "@/features/search/filters";
import { searchProcesses } from "@/server/licita-api";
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
        Busque por palabras del objeto y filtre por modalidad, régimen, presupuesto, ubicación o fechas de
        publicación y de cierre. Abra un proceso para cargar su pliego y ver si su empresa cumple.
      </p>
      <Suspense fallback={<p className="mt-8 text-tinta-suave">Cargando la búsqueda…</p>}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({ searchParams }: PageProps) {
  const params = readSearchParams(await searchParams);
  const result = await searchProcesses(params);
  const errors = !result.ok && result.kind === "validation" ? groupFieldErrors(result.fieldErrors) : null;

  return (
    <>
      <SearchForm params={params} errors={errors?.byField ?? {}} />
      {!result.ok ? (
        <section
          aria-labelledby="sin-resultados"
          className="mt-8 rounded-md border border-divisor bg-superficie p-6"
        >
          <h2 id="sin-resultados" className="text-lg font-semibold">
            {errors ? "Revise los filtros" : "No se pudo consultar la búsqueda"}
          </h2>
          {errors ? (
            <ul className="mt-2 list-disc space-y-1 pl-6 text-tinta-suave">
              {errors.all.map(({ key, message }) => (
                <li key={`${key ?? ""}:${message}`}>
                  {key ? (
                    <a href={`#${filterFieldId(key)}`} className="text-sello underline underline-offset-4">
                      {message}
                    </a>
                  ) : (
                    message
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-tinta-suave">
              La API de Licita no respondió. Verifique que esté en ejecución y vuelva a intentar.
            </p>
          )}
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

const DATE_HINT = "Formato AAAA-MM-DD, por ejemplo 2026-12-21.";

function SearchForm({
  params,
  errors,
}: {
  readonly params: SearchParams;
  readonly errors: Partial<Record<SearchKey, string>>;
}) {
  /** Nombre, id, valor y error de un filtro: el error queda asociado a su campo (WCAG 3.3.1). */
  const field = (key: SearchKey) => ({
    name: key,
    id: filterFieldId(key),
    defaultValue: params[key] ?? "",
    error: errors[key],
  });
  const dateField = (key: SearchKey, label: string) => (
    <TextField {...field(key)} label={label} hint={DATE_HINT} autoComplete="off" />
  );

  return (
    <form
      method="get"
      action="/"
      role="search"
      aria-label="Buscar procesos"
      className="mt-8 space-y-6 rounded-md border border-divisor bg-superficie p-4 sm:p-6"
    >
      <TextField
        {...field("q")}
        type="search"
        label="Palabras del objeto"
        hint="Por ejemplo: software, licencias, mesa de ayuda. No importan las tildes."
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <SelectField
          {...field("modality")}
          label="Modalidad"
          options={[{ value: "", label: "Todas" }, ...MODALITIES.map((m) => ({ value: m, label: m }))]}
        />
        <SelectField
          {...field("regime")}
          label="Régimen"
          options={[
            { value: "", label: "Todos" },
            { value: "general", label: "Solo régimen general" },
            { value: "especial", label: "Solo régimen especial" },
          ]}
        />
        <TextField {...field("department")} label="Departamento" autoComplete="off" />
        <TextField {...field("city")} label="Ciudad o municipio" autoComplete="off" />
        <TextField
          {...field("minBudget")}
          inputMode="numeric"
          label="Presupuesto mínimo (COP)"
          hint="Solo números, sin puntos."
        />
        <TextField
          {...field("maxBudget")}
          inputMode="numeric"
          label="Presupuesto máximo (COP)"
          hint="Solo números, sin puntos."
        />
        <TextField
          {...field("unspsc")}
          inputMode="numeric"
          label="Código UNSPSC"
          hint="Segmento (43), familia (4323), clase (432332) o producto."
        />
      </div>
      <fieldset className="space-y-6">
        <legend className="text-lg font-semibold">Fechas</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          {dateField("publishedFrom", "Publicación desde")}
          {dateField("publishedTo", "Publicación hasta")}
          {dateField("closingFrom", "Cierre desde")}
          {dateField("closingTo", "Cierre hasta")}
          <SelectField
            {...field("open")}
            label="Estado del cierre"
            options={[
              { value: "", label: "Todos" },
              { value: "true", label: "Solo con cierre desde hoy" },
            ]}
          />
        </div>
      </fieldset>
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
