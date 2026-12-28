/**
 * Fecha de corte del tope de retención (F8-T07). Aparte de `retention-service.ts` para que la carga del pliego y el
 * inicio del análisis la usen sin importar el servicio de retención (que ya importa `analysis-service.ts`).
 */

/** Resta meses de calendario en UTC; si el día no existe en el mes de destino, usa el último (31-mar → 28/29-feb). */
export function subtractMonths(date: Date, months: number): Date {
  const total = date.getUTCFullYear() * 12 + date.getUTCMonth() - months;
  const year = Math.floor(total / 12);
  const month = total - year * 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const result = new Date(date);
  result.setUTCFullYear(year, month, Math.min(date.getUTCDate(), lastDay));
  return result;
}

/**
 * Un proceso que cerró antes del tope (`now` menos `pliegoRetentionMonths`) ya venció: la próxima pasada de la
 * retención borraría sus PDF y análisis, así que no se aceptan cargas ni análisis nuevos (RET-02).
 */
export function isPastRetention(closingAt: Date | null, now: Date, pliegoRetentionMonths: number): boolean {
  return closingAt !== null && closingAt.getTime() < subtractMonths(now, pliegoRetentionMonths).getTime();
}
