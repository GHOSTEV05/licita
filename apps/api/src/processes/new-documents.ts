/**
 * Documentos nuevos de un proceso seguido (F4-T06; ADR-0029): pliegos definitivos o adendas que Licita vio en
 * SECOP **después** de que la persona cargó el primer pliego del proceso, y que aún no ha cargado. La ficha los
 * muestra con su enlace a SECOP para que la persona los descargue y los cargue; Licita no los descarga.
 */

/** Tipos de documento que pueden cambiar los requisitos del pliego. */
export const FOLLOWED_KINDS: readonly string[] = ["adenda", "pliego_definitivo"];

interface KnownDocument {
  readonly id: string;
  readonly kind: string;
  /** Cuándo lo vio Licita por primera vez en la lista de SECOP. */
  readonly createdAt: Date;
}

interface UploadedFile {
  readonly processDocumentId: string | null;
  readonly createdAt: Date;
}

export function newDocumentsAfterUpload<D extends KnownDocument>(
  documents: readonly D[],
  files: readonly UploadedFile[],
): D[] {
  if (files.length === 0) return [];
  const followingSince = Math.min(...files.map((f) => f.createdAt.getTime()));
  const uploaded = new Set(files.map((f) => f.processDocumentId).filter((id) => id !== null));
  return documents.filter(
    (d) => FOLLOWED_KINDS.includes(d.kind) && !uploaded.has(d.id) && d.createdAt.getTime() > followingSince,
  );
}
