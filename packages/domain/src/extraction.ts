/**
 * Esquema de la salida estructurada del análisis de un pliego (F5-T02; SRS RF-023 a RF-030).
 *
 * - Todo elemento lleva al menos una cita con documento, página y fragmento literal (RF-026). La cita se
 *   verifica después contra el texto del PDF (`verifyCitation`, RF-027); el LLM no decide si es válida.
 * - Está alineado con el formato del conjunto dorado (evals/guia-anotacion.md) para que el runner de evals
 *   (F5-T08) compare campo por campo.
 * - Es independiente de cómo se modelen cuentas y empresas (D-026): describe solo el pliego.
 * - La versión del esquema se guarda con cada análisis y forma parte de la clave de caché (RNF-031).
 */
import { z } from "zod";

export const EXTRACTION_SCHEMA_VERSION = 1;

/** RF-027: 🟡 PROVISIONAL, 20 caracteres como mínimo (evita coincidencias triviales). */
export const MIN_QUOTE_LENGTH = 20;
export const MAX_QUOTE_LENGTH = 400;

export const citationSchema = z
  .object({
    /** Clave del documento analizado: «pliego», «adenda-1», «invitacion»… */
    document: z.string().min(1).max(40),
    /** Página física del PDF, desde 1. */
    page: z.number().int().min(1).max(5000),
    /** Numeración de la sección si el pliego la muestra («4.2.1»). */
    section: z.string().max(40).optional(),
    /** Fragmento literal del pliego que respalda el elemento. */
    quote: z.string().min(MIN_QUOTE_LENGTH).max(MAX_QUOTE_LENGTH),
  })
  .strict();

const citations = z
  .array(citationSchema)
  .min(1, { error: "Cada elemento necesita al menos una cita (RF-026)." })
  .max(5);

export const REQUIREMENT_TYPES = [
  "juridico",
  "financiero",
  "organizacional",
  "tecnico",
  "experiencia",
] as const;

/** Indicadores del RUP que se pueden comparar con el perfil; `workingCapital` y `other` quedan como «No determinable». */
export const INDICATORS = [
  "liquidityIndex",
  "debtRatio",
  "interestCoverage",
  "returnOnEquity",
  "returnOnAssets",
  "workingCapital",
  "other",
] as const;

export const indicatorRuleSchema = z
  .object({
    indicator: z.enum(INDICATORS),
    comparator: z.enum([">=", ">", "<=", "<"]),
    /** Umbral en decimal (0,6, no 60 %); para capital de trabajo, en pesos o en % del presupuesto según `unit`. */
    threshold: z.number(),
    unit: z.enum(["ratio", "cop", "percent-budget"]).default("ratio"),
    /** Regla del pliego para la cobertura de intereses indeterminada (sin gastos de intereses), si la trae. */
    undeterminedPasses: z.boolean().optional(),
  })
  .strict();

export const experienceRuleSchema = z
  .object({
    /** Clases UNSPSC exigidas, 8 dígitos terminados en 00. */
    unspscClasses: z.array(z.string().regex(/^\d{6}00$/)).max(50),
    /** `any`: cada contrato en al menos una de las clases; `all`: entre todos cubren todas las clases. */
    classMatch: z.enum(["any", "all"]),
    /** Valor mínimo acumulado: en SMMLV, o fracción del presupuesto (1 = 100 %). */
    minValue: z.number().min(0),
    valueBasis: z.enum(["smmlv", "percent-budget"]),
    maxContracts: z.number().int().min(1).max(100).optional(),
  })
  .strict();

export const requirementSchema = z
  .object({
    id: z.string().regex(/^R-\d{2,3}$/),
    type: z.enum(REQUIREMENT_TYPES),
    description: z.string().min(3).max(400),
    rule: indicatorRuleSchema.optional(),
    experience: experienceRuleSchema.optional(),
    /**
     * A quién aplica: `mipyme` si es un umbral diferencial para mipymes (Decreto 1082, art. 2.2.1.2.4.2.18); si se
     * omite, aplica a todos los proponentes (RF-048).
     */
    appliesTo: z.enum(["todos", "mipyme"]).optional(),
    /** Lotes a los que aplica; si se omite, aplica a todos. */
    lots: z.array(z.string().max(20)).max(50).optional(),
    /** El texto admite más de una lectura; la explicación va en `notes`. */
    ambiguous: z.boolean().optional(),
    notes: z.string().max(400).optional(),
    citations,
  })
  .strict()
  .refine((r) => r.type !== "experiencia" || r.experience !== undefined, {
    error: "Un requisito de experiencia necesita su regla (clases, valor mínimo y base).",
    path: ["experience"],
  });

export const SCORING_FACTOR_TYPES = [
  "precio",
  "calidad",
  "industria-nacional",
  "mujeres",
  "mipyme",
  "discapacidad",
  "otro",
] as const;

export const scoringFactorSchema = z
  .object({
    id: z.string().regex(/^F-\d{2,3}$/),
    type: z.enum(SCORING_FACTOR_TYPES),
    description: z.string().min(3).max(300).optional(),
    maxPoints: z.number().min(0).max(10_000),
    citations,
  })
  .strict();

export const DATE_KINDS = [
  "cierre",
  "pliego-definitivo",
  "observaciones",
  "audiencia",
  "evaluacion",
  "adjudicacion",
  "otro",
] as const;

/** Fecha y hora con zona (Colombia, −05:00), p. ej. 2026-12-18T10:00:00-05:00. */
const zonedDateTime = z.iso.datetime({ offset: true });

export const scheduleEntrySchema = z
  .object({
    kind: z.enum(DATE_KINDS),
    value: zonedDateTime,
    citations,
  })
  .strict();

export const budgetSchema = z
  .object({
    totalCop: z.number().min(0).max(1e15),
    lots: z
      .array(z.object({ lot: z.string().max(20), amountCop: z.number().min(0).max(1e15) }).strict())
      .max(50)
      .optional(),
    citations,
  })
  .strict();

export const pliegoExtractionSchema = z
  .object({
    schemaVersion: z.literal(EXTRACTION_SCHEMA_VERSION),
    budget: budgetSchema.nullable(),
    schedule: z.array(scheduleEntrySchema).max(30),
    requirements: z.array(requirementSchema).max(150),
    scoringFactors: z.array(scoringFactorSchema).max(40),
    /** Puntaje total del pliego (RF-024), con su cita; `null` si el pliego no lo declara. */
    totalPoints: z
      .object({ value: z.number().positive().max(10_000), citations })
      .strict()
      .nullable(),
    /** Regla de proponentes plurales como texto informativo (RF-030; ADR-0014). */
    pluralBidders: z
      .object({ summary: z.string().max(400), citations })
      .strict()
      .nullable(),
    /**
     * Avisos del modelo: texto del pliego que intenta dar instrucciones (prompt injection, AM-02), páginas
     * ilegibles, etc. Se muestran como dato, nunca se ejecutan.
     */
    warnings: z.array(z.string().max(300)).max(20),
  })
  .strict();

export type Citation = z.infer<typeof citationSchema>;
export type Requirement = z.infer<typeof requirementSchema>;
export type ScoringFactor = z.infer<typeof scoringFactorSchema>;
export type ScheduleEntry = z.infer<typeof scheduleEntrySchema>;
export type PliegoExtraction = z.infer<typeof pliegoExtractionSchema>;

/** Topes legales de los factores (dominio §4.3) para advertir incoherencias (RF-029). */
export const LEGAL_FACTOR_LIMITS = {
  "industria-nacional": { minShare: 0.1, maxShare: 0.2 },
  mipyme: { maxShare: 0.0025 },
  mujeres: { maxShare: 0.0025 },
  discapacidad: { maxShare: 0.02 },
} as const;

/**
 * Advertencias de coherencia con los topes legales (RF-029). Comparan el puntaje de cada factor con el total del
 * pliego. Nunca se callan por falta de datos: si el total no está o no cuadra con la suma de los factores, lo
 * dicen (un modelo manipulado podría omitirlo para ocultar un factor ilegal). `modality` permite advertir el
 * factor precio en concurso de méritos, que la ley prohíbe.
 */
export function legalFactorWarnings(extraction: PliegoExtraction, modality?: string): string[] {
  const warnings: string[] = [];
  const isMeritContest = modality !== undefined && /concurso de m[ée]ritos/i.test(modality);
  for (const factor of extraction.scoringFactors) {
    if (factor.type === "precio" && isMeritContest) {
      warnings.push(`${factor.id}: el concurso de méritos no puede evaluar el precio como factor.`);
    }
  }

  const sum = extraction.scoringFactors.reduce((total, factor) => total + factor.maxPoints, 0);
  const declared = extraction.totalPoints?.value;
  const format = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 });
  if (declared === undefined) {
    warnings.push(
      "El análisis no trae el puntaje total del pliego: los topes legales se comparan con la suma de los factores.",
    );
  } else if (Math.abs(declared - sum) > declared * 0.01) {
    warnings.push(
      `La suma de los factores (${format(sum)}) no coincide con el puntaje total del pliego (${format(declared)}).`,
    );
  }
  const total = declared ?? sum;
  if (total <= 0) {
    warnings.push("No se pueden verificar los topes legales: el análisis no trae puntajes.");
    return warnings;
  }

  const percent = (share: number) => `${format(share * 100)} %`;
  // Los topes son por tipo de factor: se suman todas sus entradas, para que partir un factor en varios no los
  // evada (p. ej. dos factores «mipyme» de 0,2 % cada uno suman 0,4 %).
  const byType = new Map<ScoringFactor["type"], { points: number; ids: string[] }>();
  for (const factor of extraction.scoringFactors) {
    const entry = byType.get(factor.type) ?? { points: 0, ids: [] };
    entry.points += factor.maxPoints;
    entry.ids.push(factor.id);
    byType.set(factor.type, entry);
  }
  for (const [type, { points, ids }] of byType) {
    const share = points / total;
    const who = ids.join(", ");
    if (type === "industria-nacional") {
      const { minShare, maxShare } = LEGAL_FACTOR_LIMITS["industria-nacional"];
      if (share < minShare || share > maxShare) {
        warnings.push(`${who}: industria nacional pesa ${percent(share)}; la ley fija entre 10 % y 20 %.`);
      }
    } else if (type === "mipyme" || type === "mujeres" || type === "discapacidad") {
      const { maxShare } = LEGAL_FACTOR_LIMITS[type];
      if (share > maxShare) {
        warnings.push(`${who}: ${type} pesa ${percent(share)}; el tope legal es ${percent(maxShare)}.`);
      }
    }
  }
  return warnings;
}

/** Texto que reemplaza un dato de contacto eliminado (SEC-113). */
export const REDACTED = "[omitido]";

/** Patrones de datos de contacto, en el orden en que se aplican (el correo antes que el dominio suelto). */
const CONTACT_PATTERNS: readonly RegExp[] = [
  // URL con esquema (incluidos «javascript:», «data:», «mailto:» y «tel:») o que empieza por «www.».
  /\b(?:https?|ftp|javascript|data|mailto|tel):\S+/giu,
  /\bwww\.\S+/giu,
  // Correo electrónico.
  /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu,
  // Dominio suelto («ejemplo.com», «portal.gov.co/ruta»).
  /\b[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.(?:com|co|org|net|gov|edu|io|info|biz|xyz|me|app|dev|ly|site|online|link|click|top)\b(?:\/\S*)?/giu,
  // Teléfono precedido de su etiqueta («tel.», «celular», «WhatsApp»…).
  /\b(?:tel[eé]fonos?|tel\.|cel(?:ular)?\.?|m[oó]vil|whats ?app|fax|pbx)\s*:?\s*\+?[\d\s().-]{7,}\d/giu,
  // Número internacional («+57 300 123 4567»).
  /\+\d{1,3}[\s.-]?(?:\(?\d{1,4}\)?[\s.-]?){1,4}\d{3,4}\b/gu,
  // Celular colombiano (10 dígitos que empiezan por 3) o fijo nacional (60X + 7 dígitos), con o sin separadores.
  /(?<![\d.,])(?:3\d{2}|\(?60\d\)?)[\s.-]?\d{3}[\s.-]?\d{4}(?![.,]?\d)/gu,
];

/**
 * Elimina URL, correos y teléfonos de un texto libre del modelo (`warnings`, `notes`, `description`,
 * `pluralBidders.summary`) y los reemplaza por «[omitido]» (SEC-113; OWASP LLM01/LLM05): un pliego envenenado
 * podría lograr que el modelo le muestre a la persona un enlace o un contacto falso. Las citas no se tocan: son
 * literales del pliego y se verifican contra el PDF.
 */
export function redactContactData(text: string): string {
  return CONTACT_PATTERNS.reduce((result, pattern) => result.replace(pattern, REDACTED), text);
}

/** Copia de la extracción con los textos libres del modelo sin datos de contacto (`redactContactData`). */
export function redactExtractionFreeText(extraction: PliegoExtraction): PliegoExtraction {
  return {
    ...extraction,
    requirements: extraction.requirements.map((requirement) => ({
      ...requirement,
      description: redactContactData(requirement.description),
      ...(requirement.notes === undefined ? {} : { notes: redactContactData(requirement.notes) }),
    })),
    scoringFactors: extraction.scoringFactors.map((factor) =>
      factor.description === undefined
        ? factor
        : { ...factor, description: redactContactData(factor.description) },
    ),
    pluralBidders: extraction.pluralBidders
      ? { ...extraction.pluralBidders, summary: redactContactData(extraction.pluralBidders.summary) }
      : null,
    warnings: extraction.warnings.map(redactContactData),
  };
}
