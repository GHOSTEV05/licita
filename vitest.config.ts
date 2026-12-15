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
    // 🟢 La caché de módulos en disco de Vitest 5 producía fallos intermitentes («reading 'config'»)
    // tras editar archivos; la suite es pequeña y no la necesita.
    fsModuleCache: false,
    coverage: {
      provider: "v8",
      include: ["apps/*/src/**/*.ts", "packages/*/src/**/*.ts"],
      exclude: ["apps/*/src/server.ts"],
      reporter: ["text", "html"],
    },
  },
});
