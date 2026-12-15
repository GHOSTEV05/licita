import { useId } from "react";
import type { InputHTMLAttributes } from "react";

export interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> {
  readonly label: string;
  readonly hint?: string | undefined;
  readonly error?: string | undefined;
  readonly id?: string | undefined;
}

/**
 * Casilla con la etiqueta a la derecha y el área táctil de toda la fila (WCAG 2.5.8).
 * La ayuda queda asociada por aria-describedby.
 */
export function CheckboxField({ label, hint, error, id, className = "", ...props }: CheckboxFieldProps) {
  const generated = useId();
  const controlId = id ?? generated;
  const hintId = hint ? `${controlId}-ayuda` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`grid grid-cols-[1.5rem_1fr] gap-x-3 ${className}`}>
      <input
        id={controlId}
        type="checkbox"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="mt-1 size-5 accent-sello"
        {...props}
      />
      <label htmlFor={controlId} className="min-h-6 font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="col-start-2 text-sm text-tinta-suave">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="col-start-2 text-sm font-semibold text-falta">
          <span className="sr-only">Error: </span>
          {error}
        </p>
      ) : null}
    </div>
  );
}
