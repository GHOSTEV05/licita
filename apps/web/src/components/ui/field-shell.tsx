import { useId } from "react";
import type { ReactNode } from "react";

/** Atributos de accesibilidad que el control recibe de `FieldShell`. */
export interface FieldControlProps {
  readonly id: string;
  readonly "aria-invalid": true | undefined;
  readonly "aria-describedby": string | undefined;
}

export interface FieldShellProps {
  readonly label: string;
  readonly hint?: string | undefined;
  /** Mensaje que explica qué falló y cómo corregirlo. */
  readonly error?: string | undefined;
  /** Id explícito del control (p. ej. para enlazarlo desde un resumen de errores). */
  readonly id?: string | undefined;
  readonly className?: string | undefined;
  readonly children: (control: FieldControlProps) => ReactNode;
}

/**
 * Etiqueta visible, ayuda y error asociados al control por aria-describedby (WCAG 1.3.1, 3.3.1, 3.3.2).
 * El error no depende del color: lleva el prefijo «Error:» para el lector de pantalla.
 */
export function FieldShell({ label, hint, error, id, className = "", children }: FieldShellProps) {
  const generated = useId();
  const controlId = id ?? generated;
  const hintId = hint ? `${controlId}-ayuda` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <label htmlFor={controlId} className="font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-tinta-suave">
          {hint}
        </p>
      ) : null}
      {children({ id: controlId, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error ? (
        <p id={errorId} className="text-sm font-semibold text-falta">
          <span className="sr-only">Error: </span>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const CONTROL_CLASS =
  "rounded-md border border-borde-control bg-superficie px-3 text-tinta disabled:cursor-not-allowed disabled:bg-papel disabled:text-tinta-suave aria-[invalid=true]:border-2 aria-[invalid=true]:border-falta";
