import type { CompanyProfile } from "@licita/domain";

/**
 * Perfil tal como está guardado. `profile` es `unknown` porque viene de una columna JSONB: el servicio lo
 * valida con `companyProfileSchema` antes de usarlo (un perfil guardado con un esquema anterior no se
 * entrega como si fuera válido).
 */
export interface StoredCompanyProfile {
  readonly companyId: string;
  readonly companyName: string;
  readonly isSample: boolean;
  readonly profile: unknown;
  /** Aumenta en 1 en cada guardado; sirve para invalidar compatibilidades calculadas (RF-045). */
  readonly version: number;
  readonly updatedAt: Date;
}

/**
 * Puerto de persistencia del perfil (ADR-0002, puertos y adaptadores).
 * En el MVP solo existen empresas de ejemplo y no hay inicio de sesión: las implementaciones **solo**
 * devuelven o modifican empresas con `isSample = true`. Cualquier otra empresa se trata como inexistente
 * (evita que el MVP sin autenticación exponga perfiles reales; AM-05).
 */
export interface CompanyProfileRepository {
  findSampleProfile(companyId: string): Promise<StoredCompanyProfile | null>;
  /**
   * Reemplaza el perfil y aumenta la versión. Con `expectedVersion`, solo guarda si la versión actual es esa
   * (control optimista: dos pestañas no se pisan los cambios en silencio).
   */
  saveSampleProfile(
    companyId: string,
    profile: CompanyProfile,
    expectedVersion?: number,
  ): Promise<SaveProfileResult>;
}

export type SaveProfileResult =
  | { readonly kind: "saved"; readonly stored: StoredCompanyProfile }
  | { readonly kind: "not-found" }
  | { readonly kind: "version-conflict" };
