import type { ButtonHTMLAttributes } from "react";

type Variant = "principal" | "secundario" | "discreto";

const VARIANTS: Record<Variant, string> = {
  principal: "bg-sello text-white hover:bg-[#3f2d85] border border-sello",
  secundario: "bg-superficie text-tinta border border-borde-control hover:bg-papel",
  discreto:
    "bg-transparent text-sello border border-transparent underline underline-offset-4 hover:bg-sello-suave",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant;
}

/**
 * Botón con área mínima de 44 × 44 px (WCAG 2.5.8 exige 24 px; se usa 44 por uso táctil).
 * El texto dice exactamente qué pasa al pulsarlo («Analizar pliego», no «Enviar»).
 */
export function Button({ variant = "principal", className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
