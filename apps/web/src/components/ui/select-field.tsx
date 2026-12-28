import type { SelectHTMLAttributes } from "react";
import { CONTROL_CLASS, FieldShell } from "./field-shell";

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> {
  readonly label: string;
  readonly hint?: string | undefined;
  readonly error?: string | undefined;
  readonly id?: string | undefined;
  readonly options: readonly { readonly value: string; readonly label: string }[];
}

/** Lista desplegable nativa (accesible por teclado y lector de pantalla sin código adicional). */
export function SelectField({ label, hint, error, id, className = "", options, ...props }: SelectFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className}>
      {(control) => (
        <select {...control} className={`min-h-11 w-full min-w-0 ${CONTROL_CLASS}`} {...props}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}
