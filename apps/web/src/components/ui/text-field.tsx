import type { InputHTMLAttributes } from "react";
import { CONTROL_CLASS, FieldShell } from "./field-shell";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  readonly label: string;
  readonly hint?: string | undefined;
  /** Mensaje que explica qué falló y cómo corregirlo. */
  readonly error?: string | undefined;
  readonly id?: string | undefined;
}

/** Campo de una línea con etiqueta, ayuda y error accesibles (ver FieldShell). */
export function TextField({ label, hint, error, id, className = "", ...props }: TextFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className}>
      {(control) => <input {...control} className={`min-h-11 ${CONTROL_CLASS}`} {...props} />}
    </FieldShell>
  );
}
