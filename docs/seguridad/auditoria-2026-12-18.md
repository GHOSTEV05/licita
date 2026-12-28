# Auditoría de seguridad: 2026-12-18

| Campo | Valor |
|---|---|
| Fecha | 2026-12-18 |
| Alcance | De la carga del pliego a la búsqueda web: ingesta (F4-T04), carga del PDF (F4-T05), búsqueda y ficha (F4-T07), API del análisis, dominio del análisis (F5-T02, F5-T06, F5-T07) y búsqueda web (F6-T03). Estado en disco de `feat/f6-t03-busqueda-web`. |
| Auditor | Subagente `auditor-seguridad` (solo lectura) |
| Estándares | STRIDE, OWASP ASVS 4.0.3 nivel 2, OWASP Top 10, OWASP Top 10 for LLM Applications, Ley 1581 de 2012 |
| Resultado | Riesgo global **medio-bajo** para la demo local. Ningún hallazgo crítico ni alto: 2 medios, 6 bajos y 5 informativos. No se encontró inyección SQL, path traversal, SSRF ni XSS. |

## 1. Resumen del auditor

Los riesgos están en la **integridad del resultado** frente a un pliego envenenado y en la **disponibilidad**. Los controles de anclaje cubren bien los números, pero no algunos campos categóricos ni la omisión de requisitos.

- **SEC-101 (Media): la compatibilidad falla abierta.** Hay campos sin anclaje (`appliesTo`, `classMatch`, `maxContracts` omitido, clases omitidas, requisitos omitidos) que cambian el veredicto a favor de la empresa; un análisis con `requirements: []` da «habilitado».
- **SEC-102 (Media; magnitud estimada): la verificación de citas y la compatibilidad pueden bloquear el event loop** durante minutos (normalización repetida por cita, búsqueda «en otra página», re-verificación en el anclaje, hasta 20.000 subconjuntos por requisito de experiencia). Con el loop bloqueado tampoco corren el plazo ni el vigía de memoria del lector de PDF.
- **SEC-103 y SEC-104 (Baja): integridad de los documentos analizados.** El reemplazo del pliego no era atómico y un análisis quedaba desactualizado tras una adenda sin aviso.

## 2. Hallazgos y estado

| ID | Severidad | Hallazgo (resumen del informe) | Estado | Corrección |
|---|---|---|---|---|
| SEC-101 | Media | Compatibilidad que falla abierta: `appliesTo` y diferencial mipyme sin verificar, `classMatch` y omisiones de `maxContracts` o clases sin anclar, cero requisitos → «habilitado», omisiones no detectadas (`compatibility.ts`, `grounding.ts`). | ⏳ En curso | Rama `fix/auditoria-dominio` (agente; se detuvo por el límite de uso y se retoma). Fallar cerrado, «no aplica» visible en lugar de descartar, anclar `classMatch`, evals con pliegos envenenados (F5-T08). |
| SEC-102 | Media | Bloqueo del event loop por verificación y compatibilidad; análisis desde caché repetía el trabajo sin contar en el límite. | ◐ Parcial | API: un análisis completado con las mismas huellas y el mismo prompt se reutiliza (SEC-109). Dominio (memoizar la normalización, verificar cada cita una vez, acotar `foundOnPage` y `subsets`): rama `fix/auditoria-dominio`. |
| SEC-103 | Baja | Reemplazo del pliego (borrar + insertar) y clave de adenda sin transacción; sustitutos UTF-16 sueltos podían hacer fallar el `jsonb`. | ✅ Corregido | Transacción con candado por proceso; `toWellFormed()` en el texto extraído; pruebas de adendas simultáneas. |
| SEC-104 | Baja | `#run` releía los archivos actuales en vez de las huellas registradas; el análisis no se marcaba desactualizado tras una adenda. | ✅ Corregido | `#run` lee exactamente `pdfSha256s` (si falta uno, «interrumpido»); `GET /analyses/:id` devuelve `stale` y un aviso. La UI debe mostrarlo (F6-T04). |
| SEC-105 | Baja | Ingesta: NUL y textos enormes, filas que no son objetos, la primera fila mala abortaba toda la ingesta; el CLI imprimía el error completo. | ✅ Corregido | `text()` limpia `\p{Cc}` y sustitutos y recorta; `try/catch` por fila con contador `failed`; el CLI registra solo `safeErrorFields`. |
| SEC-106 | Baja | Sincronización de documentos dentro de cada `GET /processes/:id` sin caché negativa, sin *single-flight*, sin tope; el proxy de la web no rechaza `Sec-Fetch-Site: cross-site`. | ✅ Corregido | API: columna `documents_synced_at` con reintento a los 10 min (sin documentos) y 6 h (con documentos), una sincronización a la vez por proceso, tope de 500 filas. Web (F6-T04): `apps/web/src/proxy.ts` rechaza con 403 los subrecursos `cross-site` que no son navegación (`src/lib/fetch-metadata.ts`, con prueba unitaria y e2e). |
| SEC-107 | Baja | Fecha imposible en los filtros (`2026-13-45`) → 500. | ✅ Corregido | `z.iso.date()` y rangos coherentes (desde ≤ hasta, mínimo ≤ máximo). |
| SEC-108 | Baja | El cuerpo de 30 MB se copiaba dos veces; cola de lecturas sin tope; el vigía compara el RSS de todo el proceso. | ◐ Parcial | Se quitó la copia de la ruta. Tope de la cola: 4 lecturas admitidas a la vez; con la cola llena la carga responde 503 con `Retry-After: 60` y un mensaje claro (`fix/sec-108-cola-pdf`). **Pendiente:** límite de memoria del contenedor (F3-T07). |
| SEC-109 | Informativa | El límite cuenta análisis, no llamadas ni tokens; reintentos del SDK; caché en memoria. | ◐ Parcial | Reutilización del análisis existente. El presupuesto en tokens o COP depende de D-027. |
| SEC-110 | Informativa | Errores del análisis y de la sincronización descartados sin registro. | ✅ Corregido | Se registran `safeErrorFields` con el id del análisis. |
| SEC-111 | Informativa | `pliego_files` y `analyses` cuelgan del proceso, no de una empresa: con varias cuentas habría IDOR y contaminación cruzada. | 📌 Deuda | Aceptable sin inicio de sesión (AM-05). Se resuelve con D-026 y F3-T06 antes de habilitar cuentas (también lo señala arc42 §5.7, SA-02). |
| SEC-112 | Informativa | PDF reemplazados y texto por página sin plazo de retención (Ley 1581, art. 4; Decreto 1377, art. 11). | ✅ Corregido (F8-T07) | El PDF que nadie usa se borra al reemplazarlo, bajo candado por huella. Política de retención en la [§3.1 de tratamiento-datos.md](../legal/tratamiento-datos.md#31-retención-de-los-pliegos-cargados-y-de-lo-que-se-deriva-de-ellos-sec-112): 12 meses después del cierre y 30 días para los análisis desactualizados (supuestos ⚖, ADR-0019; 🟡 configurables con `PLIEGO_RETENTION_MONTHS` y `STALE_ANALYSIS_RETENTION_DAYS`). La aplica el trabajo diario `retencion-pliegos` (`retention/retention-service.ts`), con prueba de integración del borrado de filas y archivos. Los plazos siguen pendientes de validación legal (F7-T06). |
| SEC-113 | Informativa | Texto libre del modelo (`warnings`, `notes`, `description`) como vector de ingeniería social. | ⏳ En curso | Rama `fix/auditoria-dominio`: quitar URL, correos y teléfonos; la UI lo rotula «generado, no verificado» (F6-T04). |

## 3. Controles verificados que están bien (resumen del auditor)

- **Inyección SQL:** todas las condiciones son parámetros de Drizzle; `plainto_tsquery`; `ILIKE` con comodines escapados; UNSPSC validado por regex; en SoQL, comillas duplicadas e identificadores validados.
- **Path traversal:** el nombre del archivo es la huella validada; el nombre original no se usa y ninguna ruta devuelve el PDF.
- **Lector de PDF:** firma, tamaño, cifrado (filtro y parser), páginas, tope de caracteres, caracteres de control, worker con plazo, heap acotado y vigía de RSS, sin XFA ni fuentes del sistema.
- **Excepción `application/pdf`:** anclada a la ruta de carga y no «simple» para CORS.
- **SSRF:** el servidor nunca descarga URL de SECOP; enlaces solo a `https://community.secop.gov.co/`; SODA solo por https con `redirect: "error"`.
- **XSS:** sin `dangerouslySetInnerHTML`; enlaces internos o validados con `rel="noopener noreferrer"`.
- **Carreras en el análisis:** `pg_advisory_xact_lock` e índice único parcial; `recoverInterrupted`.
- **LLM01 y LLM02:** pliego delimitado y escapado, prompt versionado en la clave de caché, esquema estricto, citas y anclaje deterministas, el perfil no va al LLM y el modelo no tiene herramientas.
- **Errores y logs, caché del navegador (`no-store`), `HOST` en loopback y minimización de columnas de SODA.**

## 4. Fuera de alcance o no verificado (según el auditor)

- No se ejecutaron pruebas ni peticiones; la magnitud de SEC-102 es una estimación.
- No se revisaron CVE de dependencias ni la CSP de Next.js. La CSP no era estricta (sin `default-src` ni `script-src`). En F6-T04 se agregaron `default-src 'self'`, `script-src`, `img-src 'self' data:`, `connect-src 'self'`, `font-src`, `frame-src 'none'`; **queda pendiente** quitar `'unsafe-inline'` de `script-src` (los nonces de Next exigen renderizado dinámico, incompatible con el prerenderizado parcial; alternativa: `experimental.sri`).
- `getFullYear()` usa la zona del servidor para elegir el año del SMMLV y del conjunto de documentos; cerca del 31 de diciembre podría elegir mal.
