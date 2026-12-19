import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

/**
 * Recorrido completo de la demo (F6-T06): buscar un proceso, abrir su ficha, cargar el pliego, analizarlo, leer el
 * resultado con sus citas y pasar al perfil de la empresa. Las demás pruebas cubren cada pantalla por separado; esta
 * comprueba que las pantallas se encadenan como en la demo y que el recorrido se puede hacer solo con el teclado
 * (WCAG 2.1.1). Cada proyecto usa un proceso propio de la API de pruebas, porque comparten su estado.
 */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const JOURNEY = {
  escritorio: { query: "numero 9", title: "Soporte de software número 9 (proceso de ejemplo)" },
  movil: { query: "numero 10", title: "Soporte de software número 10 (proceso de ejemplo)" },
  teclado: { query: "numero 11", title: "Soporte de software número 11 (proceso de ejemplo)" },
} as const;

/** PDF mínimo de una página; `tag` cambia la huella para que cada ejecución cargue un archivo distinto. */
function tinyPdf(tag: string): Buffer {
  return Buffer.from(
    `%PDF-1.4\n% ${tag}\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n` +
      `3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`,
    "latin1",
  );
}

/** Pulsa Tab hasta que `target` tenga el foco: comprueba que se llega a él con el teclado, en el orden de la página. */
async function tabTo(page: Page, target: Locator, maxTabs = 60) {
  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`No se llegó con Tab al elemento en ${String(maxTabs)} pulsaciones`);
}

const analysisStatus = (page: Page) =>
  page.getByRole("status").filter({ hasText: /Estado del análisis|aún no se ha analizado/ });

test("recorre la demo: busca, abre la ficha, carga el pliego, analiza y llega al perfil", async ({
  page,
}, info) => {
  const journey = info.project.name === "movil" ? JOURNEY.movil : JOURNEY.escritorio;

  // 1. Búsqueda (RF-008).
  await page.goto("/");
  await page.getByLabel("Palabras del objeto").fill(journey.query);
  await page.getByRole("button", { name: "Buscar procesos" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "1 proceso" })).toBeVisible();

  // 2. Ficha del proceso (RF-012).
  await page.getByRole("link", { name: journey.title }).click();
  await expect(page.getByRole("heading", { level: 1, name: journey.title })).toBeVisible();

  // 3. Carga del pliego (RF-017).
  await page.getByLabel("Archivo PDF").setInputFiles({
    name: "pliego.pdf",
    mimeType: "application/pdf",
    buffer: tinyPdf(`demo-${info.project.name}-${String(Date.now())}`),
  });
  await page.getByLabel("Documento de SECOP al que corresponde").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Cargar PDF" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Se cargó el pliego" })).toBeVisible();

  // 4. Análisis (RF-022).
  await page.getByRole("button", { name: "Analizar pliego" }).click();
  await expect(analysisStatus(page)).toContainText("Análisis completado", { timeout: 20_000 });

  // 5. Resultado: habilitación, puntaje legal parcial, «qué te falta» y citas con enlace a SECOP (RF-039 a RF-044).
  await expect(page.getByRole("region", { name: "Habilitación estimada" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: /^Puntaje legal estimado/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "Qué te falta" })).toBeVisible();
  const eligibility = page.getByRole("region", { name: "Habilitación estimada" });
  await expect(eligibility.getByRole("link", { name: /Ver en SECOP/ }).first()).toHaveAttribute(
    "href",
    /^https:\/\/community\.secop\.gov\.co\//,
  );
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);

  // 6. Perfil de la empresa, con el que se calcula la compatibilidad (RF-034).
  const nav = page.getByRole("navigation", { name: "Principal" });
  await nav.getByRole("link", { name: "Perfil de la empresa" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Perfil/);
  await expect(nav.getByRole("link", { name: "Perfil de la empresa" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("el recorrido de la demo se puede hacer solo con el teclado (WCAG 2.1.1)", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Navegación por teclado: solo en escritorio");
  const journey = JOURNEY.teclado;

  await page.goto("/");
  const query = page.getByLabel("Palabras del objeto");
  await tabTo(page, query);
  await page.keyboard.type(journey.query);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 2, name: "1 proceso" })).toBeVisible();

  const link = page.getByRole("link", { name: journey.title });
  await tabTo(page, link);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: journey.title })).toBeVisible();

  // El diálogo nativo para elegir el archivo no se puede manejar desde la prueba: se comprueba que el campo recibe
  // el foco con Tab y se le asigna el archivo; el resto se opera con el teclado.
  const file = page.getByLabel("Archivo PDF");
  await tabTo(page, file);
  await file.setInputFiles({
    name: "pliego.pdf",
    mimeType: "application/pdf",
    buffer: tinyPdf(`demo-teclado-${String(Date.now())}`),
  });
  const documentSelect = page.getByLabel("Documento de SECOP al que corresponde");
  await tabTo(page, documentSelect);
  await documentSelect.selectOption({ index: 1 });
  await tabTo(page, page.getByRole("button", { name: "Cargar PDF" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Se cargó el pliego" })).toBeVisible();

  const analyze = page.getByRole("button", { name: "Analizar pliego" });
  await expect(analyze).toBeEnabled();
  await tabTo(page, analyze, 200);
  await page.keyboard.press("Enter");
  await expect(analysisStatus(page)).toContainText("Análisis completado", { timeout: 20_000 });

  // Las citas del resultado se alcanzan con Tab y abren SECOP en una pestaña nueva.
  const citation = page
    .getByRole("region", { name: "Habilitación estimada" })
    .getByRole("link", { name: /Ver en SECOP/ })
    .first();
  await tabTo(page, citation, 200);
  await expect(citation).toBeFocused();
});
