/**
 * Lanzador de Vitest que normaliza la letra de unidad en Windows.
 *
 * Si el directorio de trabajo llega con la unidad en minúscula («c:\…», como lo abre VS Code), Vitest 5 resuelve
 * su propio CLI con esa ruta y los archivos de prueba importan `vitest` con «C:\…». Node trata las dos URL como
 * módulos distintos, así que hay dos instancias de Vitest y todas las pruebas fallan con
 * «Cannot read properties of undefined (reading 'config')». Este script arranca Vitest desde la ruta en mayúscula.
 *
 * Uso: node scripts/run-vitest.mjs <argumentos de vitest>   (lo usan `npm test` y `npm run coverage`).
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const upperDrive = (path) =>
  process.platform === "win32" && /^[a-z]:/.test(path) ? path.charAt(0).toUpperCase() + path.slice(1) : path;

const root = upperDrive(fileURLToPath(new URL("..", import.meta.url)));
const cli = join(root, "node_modules", "vitest", "vitest.mjs");

const child = spawn(process.execPath, [cli, ...process.argv.slice(2)], { cwd: root, stdio: "inherit" });
child.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
