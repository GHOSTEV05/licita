import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * Ficha del proceso (F6-T04). La API de pruebas (apps/api/test/support/e2e-processes.ts) sirve procesos, documentos y
 * análisis ficticios; las pruebas de escritorio y móvil comparten su estado, así que cada una usa un proceso con un
 * papel fijo y no depende de lo que hagan las demás.
 */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const P = {
  flow: "CO1.BDOS.9000010",
  completed: "CO1.BDOS.9000011",
  specialRegime: "CO1.BDOS.9000012",
  notAnalyzable: "CO1.BDOS.9000013",
  aiDisabled: "CO1.BDOS.9000014",
  upload: "CO1.BDOS.9000015",
  stale: "CO1.BDOS.9000016",
};
const SECOP = /^https:\/\/community\.secop\.gov\.co\//;

async function open(page: Page, portfolioId: string) {
  await page.goto(`/procesos/${portfolioId}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

/** PDF mínimo de una página; `tag` cambia la huella para que cada proyecto cargue un archivo distinto. */
function tinyPdf(tag: string): Buffer {
  return Buffer.from(
    `%PDF-1.4\n% ${tag}\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n` +
      `3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`,
    "latin1",
  );
}

test("muestra los datos del proceso, sus documentos y los enlaces a SECOP (RF-012, RF-013, RF-016, RF-021)", async ({
  page,
}) => {
  await open(page, P.completed);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Soporte de software número 2 (proceso de ejemplo)",
  );

  const facts = page.getByRole("region", { name: "Datos del proceso" });
  for (const [label, value] of [
    ["Entidad", "Entidad de ejemplo"],
    ["Modalidad", "Mínima cuantía"],
    ["Régimen", /General/],
    ["Presupuesto", /51\.000\.000/],
    ["Publicación", /1 de diciembre de 2026/],
    ["Cierre", /20 de enero de 2027.*según el cronograma del pliego, pág\. 1/],
    ["UNSPSC", "81111500, 43233200"],
    ["Ubicación", "Bucaramanga, Santander"],
  ] as const) {
    await expect(facts.getByText(label, { exact: true })).toBeVisible();
    await expect(facts.locator("dt", { hasText: label }).locator("+ dd")).toHaveText(value);
  }
  const secop = facts.getByRole("link", { name: /Ver en SECOP/ });
  await expect(secop).toHaveAttribute("href", SECOP);
  await expect(secop).toHaveAttribute("rel", "noopener noreferrer");
  await expect(secop).toHaveAttribute("target", "_blank");

  const documents = page.getByRole("region", { name: "Documentos en SECOP" }).getByRole("listitem");
  await expect(documents).toHaveCount(3);
  await expect(documents.nth(0)).toContainText("Adenda");
  await expect(documents.nth(1)).toContainText("Pliego definitivo");
  await expect(documents.nth(2)).toContainText("Estudio previo");
  await expect(documents.nth(2)).toContainText("Sin enlace de descarga");
  const openLinks = page.getByRole("link", { name: /Abrir en SECOP/ });
  await expect(openLinks).toHaveCount(2);
  for (const link of await openLinks.all()) {
    await expect(link).toHaveAttribute("href", SECOP);
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
  await expect(page.getByRole("heading", { name: "Cómo obtener el pliego" })).toBeVisible();
  await expect(page.getByLabel("Archivo PDF")).toBeVisible();
});

test("avisa el régimen especial y deshabilita la carga si la modalidad no se analiza (RF-014, RF-015)", async ({
  page,
}) => {
  await open(page, P.specialRegime);
  await expect(page.getByRole("heading", { level: 2, name: "Proceso de régimen especial" })).toBeVisible();
  await expect(page.getByText(/no necesariamente con el Decreto 1082/)).toBeVisible();
  await expect(page.getByText("El pliego de este proceso no se analiza en Licita por ahora.")).toBeVisible();
  await expect(page.getByLabel("Archivo PDF")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Analizar pliego" })).toBeDisabled();

  await open(page, P.notAnalyzable);
  await expect(page.getByRole("heading", { name: "Proceso de régimen especial" })).toHaveCount(0);
  await expect(page.getByText(/«Selección abreviada subasta inversa» está fuera del análisis/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cargar PDF" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Analizar pliego" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Analizar pliego" })).toHaveAccessibleDescription(
    /no se analiza/,
  );
});

test("carga un PDF asociado a un documento y rechaza lo que no es PDF (RF-017, RF-018)", async ({
  page,
}, info) => {
  await open(page, P.upload);
  await expect(
    page
      .getByText("Aún no se ha cargado el pliego de este proceso.")
      .or(page.getByRole("heading", { name: "Documentos cargados" })),
  ).toBeVisible();

  await page.getByRole("button", { name: "Cargar PDF" }).click();
  await expect(page.getByLabel("Archivo PDF")).toHaveAccessibleDescription(/Seleccione el PDF/);

  await page.getByLabel("Archivo PDF").setInputFiles({
    name: "pliego.pdf",
    mimeType: "application/pdf",
    buffer: tinyPdf(`${info.project.name}-${String(Date.now())}`),
  });
  await page.getByLabel("Documento de SECOP al que corresponde").selectOption({ index: 2 });
  await page.getByRole("button", { name: "Cargar PDF" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Se cargó el pliego" })).toHaveText(
    "Se cargó el pliego (1 página).",
  );
  await expect(page.getByRole("heading", { name: "Documentos cargados" })).toBeVisible();
  await expect(page.getByText(/Pliego cargado: 1 página/)).toBeVisible();

  await page.getByLabel("Archivo PDF").setInputFiles({
    name: "pliego.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("PK\u0003\u0004 documento de Word renombrado"),
  });
  await page.getByRole("button", { name: "Cargar PDF" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Error:" })).toContainText(
    "El archivo no es un PDF.",
  );
});

test("la carga solo se acepta desde la propia ficha (CSRF) y como PDF", async ({ request }) => {
  const url = `/procesos/${P.upload}/pliego?role=pliego`;
  const pdf = tinyPdf("csrf");
  const foreign = await request.post(url, {
    headers: { origin: "http://evil.example", "content-type": "application/pdf" },
    data: pdf,
  });
  expect(foreign.status()).toBe(403);
  const noOrigin = await request.post(url, { headers: { "content-type": "application/pdf" }, data: pdf });
  expect(noOrigin.status()).toBe(403);
  const multipart = await request.post(url, {
    headers: { origin: "http://127.0.0.1:3100" },
    multipart: { file: { name: "pliego.pdf", mimeType: "application/pdf", buffer: pdf } },
  });
  expect(multipart.status()).toBe(415);
  expect(await multipart.json()).toEqual({ ok: false, message: "Seleccione un archivo PDF." });
});

test("rechaza los subrecursos pedidos desde otro sitio, no la navegación (SEC-106)", async ({ request }) => {
  const subresource = await request.get(`/procesos/${P.completed}`, {
    headers: { "sec-fetch-site": "cross-site", "sec-fetch-mode": "no-cors" },
  });
  expect(subresource.status()).toBe(403);
  const navigation = await request.get(`/procesos/${P.completed}`, {
    headers: { "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate" },
  });
  expect(navigation.status()).toBe(200);
});

test("analiza el pliego, anuncia el estado y muestra el resultado (RF-022)", async ({ page }) => {
  await open(page, P.flow);
  const status = page.getByRole("status").filter({ hasText: /Estado del análisis|aún no se ha analizado/ });
  await expect(status).toHaveAttribute("aria-live", "polite");
  await page.getByRole("button", { name: "Analizar pliego" }).click();
  await expect(status).toContainText(/En cola|Analizando el pliego/);
  await expect(page.getByRole("button", { name: "Analizar pliego" })).toBeDisabled();
  await expect(status).toContainText("Análisis completado", { timeout: 20_000 });
  await expect(page).toHaveURL(/\?analisis=[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 3, name: "Habilitación estimada" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Analizar pliego" })).toBeEnabled();
});

test.describe("resultado del análisis", () => {
  test.beforeEach(async ({ page }) => {
    await open(page, P.completed);
    await expect(page.getByRole("heading", { level: 3, name: "Habilitación estimada" })).toBeVisible();
  });

  test("separa la habilitación del puntaje legal parcial (RF-039, RF-042, RF-043)", async ({ page }) => {
    const eligibility = page.getByRole("region", { name: "Habilitación estimada" });
    await expect(eligibility).toContainText("No habilitado (estimado)");
    const requirement = (id: string) => eligibility.getByRole("listitem").filter({ hasText: `${id} ·` });
    await expect(requirement("R-01")).toContainText("Requiere documento");
    await expect(requirement("R-02")).toContainText("Cumple");
    await expect(requirement("R-03")).toContainText("Falta");
    await expect(requirement("R-03")).toContainText("Dato del perfil usado");
    await expect(requirement("R-03")).toContainText("endeudamiento 0,45; máximo 0,4");
    await expect(requirement("R-04")).toContainText(/contrato 1 \(811115, 1\.?450 SMMLV\)/);
    await expect(requirement("R-05")).toContainText("No determinable");
    // «No aplica»: aparte, con su explicación y cita, y sin contar en «Qué te falta».
    await expect(
      eligibility.getByRole("heading", { name: "Requisitos que no aplican a su empresa" }),
    ).toBeVisible();
    await expect(requirement("R-07")).toContainText("No aplica");
    await expect(requirement("R-07")).toContainText("a su empresa se le aplica el de R-02");
    await expect(requirement("R-07").getByRole("figure")).toContainText("página 13");
    await expect(page.getByRole("region", { name: "Qué te falta" })).not.toContainText("R-07");

    const legal = page.getByRole("region", { name: /Puntaje legal estimado/ });
    await expect(legal.getByRole("heading", { level: 3 })).toHaveText(
      /Puntaje legal estimado — Parcial: no incluye precio ni calidad/,
    );
    await expect(legal).toContainText("10,25 de 11,5 puntos");
    await expect(legal.getByRole("listitem").filter({ hasText: "Mipyme" })).toContainText(
      "Norma: Decreto 1082 de 2015",
    );
  });

  test("lista «qué te falta» en el orden de la API, con citas (RF-044, RF-032)", async ({ page }) => {
    const items = page.getByRole("region", { name: "Qué te falta" }).getByRole("listitem");
    await expect(items).toHaveCount(6);
    await expect(items.nth(0)).toContainText(/^No cumple: Índice de endeudamiento/);
    await expect(items.nth(1)).toContainText(/^Requiere documento:/);
    await expect(items.nth(2)).toContainText(/^No determinable:/);
    await expect(items.nth(4)).toContainText(/^Factor no obtenido: mujeres/);
    await expect(items.nth(0)).toContainText("página 12");
  });

  test("cada cita lleva fragmento, página y enlace al documento de SECOP (RF-032, ADR-0020)", async ({
    page,
  }) => {
    const eligibility = page.getByRole("region", { name: "Habilitación estimada" });
    const first = eligibility.getByRole("figure").first();
    await expect(first.locator("blockquote")).toHaveText(/^«Certificado de existencia/);
    await expect(first).toContainText("pág.");
    await expect(first).toContainText(
      "PLIEGO DE CONDICIONES DEFINITIVO (ejemplo ficticio).pdf, sección 3.1, página 8",
    );
    await expect(first.getByRole("link", { name: /Ver en SECOP/ })).toHaveAttribute(
      "href",
      "https://community.secop.gov.co/Public/Archive/RetrieveFile/Index?DocumentId=900000111",
    );
    // La cita del cierre es de la adenda: enlaza al documento de la adenda.
    const schedule = page.getByRole("listitem").filter({ hasText: "Cierre (presentación de ofertas):" });
    await expect(schedule.getByRole("link", { name: /Ver en SECOP/ })).toHaveAttribute(
      "href",
      /DocumentId=900000112$/,
    );
    const figures = page.getByRole("figure");
    for (const figure of await figures.all()) {
      await expect(figure.locator("blockquote")).toHaveText(/^«.+»$/);
      await expect(figure).toContainText(/página \d+/);
      await expect(figure.getByRole("link", { name: /Ver en SECOP/ })).toHaveAttribute("href", SECOP);
    }
  });

  test("marca la cita no verificada y muestra el texto del modelo como texto (RF-027, RNF-026)", async ({
    page,
  }) => {
    const unverified = page
      .getByRole("region", { name: "Habilitación estimada" })
      .getByRole("listitem")
      .filter({
        hasText: "R-06 ·",
      });
    await expect(unverified).toContainText("No determinable");
    await expect(unverified).toContainText("Cita no verificada contra el texto de la página");
    await expect(page.getByText("Cita no verificada: no cuenta para la compatibilidad.")).toHaveCount(1);

    await expect(
      page.getByText("Certificación ISO/IEC 27001 vigente <b>obligatoria</b>").first(),
    ).toBeVisible();
    await expect(page.getByText(/sistemas de IA <img src=x onerror=/)).toBeVisible();
    expect(await page.evaluate(() => (window as { __licitaXss?: number }).__licitaXss)).toBeUndefined();
    await expect(page.getByText("Texto generado por el análisis, no verificado").first()).toBeVisible();
    await expect(page.getByText(/presupuesto del pliego .* difiere del publicado en SECOP/)).toBeVisible();
  });

  test("avisa junto al resultado que es una estimación de proponente individual (RNF-040, ADR-0014)", async ({
    page,
  }) => {
    // El aviso va dentro de la misma sección que el resultado, no solo en el pie (HU-055; WCAG 1.3.2).
    const eligibility = page.getByRole("region", { name: "Habilitación estimada" });
    await expect(eligibility).toContainText("es una estimación");
    await expect(eligibility).toContainText("no es asesoría jurídica ni garantía de habilitación");
    await expect(eligibility).toContainText("prevalece el pliego");
    // HU-039: el cálculo es de proponente individual y la simulación de plurales llegará después.
    await expect(eligibility).toContainText("proponente individual");
    await expect(eligibility).toContainText("no simula consorcios ni uniones temporales");
    const plural = page.getByRole("heading", {
      level: 4,
      name: "Proponentes plurales (consorcios y uniones temporales)",
    });
    await expect(plural).toBeVisible();
    await expect(plural.locator("..")).toContainText("esa simulación llegará en una versión posterior");
  });

  test("reutiliza el análisis de los mismos documentos", async ({ page }) => {
    await page.getByRole("button", { name: "Analizar pliego" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Estado del análisis" })).toContainText(
      "Ya existe un análisis de estos mismos documentos",
    );
    await expect(page.getByRole("heading", { level: 3, name: "Habilitación estimada" })).toBeVisible();
  });

  test("no tiene violaciones de axe", async ({ page }) => {
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${String(v.nodes.length)})`)).toEqual([]);
  });
});

test("muestra el motivo si el análisis falla (IA no activa)", async ({ page }) => {
  await open(page, P.aiDisabled);
  await page.getByRole("button", { name: "Analizar pliego" }).click();
  const status = page.getByRole("status").filter({ hasText: "Estado del análisis" });
  // Puede quedar el fallo de una corrida anterior: primero se espera el análisis nuevo.
  await expect(status).toContainText(/En cola|Analizando el pliego/);
  await expect(status).toContainText("El análisis no se pudo completar.", { timeout: 20_000 });
  await expect(status).toContainText("El análisis con IA no está activo en esta instalación");
  await expect(page.getByRole("heading", { name: "Habilitación estimada" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Analizar pliego" })).toBeEnabled();
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("avisa si el análisis quedó desactualizado y ofrece volver a analizar", async ({ page }) => {
  await open(page, P.stale);
  await expect(
    page.getByText(/^Análisis desactualizado: los documentos del proceso cambiaron/),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Volver a analizar" })).toBeEnabled();
});

test("avisa de una adenda publicada en SECOP después de la carga, con su enlace (F4-T06)", async ({
  page,
}) => {
  await open(page, P.stale);
  const notice = page.getByRole("region", { name: "SECOP publicó un documento nuevo" });
  await expect(notice).toContainText("ADENDA No 2 (ejemplo ficticio).pdf");
  await expect(notice).toContainText("cárguelo abajo como adenda");
  const link = notice.getByRole("link", { name: /Abrir en SECOP\s*: ADENDA No 2/ });
  await expect(link).toHaveAttribute("href", SECOP);
  await expect(link).toHaveAttribute("target", "_blank");
  const results = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .include("section[aria-labelledby=documentos-nuevos]")
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("no muestra el aviso de documentos nuevos si no los hay", async ({ page }) => {
  await open(page, P.completed);
  await expect(page.getByRole("heading", { name: /SECOP publicó/ })).toHaveCount(0);
});

test("las fichas no tienen violaciones de axe ni desplazamiento horizontal a 320 px (WCAG 1.4.10)", async ({
  page,
}) => {
  for (const id of [P.specialRegime, P.upload]) {
    await open(page, id);
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations.map((v) => `${id} ${v.id}: ${v.help}`)).toEqual([]);
  }
  await page.setViewportSize({ width: 320, height: 800 });
  for (const id of [P.completed, P.upload, P.specialRegime]) {
    await page.goto(`/procesos/${id}`, { waitUntil: "networkidle" });
    await expect(page.getByText(/Cargando/)).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, id).toBeLessThanOrEqual(0);
  }
});

test("un proceso inexistente muestra un mensaje claro", async ({ page }) => {
  await page.goto("/procesos/CO1.BDOS.1");
  await expect(page.getByRole("heading", { level: 1, name: "No encontramos ese proceso" })).toBeVisible();
  await page.goto("/procesos/no-es-un-id");
  await expect(page.getByRole("heading", { level: 1, name: "No encontramos ese proceso" })).toBeVisible();
});

test("avisa en la ficha que el proceso puede estar fuera del sector TI (RF-006, HU-012)", async ({
  page,
}) => {
  await page.goto("/procesos/CO1.BDOS.9000018");
  await expect(
    page.getByRole("heading", { level: 2, name: "Posiblemente fuera del sector TI" }),
  ).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
  await page.goto("/procesos/CO1.BDOS.9000011");
  await expect(page.getByRole("heading", { name: "Posiblemente fuera del sector TI" })).toHaveCount(0);
});
