import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * Perfil de la empresa de ejemplo (CU-06). La API de pruebas guarda el perfil en memoria y lo comparten
 * todas las pruebas: las que editan corren en serie y solo en escritorio, y cada una parte de los valores
 * de ejemplo.
 */
test.describe.configure({ mode: "serial" });

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function restoreSample(page: Page) {
  await page.goto("/perfil");
  await page.getByRole("button", { name: "Restaurar valores de ejemplo" }).click();
  await page.getByRole("button", { name: "Sí, restaurar" }).click();
  await expect(page.getByRole("status")).toContainText("Se restauraron los valores de ejemplo");
}

test("la página del perfil carga los datos de ejemplo y no tiene violaciones de axe", async ({ page }) => {
  await page.goto("/perfil");
  await expect(page.getByRole("heading", { level: 1, name: "Perfil de la empresa" })).toBeVisible();
  await expect(page.getByText("Andina Digital Demo S.A.S. (empresa ficticia)")).toBeVisible();
  await expect(page.getByRole("link", { name: "Perfil de la empresa" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help} (${String(v.nodes.length)})`)).toEqual([]);
});

test.describe("edición", () => {
  test.skip(({ isMobile }) => isMobile, "Editan el estado compartido: solo en escritorio");

  test.beforeEach(async ({ page }) => {
    await restoreSample(page);
  });

  test("guarda cada grupo de campos y los conserva al recargar (RF-034)", async ({ page }) => {
    await page.getByLabel("Tamaño empresarial").selectOption("mediana");
    await page.getByLabel("Año fiscal de los estados financieros").fill("2024");
    await page.getByLabel("Índice de liquidez").fill("1,35");
    await page.getByRole("checkbox", { name: "Indeterminada" }).check();
    await expect(page.getByLabel("Razón de cobertura de intereses")).toBeDisabled();
    await page.getByLabel("Rentabilidad del patrimonio").fill("-0,02");
    await page.getByLabel("Clases UNSPSC inscritas en el RUP").fill("V1.43233200\n81111500, 81112100");

    await page.getByRole("button", { name: "Agregar contrato" }).click();
    await expect(page.getByLabel("Contratante").nth(3)).toBeFocused();
    const contract = page.getByRole("group", { name: "Contrato 4" });
    await contract.getByLabel("Contratante").fill("Entidad nueva de ejemplo");
    await contract.getByLabel("Objeto del contrato").fill("Licenciamiento de software");
    await contract.getByLabel("Fecha de terminación").fill("2025-03-31");
    await contract.getByLabel("Valor en SMMLV").fill("1.200");
    await contract.getByLabel("Clases UNSPSC del contrato").fill("43233200");
    await page.getByRole("button", { name: "Quitar contrato 1" }).click();

    await page.getByRole("checkbox", { name: "Es emprendimiento o empresa de mujeres" }).check();
    await page.getByRole("button", { name: "Guardar perfil" }).click();
    await expect(page.getByRole("status")).toContainText("Perfil guardado");

    await page.reload();
    await expect(page.getByLabel("Tamaño empresarial")).toHaveValue("mediana");
    await expect(page.getByLabel("Año fiscal de los estados financieros")).toHaveValue("2024");
    await expect(page.getByLabel("Índice de liquidez")).toHaveValue("1,35");
    await expect(page.getByRole("checkbox", { name: "Indeterminada" })).toBeChecked();
    await expect(page.getByLabel("Rentabilidad del patrimonio")).toHaveValue("-0,02");
    await expect(page.getByLabel("Clases UNSPSC inscritas en el RUP")).toHaveValue(
      "43233200\n81111500\n81112100",
    );
    await expect(page.getByRole("group", { name: /Contrato/ })).toHaveCount(3);
    const last = page.getByRole("group", { name: "Contrato 3" });
    await expect(last.getByLabel("Contratante")).toHaveValue("Entidad nueva de ejemplo");
    await expect(last.getByLabel("Valor en SMMLV")).toHaveValue("1200");
    await expect(
      page.getByRole("checkbox", { name: "Es emprendimiento o empresa de mujeres" }),
    ).toBeChecked();
  });

  test("muestra los errores por campo, enlaza el resumen y no guarda (RF-035)", async ({ page }) => {
    await page.getByLabel("Índice de liquidez").fill("-1");
    await page.getByLabel("Clases UNSPSC inscritas en el RUP").fill("43233200\n432332");
    const contract = page.getByRole("group", { name: "Contrato 1" });
    await contract.getByLabel("Valor en SMMLV").fill("0");
    await page.getByRole("button", { name: "Guardar perfil" }).click();

    const summary = page.getByRole("alert", { name: /antes de guardar/ });
    await expect(summary).toBeFocused();
    await expect(summary).toContainText("Revise 3 campos antes de guardar");
    await expect(page.getByLabel("Índice de liquidez")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Índice de liquidez")).toHaveAccessibleDescription(/no puede ser negativo/);
    await expect(page.getByLabel("Clases UNSPSC inscritas en el RUP")).toHaveAccessibleDescription(
      /Código 2: Use la clase UNSPSC de 8 dígitos/,
    );

    await summary.getByRole("link", { name: /Contrato 1, valor en SMMLV/ }).click();
    await expect(contract.getByLabel("Valor en SMMLV")).toBeFocused();

    const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

    await page.reload();
    await expect(page.getByLabel("Índice de liquidez")).toHaveValue("2,1");
  });

  test("restaura los valores de ejemplo tras confirmar (RF-037)", async ({ page }) => {
    await page.getByLabel("Tamaño empresarial").selectOption("grande");
    await page.getByRole("button", { name: "Guardar perfil" }).click();
    await expect(page.getByRole("status")).toContainText("Perfil guardado");

    await page.getByRole("button", { name: "Restaurar valores de ejemplo" }).click();
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByLabel("Tamaño empresarial")).toHaveValue("grande");

    await page.getByRole("button", { name: "Restaurar valores de ejemplo" }).click();
    await page.getByRole("button", { name: "Sí, restaurar" }).click();
    await expect(page.getByRole("status")).toContainText("Se restauraron los valores de ejemplo");
    await expect(page.getByLabel("Tamaño empresarial")).toHaveValue("pequeña");
  });

  test("avisa si otra pestaña guardó antes y no pisa sus cambios (SEC-007)", async ({ page, context }) => {
    const other = await context.newPage();
    await other.goto("/perfil");
    await other.getByLabel("Tamaño empresarial").selectOption("micro");
    await other.getByRole("button", { name: "Guardar perfil" }).click();
    await expect(other.getByRole("status")).toContainText("Perfil guardado");

    await page.getByLabel("Tamaño empresarial").selectOption("grande");
    await page.getByRole("button", { name: "Guardar perfil" }).click();
    const summary = page.getByRole("alert", { name: "No se guardó el perfil" });
    await expect(summary).toContainText("Otra pestaña o persona guardó cambios");

    await page.reload();
    await expect(page.getByLabel("Tamaño empresarial")).toHaveValue("micro");
  });
});
