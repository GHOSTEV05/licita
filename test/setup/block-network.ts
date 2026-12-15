/**
 * Bloquea la red externa en todas las pruebas (SRS RNF-030; D-027).
 * Las pruebas nunca llaman a la API de Claude ni a datos.gov.co: usan FakeLlmClient y fixtures.
 * Solo se permite `fetch` a localhost, para pruebas de integración contra servicios locales.
 */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const realFetch = globalThis.fetch;

function hostOf(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === "string") return new URL(input).hostname;
  if (input instanceof URL) return input.hostname;
  return new URL(input.url).hostname;
}

globalThis.fetch = (input, init) => {
  const host = hostOf(input);
  if (!LOCAL_HOSTS.has(host)) {
    return Promise.reject(
      new Error(
        `Red bloqueada en pruebas: se intentó llamar a «${host}». Usa un fixture o un cliente falso.`,
      ),
    );
  }
  return realFetch(input, init);
};
