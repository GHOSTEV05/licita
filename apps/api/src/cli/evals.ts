/**
 * Runner de evals de la extracción (F5-T08): `npm run evals` (desde la raíz) o `npm run evals -w @licita/api`.
 * Opciones en `apps/api/src/evals/cli.ts` y en `evals/README.md`. Por defecto usa el cliente falso (sin red ni
 * costo). El informe de un conjunto real puede contener rutas y valores del pliego: guárdelo en la carpeta
 * privada (../licita-evals), no en el repositorio (ADR-0021).
 */
import { runEvalsCli } from "../evals/cli.ts";
import { PdfjsReader } from "../infra/pdf/pdfjs-reader.ts";

process.exitCode = await runEvalsCli(
  process.argv.slice(2),
  process.env,
  // El informe va a la salida estándar; los avisos, a la de errores.
  {
    out: (text) => process.stdout.write(`${text}\n`),
    err: (text) => {
      console.error(text);
    },
  },
  { pdfReader: new PdfjsReader() },
);
