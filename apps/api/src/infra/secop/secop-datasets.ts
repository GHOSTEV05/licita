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

/**
 * Columnas de procesos que usa el MVP (fuentes-secop.md §3). Excluye a propósito los datos del adjudicador
 * y del proveedor adjudicado, que pueden ser personas naturales (LEG-19, ADR-0021).
 */
export const PROCESS_COLUMNS: readonly string[] = [
  "id_del_proceso",
  "id_del_portafolio",
  "referencia_del_proceso",
  "entidad",
  "nit_entidad",
  "departamento_entidad",
  "ciudad_entidad",
  "nombre_del_procedimiento",
  "descripci_n_del_procedimiento",
  "fase",
  "fecha_de_publicacion_del",
  "fecha_de_ultima_publicaci",
  "fecha_de_recepcion_de",
  "precio_base",
  "modalidad_de_contratacion",
  "codigo_principal_de_categoria",
  "categorias_adicionales",
  "estado_del_procedimiento",
  "estado_de_apertura_del_proceso",
  "estado_resumen",
  "tipo_de_contrato",
  "urlproceso",
];

/** Columnas de documentos que usa el MVP. */
export const DOCUMENT_COLUMNS: readonly string[] = [
  "id_documento",
  "proceso",
  "nombre_archivo",
  "tamanno_archivo",
  "extensi_n",
  "fecha_carga",
  "url_descarga_documento",
];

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
    select: PROCESS_COLUMNS.join(","),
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
      select: DOCUMENT_COLUMNS.join(","),
      where: `proceso = ${soqlString(portfolioId)}`,
      order: "id_documento",
      // Tope de filas por conjunto: un proceso real tiene decenas de documentos (SEC-106).
      maxRows: 500,
    });
    result.push(...rows);
  }
  return result;
}
