import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Alias de la web (apps/web/tsconfig.json: "@/*" → "./src/*").
    alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("./apps/web/src/", import.meta.url)) }],
  },
  test: {
    include: [
      "apps/*/test/**/*.test.ts",
      "packages/*/test/**/*.test.ts",
      "apps/web/src/**/*.test.ts",
      "test/**/*.test.ts",
    ],
    setupFiles: ["./test/setup/block-network.ts"],
    environment: "node",
    // Las pruebas de integración comparten la base «_test» y vacían tablas: con base de datos, los archivos
    // corren en serie para que no se pisen.
    fileParallelism: process.env["TEST_DATABASE_URL"] === undefined,
    coverage: {
      provider: "v8",
      include: ["apps/*/src/**/*.ts", "packages/*/src/**/*.ts"],
      exclude: ["apps/*/src/server.ts"],
      reporter: ["text", "html"],
      // RNF-032: el CI falla si baja la cobertura de las reglas que deciden el veredicto (🟡 PROVISIONAL: 80 % de
      // líneas; hoy compatibility.ts está en ~92 %, citations.ts en 100 % y grounding.ts en ~98 %).
      thresholds: {
        "packages/domain/src/compatibility.ts": { lines: 80 },
        "packages/domain/src/citations.ts": { lines: 80 },
        "packages/domain/src/grounding.ts": { lines: 80 },
      },
    },
  },
});
