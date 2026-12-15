import { buildApp } from "./app.ts";

// 🟡 PROVISIONAL (F3-T05 los moverá a la configuración validada): puerto y host por defecto.
// La demo escucha solo en 127.0.0.1 porque el MVP no tiene inicio de sesión (modelo de amenazas, AM-05).
const port = Number(process.env["PORT"] ?? 3001);
const host = process.env["HOST"] ?? "127.0.0.1";

const app = buildApp({ logger: true });

try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
