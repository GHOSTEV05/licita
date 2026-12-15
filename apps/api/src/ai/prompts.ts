/**
 * Prompts versionados en el repositorio (CLAUDE.md §5; SRS RNF-031): `apps/api/prompts/<nombre>/v<n>.md`.
 * La versión que se guarda con cada análisis y entra en la clave de caché incluye un resumen SHA-256 del
 * contenido, así que editar el archivo sin subir el número también invalida la caché.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export interface VersionedPrompt {
  readonly text: string;
  /** Por ejemplo «extraccion-pliego@v1#3f2a9c1b». */
  readonly version: string;
}

const NAME = /^[a-z0-9-]{1,60}$/;

export function loadPrompt(name: string, version: number): VersionedPrompt {
  if (!NAME.test(name) || !Number.isInteger(version) || version < 1) throw new Error("Prompt inválido.");
  const text = readFileSync(new URL(`../../prompts/${name}/v${String(version)}.md`, import.meta.url), "utf8")
    .replace(/\r\n/g, "\n")
    .trim();
  const digest = createHash("sha256").update(text).digest("hex").slice(0, 8);
  return { text, version: `${name}@v${String(version)}#${digest}` };
}
