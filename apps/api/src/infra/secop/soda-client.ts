/**
 * Cliente de la API SODA de datos.gov.co para SECOP II (F4-T03). Ver docs/datos/fuentes-secop.md.
 *
 * - Paginación con $limit/$offset; exige un $order estable para no saltar ni repetir filas.
 * - Reintentos con espera exponencial y jitter ante 429, 5xx y errores de red; respeta Retry-After.
 * - Tiempo máximo por petición. Token de aplicación opcional (cabecera X-App-Token).
 * - Los valores que se interpolan en SoQL se escapan con `soqlString` (modelo de amenazas, AM-08).
 */

export type SodaRow = Readonly<Record<string, unknown>>;

export interface SodaQuery {
  /** Lista blanca de columnas: obligatoria para no ingerir datos personales innecesarios (LEG-19). */
  readonly select: string;
  readonly where?: string;
  /** Obligatorio para paginar de forma estable (p. ej. "id_del_proceso"). */
  readonly order: string;
  /** Máximo total de filas a devolver; sin límite si se omite. */
  readonly maxRows?: number;
}

export interface SodaClientOptions {
  readonly baseUrl: string;
  readonly appToken?: string | undefined;
  readonly fetch?: typeof fetch;
  readonly pageSize?: number;
  readonly maxRetries?: number;
  readonly baseDelayMs?: number;
  readonly timeoutMs?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly random?: () => number;
}

export class SodaError extends Error {
  readonly status: number | undefined;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "SodaError";
    this.status = status;
  }
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
const DATASET_ID = /^[a-z0-9]{4}-[a-z0-9]{4}$/;

/** Escapa un texto como literal de SoQL (comillas simples duplicadas). */
export function soqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class SodaClient {
  readonly #baseUrl: string;
  readonly #appToken: string | undefined;
  readonly #fetch: typeof fetch;
  readonly #pageSize: number;
  readonly #maxRetries: number;
  readonly #baseDelayMs: number;
  readonly #timeoutMs: number;
  readonly #sleep: (ms: number) => Promise<void>;
  readonly #random: () => number;

  constructor(options: SodaClientOptions) {
    this.#baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.#appToken = options.appToken;
    this.#fetch = options.fetch ?? globalThis.fetch;
    this.#pageSize = options.pageSize ?? 1000;
    this.#maxRetries = options.maxRetries ?? 5;
    this.#baseDelayMs = options.baseDelayMs ?? 500;
    this.#timeoutMs = options.timeoutMs ?? 30_000;
    this.#sleep = options.sleep ?? defaultSleep;
    this.#random = options.random ?? Math.random;
  }

  /** Recorre todas las filas de la consulta, página por página. */
  async *rows(datasetId: string, query: SodaQuery): AsyncGenerator<SodaRow> {
    if (!DATASET_ID.test(datasetId)) throw new SodaError(`Identificador de dataset inválido: ${datasetId}`);
    if (!query.select.trim()) throw new SodaError("La consulta necesita una lista de columnas ($select).");
    if (!query.order.trim()) throw new SodaError("La consulta necesita un $order estable para paginar.");

    let offset = 0;
    let emitted = 0;
    const max = query.maxRows ?? Number.POSITIVE_INFINITY;

    while (emitted < max) {
      const limit = Math.min(this.#pageSize, max - emitted);
      const page = await this.#getPage(datasetId, query, limit, offset);
      for (const row of page) {
        yield row;
        emitted += 1;
      }
      if (page.length < limit) return;
      offset += page.length;
    }
  }

  /** Devuelve todas las filas en un arreglo (para consultas acotadas). */
  async all(datasetId: string, query: SodaQuery): Promise<SodaRow[]> {
    const result: SodaRow[] = [];
    for await (const row of this.rows(datasetId, query)) result.push(row);
    return result;
  }

  async #getPage(datasetId: string, query: SodaQuery, limit: number, offset: number): Promise<SodaRow[]> {
    const url = new URL(`${this.#baseUrl}/${datasetId}.json`);
    url.searchParams.set("$select", query.select);
    if (query.where) url.searchParams.set("$where", query.where);
    url.searchParams.set("$order", query.order);
    url.searchParams.set("$limit", String(limit));
    url.searchParams.set("$offset", String(offset));

    const headers: Record<string, string> = { Accept: "application/json" };
    if (this.#appToken) headers["X-App-Token"] = this.#appToken;

    for (let attempt = 0; ; attempt++) {
      let response: Response;
      try {
        // Sin redirecciones: el token de aplicación nunca debe reenviarse a otro host.
        response = await this.#fetch(url, {
          headers,
          redirect: "error",
          signal: AbortSignal.timeout(this.#timeoutMs),
        });
      } catch (error) {
        if (attempt >= this.#maxRetries) {
          throw new SodaError(`Error de red con SODA tras ${attempt + 1} intentos: ${String(error)}`);
        }
        await this.#sleep(this.#backoff(attempt));
        continue;
      }

      if (response.ok) {
        const body: unknown = await response.json();
        if (!Array.isArray(body)) throw new SodaError("SODA devolvió una respuesta que no es una lista.");
        return body as SodaRow[];
      }

      if (RETRYABLE_STATUS.has(response.status) && attempt < this.#maxRetries) {
        await this.#sleep(this.#retryAfterMs(response) ?? this.#backoff(attempt));
        continue;
      }
      throw new SodaError(`SODA respondió ${response.status} para ${datasetId}.`, response.status);
    }
  }

  #backoff(attempt: number): number {
    const exponential = this.#baseDelayMs * 2 ** attempt;
    return Math.round(exponential / 2 + this.#random() * (exponential / 2));
  }

  #retryAfterMs(response: Response): number | undefined {
    const header = response.headers.get("retry-after");
    if (header === null) return undefined;
    const seconds = Number(header);
    return Number.isFinite(seconds) && seconds >= 0 ? Math.min(seconds, 120) * 1000 : undefined;
  }
}
