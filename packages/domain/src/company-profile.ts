/**
 * Perfil de proponente (RUP) de la empresa: lo que el cálculo de compatibilidad compara contra el pliego.
 *
 * Fuente: SRS RF-034 y RF-035, docs/negocio/dominio.md §4.3 y §5.2, ADR-0013 (factores legales), ADR-0015
 * (captura manual) y LEG-07 / RNF-036: **sin datos de personas naturales**; los atributos de factores legales
 * son sí/no a nivel de empresa. La razón social y el NIT no forman parte del perfil (RNF-027: nunca se envían
 * al LLM).
 */
import { z } from "zod";

export const COMPANY_SIZES = ["micro", "pequeña", "mediana", "grande"] as const;
export type CompanySize = (typeof COMPANY_SIZES)[number];

/** Límites defensivos de tamaño (ASVS V5.1.4): el perfil es un formulario, no un almacén de documentos. */
export const PROFILE_LIMITS = {
  maxUnspscClasses: 100,
  maxExperience: 50,
  maxTextLength: 300,
} as const;

/** Clase UNSPSC (tercer nivel) en el formato de 8 dígitos de SECOP II: termina en «00», p. ej. 43233200. */
const UNSPSC_CLASS = /^\d{6}00$/;

/** Fecha de calendario «AAAA-MM-DD» que existe (rechaza 2026-02-30). */
const isoDate = z
  .string({ error: "Escriba una fecha." })
  .regex(/^(19[5-9]\d|20\d{2})-\d{2}-\d{2}$/, {
    error: "Use una fecha válida (AAAA-MM-DD) entre 1950 y 2099.",
  })
  .refine(
    (value) => {
      const date = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
    },
    { error: "Esa fecha no existe en el calendario." },
  );

/** Valores máximos plausibles: evitan desbordes al sumar en el cálculo de compatibilidad (SEC-005). */
const MAX_ABS_VALUE = 10_000_000;

const finiteNumber = (label: string, max = MAX_ABS_VALUE) =>
  z
    .number({ error: `${label}: escriba un número.` })
    .refine(Number.isFinite, { error: `${label}: escriba un número.` })
    .refine((n) => Math.abs(n) <= max, { error: `${label}: revise el valor; parece demasiado grande.` });

const nonNegative = (label: string, max = MAX_ABS_VALUE) =>
  finiteNumber(label, max).refine((n) => n >= 0, { error: `${label} no puede ser negativo.` });

/** Caracteres de control (incluido NUL, que PostgreSQL rechaza en jsonb; SEC-003). */
const CONTROL_CHARS = /\p{Cc}/u;

const unspscClass = z.string({ error: "Escriba un código UNSPSC." }).trim().regex(UNSPSC_CLASS, {
  error: "Use la clase UNSPSC de 8 dígitos terminada en 00 (p. ej. 43233200).",
});

const unspscClassList = (min: number) =>
  z
    .array(unspscClass)
    .min(min, { error: "Agregue al menos una clase UNSPSC." })
    .max(PROFILE_LIMITS.maxUnspscClasses, {
      error: `Máximo ${String(PROFILE_LIMITS.maxUnspscClasses)} clases UNSPSC.`,
    })
    .refine((codes) => new Set(codes).size === codes.length, { error: "Hay clases UNSPSC repetidas." });

const shortText = (label: string) =>
  z
    .string({ error: `Escriba ${label}.` })
    .trim()
    .min(1, { error: `Escriba ${label}.` })
    .max(PROFILE_LIMITS.maxTextLength, {
      error: `Máximo ${String(PROFILE_LIMITS.maxTextLength)} caracteres.`,
    })
    .refine((text) => !CONTROL_CHARS.test(text), {
      error: "Quite los caracteres especiales invisibles (saltos de línea, tabuladores o similares).",
    });

export const rupSchema = z
  .object({
    /** Fecha de la última renovación del RUP (a más tardar el quinto día hábil de abril). */
    renewalDate: isoDate,
    /** Fecha en que la renovación quedó en firme (10 días hábiles sin recurso; Ley 1150, art. 6). */
    finalityDate: isoDate,
    /** Año fiscal de los estados financieros que certifica el RUP. */
    fiscalYear: z
      .number({ error: "Escriba el año fiscal." })
      .int({ error: "El año fiscal es un número entero." })
      .min(2000, { error: "El año fiscal debe ser 2000 o posterior." })
      .max(2100, { error: "Revise el año fiscal." }),
  })
  .strict()
  .refine((rup) => rup.finalityDate >= rup.renewalDate, {
    error: "La fecha de firmeza no puede ser anterior a la renovación.",
    path: ["finalityDate"],
  });

/**
 * Cobertura de intereses: si los gastos de intereses son cero el RUP la reporta como **indeterminada**
 * y la regla la fija el pliego (dominio §4.3).
 */
export const interestCoverageSchema = z.union([
  nonNegative("La cobertura de intereses"),
  z.literal("undetermined"),
]);

export const financialSchema = z
  .object({
    /** Activo corriente / pasivo corriente. */
    liquidityIndex: nonNegative("El índice de liquidez", 1000),
    /** Pasivo total / activo total, como decimal (0,45 = 45 %). */
    debtRatio: nonNegative("El índice de endeudamiento", 100),
    interestCoverage: interestCoverageSchema,
  })
  .strict();

/** Rentabilidades como decimal (0,12 = 12 %). Pueden ser negativas cuando hubo pérdidas. */
export const organizationalSchema = z
  .object({
    returnOnEquity: finiteNumber("La rentabilidad del patrimonio", 100),
    returnOnAssets: finiteNumber("La rentabilidad del activo", 100),
  })
  .strict();

export const experienceSchema = z
  .object({
    /** Contratante: entidad o empresa para la que se ejecutó el contrato (persona jurídica). */
    contractingParty: shortText("el contratante"),
    object: shortText("el objeto del contrato"),
    endDate: isoDate,
    valueSmmlv: finiteNumber("El valor en SMMLV").refine((n) => n > 0, {
      error: "El valor en SMMLV debe ser mayor que cero.",
    }),
    unspscClasses: unspscClassList(1),
  })
  .strict();

/** Atributos de factores legales (ADR-0013), sí/no a nivel de empresa (LEG-07). */
export const scoringAttributesSchema = z
  .object({
    /** Emprendimiento o empresa de mujeres (Decreto 1082, art. 2.2.1.2.4.2.15). */
    womenEnterprise: z.boolean(),
    /** Empresa de personas con discapacidad (Decreto 287 de 2026). */
    disabilityEnterprise: z.boolean(),
    /** Multas o cláusulas penales impuestas en el último año (Ley 2195, art. 58: resta 2 %). */
    finesLastYear: z.boolean(),
    /** Ofrece servicios de origen nacional (Ley 816 de 2003: apoyo a la industria nacional). */
    nationalOriginServices: z.boolean(),
  })
  .strict();

export const companyProfileSchema = z
  .object({
    size: z.enum(COMPANY_SIZES, { error: "Elija el tamaño empresarial." }),
    rup: rupSchema,
    financial: financialSchema,
    organizational: organizationalSchema,
    unspscClasses: unspscClassList(1),
    experience: z.array(experienceSchema).max(PROFILE_LIMITS.maxExperience, {
      error: `Máximo ${String(PROFILE_LIMITS.maxExperience)} contratos.`,
    }),
    scoringAttributes: scoringAttributesSchema,
  })
  .strict();

export type CompanyProfile = z.infer<typeof companyProfileSchema>;
export type ExperienceEntry = z.infer<typeof experienceSchema>;

/** Error de validación de un campo, con su ruta en notación de puntos (p. ej. «experience.0.valueSmmlv»). */
export interface ProfileFieldError {
  readonly path: string;
  readonly message: string;
}

export type ProfileValidation =
  | { readonly ok: true; readonly profile: CompanyProfile }
  | { readonly ok: false; readonly errors: readonly ProfileFieldError[] };

/** Valida un perfil y devuelve los errores por campo en español (RF-035). */
export function validateCompanyProfile(input: unknown): ProfileValidation {
  const result = companyProfileSchema.safeParse(input);
  if (result.success) return { ok: true, profile: result.data };
  return {
    ok: false,
    errors: result.error.issues.map((issue) => ({
      path: issue.path.map(String).join("."),
      message: spanishMessage(issue),
    })),
  };
}

/** Mensajes para los casos que Zod genera sin pasar por los mensajes propios (claves desconocidas, tipos). */
function spanishMessage(issue: z.core.$ZodIssue): string {
  if (issue.code === "unrecognized_keys") return `Campos no admitidos: ${issue.keys.join(", ")}.`;
  if (issue.code === "invalid_type" && issue.message.startsWith("Invalid input"))
    return "Falta este dato o tiene un tipo inválido.";
  if (issue.code === "invalid_union")
    return "Escriba un número mayor o igual a cero o marque «indeterminado».";
  return issue.message;
}

/** Una empresa es mipyme si no es grande (Ley 590 de 2000, mod. Ley 905 de 2004). */
export function isMipyme(profile: Pick<CompanyProfile, "size">): boolean {
  return profile.size !== "grande";
}
