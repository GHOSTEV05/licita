/**
 * Revisión del objeto por palabras clave (SRS RF-006; docs/datos/fuentes-secop.md §7): el filtro por UNSPSC deja
 * pasar procesos que no son de TI (p. ej. «lavado de llantas» con un código del segmento 43). Un proceso cuyo nombre
 * y descripción no contienen ninguna palabra clave de TI se **marca** «posiblemente fuera del sector»; no se
 * descarta, porque la lista es corta y un falso positivo ocultaría una oportunidad.
 */

/**
 * 🟡 PROVISIONAL (lista inicial; se ajusta con datos reales de la ingesta, RF-006): raíces de palabras de TI, sin
 * tildes y en minúsculas. Cada una debe aparecer al **inicio** de una palabra del texto (así «licenci» cubre
 * licencia, licencias y licenciamiento). Las cortas o ambiguas
 * («ti», «tic», «red», «erp») se exigen como palabra completa (así «red» no coincide con «reducción»).
 */
export const IT_KEYWORD_STEMS: readonly string[] = [
  "software",
  "hardware",
  "informatic",
  "tecnolog",
  "sistemas de informacion",
  "sistema de informacion",
  "licenci",
  "conectividad",
  "internet",
  "datos",
  "servidor",
  "computador",
  "computo",
  "portatil",
  "impresora",
  "escaner",
  "telecomunicacion",
  "telefonia",
  "digital",
  "plataforma",
  "aplicativo",
  "aplicacion",
  "nube",
  "cloud",
  "ciberseguridad",
  "seguridad de la informacion",
  "seguridad perimetral",
  "firewall",
  "antivirus",
  "cableado",
  "fibra optica",
  "wifi",
  "satelital",
  "web",
  "correo electronico",
  "virtualiza",
  "microsoft",
  "oracle",
  "sql",
  "soporte tecnico",
  "mesa de ayuda",
];

/** Palabras cortas que solo cuentan como palabra completa. */
export const IT_SHORT_WORDS: readonly string[] = [
  "ti",
  "tic",
  "tics",
  "red",
  "redes",
  "erp",
  "sap",
  "soc",
  "pc",
  "ups",
];

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const STEMS = new RegExp(`(?:^| )(?:${IT_KEYWORD_STEMS.map(escape).join("|")})`, "u");
const SHORT = new RegExp(`(?:^| )(?:${IT_SHORT_WORDS.map(escape).join("|")})(?: |$)`, "u");

/** Indica si el texto contiene alguna palabra clave de TI (sin distinguir mayúsculas ni tildes). */
export function mentionsItKeyword(text: string): boolean {
  const folded = fold(text);
  return STEMS.test(folded) || SHORT.test(folded);
}

/** RF-006: el nombre y la descripción del proceso no contienen ninguna palabra clave de TI. */
export function isPossiblyOutOfSector(title: string, description: string | null): boolean {
  return !mentionsItKeyword(`${title} ${description ?? ""}`);
}
