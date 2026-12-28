import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Búsqueda de procesos (F6-T03). La API de pruebas devuelve 23 procesos de ejemplo ficticios. */
test("lista los procesos con sus 7 datos y pagina sin repetir (RF-010)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: /23 procesos, página 1 de 2/ })).toBeVisible();
  const first = page.getByRole("article").first();
  await expect(first.getByRole("link", { name: /Sistema de Información misional/ })).toBeVisible();
  for (const label of ["Modalidad", "Presupuesto", "Cierre", "Análisis"]) {
    await expect(first.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(first).toContainText("Entidad de ejemplo");
  const titlesPage1 = await page.getByRole("article").getByRole("heading").allTextContents();

  await page.getByRole("link", { name: "Página siguiente" }).click();
  await expect(page.getByRole("heading", { level: 2, name: /página 2 de 2/ })).toBeVisible();
  const titlesPage2 = await page.getByRole("article").getByRole("heading").allTextContents();
  expect(titlesPage2).toHaveLength(3);
  expect(titlesPage2.some((t) => titlesPage1.includes(t))).toBe(false);
});

test("busca sin tildes y muestra el estado vacío con «Limpiar filtros» (RF-008, RF-011)", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Palabras del objeto").fill("informacion");
  await page.getByRole("button", { name: "Buscar procesos" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "1 proceso" })).toBeVisible();

  await page.getByLabel("Palabras del objeto").fill("lavado de llantas");
  await page.getByRole("button", { name: "Buscar procesos" }).click();
  await expect(page.getByRole("heading", { name: "No hay procesos con estos filtros" })).toBeVisible();
  await page.getByRole("link", { name: "Limpiar filtros" }).last().click();
  await expect(page).toHaveURL(/\/$/);
});

test("la búsqueda no tiene violaciones de axe", async ({ page }) => {
  await page.goto("/?q=software");
  await expect(page.getByRole("search")).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("filtra por ciudad, régimen y fechas, y conserva los filtros en la URL (RF-009, HU-014, HU-015)", async ({
  page,
}) => {
  const search = page.getByRole("search");
  const submit = () => page.getByRole("button", { name: "Buscar procesos" }).click();
  const heading = page.locator("#resultados");

  await page.goto("/");
  await search.getByLabel("Ciudad o municipio").fill("Floridablanca");
  await submit();
  await expect(heading).toHaveText("3 procesos");
  await expect(page).toHaveURL(/city=Floridablanca/);
  await page.reload();
  await expect(search.getByLabel("Ciudad o municipio")).toHaveValue("Floridablanca");

  await page.goto("/");
  await search.getByLabel("Régimen").selectOption({ label: "Solo régimen especial" });
  await submit();
  await expect(heading).toHaveText("1 proceso");
  await expect(page.getByRole("article")).toContainText("Régimen especial");

  await page.goto("/");
  await search.getByLabel("Publicación desde").fill("2026-11-01");
  await search.getByLabel("Publicación hasta").fill("2026-11-30");
  await submit();
  await expect(heading).toHaveText("11 procesos");
  await expect(page).toHaveURL(/publishedFrom=2026-11-01&publishedTo=2026-11-30/);

  await page.goto("/");
  await search.getByLabel("Cierre desde").fill("2027-01-12");
  await search.getByLabel("Cierre hasta").fill("2027-01-14");
  await submit();
  await expect(heading).toHaveText("3 procesos");
  await expect(search.getByLabel("Cierre desde")).toHaveAccessibleDescription(/AAAA-MM-DD/);
});

test("asocia cada error de fecha a su campo (HU-015; WCAG 3.3.1)", async ({ page }) => {
  await page.goto("/?publishedFrom=2026-12-15&publishedTo=2026-12-01&closingFrom=2026-13-45");
  await expect(page.getByRole("heading", { level: 2, name: "Revise los filtros" })).toBeVisible();
  const search = page.getByRole("search");
  const publishedTo = search.getByLabel("Publicación hasta");
  await expect(publishedTo).toHaveAttribute("aria-invalid", "true");
  await expect(publishedTo).toHaveAccessibleDescription(
    /La fecha inicial de publicación no puede ser posterior a la final\./,
  );
  const closingFrom = search.getByLabel("Cierre desde");
  await expect(closingFrom).toHaveValue("2026-13-45");
  await expect(closingFrom).toHaveAccessibleDescription(/Use una fecha válida \(AAAA-MM-DD\)\./);
  await expect(page.getByRole("article")).toHaveCount(0);

  // El resumen lleva al campo con el error.
  await page.getByRole("link", { name: "Use una fecha válida (AAAA-MM-DD)." }).click();
  await expect(page).toHaveURL(/#filtro-closingFrom$/);

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("marca como texto los procesos posiblemente fuera del sector TI (RF-006, HU-012)", async ({ page }) => {
  await page.goto("/?q=numero+9");
  const card = page.getByRole("article").filter({ hasText: "Soporte de software número 9 " });
  await expect(card.getByText("Posiblemente fuera del sector TI")).toBeVisible();
  const other = page.getByRole("article").filter({ hasText: "Sistema de Información misional" });
  await page.goto("/?q=misional");
  await expect(other.getByText("Posiblemente fuera del sector TI")).toHaveCount(0);
});
