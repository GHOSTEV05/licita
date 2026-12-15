import { defineConfig, devices } from "@playwright/test";

// Pruebas de extremo a extremo y de accesibilidad sobre la compilación de producción (F6-T01; se amplían en F6-T06).
const PORT = 3100;
/** API real con el perfil en memoria (apps/api/test/support/e2e-server.ts): sin PostgreSQL en el CI. */
const API_PORT = 3101;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? "github" : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"] } },
    { name: "movil", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: `node ../api/test/support/e2e-server.ts ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/health`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `npx next start --hostname 127.0.0.1 --port ${PORT}`,
      url: `http://127.0.0.1:${PORT}`,
      reuseExistingServer: !process.env["CI"],
      timeout: 120_000,
      env: { LICITA_API_URL: `http://127.0.0.1:${API_PORT}` },
    },
  ],
});
