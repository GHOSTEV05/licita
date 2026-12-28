/**
 * Cita al pliego (ADR-0020): fragmento literal en tipografía de documento, folio de la página en el margen y
 * enlace al documento original en SECOP. Es el elemento que respalda cada afirmación de Licita.
 */
export interface CitationProps {
  readonly fragment: string;
  readonly page: number;
  /** Nombre del documento citado, p. ej. «Pliego definitivo». */
  readonly documentName: string;
  /**
   * URL del documento en SECOP; la arma Licita, nunca el modelo (modelo de amenazas, AM-04). `null` si SECOP no
   * publicó el enlace: se dice en texto en lugar de dejar un enlace roto.
   */
  readonly secopUrl: string | null;
  /** Si la cita no se pudo verificar literalmente contra la página (RF-027). */
  readonly unverified?: boolean;
}

export function Citation({ fragment, page, documentName, secopUrl, unverified = false }: CitationProps) {
  return (
    <figure className="grid grid-cols-[auto_1fr] gap-x-4">
      <div
        className="cifras mt-1 flex h-fit min-w-14 flex-col items-center rounded-sm border-2 border-sello px-2 py-1 text-sello"
        aria-hidden="true"
      >
        <span className="text-[0.7rem] leading-none">pág.</span>
        <span className="text-lg leading-tight font-bold">{page}</span>
      </div>
      <div className="min-w-0">
        <blockquote className="font-documento text-[1.0625rem] leading-relaxed text-tinta">
          <p className="max-w-[68ch] [overflow-wrap:anywhere]">«{fragment}»</p>
        </blockquote>
        <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-tinta-suave">
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {documentName}, <span className="cifras">página {page}</span>
          </span>
          {secopUrl ? (
            <a
              href={secopUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sello underline underline-offset-4"
            >
              Ver en SECOP
              <span className="sr-only"> (abre el documento en otra pestaña)</span>
            </a>
          ) : (
            <span>Sin enlace al documento en SECOP</span>
          )}
          {unverified ? (
            <span className="font-semibold text-sin-evidencia">
              Cita no verificada contra el texto de la página
            </span>
          ) : null}
        </figcaption>
      </div>
    </figure>
  );
}
