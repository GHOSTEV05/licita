/**
 * Compatibilidad explicable entre un pliego analizado y el perfil de la empresa (F5-T07; SRS RF-039 a RF-048;
 * ADR-0013). Todo es **determinista y sin LLM** (RF-040): el mismo análisis y el mismo perfil dan el mismo
 * resultado (RNF-002), y editar el perfil recalcula sin volver a extraer el pliego (RF-045).
 *
 * - Solo cuentan los elementos del análisis con estado `verified` (cita verificada y valores anclados, RF-027).
 * - La **habilitación** (cumple / no cumple) va separada del **puntaje legal estimado** (RF-042), que es parcial:
 *   no incluye precio ni calidad (RF-043).
 * - «Qué te falta» ordena: no cumple, requiere documento, no determinable y factores legales no obtenidos (RF-044).
 * - Falla cerrado (SEC-101, OWASP LLM01/LLM09): sin requisitos aplicables, o sin alguna de las categorías básicas
 *   (jurídico, financiero, experiencia), la habilitación queda «por confirmar» con un aviso; ningún requisito se
 *   descarta en silencio: los que no aplican a la empresa se devuelven con el veredicto `no-aplica` y su cita.
 */
import { normalizeForCitation } from "./citations.ts";
import { isMipyme } from "./company-profile.ts";
import type { CompanyProfile } from "./company-profile.ts";
import type { Citation, PliegoExtraction, Requirement, ScoringFactor } from "./extraction.ts";
import { MIPYME_WORDS } from "./grounding.ts";

/**
 * Veredicto de un requisito. `no-aplica`: el pliego no se lo exige a esta empresa (p. ej. un umbral diferencial
 * para mipymes y la empresa es grande, o el umbral general que el diferencial reemplaza). Se muestra con su
 * explicación y su cita, pero no cuenta para la habilitación ni para «qué te falta».
 */
export type Verdict = "cumple" | "no-cumple" | "requiere-documento" | "no-determinable" | "no-aplica";
export type ElementStatus = "verified" | "citation-only" | "unverified";

export interface RequirementVerdict {
  readonly id: string;
  readonly type: Requirement["type"];
  readonly description: string;
  readonly verdict: Verdict;
  /** Por qué: en español, para la persona. */
  readonly explanation: string;
  /** Dato del perfil usado (RF-039), p. ej. «contrato 3, clase 811115, 450 SMMLV». */
  readonly profileData?: string;
  /** Brecha cuantificada si es numérica (RF-044), p. ej. «liquidez 1,2; mínimo 1,5». */
  readonly gap?: string;
  readonly citation?: Citation;
}

export interface LegalFactorScore {
  readonly id: string;
  readonly type: ScoringFactor["type"];
  readonly maxPoints: number;
  readonly obtained: number;
  readonly explanation: string;
  readonly norm: string;
  readonly citation?: Citation;
}

export interface CompatibilityResult {
  readonly eligibility: {
    /**
     * `no-habilitado` si algún requisito no se cumple; `por-confirmar` si quedan pendientes, no hay requisitos
     * aplicables o falta alguna categoría básica (jurídico, financiero, experiencia); si no, `habilitado`. Los
     * requisitos `no-aplica` no cuentan.
     */
    readonly status: "habilitado" | "no-habilitado" | "por-confirmar";
    readonly requirements: readonly RequirementVerdict[];
  };
  readonly legalScore: {
    readonly label: "Parcial: no incluye precio ni calidad";
    readonly obtained: number;
    readonly max: number;
    /** Resta del 2 % por multas o cláusulas penales en el último año (Ley 2195, art. 58). */
    readonly deduction: number;
    readonly factors: readonly LegalFactorScore[];
  };
  /** «Qué te falta», en orden (RF-044). */
  readonly missing: readonly { readonly text: string; readonly citation?: Citation }[];
  readonly warnings: readonly string[];
}

export interface ProcessContext {
  readonly modality?: string;
  /** Proceso de régimen especial (ADR-0016): se advierte y no se aplican reglas que el pliego no cite. */
  readonly isSpecialRegime?: boolean;
  /** Fecha de cierre (ISO). Si el análisis trae el cierre verificado, se usa ese. */
  readonly closingDate?: string;
  /** Año de publicación del proceso: define el SMMLV para convertir el presupuesto (RF-040). */
  readonly publicationYear: number;
  /** Presupuesto de los metadatos de SECOP, si el análisis no lo trae verificado. */
  readonly budgetCop?: number;
  /** SMMLV del año de publicación; si se omite, se busca en `SMMLV_BY_YEAR`. */
  readonly smmlvCop?: number;
}

/**
 * Salario mínimo mensual legal vigente por año (decretos anuales del Gobierno). ⚠ Solo los años confirmados:
 * cada año nuevo debe agregarse (o pasarse en `smmlvCop`) desde el decreto oficial; sin él, la experiencia
 * exigida como porcentaje del presupuesto queda «No determinable».
 * - 2024: Decreto 2292 de 2023.
 * - 2025: Decreto 1572 de 2024.
 * - 2026: Decreto 1469 de 2025 (incremento del 23 %); mientras estuvo suspendido, lo fijó transitoriamente el
 *   Decreto 0159 de 2026 por el mismo valor.
 */
export const SMMLV_BY_YEAR: Readonly<Record<number, number>> = {
  2024: 1_300_000,
  2025: 1_423_500,
  2026: 1_750_905,
};

const NORMS: Record<string, string> = {
  "industria-nacional": "Ley 816 de 2003",
  mipyme: "Decreto 1082 de 2015, art. 2.2.1.2.4.2.18 (Decreto 1860 de 2021)",
  mujeres: "Decreto 1082 de 2015, art. 2.2.1.2.4.2.15 (Decreto 1860 de 2021)",
  discapacidad: "Decreto 287 de 2026",
  multas: "Ley 2195 de 2022, art. 58",
};

const INDICATOR_NAMES: Record<string, string> = {
  liquidityIndex: "liquidez",
  debtRatio: "endeudamiento",
  interestCoverage: "cobertura de intereses",
  returnOnEquity: "rentabilidad del patrimonio",
  returnOnAssets: "rentabilidad del activo",
  workingCapital: "capital de trabajo",
  other: "indicador",
};

const COMPARATOR_WORDS: Record<string, string> = {
  ">=": "mínimo",
  ">": "mayor que",
  "<=": "máximo",
  "<": "menor que",
};

const num = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 });

function compare(value: number, comparator: string, threshold: number): boolean {
  switch (comparator) {
    case ">=":
      return value >= threshold;
    case ">":
      return value > threshold;
    case "<=":
      return value <= threshold;
    default:
      return value < threshold;
  }
}

type VerdictParts = Omit<RequirementVerdict, "id" | "type" | "description" | "citation">;

function indicatorVerdict(requirement: Requirement, profile: CompanyProfile): VerdictParts {
  const rule = requirement.rule;
  if (!rule)
    return { verdict: "no-determinable", explanation: "El análisis no trae la regla del indicador." };
  const name = INDICATOR_NAMES[rule.indicator] ?? "indicador";
  const values: Record<string, number | "undetermined" | undefined> = {
    liquidityIndex: profile.financial.liquidityIndex,
    debtRatio: profile.financial.debtRatio,
    interestCoverage: profile.financial.interestCoverage,
    returnOnEquity: profile.organizational.returnOnEquity,
    returnOnAssets: profile.organizational.returnOnAssets,
  };
  const value = values[rule.indicator];
  if (value === undefined || rule.unit !== "ratio") {
    return {
      verdict: "no-determinable",
      explanation: `El perfil no registra ${name}; verifíquelo con sus estados financieros.`,
    };
  }
  const expected = `${COMPARATOR_WORDS[rule.comparator] ?? rule.comparator} ${num(rule.threshold)}`;
  if (value === "undetermined") {
    if (rule.undeterminedPasses === undefined) {
      return {
        verdict: "no-determinable",
        explanation: `Su ${name} es indeterminada y el pliego no dice cómo se evalúa ese caso.`,
        profileData: `${name}: indeterminada`,
      };
    }
    return {
      verdict: rule.undeterminedPasses ? "cumple" : "no-cumple",
      explanation: `Su ${name} es indeterminada y el pliego la ${rule.undeterminedPasses ? "acepta" : "rechaza"}.`,
      profileData: `${name}: indeterminada`,
      ...(rule.undeterminedPasses ? {} : { gap: `${name} indeterminada; ${expected}` }),
    };
  }
  const ok = compare(value, rule.comparator, rule.threshold);
  return {
    verdict: ok ? "cumple" : "no-cumple",
    explanation: `Su ${name} es ${num(value)}; el pliego exige ${expected}.`,
    profileData: `${name}: ${num(value)}`,
    ...(ok ? {} : { gap: `${name} ${num(value)}; ${expected}` }),
  };
}

/**
 * Tope de combinaciones de contratos que se evalúan exhaustivamente (SEC-102). 🟡 PROVISIONAL: 2.000; por encima,
 * se usa un algoritmo voraz (`greedyCover`), que puede no encontrar la mejor combinación: en ese caso un resultado
 * insuficiente queda «No determinable» (nunca «No cumple» sin haberlo comprobado).
 */
export const MAX_CONTRACT_COMBINATIONS = 2_000;

/** Número de subconjuntos de 1 a `max` elementos de `n`, o `limit + 1` si lo supera (sin desbordarse). */
function subsetCount(n: number, max: number, limit: number): number {
  let total = 0;
  let combinations = 1;
  for (let k = 1; k <= Math.min(n, max); k++) {
    combinations = (combinations * (n - k + 1)) / k;
    total += combinations;
    if (total > limit) return limit + 1;
  }
  return total;
}

/** Subconjuntos de hasta `max` elementos (para elegir contratos); solo se usa bajo `MAX_CONTRACT_COMBINATIONS`. */
function subsets<T>(items: readonly T[], max: number): T[][] {
  const result: T[][] = [];
  const walk = (start: number, current: T[]) => {
    if (current.length > 0) result.push([...current]);
    if (current.length === max || result.length > MAX_CONTRACT_COMBINATIONS) return;
    for (let i = start; i < items.length; i++) walk(i + 1, [...current, items[i] as T]);
  };
  walk(0, []);
  return result;
}

interface EligibleContract {
  readonly label: string;
  readonly value: number;
  readonly classes: readonly string[];
}

const byValue = (a: EligibleContract, b: EligibleContract) => b.value - a.value;

/**
 * Voraz para «todas las clases» con demasiadas combinaciones: primero cubre las clases (en cada paso, el contrato
 * que cubre más clases pendientes y, a igualdad, el de mayor valor) y luego llena los cupos con los contratos de
 * mayor valor. Si no logra cubrir las clases con `max` contratos, devuelve `undefined`.
 */
function greedyCover(
  eligible: readonly EligibleContract[],
  max: number,
  required: readonly string[],
): EligibleContract[] | undefined {
  const chosen: EligibleContract[] = [];
  const pending = new Set(required);
  const rest = [...eligible].sort(byValue);
  while (pending.size > 0 && chosen.length < max) {
    let best: { index: number; gain: number } | undefined;
    rest.forEach((contract, index) => {
      const gain = new Set(contract.classes.filter((c) => pending.has(c))).size;
      if (gain > 0 && (!best || gain > best.gain)) best = { index, gain };
    });
    if (!best) break;
    const [picked] = rest.splice(best.index, 1);
    if (!picked) break;
    chosen.push(picked);
    for (const c of picked.classes) pending.delete(c);
  }
  if (pending.size > 0) return undefined;
  return [...chosen, ...rest.slice(0, max - chosen.length)];
}

function experienceVerdict(
  requirement: Requirement,
  profile: CompanyProfile,
  budgetCop: number | undefined,
  smmlvCop: number | undefined,
): VerdictParts {
  const rule = requirement.experience;
  if (!rule)
    return { verdict: "no-determinable", explanation: "El análisis no trae la regla de experiencia." };

  // Valor mínimo en SMMLV: directo, o convertido desde el presupuesto con el SMMLV del año de publicación.
  let requiredSmmlv: number;
  if (rule.valueBasis === "smmlv") {
    requiredSmmlv = rule.minValue;
  } else {
    if (budgetCop === undefined || smmlvCop === undefined) {
      return {
        verdict: "no-determinable",
        explanation:
          budgetCop === undefined
            ? "La experiencia se exige como porcentaje del presupuesto y el presupuesto no está verificado."
            : "Falta el SMMLV del año de publicación para convertir el presupuesto.",
      };
    }
    requiredSmmlv = Math.round(((rule.minValue * budgetCop) / smmlvCop) * 100) / 100;
  }

  // Las clases se comparan truncadas a clase (6 dígitos) (RF-040).
  const required = rule.unspscClasses.map((code) => code.slice(0, 6));
  const contracts = profile.experience.map((entry, index) => ({
    label: `contrato ${String(index + 1)}`,
    value: entry.valueSmmlv,
    classes: entry.unspscClasses.map((code) => code.slice(0, 6)).filter((c) => required.includes(c)),
  }));
  const eligible = contracts.filter((c) => c.classes.length > 0);
  if (eligible.length === 0) {
    return {
      verdict: "no-cumple",
      explanation: `Ningún contrato del perfil está en las clases exigidas (${required.join(", ")}).`,
      gap: `faltan contratos en las clases ${required.join(", ")}`,
    };
  }

  const max = rule.maxContracts ?? eligible.length;
  const total = (set: readonly EligibleContract[]) => set.reduce((sum, c) => sum + c.value, 0);
  const distinct = [...new Set(required)];
  // «any»: cualquier conjunto sirve, así que lo óptimo son los `max` contratos de mayor valor (exacto). «all»:
  // búsqueda exhaustiva hasta MAX_CONTRACT_COMBINATIONS y, por encima, voraz (SEC-102).
  let best: EligibleContract[] | undefined;
  let exhaustive = true;
  if (rule.classMatch === "any") {
    best = [...eligible].sort(byValue).slice(0, max);
  } else if (subsetCount(eligible.length, max, MAX_CONTRACT_COMBINATIONS) <= MAX_CONTRACT_COMBINATIONS) {
    const covers = (set: readonly EligibleContract[]) =>
      distinct.every((code) => set.some((c) => c.classes.includes(code)));
    best = subsets(eligible, max)
      .filter(covers)
      .sort((a, b) => total(b) - total(a))[0];
  } else {
    exhaustive = false;
    best = greedyCover(eligible, max, distinct);
  }
  const describe = (set: readonly EligibleContract[]) =>
    set.map((c) => `${c.label} (${c.classes.join(", ")}, ${num(c.value)} SMMLV)`).join("; ");
  const tooMany = `Hay demasiadas combinaciones de contratos (más de ${num(MAX_CONTRACT_COMBINATIONS)}) para evaluarlas todas`;

  if (!best) {
    if (!exhaustive) {
      return {
        verdict: "no-determinable",
        explanation: `${tooMany} y la búsqueda aproximada no cubrió las clases exigidas (${required.join(", ")}) con máximo ${String(max)} contratos; revíselo manualmente.`,
      };
    }
    return {
      verdict: "no-cumple",
      explanation: `Con máximo ${String(max)} contratos no se cubren todas las clases exigidas (${required.join(", ")}).`,
      gap: `faltan contratos que cubran las clases ${required.join(", ")}`,
    };
  }
  const sum = total(best);
  const basis = rule.valueBasis === "smmlv" ? "" : ` (${num(rule.minValue * 100)} % del presupuesto)`;
  if (sum < requiredSmmlv && !exhaustive) {
    return {
      verdict: "no-determinable",
      explanation: `${tooMany}; la mejor encontrada suma ${num(sum)} SMMLV y se exigen ${num(requiredSmmlv)} SMMLV${basis}. Revíselo manualmente.`,
      profileData: describe(best),
    };
  }
  if (sum >= requiredSmmlv) {
    return {
      verdict: "cumple",
      explanation: `Suma ${num(sum)} SMMLV en ${String(best.length)} contrato(s); se exigen ${num(requiredSmmlv)} SMMLV${basis}.`,
      profileData: describe(best),
    };
  }
  return {
    verdict: "no-cumple",
    explanation: `Sus mejores ${String(best.length)} contrato(s) suman ${num(sum)} SMMLV; se exigen ${num(requiredSmmlv)} SMMLV${basis}.`,
    profileData: describe(best),
    gap: `faltan ${num(requiredSmmlv - sum)} SMMLV en las clases ${required.join(", ")}`,
  };
}

function requirementVerdict(
  requirement: Requirement,
  status: ElementStatus,
  profile: CompanyProfile,
  budgetCop: number | undefined,
  smmlvCop: number | undefined,
): VerdictParts {
  if (status !== "verified") {
    return {
      verdict: "no-determinable",
      explanation:
        status === "unverified"
          ? "La cita del pliego no se pudo verificar; revise el requisito en el documento."
          : "El valor extraído no coincide con el texto citado del pliego; revise el requisito en el documento.",
    };
  }
  switch (requirement.type) {
    case "financiero":
    case "organizacional":
      return indicatorVerdict(requirement, profile);
    case "experiencia":
      return experienceVerdict(requirement, profile, budgetCop, smmlvCop);
    case "juridico":
      return {
        verdict: "requiere-documento",
        explanation: "Requisito jurídico: se acredita con documentos que Licita no verifica.",
      };
    case "tecnico":
      return {
        verdict: "no-determinable",
        explanation: "Requisito técnico: el perfil no permite verificarlo (equipo, certificaciones, anexos).",
      };
  }
}

/**
 * Requisitos que el pliego **no** le exige a esta empresa, por índice, con la explicación (RF-048; SEC-101).
 *
 * Un requisito `appliesTo: "mipyme"` es un umbral diferencial solo si está `verified` (el anclaje exige que una
 * cita verificada mencione a las mipymes) y su cita lo dice (mipyme, micro, pequeña, mediana). Entonces:
 * - a una empresa que no es mipyme no le aplica;
 * - a una mipyme se le aplica y reemplaza al umbral general del mismo indicador.
 * Si no está anclado, se evalúa como cualquier otro requisito (falla cerrado: que el modelo lo marque «solo para
 * mipymes» no basta para quitarlo de en medio).
 */
function notApplicable(
  requirements: readonly Requirement[],
  mipyme: boolean,
  statusOf: (index: number) => ElementStatus,
): Map<number, string> {
  const isDifferential = (r: Requirement, index: number) =>
    r.appliesTo === "mipyme" &&
    statusOf(index) === "verified" &&
    r.citations.some((c) => MIPYME_WORDS.test(normalizeForCitation(c.quote)));
  const result = new Map<number, string>();
  const replacing = new Map<string, string>();
  requirements.forEach((r, index) => {
    if (!isDifferential(r, index)) return;
    if (!mipyme) {
      result.set(
        index,
        "Umbral diferencial para mipymes: según el pliego, no aplica a su empresa (no es mipyme).",
      );
    } else if (r.rule && !replacing.has(r.rule.indicator)) {
      replacing.set(r.rule.indicator, r.id);
    }
  });
  requirements.forEach((r, index) => {
    const replacedBy = r.rule && r.appliesTo !== "mipyme" ? replacing.get(r.rule.indicator) : undefined;
    if (replacedBy !== undefined) {
      result.set(
        index,
        `Umbral general: a su empresa, como mipyme, se le aplica el umbral diferencial ${replacedBy} del pliego.`,
      );
    }
  });
  return result;
}

/** Categorías que todo pliego trae; si el análisis no encontró alguna, la habilitación no puede ser «habilitado». */
const BASIC_CATEGORIES = [
  ["juridico", "jurídicos"],
  ["financiero", "financieros"],
  ["experiencia", "de experiencia"],
] as const;

/** «a», «a ni b», «a, b ni c». */
function joinWithNi(items: readonly string[]): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ni ${items.at(-1) ?? ""}`;
}

function legalFactors(
  factors: readonly { factor: ScoringFactor; status: ElementStatus }[],
  profile: CompanyProfile,
): LegalFactorScore[] {
  const attributes = profile.scoringAttributes;
  const rules: Partial<Record<ScoringFactor["type"], { has: boolean; yes: string; no: string }>> = {
    "industria-nacional": {
      has: attributes.nationalOriginServices,
      yes: "Ofrece servicios de origen nacional.",
      no: "El perfil no indica servicios de origen nacional.",
    },
    mipyme: {
      has: isMipyme(profile),
      yes: "La empresa es mipyme.",
      no: "La empresa no es mipyme (gran empresa).",
    },
    mujeres: {
      has: attributes.womenEnterprise,
      yes: "Es emprendimiento o empresa de mujeres.",
      no: "El perfil no la marca como empresa de mujeres.",
    },
    discapacidad: {
      has: attributes.disabilityEnterprise,
      yes: "Es empresa de personas con discapacidad.",
      no: "El perfil no la marca como empresa de personas con discapacidad.",
    },
  };
  return factors.flatMap(({ factor, status }) => {
    const rule = rules[factor.type];
    if (!rule) return [];
    const citation = factor.citations[0];
    const base = {
      id: factor.id,
      type: factor.type,
      maxPoints: factor.maxPoints,
      norm: NORMS[factor.type] ?? "",
    };
    if (status !== "verified") {
      return [
        {
          ...base,
          obtained: 0,
          explanation: "La cita del factor no se pudo verificar; no se suma.",
          ...(citation ? { citation } : {}),
        },
      ];
    }
    return [
      {
        ...base,
        obtained: rule.has ? factor.maxPoints : 0,
        explanation: rule.has ? rule.yes : rule.no,
        ...(citation ? { citation } : {}),
      },
    ];
  });
}

export interface CompatibilityInput {
  readonly extraction: PliegoExtraction;
  /** Estado de cada elemento del análisis, por ruta («requirements.0», «scoringFactors.1», «budget»…). */
  readonly elementStatus: ReadonlyMap<string, ElementStatus>;
  readonly profile: CompanyProfile;
  readonly process: ProcessContext;
}

const ORDER: Record<Verdict, number> = {
  "no-cumple": 0,
  "requiere-documento": 1,
  "no-determinable": 2,
  cumple: 3,
  "no-aplica": 4,
};

export function computeCompatibility(input: CompatibilityInput): CompatibilityResult {
  const { extraction, elementStatus, profile, process } = input;
  const statusOf = (path: string): ElementStatus => elementStatus.get(path) ?? "unverified";
  const mipyme = isMipyme(profile);

  const budgetVerified =
    extraction.budget && statusOf("budget") === "verified" ? extraction.budget.totalCop : undefined;
  const budgetCop = budgetVerified ?? process.budgetCop;
  const smmlvCop = process.smmlvCop ?? SMMLV_BY_YEAR[process.publicationYear];

  const requirementStatus = (index: number) => statusOf(`requirements.${String(index)}`);
  const excluded = notApplicable(extraction.requirements, mipyme, requirementStatus);
  const requirements: RequirementVerdict[] = extraction.requirements.map((requirement, index) => {
    const citation = requirement.citations[0];
    const reason = excluded.get(index);
    return {
      id: requirement.id,
      type: requirement.type,
      description: requirement.description,
      ...(reason !== undefined
        ? { verdict: "no-aplica" as const, explanation: reason }
        : requirementVerdict(requirement, requirementStatus(index), profile, budgetCop, smmlvCop)),
      ...(citation ? { citation } : {}),
    };
  });

  // Falla cerrado (SEC-101): solo cuentan los requisitos que aplican, y deben estar las categorías básicas.
  const evaluated = requirements.filter((r) => r.verdict !== "no-aplica");
  const absent = BASIC_CATEGORIES.filter(([type]) => !evaluated.some((r) => r.type === type)).map(
    ([, label]) => label,
  );
  const eligibilityStatus = evaluated.some((r) => r.verdict === "no-cumple")
    ? "no-habilitado"
    : evaluated.length === 0 || absent.length > 0 || evaluated.some((r) => r.verdict !== "cumple")
      ? "por-confirmar"
      : "habilitado";

  // Puntaje legal (RF-043): factores legales verificados y resta del 2 % por multas sobre el total del pliego.
  const factors = legalFactors(
    extraction.scoringFactors.map((factor, i) => ({
      factor,
      status: statusOf(`scoringFactors.${String(i)}`),
    })),
    profile,
  );
  const totalPoints =
    extraction.totalPoints && statusOf("totalPoints") === "verified"
      ? extraction.totalPoints.value
      : extraction.scoringFactors.reduce((sum, factor) => sum + factor.maxPoints, 0);
  const obtained = factors.reduce((sum, f) => sum + f.obtained, 0);
  const deduction = profile.scoringAttributes.finesLastYear ? Math.round(totalPoints * 0.02 * 100) / 100 : 0;

  const missing = [
    ...evaluated
      .filter((r) => r.verdict !== "cumple")
      .sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict])
      .map((r) => {
        const label = {
          "no-cumple": "No cumple",
          "requiere-documento": "Requiere documento",
          "no-determinable": "No determinable",
        }[r.verdict as Exclude<Verdict, "cumple" | "no-aplica">];
        return {
          text: `${label}: ${r.description}${r.gap ? ` (${r.gap})` : ""}.`,
          ...(r.citation ? { citation: r.citation } : {}),
        };
      }),
    ...factors
      .filter((f) => f.obtained < f.maxPoints)
      .map((f) => ({
        text: `Factor no obtenido: ${f.type} (hasta ${num(f.maxPoints)} puntos). ${f.explanation} Norma: ${f.norm}.`,
        ...(f.citation ? { citation: f.citation } : {}),
      })),
    ...(deduction > 0
      ? [
          {
            text: `Se restan ${num(deduction)} puntos (2 %) por multas o cláusulas penales en el último año. Norma: ${NORMS["multas"] ?? ""}.`,
          },
        ]
      : []),
  ];

  const warnings: string[] = [];
  if (evaluated.length === 0) {
    warnings.push(
      "El análisis no encontró requisitos habilitantes que apliquen a su empresa; revíselos en el pliego.",
    );
  } else if (absent.length > 0) {
    warnings.push(`El análisis no encontró requisitos ${joinWithNi(absent)}; revíselos en el pliego.`);
  }
  if (process.isSpecialRegime) {
    warnings.push(
      "Proceso de régimen especial: la entidad no se rige por el Decreto 1082. Licita solo aplica las reglas que el pliego cita; confirme los factores legales en el documento.",
    );
  }
  const closing = colombianDateTime(closingDateOf(extraction, statusOf) ?? process.closingDate);
  // Se compara con la fecha del cierre en Colombia: un cierre a las 20:00 (−05:00) es del día siguiente en UTC.
  if (closing !== null && profile.rup.finalityDate > closing.isoDate) {
    warnings.push(
      `Su RUP queda en firme el ${calendarDate(profile.rup.finalityDate)}, después del cierre (${closing.text}): podría no estar en firme al presentar la oferta.`,
    );
  }

  return {
    eligibility: { status: eligibilityStatus, requirements },
    legalScore: {
      label: "Parcial: no incluye precio ni calidad",
      obtained: Math.round((obtained - deduction) * 100) / 100,
      max: factors.reduce((sum, f) => sum + f.maxPoints, 0),
      deduction,
      factors,
    },
    missing,
    warnings,
  };
}

const BOGOTA_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bogota",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Fecha de calendario «AAAA-MM-DD» escrita «dd/mm/aaaa» (RNF-015). */
function calendarDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day ?? ""}/${month ?? ""}/${year ?? ""}`;
}

/**
 * Fecha y hora ISO 8601 con zona en hora de Colombia: la fecha «AAAA-MM-DD» para comparar y el texto
 * «dd/mm/aaaa hh:mm» (RNF-015). `null` si no hay fecha o no se puede leer.
 */
function colombianDateTime(value: string | undefined): { isoDate: string; text: string } | null {
  if (value === undefined) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = Object.fromEntries(BOGOTA_PARTS.formatToParts(date).map((part) => [part.type, part.value]));
  const isoDate = `${parts["year"] ?? ""}-${parts["month"] ?? ""}-${parts["day"] ?? ""}`;
  return { isoDate, text: `${calendarDate(isoDate)} ${parts["hour"] ?? ""}:${parts["minute"] ?? ""}` };
}

function closingDateOf(
  extraction: PliegoExtraction,
  statusOf: (path: string) => ElementStatus,
): string | undefined {
  const index = extraction.schedule.findIndex((entry) => entry.kind === "cierre");
  return index !== -1 && statusOf(`schedule.${String(index)}`) === "verified"
    ? extraction.schedule[index]?.value
    : undefined;
}
