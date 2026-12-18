/**
 * Almacén de los PDF cargados (F4-T05). 🟡 PROVISIONAL: disco local (PDF_STORE_DIR); en despliegue, almacenamiento
 * S3-compatible (ADR-0009). El nombre del archivo es la huella SHA-256, nunca el nombre que envía la persona
 * (RNF-022: «../» no puede alterar la ruta), y la carpeta no se sirve por HTTP (RNF-023).
 */
import { mkdir, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const SHA256_HEX = /^[0-9a-f]{64}$/;

export interface PdfStore {
  /** Guarda el PDF si no existe ya (la huella identifica el contenido). */
  save(sha256: string, bytes: Uint8Array): Promise<void>;
}

export class LocalPdfStore implements PdfStore {
  readonly #dir: string;

  constructor(dir: string) {
    this.#dir = resolve(dir);
  }

  pathFor(sha256: string): string {
    if (!SHA256_HEX.test(sha256)) throw new Error("Huella SHA-256 inválida.");
    return join(this.#dir, `${sha256}.pdf`);
  }

  async save(sha256: string, bytes: Uint8Array): Promise<void> {
    const path = this.pathFor(sha256);
    await mkdir(this.#dir, { recursive: true });
    const exists = await stat(path).then(
      () => true,
      () => false,
    );
    // «wx»: falla si otro proceso lo creó en el intermedio; el contenido es el mismo, así que se ignora.
    if (!exists) await writeFile(path, bytes, { flag: "wx", mode: 0o600 }).catch(() => undefined);
  }
}
