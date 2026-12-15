/**
 * Consultas a los conjuntos de SECOP II que usa el MVP (docs/datos/fuentes-secop.md §2).
 */
import { IT_SEGMENTS } from "@licita/domain";
import type { SodaClient, SodaRow } from "./soda-client.ts";
import { soqlString } from "./soda-client.ts";

export const PROCESSES_DATASET = "p6dx-8zbt";

/** «SECOP II - Archivos Descarga», un conjunto por año de carga. El más reciente primero. */
export const DOCUMENT_DATASETS: readonly { readonly fromYear: number; readonly id: string }[] = [
  { fromYear: 2026, id: "dmgg-8hin" },
  { fromYear: 2025, id: "h4m3-b4e2" },
  { fromYear: 2024, id: "nbae-kzan" },
  { fromYear: 2023, id: "3skv-9na7" },
  { fromYear: 2022, id: "kgcd-kt7i" },
  { fromYear: 0, id: "f8va-cf4m" },
];

const PORTFOLIO_ID = /^CO1\.BDOS\.\d+$/;

/** Fecha en el formato de SoQL (sin zona horaria; SECOP publica en hora de Colombia). */
export function soqlDate(date: Date): string {
  return soqlString(date.toISOString().slice(0, 19));
}

/** Procesos del sector TI (UNSPSC principal en los segmentos del MVP) publicados o actualizados desde `since`. */
export function itProcessesSince(client: SodaClient, since: Date, maxRows?: number): AsyncGenerator<SodaRow> {
  const segments = IT_SEGMENTS.map(
    (segment) => `starts_with(codigo_principal_de_categoria, ${soqlString(`V1.${segment}`)})`,
  ).join(" OR ");
  return client.rows(PROCESSES_DATASET, {
    where: `fecha_de_ultima_publicaci >= ${soqlDate(since)} AND (${segments})`,
    order: "id_del_proceso",
    ...(maxRows === undefined ? {} : { maxRows }),
  });
}

/**
 * Documentos de un proceso. Consulta los conjuntos desde el año de publicación hacia el más reciente,
 * porque un proceso puede tener documentos cargados en varios años.
 */
export async function documentsOfProcess(
  client: SodaClient,
  portfolioId: string,
  publishedYear: number,
): Promise<SodaRow[]> {
  if (!PORTFOLIO_ID.test(portfolioId))
    throw new Error(`Identificador de portafolio inválido: ${portfolioId}`);
  const datasets = DOCUMENT_DATASETS.filter((d, i) => {
    const next = DOCUMENT_DATASETS[i - 1];
    return next === undefined || next.fromYear > publishedYear;
  });
  const result: SodaRow[] = [];
  for (const dataset of datasets) {
    const rows = await client.all(dataset.id, {
      where: `proceso = ${soqlString(portfolioId)}`,
      order: "id_documento",
    });
    result.push(...rows);
  }
  return result;
}
