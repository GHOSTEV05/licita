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

test("marca como texto los procesos posiblemente fuera del sector TI (RF-006, HU-012)", async ({ page }) => {
  await page.goto("/?q=numero+9");
  const card = page.getByRole("article").filter({ hasText: "Soporte de software número 9 " });
  await expect(card.getByText("Posiblemente fuera del sector TI")).toBeVisible();
  const other = page.getByRole("article").filter({ hasText: "Sistema de Información misional" });
  await page.goto("/?q=misional");
  await expect(other.getByText("Posiblemente fuera del sector TI")).toHaveCount(0);
});
