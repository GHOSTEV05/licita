import { defineConfig } from "drizzle-kit";

// Solo genera y aplica migraciones en local; la URL sale del entorno con el valor por defecto de la demo.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/infra/db/schema.ts",
  out: "./src/infra/db/migrations",
  dbCredentials: {
    url: process.env["DATABASE_URL"] ?? "postgres://licita:licita@127.0.0.1:55432/licita",
  },
  strict: true,
  verbose: false,
});
