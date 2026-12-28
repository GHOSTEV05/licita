/**
 * Almacén de los PDF cargados (F4-T05). 🟡 PROVISIONAL: disco local (PDF_STORE_DIR); en despliegue, almacenamiento
 * S3-compatible (ADR-0009). El nombre del archivo es la huella SHA-256, nunca el nombre que envía la persona
 * (RNF-022: «../» no puede alterar la ruta), y la carpeta no se sirve por HTTP (RNF-023).
 */
import { constants } from "node:fs";
import { access, mkdir, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const SHA256_HEX = /^[0-9a-f]{64}$/;
const STORED_NAME = /^([0-9a-f]{64})\.pdf$/;

export interface StoredPdf {
  readonly sha256: string;
  /** Última modificación del archivo: la conciliación de huérfanos no toca los recientes (RET-01). */
  readonly modifiedAt: Date;
}

export interface PdfStore {
  /** Guarda el PDF si no existe ya (la huella identifica el contenido). */
  save(sha256: string, bytes: Uint8Array): Promise<void>;
  /** Borra el PDF. Devuelve `false` si ya no estaba (no es un error). */
  remove(sha256: string): Promise<boolean>;
  /** Lanza un error si el almacén no existe o no se puede escribir en él (RET-04). */
  assertWritable(): Promise<void>;
  /** PDF guardados: solo los nombres `<sha256>.pdf` válidos, lo demás se ignora. Vacío si el almacén no existe. */
  list(): Promise<StoredPdf[]>;
}

/**
 * El almacén no existe o no se puede escribir (RET-04). Mensaje y código sin la ruta: `safeErrorFields` registra el
 * código y la orden de retención muestra el mensaje.
 */
export class PdfStoreUnavailableError extends Error {
  readonly code = "PDF_STORE_UNAVAILABLE";

  constructor() {
    super("El almacén de PDF (PDF_STORE_DIR) no existe o no se puede escribir en él: no se borró nada.");
    this.name = "PdfStoreUnavailableError";
  }
}

const errorCode = (error: unknown): unknown => (error as { code?: unknown } | null)?.code;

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
    try {
      // «wx»: falla si ya existe; como el nombre es la huella, el contenido es el mismo y se ignora. Cualquier
      // otro error (disco lleno, permisos) se propaga: el pliego no se registra sin su archivo.
      await writeFile(path, bytes, { flag: "wx", mode: 0o600 });
    } catch (error) {
      if (errorCode(error) !== "EEXIST") throw error;
    }
  }

  async remove(sha256: string): Promise<boolean> {
    try {
      await unlink(this.pathFor(sha256));
      return true;
    } catch (error) {
      if (errorCode(error) === "ENOENT") return false;
      throw error;
    }
  }

  async assertWritable(): Promise<void> {
    let ok: boolean;
    try {
      ok = (await stat(this.#dir)).isDirectory();
      if (ok) await access(this.#dir, constants.W_OK | constants.X_OK);
    } catch {
      ok = false;
    }
    if (!ok) throw new PdfStoreUnavailableError();
  }

  async list(): Promise<StoredPdf[]> {
    let names: string[];
    try {
      names = await readdir(this.#dir);
    } catch (error) {
      if (errorCode(error) === "ENOENT") return [];
      throw error;
    }
    const stored: StoredPdf[] = [];
    for (const name of names) {
      const sha256 = STORED_NAME.exec(name)?.[1];
      if (sha256 === undefined) continue;
      try {
        const info = await stat(join(this.#dir, name));
        if (info.isFile()) stored.push({ sha256, modifiedAt: info.mtime });
      } catch (error) {
        // Se borró entre readdir y stat (otra limpieza): ya no hay nada que conciliar.
        if (errorCode(error) !== "ENOENT") throw error;
      }
    }
    return stored;
  }
}
