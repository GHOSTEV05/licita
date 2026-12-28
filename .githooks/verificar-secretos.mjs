#!/usr/bin/env node
// Verificación de secretos e historial en hooks de Git (pre-commit y pre-push).
// Ve los objetos reales que se van a confirmar o subir. Falla cerrado: si git
// devuelve un error, bloquea. Uso: node verificar-secretos.mjs <pre-commit|pre-push>

import { basename } from "node:path";
import { execFileSync } from "node:child_process";

const PERMITIDOS = new Set([".env.example", ".env.sample", ".env.template"]);
const CERO = /^0+$/;

export function esSecreto(ruta) {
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

// Rutas de archivo separadas por NUL (-z): sin -z, git pone entre comillas y escapa en octal las rutas con
// caracteres no ASCII («"configuraci\303\263n/.env"») y esSecreto no las reconocería (SEC-114).
function rutasGit(args) {
  return execFileSync("git", ["-c", "core.quotePath=false", ...args, "-z"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  })
    .split("\0")
    .map((ruta) => ruta.replace(/^\n+/, ""))
    .filter(Boolean);
}

function bloquear(motivo) {
  process.stderr.write(`\n[licita] Bloqueado: ${motivo}\n\n`);
  process.exit(1);
}

function revisarArchivos(archivos, contexto) {
  const malos = [...new Set(archivos)].filter(esSecreto);
  if (malos.length) bloquear(`${contexto} incluye archivos de secretos: ${malos.join(", ")}`);
}

function preCommit() {
  let archivos;
  try {
    archivos = rutasGit(["diff", "--cached", "--name-only", "--diff-filter=ACMR"]);
  } catch {
    bloquear("no se pudo leer el índice de git para verificar secretos.");
  }
  revisarArchivos(archivos, "el commit");
}

async function prePush() {
  let entrada = "";
  for await (const trozo of process.stdin) entrada += trozo;
  const lineas = entrada.split(/\r?\n/).filter(Boolean);
  for (const linea of lineas) {
    const [refLocal, shaLocal, refRemota, shaRemoto] = linea.split(" ");
    // Claude Code (CLAUDECODE=1) no puede subir a main: Santiago fusiona los pull requests.
    if (process.env.CLAUDECODE && refRemota === "refs/heads/main") bloquear("Claude no puede hacer push a main; sube una rama y abre un pull request.");
    if (CERO.test(shaLocal)) bloquear(`borrar la rama remota ${refRemota} no está permitido.`);
    let archivos;
    try {
      if (CERO.test(shaRemoto)) {
        // -m: incluye también los archivos introducidos en commits de merge.
        // Rama nueva en el remoto: todos los commits que el remoto no tiene.
        archivos = rutasGit(["log", "-m", "--name-only", "--format=", shaLocal, "--not", "--remotes"]);
      } else {
        // Debe ser fast-forward: el commit remoto tiene que ser ancestro del local.
        try {
          execFileSync("git", ["merge-base", "--is-ancestor", shaRemoto, shaLocal], { stdio: "ignore" });
        } catch {
          bloquear(`push no fast-forward (reescritura de historial) a ${refRemota}.`);
        }
        archivos = rutasGit(["log", "-m", "--name-only", "--format=", `${shaRemoto}..${shaLocal}`]);
      }
    } catch {
      bloquear(`no se pudo calcular el contenido del push de ${refLocal}.`);
    }
    revisarArchivos(archivos, `el push de ${refLocal}`);
  }
}

const modo = process.argv[2];
if (modo === "pre-commit") preCommit();
else if (modo === "pre-push") await prePush();
else bloquear(`modo desconocido: ${modo}`);
