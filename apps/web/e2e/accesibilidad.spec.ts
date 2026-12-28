import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  { path: "/", heading: "Procesos de tecnología en SECOP II" },
  { path: "/diseno", heading: "Sistema de diseño" },
] as const;

for (const { path, heading } of PAGES) {
  test.describe(`página ${path}`, () => {
    test("no tiene violaciones de WCAG 2.2 A/AA detectables por axe", async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });

    test("declara el idioma español de Colombia y tiene landmarks", async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", "es-CO");
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByRole("contentinfo")).toContainText("CC BY-SA 4.0");
    });
  });
}

test("el primer Tab muestra el enlace para saltar al contenido y lo lleva al main", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Navegación por teclado: solo en escritorio");
  await page.goto("/diseno");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("la navegación marca la página actual", async ({ page }) => {
  await page.goto("/diseno");
  await expect(
    page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Sistema de diseño" }),
  ).toHaveAttribute("aria-current", "page");
});

test("el error de un campo está asociado al campo", async ({ page }) => {
  await page.goto("/diseno");
  const field = page.getByLabel("Patrimonio (COP)");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(/Escribe el patrimonio solo con números/);
});

test("no hay desplazamiento horizontal a 320 px (WCAG 1.4.10)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const { path } of PAGES) {
    // Se mide con el contenido transmitido (Suspense) ya en la página, no con el de espera.
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByText(/Cargando/)).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("envía las cabeceras de seguridad (AM-18)", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});
