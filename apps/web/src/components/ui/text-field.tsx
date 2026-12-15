import { useId } from "react";
import type { InputHTMLAttributes } from "react";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  readonly label: string;
  readonly hint?: string;
  /** Mensaje que explica qué falló y cómo corregirlo. */
  readonly error?: string | undefined;
}

/**
 * Campo con etiqueta visible, ayuda y error asociados por aria-describedby (WCAG 1.3.1, 3.3.1, 3.3.2).
 * El error no depende del color: lleva el prefijo «Error:» y se anuncia al lector de pantalla.
 */
export function TextField({ label, hint, error, className = "", ...props }: TextFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-ayuda` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-tinta-suave">
          {hint}
        </p>
      ) : null}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="min-h-11 rounded-md border border-borde-control bg-superficie px-3 text-tinta aria-[invalid=true]:border-2 aria-[invalid=true]:border-falta"
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-semibold text-falta">
          <span className="sr-only">Error: </span>
          {error}
        </p>
      ) : null}
    </div>
  );
}
