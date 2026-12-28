import type { PliegoPage, PliegoSection } from "@licita/domain";

/** Límites del PDF (RF-018). Vienen de la configuración: PDF_MAX_BYTES y PDF_MAX_PAGES. */
export interface PdfLimits {
  readonly maxBytes: number;
  readonly maxPages: number;
  /** Tiempo máximo de lectura; al vencer se termina el worker que lee el PDF (AM-06). */
  readonly maxMillis?: number;
}

/** Motivos de rechazo, con mensaje para la persona que cargó el archivo. */
export type PdfRejection =
  | "not-pdf"
  | "too-large"
  | "too-many-pages"
  | "encrypted"
  | "too-slow"
  | "too-heavy"
  | "unreadable"
  /** Hay demasiadas lecturas en curso o en espera (SEC-108): no es un problema del archivo; se reintenta. */
  | "busy";

export const PDF_REJECTION_MESSAGES: Record<PdfRejection, string> = {
  "not-pdf": "El archivo no es un PDF. Descargue el pliego desde SECOP II y cárguelo tal cual.",
  "too-large": "El PDF supera el tamaño máximo permitido.",
  "too-many-pages": "El PDF tiene más páginas de las que Licita analiza en la demo.",
  encrypted: "El PDF está protegido con contraseña o cifrado. Cargue una versión sin protección.",
  "too-slow": "El PDF tardó demasiado en leerse. Puede estar dañado o ser muy complejo.",
  "too-heavy": "El PDF necesita demasiada memoria para leerse. Puede estar dañado o manipulado.",
  unreadable: "No se pudo leer el PDF. Puede estar dañado; descárguelo de nuevo desde SECOP II.",
  busy: "Licita está leyendo otros PDF en este momento. Vuelva a cargar el archivo en un minuto.",
};

export type PdfReadResult =
  | {
      readonly ok: true;
      readonly pageCount: number;
      readonly pages: readonly PliegoPage[];
      readonly sections: readonly PliegoSection[];
      /** El PDF no tiene capa de texto suficiente: requiere OCR, que no está en el MVP (RF-020). */
      readonly needsOcr: boolean;
    }
  | { readonly ok: false; readonly reason: PdfRejection };

/**
 * Puerto de lectura de PDF (F5-T03). El contenido es **no confiable**: puede venir manipulado para atacar
 * el lector (AM-06) o el LLM (AM-01). Las implementaciones no ejecutan JavaScript ni formularios del PDF.
 */
export interface PdfReader {
  read(bytes: Uint8Array, limits: PdfLimits): Promise<PdfReadResult>;
}
