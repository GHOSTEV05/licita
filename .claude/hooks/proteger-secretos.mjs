#!/usr/bin/env node
// PreToolUse: bloquea lectura/escritura de .env y archivos de secretos.
// Sale con código 2 (bloqueo) y explica el motivo en stderr.

import { basename } from "node:path";

const PERMITIDOS = new Set([".env.example", ".env.sample", ".env.template"]);

function esSecreto(ruta) {
  if (!ruta || typeof ruta !== "string") return false;
  const normal = ruta.replace(/\\/g, "/");
  const nombre = basename(normal).toLowerCase();
  if (PERMITIDOS.has(nombre)) return false;
  return (
    /^\.env(\..+)?$/.test(nombre) ||
    /\.(pem|key|p12|pfx|jks|keystore)$/.test(nombre) ||
    /^id_(rsa|dsa|ecdsa|ed25519)/.test(nombre) ||
    /^credentials.*\.json$/.test(nombre) ||
    /^service-account.*\.json$/.test(nombre) ||
    /(^|\/)secrets(\/|$)/i.test(normal)
  );
}

function comandoTocaSecretos(cmd) {
  if (!cmd || typeof cmd !== "string") return false;
  // Divide el comando en tokens aproximados y revisa cada uno como ruta.
  const tokens = cmd.split(/[\s'"`;|&()<>=,]+/).filter(Boolean);
  return tokens.some((t) => esSecreto(t) || /(^|[\/\\])\.env(\.(?!example\b|sample\b|template\b)[\w-]+)?$/i.test(t));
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
  const herramienta = datos.tool_name ?? "";
  const ti = datos.tool_input ?? {};

  const rutas = [ti.file_path, ti.notebook_path, ti.path, ti.pattern, ti.glob].filter(Boolean);
  let bloqueado = rutas.some(esSecreto);
  if (!bloqueado && (herramienta === "Bash" || herramienta === "PowerShell")) {
    bloqueado = comandoTocaSecretos(ti.command);
  }

  if (bloqueado) {
    process.stderr.write(
      `Bloqueado por la política de Licita: ${herramienta} intenta acceder a un archivo de secretos ` +
        `(.env, claves, credenciales). Usa .env.example para documentar variables y pide a Santiago ` +
        `que configure los valores reales.\n`
    );
    process.exit(2);
  }
  process.exit(0);
});
