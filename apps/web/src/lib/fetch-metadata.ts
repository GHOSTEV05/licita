/**
 * Política de aislamiento por Fetch Metadata (auditoría 2026-12-18, SEC-106). Una página ajena puede hacer que el
 * navegador pida recursos de Licita (imágenes, scripts, `fetch` sin CORS, formularios en iframes): cada visita a la
 * ficha puede sincronizar documentos con SECOP o reenviar peticiones a la API. Se rechazan las peticiones que el
 * navegador marca `Sec-Fetch-Site: cross-site` salvo la navegación de nivel superior (seguir un enlace a Licita).
 *
 * Los clientes que no envían las cabeceras (navegadores antiguos, curl, el propio Next) no se bloquean: para ellos
 * siguen valiendo la lista blanca de `Host` y la comparación de `Origin` de las server actions.
 */
export function isCrossSiteSubresource(fetchSite: string | null, fetchMode: string | null): boolean {
  return fetchSite?.trim().toLowerCase() === "cross-site" && fetchMode?.trim().toLowerCase() !== "navigate";
}
