import { SAMPLE_COMPANY_ID } from "@licita/domain";
import type { CompanyProfile } from "@licita/domain";

export { SAMPLE_COMPANY_ID };

/**
 * Empresa de ejemplo del MVP (SRS S-04): **sintética**, persona jurídica y sin datos personales.
 * Nombre y NIT son ficticios a propósito (el NIT 000000001 no es válido en Colombia).
 * El perfil cumple `companyProfileSchema` (packages/domain); «Restaurar valores de ejemplo» vuelve a él (RF-037).
 *
 * Perfil de ejemplo: pyme de software y servicios TI con indicadores holgados y tres contratos acreditados.
 */
export const sampleProfile: CompanyProfile = {
  size: "pequeña",
  rup: { renewalDate: "2026-04-03", finalityDate: "2026-04-21", fiscalYear: 2025 },
  financial: { liquidityIndex: 2.1, debtRatio: 0.45, interestCoverage: 8.5 },
  organizational: { returnOnEquity: 0.12, returnOnAssets: 0.07 },
  unspscClasses: ["43233200", "43232200", "81111500", "81112100", "81112200", "81111800"],
  experience: [
    {
      contractingParty: "Entidad territorial de ejemplo",
      object: "Desarrollo y soporte de un sistema de información misional",
      endDate: "2024-11-30",
      valueSmmlv: 1450,
      unspscClasses: ["81111500", "81111800"],
    },
    {
      contractingParty: "Establecimiento público de ejemplo",
      object: "Servicio de mesa de ayuda y mantenimiento de infraestructura tecnológica",
      endDate: "2023-12-15",
      valueSmmlv: 980,
      unspscClasses: ["81112100", "81112200"],
    },
    {
      contractingParty: "Empresa social del Estado de ejemplo",
      object: "Suministro e implementación de software de seguridad perimetral",
      endDate: "2025-06-30",
      valueSmmlv: 620,
      unspscClasses: ["43233200"],
    },
  ],
  scoringAttributes: {
    womenEnterprise: false,
    disabilityEnterprise: false,
    finesLastYear: false,
    nationalOriginServices: true,
  },
};

export const sampleCompany = {
  id: SAMPLE_COMPANY_ID,
  name: "Andina Digital Demo S.A.S. (empresa ficticia)",
  nit: "000000001-0",
  isSample: true,
  profile: sampleProfile,
} as const;
