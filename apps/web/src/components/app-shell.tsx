import Link from "next/link";
import { Suspense } from "react";
import { MainNav, MainNavLinks } from "./main-nav";

/**
 * Estructura de todas las páginas: salto al contenido, encabezado con navegación, contenido y pie con la
 * atribución de los datos de SECOP (LEG-24) y el aviso de que el resultado es una estimación (LEG-25).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-superficie focus:px-4 focus:py-2 focus:text-tinta"
      >
        Saltar al contenido
      </a>

      <header className="border-b border-divisor bg-superficie">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3">
          <Link href="/" className="flex items-baseline gap-2 text-tinta no-underline">
            <span className="text-xl font-bold tracking-tight">Licita</span>
            <span className="hidden text-sm text-tinta-suave sm:inline">contratación pública para pymes</span>
          </Link>
          {/* Fuera de Suspense, usePathname bloquea el prerenderizado de las rutas con parámetros. */}
          <Suspense fallback={<MainNavLinks pathname={null} />}>
            <MainNav />
          </Suspense>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-5 py-10 focus:outline-none">
        {children}
      </main>

      <footer className="border-t border-divisor">
        <div className="mx-auto max-w-6xl space-y-2 px-5 py-6 text-sm text-tinta-suave">
          <p className="max-w-prose">
            Datos de procesos: SECOP II, Agencia Nacional de Contratación Pública – Colombia Compra Eficiente,
            bajo{" "}
            <a className="text-tinta underline" href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">
              licencia CC BY-SA 4.0
            </a>
            . Licita normaliza y enriquece estos datos.
          </p>
          <p className="max-w-prose">
            Los análisis y la compatibilidad son estimaciones, no asesoría jurídica ni garantía de
            habilitación. Ante cualquier diferencia, prevalece el pliego publicado en SECOP.
          </p>
        </div>
      </footer>
    </>
  );
}
