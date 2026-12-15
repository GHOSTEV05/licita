import type { CompanyProfile } from "@licita/domain";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.ts";
import { CompanyProfileService } from "../src/companies/profile-service.ts";
import { SAMPLE_COMPANY_ID, sampleCompany, sampleProfile } from "../src/infra/db/sample-company.ts";
import { InMemoryCompanyProfileRepository } from "./support/in-memory-profile-repository.ts";

const REAL_COMPANY_ID = "00000000-0000-4000-8000-000000000099";
const url = `/companies/${SAMPLE_COMPANY_ID}/profile`;

describe("perfil de la empresa de ejemplo (CU-06)", () => {
  let repository: InMemoryCompanyProfileRepository;
  let app: ReturnType<typeof buildApp>;

  beforeEach(() => {
    repository = new InMemoryCompanyProfileRepository();
    repository.add({
      companyId: SAMPLE_COMPANY_ID,
      companyName: sampleCompany.name,
      isSample: true,
      profile: structuredClone(sampleProfile),
    });
    repository.add({
      companyId: REAL_COMPANY_ID,
      companyName: "Empresa real",
      isSample: false,
      profile: structuredClone(sampleProfile),
    });
    app = buildApp({ profileService: new CompanyProfileService(repository, sampleProfile) });
  });

  afterEach(async () => {
    await app.close();
  });

  it("GET devuelve el perfil validado con nombre y versión", async () => {
    const response = await app.inject({ method: "GET", url });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      companyId: SAMPLE_COMPANY_ID,
      companyName: sampleCompany.name,
      isSample: true,
      version: 1,
      profile: sampleProfile,
    });
  });

  it("GET no expone el NIT (RNF-027)", async () => {
    const response = await app.inject({ method: "GET", url });
    expect(response.body).not.toContain(sampleCompany.nit);
  });

  it("PUT guarda un perfil válido y aumenta la versión", async () => {
    const edited: CompanyProfile = {
      ...structuredClone(sampleProfile),
      financial: { liquidityIndex: 1.2, debtRatio: 0.7, interestCoverage: "undetermined" },
    };
    const response = await app.inject({ method: "PUT", url, payload: edited });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ version: 2, profile: { financial: edited.financial } });

    const again = await app.inject({ method: "GET", url });
    expect(again.json()).toMatchObject({ version: 2, profile: { financial: edited.financial } });
  });

  it("PUT rechaza un perfil inválido con errores por campo y no guarda nada (RF-035)", async () => {
    const invalid = { ...structuredClone(sampleProfile), unspscClasses: ["432332"] };
    const response = await app.inject({ method: "PUT", url, payload: invalid });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      error: "VALIDATION",
      fieldErrors: [{ path: "unspscClasses.0", message: expect.stringContaining("8 dígitos") as unknown }],
    });
    expect(repository.saves).toBe(0);
  });

  it("PUT rechaza cuerpos mayores de 64 KiB", async () => {
    const big = { ...structuredClone(sampleProfile), padding: "x".repeat(70 * 1024) };
    const response = await app.inject({ method: "PUT", url, payload: big });
    expect(response.statusCode).toBe(413);
    expect(repository.saves).toBe(0);
  });

  it("POST restore vuelve a los valores de ejemplo (RF-037)", async () => {
    await app.inject({
      method: "PUT",
      url,
      payload: { ...structuredClone(sampleProfile), size: "grande" },
    });
    const response = await app.inject({ method: "POST", url: `${url}/restore` });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ version: 3, profile: { size: "pequeña" } });
  });

  it("responde 404 para empresas que no son de ejemplo, inexistentes o con id inválido (AM-05)", async () => {
    for (const id of [
      REAL_COMPANY_ID,
      "00000000-0000-4000-8000-000000000123",
      "no-es-uuid",
      "1%27%20or%201=1",
    ]) {
      const get = await app.inject({ method: "GET", url: `/companies/${id}/profile` });
      expect(get.statusCode, id).toBe(404);
      const put = await app.inject({
        method: "PUT",
        url: `/companies/${id}/profile`,
        payload: sampleProfile,
      });
      expect(put.statusCode, id).toBe(404);
    }
    expect(repository.saves).toBe(0);
  });

  it("responde 409 si el perfil guardado no cumple el esquema actual", async () => {
    repository.add({
      companyId: SAMPLE_COMPANY_ID,
      companyName: sampleCompany.name,
      isSample: true,
      profile: { size: "pequeña", unspscClasses: ["432332"] },
    });
    const response = await app.inject({ method: "GET", url });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ error: "STORED_PROFILE_INVALID" });
  });

  it("oculta los detalles de los errores internos (ASVS V7.4.1)", async () => {
    repository.findSampleProfile = () => Promise.reject(new Error('relation "companies" does not exist'));
    const response = await app.inject({ method: "GET", url });
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain("relation");
    expect(response.json()).toMatchObject({ error: "INTERNAL" });
  });
});
