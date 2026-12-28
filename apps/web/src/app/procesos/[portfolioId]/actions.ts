"use server";

import { isPortfolioId, isUuid, getAnalysis, startAnalysis } from "@/server/licita-api";
import type { AnalysisState } from "@/server/licita-api";

/**
 * Server actions del análisis (F6-T04; RF-022). Cualquiera puede invocarlas con un POST: los argumentos se validan
 * aquí y la API vuelve a validarlos. Next.js compara `Origin` con `Host` (CSRF). Solo devuelven lo que la interfaz
 * muestra: el estado, nunca el análisis completo (ese lo dibuja el servidor al recargar la ficha).
 */
export type AnalysisActionState =
  | {
      readonly ok: true;
      readonly id: string;
      readonly status: AnalysisState;
      readonly message: string | null;
      readonly reused?: boolean;
    }
  | { readonly ok: false; readonly message: string };

const UNAVAILABLE =
  "No se pudo conectar con la API de Licita. Verifique que esté en ejecución y vuelva a intentar.";

export async function startAnalysisAction(portfolioId: unknown): Promise<AnalysisActionState> {
  if (typeof portfolioId !== "string" || !isPortfolioId(portfolioId)) {
    return { ok: false, message: "No existe ese proceso." };
  }
  const result = await startAnalysis(portfolioId);
  if (result.ok) {
    return {
      ok: true,
      id: result.data.id,
      status: result.data.status,
      message: null,
      ...(result.data.reused ? { reused: true } : {}),
    };
  }
  if (result.kind === "unavailable") return { ok: false, message: UNAVAILABLE };
  return {
    ok: false,
    message: result.message ?? "La API no pudo iniciar el análisis. Intente de nuevo en un momento.",
  };
}

export async function analysisStatusAction(id: unknown): Promise<AnalysisActionState> {
  if (typeof id !== "string" || !isUuid(id)) return { ok: false, message: "No existe ese análisis." };
  const result = await getAnalysis(id);
  if (result.ok) {
    return { ok: true, id: result.data.id, status: result.data.status, message: result.data.message };
  }
  if (result.kind === "unavailable") return { ok: false, message: UNAVAILABLE };
  return { ok: false, message: result.message ?? "No se pudo consultar el estado del análisis." };
}
