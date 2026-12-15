/**
 * Lista blanca de `Host` de la demo local (auditoría 2026-12-15, SEC-001; AM-20).
 * Con DNS rebinding, una página de `evil.example` vuelve a resolver a 127.0.0.1 y llega con
 * `Host: evil.example:3000`. Next.js compara `Origin` con `Host` en las server actions, pero ambos traen el
 * dominio del atacante, así que esa comprobación pasa: por eso se valida el `Host` antes de todo.
 * Cambia con el despliegue (post-MVP), cuando se agreguen los dominios propios.
 */
export const ALLOWED_HOSTNAMES: readonly string[] = ["127.0.0.1", "localhost", "[::1]"];

/** Nombre de host de una cabecera `Host` (sin puerto), en minúsculas. Admite IPv6 entre corchetes. */
export function hostnameOf(hostHeader: string): string {
  const value = hostHeader.trim().toLowerCase();
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    return end === -1 ? value : value.slice(0, end + 1);
  }
  return value.split(":")[0] ?? value;
}

export function isAllowedHost(hostHeader: string | null): boolean {
  return hostHeader !== null && ALLOWED_HOSTNAMES.includes(hostnameOf(hostHeader));
}
