// Hook de Git de secretos (.githooks/verificar-secretos.mjs) sobre un repositorio temporal real.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const hook = fileURLToPath(new URL("../../.githooks/verificar-secretos.mjs", import.meta.url));
let repo: string;

function git(...args: string[]): string {
  return execFileSync("git", ["-c", "core.hooksPath=/dev/null", ...args], { cwd: repo, encoding: "utf8" });
}

function addFile(path: string, content = "x\n"): void {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), content);
  git("add", "-f", "--", path);
}

// Claves falsas armadas en tiempo de ejecución: así este archivo no dispara el hook al confirmarlo.
const fakeAnthropicKey = ["sk", "ant", "api03", "A".repeat(40)].join("-");
const fakePrivateKey = ["-----BEGIN", "RSA", "PRIVATE", "KEY-----"].join(" ");

function runHook(mode: "pre-commit" | "pre-push", stdin = "") {
  const env = { ...process.env };
  delete env["CLAUDECODE"];
  return spawnSync(process.execPath, [hook, mode], { cwd: repo, input: stdin, encoding: "utf8", env });
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "licita-hook-"));
  git("init", "-q");
  git("config", "user.email", "prueba@example.com");
  git("config", "user.name", "Prueba");
  git("commit", "-q", "--allow-empty", "-m", "base");
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe("verificar-secretos (pre-commit)", () => {
  it("deja pasar archivos normales, también con tildes", () => {
    addFile("docs/configuración.md");
    expect(runHook("pre-commit").status).toBe(0);
  });

  it.each(["configuración/.env", "secrets/clave-ñ.txt", "llave-ñ.pem", ".env.local"])(
    "bloquea %s (SEC-114: rutas con caracteres no ASCII)",
    (path) => {
      addFile(path);
      const result = runHook("pre-commit");
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(path);
    },
  );
});

describe("verificar-secretos: contenido (SEC-115)", () => {
  it("bloquea una clave de Anthropic pegada en un documento sin mostrarla", () => {
    addFile("docs/notas.md", `La clave es ${fakeAnthropicKey}\n`);
    const result = runHook("pre-commit");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("docs/notas.md: clave de la API de Anthropic");
    expect(result.stderr).not.toContain(fakeAnthropicKey);
  });

  it("bloquea una clave privada PEM", () => {
    addFile("fixtures/x.txt", `${fakePrivateKey}\nMIIB\n`);
    expect(runHook("pre-commit").status).toBe(1);
  });

  it("deja pasar la URL de la base de la demo y textos que solo mencionan el formato", () => {
    addFile(
      ".env.example",
      "DATABASE_URL=postgres://licita:licita@127.0.0.1:55432/licita\nANTHROPIC_API_KEY=\n",
    );
    addFile("docs/claves.md", "Las claves de Anthropic empiezan por sk-ant-.\n");
    expect(runHook("pre-commit").status).toBe(0);
  });

  it("bloquea en pre-push una clave que se añadió y luego se borró dentro de lo que se sube", () => {
    addFile("src/config.ts", `const key = "${fakeAnthropicKey}";\n`);
    git("commit", "-q", "-m", "con clave");
    addFile("src/config.ts", "const key = process.env.KEY;\n");
    git("commit", "-q", "-m", "sin clave");
    const sha = git("rev-parse", "HEAD").trim();
    const result = runHook("pre-push", `refs/heads/x ${sha} refs/heads/x ${"0".repeat(40)}\n`);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("src/config.ts: clave de la API de Anthropic");
  });
});

describe("verificar-secretos (pre-push)", () => {
  it("bloquea un secreto con tildes en un commit que se va a subir a una rama nueva", () => {
    addFile("configuración/.env");
    git("commit", "-q", "-m", "secreto");
    const sha = git("rev-parse", "HEAD").trim();
    const result = runHook("pre-push", `refs/heads/x ${sha} refs/heads/x ${"0".repeat(40)}\n`);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("configuración/.env");
  });
});
