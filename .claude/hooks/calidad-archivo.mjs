#!/usr/bin/env node
// PostToolUse (Edit|Write|MultiEdit): formato, lint y typecheck del archivo afectado.
// Independiente del stack: solo ejecuta las herramientas que estén instaladas en el
// paquete más cercano (node_modules/.bin). Si no hay ninguna, termina en silencio.
// Si una herramienta falla, sale con código 2 para que Claude vea el error y lo corrija.

import { existsSync } from "node:fs";
import { dirname, extname, join, resolve, relative } from "node:path";
import { spawnSync } from "node:child_process";

const EXT_PRETTIER = new Set([".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts", ".json", ".css", ".scss", ".html", ".md", ".yaml", ".yml", ".vue", ".svelte"]);
const EXT_ESLINT = new Set([".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts", ".vue", ".svelte"]);
const EXT_TS = new Set([".ts", ".tsx", ".mts", ".cts"]);
const esWindows = process.platform === "win32";

function paqueteMasCercano(archivo, raiz) {
  let dir = dirname(archivo);
  while (true) {
    if (existsSync(join(dir, "package.json"))) return dir;
    const padre = dirname(dir);
    if (padre === dir || relative(raiz, dir).startsWith("..")) return null;
    dir = padre;
  }
}

function binario(nombre, dirs) {
  for (const d of dirs) {
    const base = join(d, "node_modules", ".bin", nombre);
    const ruta = esWindows ? `${base}.cmd` : base;
    if (existsSync(ruta)) return ruta;
  }
  return null;
}

function ejecutar(bin, args, cwd) {
  const r = spawnSync(esWindows ? `"${bin}"` : bin, args.map((a) => (esWindows ? `"${a}"` : a)), {
    cwd,
    encoding: "utf8",
    shell: esWindows,
    timeout: 170_000,
  });
  return { ok: r.status === 0, salida: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}

let entrada = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (entrada += c));
process.stdin.on("end", () => {
  let datos;
  try {
    datos = JSON.parse(entrada || "{}");
  } catch {
    process.exit(0);
  }
  const ruta = datos.tool_input?.file_path;
  if (!ruta) process.exit(0);

  const raiz = resolve(process.env.CLAUDE_PROJECT_DIR || datos.cwd || process.cwd());
  const archivo = resolve(raiz, ruta);
  if (!existsSync(archivo) || /node_modules/.test(archivo)) process.exit(0);

  const paquete = paqueteMasCercano(archivo, raiz);
  if (!paquete) process.exit(0);
  const dirsBin = [...new Set([paquete, raiz])];
  const ext = extname(archivo).toLowerCase();
  const errores = [];

  const prettier = EXT_PRETTIER.has(ext) && binario("prettier", dirsBin);
  if (prettier) {
    const r = ejecutar(prettier, ["--write", "--ignore-unknown", archivo], paquete);
    if (!r.ok) errores.push(`prettier:\n${r.salida}`);
  }

  const eslint = EXT_ESLINT.has(ext) && binario("eslint", dirsBin);
  if (eslint) {
    const r = ejecutar(eslint, ["--no-warn-ignored", archivo], paquete);
    if (!r.ok) errores.push(`eslint:\n${r.salida}`);
  }

  const tsc = EXT_TS.has(ext) && existsSync(join(paquete, "tsconfig.json")) && binario("tsc", dirsBin);
  if (tsc) {
    const r = ejecutar(tsc, ["--noEmit", "-p", join(paquete, "tsconfig.json")], paquete);
    if (!r.ok) errores.push(`tsc:\n${r.salida}`);
  }

  if (errores.length) {
    process.stderr.write(`Problemas de calidad en ${relative(raiz, archivo)}:\n\n${errores.join("\n\n").slice(0, 8000)}\n`);
    process.exit(2);
  }
  process.exit(0);
});
