import type { TextareaHTMLAttributes } from "react";
import { CONTROL_CLASS, FieldShell } from "./field-shell";

export interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {
  readonly label: string;
  readonly hint?: string | undefined;
  readonly error?: string | undefined;
  readonly id?: string | undefined;
}

/** Texto de varias líneas con etiqueta, ayuda y error accesibles (ver FieldShell). */
export function TextAreaField({ label, hint, error, id, className = "", ...props }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className}>
      {(control) => <textarea {...control} className={`py-2 ${CONTROL_CLASS}`} {...props} />}
    </FieldShell>
  );
}
