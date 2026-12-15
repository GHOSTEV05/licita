"use server";

import { SAMPLE_COMPANY_ID } from "@licita/domain";
import type { ProfileFieldError } from "@licita/domain";
import { restoreSampleProfile, saveCompanyProfile } from "@/server/licita-api";
import type { ApiResult, CompanyProfileView } from "@/server/licita-api";

/**
 * Server actions del perfil (CU-06). Cualquiera puede invocarlas con un POST, así que:
 * - la empresa **no** viene del cliente: siempre es la empresa de ejemplo (no hay inicio de sesión en el MVP);
 * - el cuerpo no se confía: la API lo valida con el esquema del dominio y responde errores por campo;
 * - la respuesta lleva solo lo que la interfaz muestra.
 * Next.js compara Origin con Host (protección CSRF) y limita el cuerpo a 1 MB.
 */
export type ProfileActionState =
  | { readonly status: "idle" }
  | { readonly status: "saved" | "restored"; readonly view: CompanyProfileView }
  | { readonly status: "invalid"; readonly fieldErrors: readonly ProfileFieldError[] }
  | { readonly status: "error"; readonly message: string };

export async function saveProfileAction(
  profile: unknown,
  expectedVersion: unknown,
): Promise<ProfileActionState> {
  if (typeof expectedVersion !== "number" || !Number.isInteger(expectedVersion) || expectedVersion < 1) {
    return { status: "error", message: "Recargue la página e intente de nuevo." };
  }
  return toState(await saveCompanyProfile(SAMPLE_COMPANY_ID, profile, expectedVersion), "saved");
}

export async function restoreProfileAction(): Promise<ProfileActionState> {
  return toState(await restoreSampleProfile(SAMPLE_COMPANY_ID), "restored");
}

function toState(result: ApiResult<CompanyProfileView>, success: "saved" | "restored"): ProfileActionState {
  if (result.ok) return { status: success, view: result.data };
  switch (result.kind) {
    case "validation":
      return { status: "invalid", fieldErrors: result.fieldErrors };
    case "unavailable":
      return {
        status: "error",
        message:
          "No se pudo conectar con la API de Licita. Verifique que esté en ejecución y vuelva a intentar.",
      };
    case "not-found":
      return { status: "error", message: "La empresa de ejemplo no existe. Ejecute npm run db:setup." };
    case "version-conflict":
      return {
        status: "error",
        message:
          "Otra pestaña o persona guardó cambios en el perfil después de que usted lo abrió. Recargue la página para ver la versión actual; sus cambios sin guardar se perderán.",
      };
    case "stored-invalid":
    case "unexpected":
      return {
        status: "error",
        message: "La API no pudo guardar el perfil. Vuelva a intentar en un momento.",
      };
  }
}
