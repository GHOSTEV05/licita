import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Citation } from "@/components/ui/citation";
import { StatusBadge } from "@/components/ui/status-badge";
import type { RequirementStatus } from "@/components/ui/status-badge";
import { TextField } from "@/components/ui/text-field";
import { formatCop, formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Sistema de diseño" };

const COLORS = [
  { token: "papel", hex: "#F4F6F6", use: "Fondo de la aplicación" },
  { token: "tinta", hex: "#14212B", use: "Texto principal" },
  { token: "tinta-suave", hex: "#4A5A66", use: "Texto secundario" },
  { token: "sello", hex: "#4F3A9E", use: "Único acento: acciones, foco y folios de cita" },
  { token: "cumple", hex: "#1E6B47", use: "Requisito cumplido" },
  { token: "falta", hex: "#A12A22", use: "Requisito que falta" },
  { token: "sin-evidencia", hex: "#835600", use: "Sin cita verificable" },
] as const;

// Ejemplos ilustrativos: no provienen de un pliego real.
const EXAMPLE_ROWS: { requirement: string; status: RequirementStatus }[] = [
  { requirement: "Índice de liquidez mayor o igual a 1,5", status: "cumple" },
  { requirement: "Experiencia en la clase UNSPSC 811121 por al menos 1.000 SMMLV", status: "falta" },
  { requirement: "Certificación ISO/IEC 27001 vigente", status: "sin-evidencia" },
  { requirement: "Capacidad residual", status: "no-determinable" },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-divisor py-10">
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Sistema de diseño</h1>
      <p className="mt-3 mb-4 max-w-prose text-lg text-tinta-suave">
        Componentes y reglas de la interfaz de Licita. Cumplen WCAG 2.2 AA: los contrastes se verifican en las
        pruebas automáticas y ningún estado depende solo del color.
      </p>

      <Section id="color" title="Color">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLORS.map((c) => (
            <li key={c.token} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="size-12 shrink-0 rounded border border-divisor"
                style={{ backgroundColor: c.hex }}
              />
              <span>
                <span className="block font-semibold">{c.token}</span>
                <span className="cifras block text-sm text-tinta-suave">
                  {c.hex} · {c.use}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="tipografia" title="Tipografía">
        <p className="max-w-prose">
          La interfaz usa Public Sans, diseñada para servicios de gobierno. Los fragmentos citados del pliego
          usan Source Serif 4: la tipografía de documento indica que esas son las palabras del pliego, no de
          Licita.
        </p>
        <dl className="cifras mt-5 grid max-w-lg grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr] sm:gap-y-2">
          <dt className="text-tinta-suave">Presupuesto oficial</dt>
          <dd className="font-semibold">{formatCop(6_867_359_166)}</dd>
          <dt className="text-tinta-suave">Cierre</dt>
          <dd className="font-semibold">{formatDateTime(new Date("2026-12-22T15:00:00-05:00"))}</dd>
        </dl>
      </Section>

      <Section id="estados" title="Estados de un requisito">
        <table className="w-full max-w-3xl border-collapse text-left">
          <caption className="mb-3 text-left text-sm text-tinta-suave">
            Ejemplo ilustrativo de la lista «qué te falta».
          </caption>
          <thead>
            <tr className="border-b border-borde-control">
              <th scope="col" className="py-2 pr-4 font-semibold">
                Requisito habilitante
              </th>
              <th scope="col" className="py-2 font-semibold">
                Tu empresa
              </th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_ROWS.map((row) => (
              <tr key={row.requirement} className="border-b border-divisor">
                <td className="py-3 pr-4">{row.requirement}</td>
                <td className="py-3">
                  <StatusBadge status={row.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section id="cita" title="Cita al pliego">
        <div className="max-w-3xl space-y-8">
          <Citation
            fragment="El proponente deberá acreditar un índice de liquidez mayor o igual a 1,5, calculado con la información del RUP vigente."
            page={34}
            documentName="Pliego definitivo (ejemplo ilustrativo)"
            secopUrl="https://community.secop.gov.co/"
          />
          <Citation
            fragment="Se otorgarán hasta 10 puntos al proponente que acredite certificación vigente en seguridad de la información."
            page={41}
            documentName="Pliego definitivo (ejemplo ilustrativo)"
            secopUrl="https://community.secop.gov.co/"
            unverified
          />
        </div>
      </Section>

      <Section id="formularios" title="Formularios y acciones">
        <form className="grid max-w-lg gap-5" aria-label="Ejemplo de formulario del perfil">
          <TextField
            label="Índice de liquidez"
            inputMode="decimal"
            hint="Tal como aparece en tu RUP vigente."
            defaultValue="2,1"
          />
          <TextField
            label="Patrimonio (COP)"
            inputMode="numeric"
            defaultValue="mil doscientos millones"
            error="Escribe el patrimonio solo con números, por ejemplo 1200000000."
          />
          <div className="flex flex-wrap gap-3">
            <Button type="button">Guardar perfil</Button>
            <Button type="button" variant="secundario">
              Descartar cambios
            </Button>
            <Button type="button" variant="discreto">
              Ver el RUP
            </Button>
          </div>
        </form>
      </Section>
    </div>
  );
}
