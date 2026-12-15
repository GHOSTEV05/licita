import Link from "next/link";

/**
 * Inicio. La búsqueda y el listado de procesos llegan en F6-T03; mientras tanto, la página explica el recorrido.
 * Es una secuencia real (encontrar, subir, revisar), por eso va numerada.
 */
const STEPS = [
  {
    title: "Encuentra un proceso de TI",
    body: "Licita trae de SECOP II los procesos abiertos de tecnología y los filtra por modalidad, cuantía y fecha de cierre.",
  },
  {
    title: "Sube el pliego",
    body: "Descarga el pliego desde SECOP en tu navegador y súbelo. Licita lee cada página y extrae requisitos, fechas y presupuesto.",
  },
  {
    title: "Mira qué te falta",
    body: "Compara el pliego con el perfil de tu empresa. Cada requisito muestra si cumples y la página del pliego que lo respalda.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance">
        Antes de preparar una oferta, sabe si puedes presentarte.
      </h1>
      <p className="mt-4 max-w-prose text-lg text-tinta-suave">
        Licita lee el pliego por ti y compara cada requisito habilitante con el RUP de tu empresa, con la cita
        a la página exacta.
      </p>

      <ol className="mt-10 space-y-6">
        {STEPS.map((step, index) => (
          <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-4">
            <span
              aria-hidden="true"
              className="cifras flex size-10 items-center justify-center rounded-full border-2 border-sello font-bold text-sello"
            >
              {index + 1}
            </span>
            <div>
              <h2 className="text-lg font-semibold">{step.title}</h2>
              <p className="mt-1 max-w-prose text-tinta-suave">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <section
        aria-labelledby="sin-procesos"
        className="mt-12 rounded-md border border-divisor bg-superficie p-6"
      >
        <h2 id="sin-procesos" className="text-lg font-semibold">
          Todavía no hay procesos cargados
        </h2>
        <p className="mt-2 max-w-prose text-tinta-suave">
          La búsqueda de procesos se activa cuando la ingesta de SECOP II esté conectada. Mientras tanto,
          puedes revisar los componentes de la interfaz.
        </p>
        <Link
          href="/diseno"
          className="mt-4 inline-flex min-h-11 items-center font-semibold text-sello underline underline-offset-4"
        >
          Ver el sistema de diseño
        </Link>
      </section>
    </div>
  );
}
