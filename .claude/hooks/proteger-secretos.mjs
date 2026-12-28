#!/usr/bin/env node
// PreToolUse: bloquea lectura/escritura de .env y archivos de secretos.
// Sale con código 2 (bloqueo) y explica el motivo en stderr.

import { basename, join, resolve } from "node:path";
import { realpathSync } from "node:fs";
import { execFileSync } from "node:child_process";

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

// Comandos git sensibles. Los hooks de Git (.githooks/) verifican el contenido real
// que se confirma o se sube; aquí solo se restringe la forma del comando.
// Cada invocación de git que mencione "push" debe ser exactamente una de las permitidas
// (lista blanca estricta: cualquier otra forma, opción global o ruta se bloquea).
// Solo ramas de trabajo; nunca main (Santiago fusiona los pull requests en GitHub).
const PUSH_PERMITIDOS = [/^git push (-u )?origin (feat|fix|docs|chore)\/[a-z0-9][a-z0-9._-]*$/];

function segmentosGit(cmd, verbo) {
  const re = new RegExp("\\bgit(?:\\.exe)?\\b[^;&|\\n]*?\\b" + verbo + "\\b[^;&|\\n]*", "g");
  return [...cmd.matchAll(re)].map((m) => m[0].replace(/\s+\d?>\s*$/, "").replace(/\s+/g, " ").trim());
}

function pushNoPermitido(cmd) {
  return segmentosGit(cmd, "push").some((seg) => !PUSH_PERMITIDOS.some((r) => r.test(seg)));
}

// Git acepta abreviaturas sin ambigüedad de las opciones largas (`--forc` = `--force`; SEC-116).
function addForzado(cmd) {
  return segmentosGit(cmd, "add").some((seg) =>
    seg.split(" ").some((t) => /^--f(o(r(c(e)?)?)?)?$/.test(t) || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(t))
  );
}

// Comandos de bajo nivel que crean commits o mueven ramas sin pasar por pre-commit (SEC-116).
const GIT_BAJO_NIVEL = new Set(["commit-tree", "update-ref", "fast-import", "replace"]);
// Opciones globales de git que llevan su valor en el token siguiente.
const OPCIONES_CON_VALOR = new Set(["-c", "-C", "--git-dir", "--work-tree", "--namespace", "--exec-path"]);

// Subcomando de cada invocación de git (el primer token tras `git` y sus opciones globales) y sus argumentos.
function subcomandosGit(cmd) {
  const resultado = [];
  for (const parte of cmd.split(/[;&|\n]+/)) {
    const tokens = parte.trim().split(/\s+/);
    let i = tokens.findIndex((t) => /(^|[\/\\])git(\.exe)?$/.test(t));
    if (i < 0) continue;
    i += 1;
    while (i < tokens.length && tokens[i].startsWith("-")) i += OPCIONES_CON_VALOR.has(tokens[i]) ? 2 : 1;
    if (i < tokens.length) resultado.push({ verbo: tokens[i], args: tokens.slice(i + 1) });
  }
  return resultado;
}

function usaGitBajoNivel(cmd) {
  return subcomandosGit(cmd).some(
    ({ verbo, args }) =>
      GIT_BAJO_NIVEL.has(verbo) || (verbo === "hash-object" && args.some((t) => /^-[a-zA-Z]*w/.test(t))),
  );
}

// Intentos de saltarse o desactivar los hooks de Git (.githooks/).
function evadeHooks(cmd) {
  if (/core\.hookspath|GIT_CONFIG/i.test(cmd)) return true;
  if (usaGitBajoNivel(cmd)) return true;
  // Cualquier abreviatura de --no-verify (`--no-veri`), y las ambiguas también: `--no-v…` (SEC-116).
  return [...segmentosGit(cmd, "commit"), ...segmentosGit(cmd, "push"), ...segmentosGit(cmd, "merge")].some((seg) =>
    seg.split(" ").some((t) => /^--no-v/.test(t) || /^-[a-zA-Z]*n[a-zA-Z]*$/.test(t))
  );
}

// Los hooks de Git deben estar activos antes de commit, merge o push: core.hooksPath tiene que apuntar a la
// carpeta .githooks de la copia de trabajo, escrita como ruta relativa o absoluta (SEC-121). Falla cerrado.
function hooksActivos() {
  try {
    const opciones = { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] };
    const valor = execFileSync("git", ["config", "--get", "core.hooksPath"], opciones).trim();
    const raiz = execFileSync("git", ["rev-parse", "--show-toplevel"], opciones).trim();
    if (!valor) return false;
    return realpathSync(resolve(raiz, valor)) === realpathSync(join(raiz, ".githooks"));
  } catch {
    return false;
  }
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
    const cmd = ti.command ?? "";
    if (pushNoPermitido(cmd)) {
      process.stderr.write(
        "Bloqueado por la política de Licita: solo se permite `git push -u origin <feat|fix|docs|chore>/<tema>`, sin opciones extra. Nunca a main.\n"
      );
      process.exit(2);
    }
    if (evadeHooks(cmd)) {
      process.stderr.write("Bloqueado por la política de Licita: no se permite saltarse ni cambiar los hooks de Git.\n");
      process.exit(2);
    }
    const usaGitSensible = ["commit", "push", "merge"].some((v) => segmentosGit(cmd, v).length);
    if (usaGitSensible && !hooksActivos()) {
      process.stderr.write(
        "Bloqueado por la política de Licita: los hooks de Git no están activos. Ejecuta git config core.hooksPath .githooks (ver README).\n"
      );
      process.exit(2);
    }
    if (addForzado(cmd)) {
      process.stderr.write("Bloqueado por la política de Licita: `git add` forzado no está permitido.\n");
      process.exit(2);
    }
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
