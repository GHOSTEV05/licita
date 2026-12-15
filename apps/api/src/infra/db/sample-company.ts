/**
 * Empresa de ejemplo del MVP (SRS S-04): **sintética**, persona jurídica y sin datos personales.
 * Nombre y NIT son ficticios a propósito (el NIT 000000001 no es válido en Colombia).
 * Los campos del perfil siguen docs/negocio/dominio.md; el esquema validado llega en F5-T02.
 */
export const SAMPLE_COMPANY_ID = "00000000-0000-4000-8000-000000000001";

export const sampleCompany = {
  id: SAMPLE_COMPANY_ID,
  name: "Andina Digital Demo S.A.S. (empresa ficticia)",
  nit: "000000001-0",
  isSample: true,
  profile: {
    size: "pequeña",
    /** Clasificación UNSPSC del RUP (tercer nivel, clase). */
    unspscClasses: ["432332", "432322", "811115", "811121", "811122", "811118"],
    /** Indicadores del RUP con corte al 31 de diciembre del año anterior. */
    financial: {
      liquidityIndex: 2.1,
      debtRatio: 0.45,
      interestCoverage: 8.5,
      workingCapitalCop: 850_000_000,
      equityCop: 1_200_000_000,
    },
    organizational: {
      returnOnEquity: 0.12,
      returnOnAssets: 0.07,
    },
    /** Contratos acreditados en el RUP: valor en SMMLV y clases UNSPSC. */
    experience: [
      {
        reference: "EXP-01",
        object: "Desarrollo y soporte de un sistema de información misional",
        valueSmmlv: 1450,
        unspscClasses: ["811115", "811118"],
        endYear: 2024,
      },
      {
        reference: "EXP-02",
        object: "Servicio de mesa de ayuda y mantenimiento de infraestructura tecnológica",
        valueSmmlv: 980,
        unspscClasses: ["811121", "811122"],
        endYear: 2023,
      },
      {
        reference: "EXP-03",
        object: "Suministro e implementación de software de seguridad perimetral",
        valueSmmlv: 620,
        unspscClasses: ["432332"],
        endYear: 2025,
      },
    ],
    /** Atributos para factores de ponderación legales (ADR-0013). */
    scoringAttributes: {
      mipyme: true,
      womenEntrepreneurship: false,
      disabilityStaffPercent: 0,
      nationalIndustry: true,
    },
  },
} as const;
