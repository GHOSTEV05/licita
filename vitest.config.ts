import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Alias de la web (apps/web/tsconfig.json: "@/*" → "./src/*").
    alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("./apps/web/src/", import.meta.url)) }],
  },
  test: {
    include: ["apps/*/test/**/*.test.ts", "packages/*/test/**/*.test.ts", "apps/web/src/**/*.test.ts"],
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
    },
  },
});
