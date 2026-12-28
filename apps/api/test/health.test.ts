import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.ts";

describe("GET /health (prueba de humo)", () => {
  const app = buildApp();

  afterAll(async () => {
    await app.close();
  });

  it("responde 200 con estado ok", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  it("responde 404 en rutas inexistentes", async () => {
    const response = await app.inject({ method: "GET", url: "/no-existe" });
    expect(response.statusCode).toBe(404);
  });
});
