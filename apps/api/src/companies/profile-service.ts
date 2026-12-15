import { validateCompanyProfile } from "@licita/domain";
import type { CompanyProfile, ProfileFieldError } from "@licita/domain";
import type { CompanyProfileRepository, StoredCompanyProfile } from "./profile-repository.ts";

/** Perfil validado listo para entregar (contrato de GET y PUT /companies/{id}/profile). */
export interface CompanyProfileView {
  readonly companyId: string;
  readonly companyName: string;
  readonly isSample: boolean;
  readonly version: number;
  readonly updatedAt: string;
  readonly profile: CompanyProfile;
}

export type ProfileResult =
  | { readonly kind: "ok"; readonly view: CompanyProfileView }
  | { readonly kind: "not-found" }
  | { readonly kind: "invalid-input"; readonly errors: readonly ProfileFieldError[] }
  /** El perfil guardado no cumple el esquema actual (p. ej. se guardó con una versión anterior). */
  | { readonly kind: "stored-invalid" };

/** Casos de uso del perfil de la empresa de ejemplo (CU-06; RF-034, RF-035 y RF-037). */
export class CompanyProfileService {
  readonly #repository: CompanyProfileRepository;
  readonly #sampleProfile: CompanyProfile;

  constructor(repository: CompanyProfileRepository, sampleProfile: CompanyProfile) {
    this.#repository = repository;
    this.#sampleProfile = sampleProfile;
  }

  async get(companyId: string): Promise<ProfileResult> {
    return toResult(await this.#repository.findSampleProfile(companyId));
  }

  async update(companyId: string, input: unknown): Promise<ProfileResult> {
    const validation = validateCompanyProfile(input);
    if (!validation.ok) return { kind: "invalid-input", errors: validation.errors };
    return toResult(await this.#repository.saveSampleProfile(companyId, validation.profile));
  }

  /** Restaura los valores de ejemplo (RF-037). Cuenta como un guardado: aumenta la versión. */
  async restoreSample(companyId: string): Promise<ProfileResult> {
    return toResult(await this.#repository.saveSampleProfile(companyId, this.#sampleProfile));
  }
}

function toResult(stored: StoredCompanyProfile | null): ProfileResult {
  if (stored === null) return { kind: "not-found" };
  const validation = validateCompanyProfile(stored.profile);
  if (!validation.ok) return { kind: "stored-invalid" };
  return {
    kind: "ok",
    view: {
      companyId: stored.companyId,
      companyName: stored.companyName,
      isSample: stored.isSample,
      version: stored.version,
      updatedAt: stored.updatedAt.toISOString(),
      profile: validation.profile,
    },
  };
}
