import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["apps/*/test/**/*.test.ts", "packages/*/test/**/*.test.ts", "apps/web/src/**/*.test.ts"],
    setupFiles: ["./test/setup/block-network.ts"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["apps/*/src/**/*.ts", "packages/*/src/**/*.ts"],
      exclude: ["apps/*/src/server.ts"],
      reporter: ["text", "html"],
    },
  },
});
