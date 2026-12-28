// Hook PreToolUse de Claude Code (.claude/hooks/proteger-secretos.mjs) sobre un repositorio temporal real.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const hook = fileURLToPath(new URL("../../.claude/hooks/proteger-secretos.mjs", import.meta.url));
let repo: string;

function git(...args: string[]): void {
  execFileSync("git", args, { cwd: repo, stdio: "ignore" });
}

function runBash(command: string): number | null {
  const input = JSON.stringify({ tool_name: "Bash", tool_input: { command } });
  return spawnSync(process.execPath, [hook], { cwd: repo, input, encoding: "utf8" }).status;
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "licita-claude-hook-"));
  mkdirSync(join(repo, ".githooks"));
  git("init", "-q");
  git("config", "core.hooksPath", ".githooks");
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe("proteger-secretos: abreviaturas y comandos de bajo nivel (SEC-116)", () => {
  it.each([
    "git add --forc configuracion/x",
    "git add --fo x",
    "git add -f x",
    "git commit -m x --no-veri",
    "git commit --no-v -m x",
    "git commit -n -m x",
    "git commit-tree HEAD^{tree} -m x",
    "git -C . update-ref refs/heads/x HEAD",
    "git hash-object -w archivo",
    "git replace abc123 def456",
    "cat datos | git fast-import",
  ])("bloquea `%s`", (command) => {
    expect(runBash(command)).toBe(2);
  });

  it.each([
    'git commit -m "replace update-ref y commit-tree en el texto"',
    "git add docs/archivo.md",
    "git hash-object archivo",
    "git log --grep commit-tree",
    "git commit -m x --verbose",
  ])("deja pasar `%s`", (command) => {
    expect(runBash(command)).toBe(0);
  });
});

describe("proteger-secretos: hooks activos (SEC-121)", () => {
  it.each([".githooks", "./.githooks"])("acepta core.hooksPath relativo «%s»", (value) => {
    git("config", "core.hooksPath", value);
    expect(runBash("git commit -m x")).toBe(0);
  });

  it("acepta core.hooksPath como ruta absoluta a la carpeta .githooks de la copia", () => {
    git("config", "core.hooksPath", join(repo, ".githooks"));
    expect(runBash("git commit -m x")).toBe(0);
  });

  it("bloquea si core.hooksPath apunta a otra carpeta", () => {
    const other = mkdtempSync(join(tmpdir(), "licita-otros-hooks-"));
    try {
      git("config", "core.hooksPath", other);
      expect(runBash("git commit -m x")).toBe(2);
    } finally {
      rmSync(other, { recursive: true, force: true });
    }
  });

  it("bloquea si core.hooksPath no está configurado", () => {
    git("config", "--unset", "core.hooksPath");
    expect(runBash("git commit -m x")).toBe(2);
  });
});
