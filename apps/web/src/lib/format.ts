/** Formatos de Colombia para montos y fechas (SECOP publica en hora de Colombia, UTC−5). */

const COP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const DATE_TIME = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

const DATE = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "America/Bogota" });

export function formatCop(value: number): string {
  return COP.format(value);
}

/** Une «p. m.» / «a. m.» con espacios de no separación para que no se partan al final de línea. */
function keepMeridiemTogether(text: string): string {
  return text.replace(/\s([ap])\.\s?m\./g, "\u00a0$1.\u00a0m.");
}

export function formatDateTime(date: Date): string {
  return keepMeridiemTogether(DATE_TIME.format(date));
}

export function formatDate(date: Date): string {
  return DATE.format(date);
}

/** Días completos que faltan para el cierre (negativo si ya cerró). */
export function daysUntil(closing: Date, now: Date): number {
  return Math.floor((closing.getTime() - now.getTime()) / 86_400_000);
}
