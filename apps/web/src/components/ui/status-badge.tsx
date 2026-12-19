/**
 * Estado de un requisito frente al perfil de la empresa. Forma + texto + color: el color nunca es la única
 * señal (WCAG 1.4.1). Los nombres siguen el SRS: cumple, falta, sin evidencia y no determinable.
 */
export type RequirementStatus = "cumple" | "falta" | "sin-evidencia" | "no-determinable" | "no-aplica";

const STATUS: Record<RequirementStatus, { label: string; className: string; icon: React.ReactNode }> = {
  cumple: {
    label: "Cumple",
    className: "bg-cumple-suave text-cumple border-cumple",
    icon: <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" />,
  },
  falta: {
    label: "Falta",
    className: "bg-falta-suave text-falta border-falta",
    icon: <path d="M4 4 12 12M12 4 4 12" fill="none" stroke="currentColor" strokeWidth="2" />,
  },
  "sin-evidencia": {
    label: "Sin evidencia en el pliego",
    className: "bg-sin-evidencia-suave text-sin-evidencia border-sin-evidencia",
    icon: (
      <>
        <path d="M8 3v6" stroke="currentColor" strokeWidth="2" />
        <circle cx="8" cy="12.5" r="1.2" fill="currentColor" />
      </>
    ),
  },
  "no-determinable": {
    label: "No determinable",
    className: "bg-papel text-tinta-suave border-borde-control border-dashed",
    icon: <path d="M3 8h10" stroke="currentColor" strokeWidth="2" />,
  },
  /** Requisito que no aplica a la empresa (p. ej. umbral solo para quien no es mipyme): neutro, no es pendiente. */
  "no-aplica": {
    label: "No aplica",
    className: "bg-superficie text-tinta-suave border-divisor",
    icon: <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />,
  },
};

export interface StatusBadgeProps {
  readonly status: RequirementStatus;
  /** Texto distinto del predeterminado del estado (p. ej. «Requiere documento» con la forma de «sin evidencia»). */
  readonly label?: string | undefined;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const s = STATUS[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-sm font-semibold ${s.className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14">
        {s.icon}
      </svg>
      {label ?? s.label}
    </span>
  );
}
