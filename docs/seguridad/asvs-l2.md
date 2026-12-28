# Matriz OWASP ASVS 4.0.3 nivel 2 y OWASP Top 10 (2021): MVP

> **Tarea:** F2-T06 · **Fecha:** 2026-12-18 · **Alcance:** MVP 10-ene (demo local, sin inicio de sesión, una empresa de ejemplo), código de la rama `feat/f6-t03-busqueda-web`.
> **Fuentes:** [modelo de amenazas](modelo-amenazas.md) (AM-01 a AM-20), [auditoría del 2026-12-15](auditoria-2026-12-15.md) (SEC-001 a SEC-008), [tratamiento de datos](../legal/tratamiento-datos.md) (LEG-xx) y lectura directa del código. Los riesgos propios de la IA están en [owasp-llm-top10.md](owasp-llm-top10.md).
> **Método:** se revisó cada grupo de requisitos de nivel 2 de los capítulos V1 a V14. Solo se marca «implementado» lo que se encontró en el código o en la configuración del repositorio. Lo que nadie probó en vivo se indica como tal.
> **Versión:** ASVS **4.0.3**, como pide CLAUDE.md §4. OWASP publicó ASVS 5.0 en 2025 y el Top 10 de 2025; la migración de esta matriz a esas versiones se evalúa al cerrarla en F8-T04.

## 1. Leyenda

| Estado | Significado |
|---|---|
| **Implementado** | El control existe en el código o la configuración y tiene prueba automática o verificación documentada. |
| **Parcial** | Existe una parte del control, o existe pero sin prueba, o solo cubre el escenario local. |
| **Pendiente** | Aplica al MVP y aún no existe. |
| **Fuera del MVP** | Aplica al producto, pero no a la demo local (sin cuentas ni despliegue). Lleva la tarea que lo cubre. |
| **No aplica** | La funcionalidad no existe en Licita (p. ej. GraphQL, SOAP). |

## 2. Contexto que condiciona la matriz

- **Sin autenticación (AM-05).** El MVP no tiene cuentas. La defensa es de red: la API valida `HOST` contra loopback al arrancar (`apps/api/src/config.ts`), PostgreSQL publica solo en `127.0.0.1` (`docker-compose.yml`) y la API y la web rechazan todo `Host` que no sea local (`apps/api/src/http/request-guards.ts`, `apps/web/src/proxy.ts`). Por eso **V2 (autenticación) y V3 (sesiones) quedan fuera del MVP** y pasan a F3-T06 y F6-T07, igual que el control de acceso por inquilino de V4.
- **El navegador nunca llama a la API.** Solo el servidor de Next.js la llama (`apps/web/src/server/licita-api.ts`), y la API no habilita CORS.
- **Entradas no confiables:** el PDF del pliego, los registros de SECOP y la salida del LLM. Las tres se validan con esquema antes de usarse.
- **Sin TLS propio en la demo.** Todo corre en loopback por HTTP. TLS, HSTS y cifrado en reposo llegan con el despliegue en el PaaS (ADR-0009, F3-T07, F8-T03).

## 3. Resumen por capítulo

| Capítulo | ¿Aplica al MVP? | Estado global | Brechas principales |
|---|---|---|---|
| V1 Arquitectura | Sí | Parcial | Sin TLS entre web, API y base de datos (local); arquitectura de autenticación por diseñar (F3-T06) |
| V2 Autenticación | No (AM-05) | Fuera del MVP | F3-T06, F6-T07. Solo aplica V2.10 (secretos de servicio), implementado |
| V3 Sesiones | No (AM-05) | Fuera del MVP | F3-T06, F6-T07 |
| V4 Control de acceso | Sí, reducido | Parcial | Multi-tenant y roles (F3-T06); hoy solo la empresa `is_sample` |
| V5 Validación y codificación | Sí | Implementado | CSP sin `script-src` como defensa en profundidad (ver V14) |
| V6 Criptografía almacenada | Mínimo | Fuera del MVP | Cifrado en reposo y gestión de claves al desplegar |
| V7 Errores y registros | Sí | Parcial | Sin registro de eventos de seguridad ni protección de los logs (F8-T01) |
| V8 Protección de datos | Sí | Parcial | `no-store` en la web sin verificar (AM-18); retención según ADR-0019 |
| V9 Comunicaciones | Sí, salientes | Parcial | Entrantes sin TLS (local); conexión a PostgreSQL sin TLS |
| V10 Código malicioso | Sí | Parcial | Acciones de GitHub fijadas por etiqueta, no por SHA; sin SBOM |
| V11 Lógica de negocio | Sí | Parcial | Sin límite de tasa por cliente (aceptado en AM-05) |
| V12 Archivos y recursos | Sí | Implementado, con 2 pendientes | Límite de memoria del contenedor (F3-T07); sin cuota de almacenamiento |
| V13 API y servicios web | Sí | Implementado | Contrato OpenAPI pendiente (F2-T10) |
| V14 Configuración | Sí | Parcial | CSP estricta con nonce (F6-T04); HSTS al desplegar; SBOM |

## 4. Matriz por capítulo

Columnas: **Req.** (ID o grupo de ASVS 4.0.3) · **Requisito** (resumen) · **Aplica** · **Control y dónde** · **Estado** · **Tarea**.

### V1. Arquitectura, diseño y modelado de amenazas

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 1.1.1–1.1.2 | Ciclo de desarrollo seguro y modelado de amenazas en cada cambio de diseño | Sí | Modelo STRIDE con DFD (`docs/seguridad/modelo-amenazas.md`); `/auditoria` por rama (`docs/seguridad/auditoria-2026-12-15.md`); regla de decisiones con ADR (CLAUDE.md §3) | Implementado | F2-T05 |
| 1.1.3 | Historias con restricciones de seguridad | Sí | RNF de seguridad en `docs/requisitos/SRS.md` (p. ej. RNF-022, RNF-023, RNF-042); las historias son post-MVP | Parcial | F1-T07 |
| 1.1.4 | Documentar límites de confianza y flujos | Sí | DFD con LC1 y LC2 (`docs/arquitectura/diagramas/dfd-mvp.puml`) y C4 nivel 2 | Implementado | F2-T02, F2-T05 |
| 1.1.5 | Análisis de alto nivel de la arquitectura | Sí | arc42 secciones 1-5 pendientes | Pendiente | F2-T01, F2-T11 |
| 1.1.6 | Controles de seguridad centralizados y reutilizables | Sí | Defensas de petición en un solo hook `onRequest` (`apps/api/src/http/request-guards.ts`); manejador de errores único (`apps/api/src/app.ts`); esquemas Zod compartidos en `packages/domain` | Implementado | F6-T02 |
| 1.1.7 | Guía o lista de verificación de seguridad para desarrolladores | Sí | CLAUDE.md §5 y este documento; no hay lista corta por PR | Parcial | — |
| 1.2.x | Arquitectura de autenticación | No (AM-05) | — | Fuera del MVP | F3-T06 |
| 1.4.1 | Control de acceso aplicado en un punto de confianza (servidor) | Sí | Toda decisión vive en la API; la web no recibe `companyId` del cliente (`apps/web/src/app/perfil/actions.ts`) | Implementado | F6-T02 |
| 1.4.4 | Un solo mecanismo de control de acceso | Sí | Hoy: filtro `is_sample = true` en el `WHERE` (`apps/api/src/infra/db/drizzle-profile-repository.ts`). Con inquilinos: por diseñar (RLS, LEG-13) | Parcial | F3-T06 |
| 1.4.5 | Control de acceso por atributos o funciones | Sí | Roles por diseñar: cuenta → empresas → usuarios con rol ([ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md)) | Fuera del MVP | F3-T06 |
| 1.5.1–1.5.4 | Requisitos de entrada y salida, serialización, validación en el servidor y codificación de salida | Sí | Validación con Zod en el servidor (`packages/domain/src/company-profile.ts`, `extraction.ts`, `secop-process.ts`, `apps/api/src/processes/process-search.ts`); salida del LLM validada con esquema (`apps/api/src/ai/claude-llm-client.ts`); codificación por React | Implementado | F5-T02, F6-T02 |
| 1.6.x | Gestión de claves criptográficas | Mínimo | Solo hay secretos de servicio (clave de la API del LLM, token de SODA) en variables de entorno; no hay claves propias | Fuera del MVP | F3-T07 |
| 1.7.1–1.7.2 | Formato y destino comunes de los logs | Sí | pino de Fastify con nivel por `LOG_LEVEL` (`apps/api/src/server.ts`); sin envío centralizado | Parcial | F8-T01 |
| 1.8.1–1.8.2 | Identificar y clasificar datos sensibles y sus requisitos | Sí | Inventario DP-01 a DP-18 (`docs/legal/tratamiento-datos.md`); activos en el modelo de amenazas | Implementado | F1-T10 |
| 1.9.1–1.9.2 | Cifrar las comunicaciones entre componentes y autenticarlas | Sí, al desplegar | En la demo todo va por loopback sin TLS (web → API, API → PostgreSQL). Salientes por HTTPS (V9) | Fuera del MVP | F3-T07, F8-T03 |
| 1.10.1 | Control de versiones con revisión y trazabilidad | Sí | Git con ramas por tarea y PR revisado por Santiago; hooks de secretos (`.githooks/`) | Implementado | F3-T03 |
| 1.11.1–1.11.2 | Flujos de negocio definidos y sin estados compartidos inseguros | Sí | Estados del análisis `en-cola → en-proceso → completado/fallido` con un solo análisis activo por proceso (índice parcial `analyses_one_active_uq` en `apps/api/src/infra/db/schema.ts`) y recuperación al reiniciar (`apps/api/src/analysis/analysis-service.ts`) | Implementado | F5-T06 |
| 1.12.2 | Archivos subidos fuera del directorio web o servidos con `Content-Disposition` | Sí | `PDF_STORE_DIR` fuera de lo servido; ninguna ruta devuelve el PDF (RNF-023, `apps/api/src/http/pliego-routes.ts`) | Implementado | F4-T05 |
| 1.14.1–1.14.6 | Segregación de componentes, despliegue reproducible, sin componentes obsoletos | Sí | Monorepo con `npm ci` y lockfile; CI (`.github/workflows/ci.yml`); lectura de PDF aislada en un `worker_thread`. Contenedores y límites de recursos pendientes | Parcial | F3-T07 |

### V2. Autenticación y V3. Gestión de sesiones

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| V2.1–V2.9 | Contraseñas, autenticadores, recuperación, MFA | No (AM-05: sin cuentas en la demo) | Mitigación temporal: escucha solo en loopback, lista blanca de `Host` y validación de `HOST` al arrancar (`apps/api/src/config.ts`) | Fuera del MVP | F3-T06, F6-T07 |
| 2.10.1–2.10.4 | Secretos de servicio: no en el código, gestionados, sin credenciales por defecto en producción | Sí | Clave del LLM y token de SODA solo por entorno (`apps/api/src/config.ts`); `.env.example` sin valores; `redactConfig` los oculta en el log; gitleaks en el CI y hooks locales (`.githooks/verificar-secretos.mjs`). La contraseña `licita` de PostgreSQL es solo local (🟡 en `docker-compose.yml`) | Implementado (local) | F3-T03, F3-T05 |
| V3.1–V3.7 | Tokens de sesión, cookies, cierre de sesión, reautenticación | No (AM-05) | No hay sesiones ni cookies propias | Fuera del MVP | F3-T06, F6-T07 |

### V4. Control de acceso

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 4.1.1 | Reglas aplicadas en una capa de confianza del servidor | Sí | La API decide; la web solo usa `SAMPLE_COMPANY_ID` (`apps/web/src/app/perfil/actions.ts`) | Implementado | F6-T02 |
| 4.1.2 | Los atributos de control no los manipula el usuario | Sí | `is_sample` no se recibe del cliente; el `companyId` se valida como UUID | Implementado | F6-T02 |
| 4.1.3 | Mínimo privilegio | Sí, reducido | Solo se leen y modifican empresas de ejemplo. El usuario de PostgreSQL es dueño del esquema (local) | Parcial | F3-T06, F3-T07 |
| 4.1.5 | Fallar de forma segura | Sí | 404 uniforme para empresa inexistente, no de ejemplo o ID inválido; el perfil guardado se revalida y responde 409 si no cumple (`apps/api/src/companies/profile-service.ts`) | Implementado | F6-T02 |
| 4.2.1 | Protección contra IDOR | Sí | Filtro `is_sample` dentro del `WHERE` del `SELECT` y del `UPDATE … RETURNING` (sin carrera). Procesos y análisis son datos públicos compartidos en el MVP; `GET /analyses/:id` usa UUID aleatorio | Implementado (MVP) | F6-T02; inquilinos en F3-T06 |
| 4.2.2 | Protección CSRF | Sí | `application/json` obligatorio en POST, PUT, PATCH y DELETE (415), parser `text/plain` eliminado, rechazo de `Sec-Fetch-Site: cross-site` (403) y lista blanca de `Host` (421) en `apps/api/src/http/request-guards.ts`; la carga del PDF exige `application/pdf`, que tampoco es «simple». En la web, la comprobación `Origin`/`Host` de las server actions de Next.js más `apps/web/src/proxy.ts` | Implementado | F6-T02 (SEC-001, SEC-004, AM-20) |
| 4.3.1–4.3.3 | Interfaces de administración con MFA; listados de directorios desactivados | No | No hay interfaz de administración; Fastify no lista directorios | No aplica | — |
| Multi-tenant | Aislamiento por inquilino (LEG-13, IA-5) | Sí, post-MVP | Por diseñar: empresa y cuenta en cada consulta, RLS en PostgreSQL. **Ojo:** hoy `pliego_files` y `analyses` cuelgan del proceso, no de la empresa (ver hallazgo ASVS-G08) | Fuera del MVP | F3-T06 |

### V5. Validación, desinfección y codificación

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 5.1.1 | Contaminación de parámetros HTTP | Sí | Búsqueda: `searchQuerySchema` (Zod) en `apps/api/src/processes/process-search.ts`; la web reenvía solo claves conocidas (`SEARCH_KEYS` en `licita-api.ts`) | Implementado | F4-T07, F6-T03 |
| 5.1.2 | Asignación masiva | Sí | Objetos Zod con `.strict()` en el perfil y en la extracción (`packages/domain/src/company-profile.ts`, `extraction.ts`) | Implementado | F5-T02, F6-T02 |
| 5.1.3 | Validación positiva de toda entrada | Sí | Expresiones regulares para `portfolioId` (`^CO1\.BDOS\.\d+$`), UUID y UNSPSC; enumeraciones para `role`; caracteres de control rechazados en textos del perfil (SEC-003) | Implementado | F6-T02 |
| 5.1.4 | Datos estructurados con tipo, rango y longitud | Sí | Topes del perfil (SEC-005); topes de la extracción del LLM (páginas ≤ 5000, citas de 20 a 400 caracteres, ≤ 150 requisitos, montos ≤ 10¹⁵) en `packages/domain/src/extraction.ts` | Implementado | F5-T02 |
| 5.1.5 | Redirecciones solo a destinos permitidos | Sí, reducido | No hay redirecciones con destino del usuario. Los enlaces a SECOP solo se aceptan si empiezan por `https://community.secop.gov.co/` (`secopLink` en `packages/domain/src/secop-process.ts`) | Implementado | F4-T04 |
| 5.2.1–5.2.3 | Desinfección de HTML y plantillas | Sí | React escapa todo; no hay `dangerouslySetInnerHTML` ni plantillas del lado del servidor con datos del usuario | Implementado | F6-T01 |
| 5.2.4 | Sin `eval` ni ejecución dinámica | Sí | pdf.js 6 sin `eval` y sin XFA (`enableXfa: false` en `apps/api/src/infra/pdf/pdfjs-extract.ts`) | Implementado | F5-T03 |
| 5.2.5 | Inyección de plantillas | No | No hay motores de plantillas | No aplica | — |
| 5.2.6 | SSRF | Sí | Ninguna URL viene del usuario ni de SECOP para descargar: base de SODA fija y solo `https` (`SECOP_SODA_BASE_URL` en `config.ts`), `redirect: "error"` (`apps/api/src/infra/secop/soda-client.ts`); `LICITA_API_URL` solo del entorno con `redirect: "error"` (`licita-api.ts`) | Implementado | F4-T03 (AM-11) |
| 5.2.7 | SVG del usuario | No | No se aceptan SVG | No aplica | — |
| 5.2.8 | Lenguajes de plantillas o Markdown del usuario | Sí, salida del LLM | El texto del LLM se muestra como texto plano, sin Markdown ni HTML (AM-04) | Implementado | F6-T04 (al pintar el análisis) |
| 5.3.1–5.3.3 | Codificación de salida según el contexto; XSS | Sí | React; `href` del formulario siempre `#campo-…`; enlaces de citas armados por Licita (`apps/web/src/components/ui/citation.tsx`) | Implementado | F6-T01, F6-T02 |
| 5.3.4–5.3.5 | Consultas parametrizadas; sin concatenar SQL | Sí | Drizzle en todas las consultas; `escapeLike` para `ilike`; `plainto_tsquery` con parámetro (`process-search.ts`). SoQL hacia SODA con `soqlString` (`soda-client.ts`) | Implementado | F4-T03, F4-T07 (AM-10) |
| 5.3.6–5.3.10 | JSON, LDAP, comandos del SO, LFI/RFI, XPath | Sí (JSON y archivos) | Respuestas con `reply.send` (JSON de Fastify); no se ejecutan comandos; la ruta del PDF se deriva de una huella validada con `^[0-9a-f]{64}$` (`apps/api/src/documents/pdf-store.ts`) | Implementado | F4-T05 |
| 5.4.x | Memoria, cadenas de formato y enteros | Parcial | Node gestiona la memoria; los números del perfil y de la extracción tienen topes | Implementado | — |
| 5.5.1–5.5.3 | Deserialización segura | Sí | Solo JSON; el parser de Fastify rechaza `__proto__` y `constructor`; la caché del análisis se revalida con el esquema al leerse (`apps/api/src/ai/analysis-cache.ts`) | Implementado | F5-T04 |

### V6. Criptografía almacenada

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 6.1.x | Clasificar y cifrar datos regulados en reposo | Sí, al desplegar | Demo con datos sintéticos; cifrado en reposo del Postgres gestionado y del almacenamiento S3-compatible del PaaS | Fuera del MVP | F3-T07, F8-T03 |
| 6.2.x | Algoritmos aprobados | Mínimo | Solo SHA-256 de `node:crypto` para huellas e integridad, no para secretos | Implementado | F4-T05 |
| 6.3.x | Aleatoriedad | Mínimo | UUID de PostgreSQL (`defaultRandom`) para IDs no adivinables | Implementado | F3-T04 |
| 6.4.1–6.4.2 | Gestión de secretos (bóveda) y material de claves fuera de la app | Sí, al desplegar | Variables de entorno en local; gestor de secretos del PaaS al desplegar | Parcial | F3-T07 |

### V7. Manejo de errores y registros

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 7.1.1–7.1.2 | No registrar credenciales, tokens ni datos sensibles | Sí | `safeErrorFields` registra solo nombre y códigos del error, nunca `message`, pila ni parámetros (SEC-002, RNF-042) en `apps/api/src/app.ts`; `redactConfig` en `config.ts`; las fallas del análisis guardan solo un código (`analysis-service.ts`). El serializador de peticiones de pino no registra cabeceras (comportamiento por defecto, no configurado con `redact`) | Implementado | F6-T02 |
| 7.1.3 | Registrar eventos de seguridad | Sí | No hay registro explícito de rechazos 421, 403, 415, 429 ni de PDF rechazados | Pendiente | F8-T01 |
| 7.1.4 | Información suficiente para investigar (hora, ID de petición) | Sí | pino añade hora y `reqId` | Parcial | F8-T01 |
| 7.2.x | Registro de eventos de autenticación y de acceso | No (AM-05) | — | Fuera del MVP | F3-T06 |
| 7.3.1–7.3.4 | Codificación y protección de los logs; sincronización horaria | Sí, al desplegar | pino emite JSON (evita inyección en los logs); retención y acceso pendientes | Parcial | F8-T01 |
| 7.4.1 | Mensaje genérico ante errores inesperados, con ID para soporte | Sí | 5xx → `{ error: "INTERNAL", message: "Ocurrió un error interno…" }` en `app.ts`. Falta devolver el ID de la petición al usuario | Parcial | F8-T01 |
| 7.4.2 | Manejo de excepciones en todo el código | Sí | Lector de PDF sin excepciones hacia afuera (`pdfjs-reader.ts`); análisis con `try/catch` y estado `fallido`. **Débil:** `LocalPdfStore.save` ignora cualquier error de escritura (ver ASVS-G09) | Parcial | F4-T05 |
| 7.4.3 | Manejador de último recurso | Sí | `setErrorHandler` de Fastify | Implementado | F6-T02 |

### V8. Protección de datos

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 8.1.1 | No cachear datos sensibles en componentes intermedios | Sí | La caché del análisis está en memoria del proceso y guarda solo la extracción del pliego público (`InMemoryAnalysisCache`); el perfil no se cachea | Implementado | F5-T04 |
| 8.1.2 | Proteger copias en caché o temporales del servidor | Sí | PDF con permisos `0o600` (`pdf-store.ts`) | Implementado | F4-T05 |
| 8.1.3 | Minimizar parámetros | Sí | El análisis del pliego no recibe el perfil (AM-02); la compatibilidad es determinista (`packages/domain/src/compatibility.ts`) | Implementado | F5-T07 |
| 8.1.4 | Detectar volúmenes anormales de peticiones | Sí, al desplegar | Solo el límite diario de análisis | Pendiente | F8-T01 |
| 8.2.1 | Cabeceras contra caché en datos sensibles | Sí | `Cache-Control: no-store` en la API para perfil, procesos, pliegos y análisis (`profile-routes.ts`, `process-routes.ts`, `pliego-routes.ts`, `analysis-routes.ts`). En la web (`/perfil` con `cacheComponents`) **no se verificó** (AM-18, auditoría §4) | Parcial | F6-T06 |
| 8.2.2 | Nada sensible en el almacenamiento del navegador | Sí | No se usa `localStorage` ni `sessionStorage` en `apps/web/src` | Implementado | F6-T02 |
| 8.2.3 | Borrar datos del cliente al cerrar sesión | No (AM-05) | — | Fuera del MVP | F6-T07 |
| 8.3.1 | Datos sensibles en el cuerpo, no en la URL | Sí | El perfil viaja en el cuerpo del `PUT`; en la URL solo van IDs públicos de SECOP y filtros de búsqueda; el token de SODA va en la cabecera `X-App-Token` | Implementado | F4-T03, F6-T02 |
| 8.3.2 | Exportar y borrar los datos del usuario | Sí, con cuentas | LEG-08, LEG-10 | Fuera del MVP | F3-T06, F7-T05 |
| 8.3.3 | Lenguaje claro sobre la recolección y el uso | Sí | Política y aviso de privacidad (LEG-02, LEG-03) | Fuera del MVP | F7-T05 |
| 8.3.4 | Identificar los datos sensibles y su política | Sí | `docs/legal/tratamiento-datos.md` (DP-xx, LEG-xx); los atributos legales son booleanos de empresa (LEG-07) | Implementado | F1-T10 |
| 8.3.5 | Auditar el acceso a datos sensibles | Sí, con cuentas | — | Fuera del MVP | F3-T06 |
| 8.3.6 | Borrar de la memoria la información sensible | Parcial | El worker del PDF se termina tras cada lectura; Node no permite borrar cadenas | No aplica (plataforma) | — |
| 8.3.7–8.3.8 | Cifrado y retención de datos sensibles | Sí, al desplegar | Plazos tras la revisión legal (ADR-0019) | Fuera del MVP | F8-T03 |

### V9. Comunicaciones

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 9.1.1–9.1.3 | TLS para todas las conexiones de clientes; versiones y cifrados fuertes | Sí, al desplegar | La demo sirve HTTP en loopback (AM-05). El PaaS termina TLS (ADR-0009) | Fuera del MVP | F3-T07, F8-T03 |
| 9.2.1 | Conexiones salientes con TLS y certificados de confianza | Sí | SODA: el esquema de `SECOP_SODA_BASE_URL` debe ser `https` (`config.ts`); el SDK de Anthropic usa HTTPS; no se desactiva la validación de certificados en el código | Implementado | F4-T03, F5-T04 (AM-09) |
| 9.2.2 | TLS para conexiones a servicios internos (base de datos, API) | Sí, al desplegar | Hoy `postgres://` local sin TLS y `http://127.0.0.1:3001` entre web y API | Fuera del MVP | F3-T07 |
| 9.2.3 | Autenticación de conexiones salientes | Sí | Clave de la API del LLM y token de SODA en cabeceras; `redirect: "error"` para no reenviar el token a otro host (`soda-client.ts`) | Implementado | F4-T03 |
| 9.2.4 | Revocación de certificados | Sí, al desplegar | La gestiona la plataforma | Fuera del MVP | F3-T07 |

### V10. Código malicioso

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 10.2.1–10.2.2 | Sin llamadas a casa ni recolección no autorizada | Sí | Telemetría de Next desactivada en el CI (`NEXT_TELEMETRY_DISABLED`); revisión de dependencias por PR | Parcial | F3-T03 |
| 10.3.1 | Actualizaciones con canal seguro y firma | Sí | `npm ci` con lockfile, `npm audit --audit-level=high` y Dependabot (`.github/dependabot.yml`). **Débil:** las acciones de GitHub se fijan por etiqueta (`actions/checkout@v4`) y las imágenes por versión, no por digest | Parcial | F3-T03 (ASVS-G10) |
| 10.3.2 | Integridad del código desplegado | Sí, al desplegar | gitleaks sobre el historial completo; ramas protegidas con PR | Parcial | F8-T03 |
| 10.3.3 | Protección contra toma de subdominios | Sí, al desplegar | Sin dominio aún (D-025) | Fuera del MVP | F8-T03 |

### V11. Lógica de negocio

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 11.1.1 | Flujos en orden secuencial | Sí | El análisis exige pliego cargado (`no-pliego` → 409) y modalidad analizable (`not-analyzable` → 409) en `analysis-service.ts` | Implementado | F5-T06 |
| 11.1.2 | Límites de tiempo humanos realistas por acción | Sí | Un análisis activo por proceso; límites diarios | Implementado | F5-T06 |
| 11.1.3 | Límites por acción de negocio | Sí | `ANALYSIS_LIMIT_PER_COMPANY_PER_DAY` y `ANALYSIS_LIMIT_GLOBAL_PER_DAY` (cifras de [ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md): 10 por empresa y 100 en total al día) aplicados de forma **atómica** con `pg_advisory_xact_lock` en una transacción (`analysis-service.ts`) | Implementado | F5-T06; cifras en F5-T09 |
| 11.1.4 | Anti-automatización (tasa por cliente) | Sí | No hay límite de tasa en la API ni en las server actions. Aceptado en AM-05 para la demo local | Pendiente (aceptado) | F3-T06, antes de F6-T07 |
| 11.1.5 | Límites de la lógica de negocio documentados | Sí | Valores 🟡 del SRS y de `config.ts`; topes de documentos (10) y caracteres (300 000) en `apps/api/src/ai/pliego-analyzer.ts` y `pliego-input.ts` | Implementado | F5-T06 |
| 11.1.6 | Sin condiciones de carrera (TOCTOU) | Sí | Candado de transacción e índice único parcial en análisis; `If-Match` con `profile_version` en el perfil (SEC-007). **Débil:** reemplazar el pliego borra e inserta sin transacción (`apps/api/src/documents/pliego-upload.ts`) | Parcial | F4-T05 (ASVS-G09) |
| 11.1.7 | Monitoreo de eventos inusuales | Sí, al desplegar | — | Pendiente | F8-T01 |
| 11.1.8 | Alertas ante ataques automatizados | Sí, al desplegar | — | Pendiente | F8-T01 |

### V12. Archivos y recursos

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 12.1.1 | No aceptar archivos grandes que llenen el almacenamiento o causen DoS | Sí | `bodyLimit` = `PDF_MAX_BYTES` (30 MB, 🟡) en el parser `application/pdf` y en la ruta (`pliego-routes.ts`); `PDF_MAX_PAGES` (300); tope de 3 000 000 caracteres por documento (`pdfjs-reader.ts`) | Implementado | F4-T05, F5-T03 (AM-06) |
| 12.1.2 | Archivos comprimidos: tamaño descomprimido máximo | Sí (flujos comprimidos del PDF) | `worker_thread` terminado a los 60 s, heap de 512 MB y vigía de memoria residente que corta si el proceso crece más de 1 GB; una lectura a la vez (`apps/api/src/infra/pdf/pdfjs-reader.ts`). Probado con una bomba de 256 MB (`apps/api/test/pdf-reader.test.ts`). **Pendiente:** límite de memoria del contenedor, porque una sola asignación enorme puede adelantarse al vigía | Parcial | F5-T03; F3-T07 |
| 12.1.3 | Cuota de archivos por usuario | Sí | Sin cuota de almacenamiento: cada versión distinta de un PDF se guarda en disco aunque la fila se reemplace | Pendiente | F3-T06, F7-T04 |
| 12.2.1 | Validar el tipo por contenido, no por extensión | Sí | Firma `%PDF-`, filtro de `/Encrypt` y apertura real con pdf.js, que decide el cifrado (`pdfjs-reader.ts`, `pdfjs-extract.ts`) | Implementado | F5-T03 |
| 12.3.1–12.3.2 | No usar el nombre de archivo del usuario en rutas | Sí | Nombre `<sha256>.pdf`; la API ni siquiera recibe el nombre original (`pdf-store.ts`) | Implementado | F4-T05 (AM-07) |
| 12.3.3–12.3.6 | Sin inclusión remota de archivos, sin RFI ni SSRF por nombres | Sí | No se descargan URL | Implementado | — |
| 12.4.1 | Archivos no confiables fuera del directorio web, con permisos limitados | Sí | `PDF_STORE_DIR` fuera de lo servido, permisos `0o600` | Implementado | F4-T05 |
| 12.4.2 | Antivirus para archivos de fuentes no confiables | Sí | No hay escaneo. El riesgo se reduce porque Licita nunca devuelve el PDF a nadie (RNF-023) y lo abre solo pdf.js aislado | Pendiente (evaluar) | F8-T04 |
| 12.5.1–12.5.2 | Servir solo extensiones esperadas; no ejecutar lo subido | Sí | Ninguna ruta sirve archivos subidos | Implementado | F4-T05 |
| 12.6.1 | Lista blanca para peticiones salientes a recursos | Sí | Solo `datos.gov.co` (configurable, `https`) y la API del LLM. Si se descargan PDF después del MVP, lista blanca de dominios (D-028) | Implementado | F4-T03 (AM-11) |

### V13. API y servicios web

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 13.1.1 | Mismo codificador y parser en todos los componentes | Sí | JSON en toda la API; único tipo binario `application/pdf` en una sola ruta | Implementado | F4-T05 |
| 13.1.3 | Las URL no exponen datos sensibles (claves, tokens) | Sí | Ver 8.3.1 | Implementado | — |
| 13.1.4 | Autorización en la URI y en el recurso | Sí, reducido | Validación del ID y del recurso en cada ruta (`portfolioId`, UUID, `is_sample`) | Parcial (sin cuentas) | F3-T06 |
| 13.1.5 | Rechazar tipos de contenido inesperados | Sí | 415 si un método que modifica datos no trae `application/json` (o `application/pdf` en la carga) | Implementado | F6-T02, F4-T05 |
| 13.2.1 | Solo los métodos HTTP habilitados | Sí | Fastify responde 404 a métodos sin ruta | Implementado | — |
| 13.2.2 | Validación con esquema JSON | Sí | Zod en perfil y búsqueda; cuerpo de inicio de análisis limitado a 1 KiB | Implementado | F6-T02, F4-T07 |
| 13.2.3 | Protección CSRF en API REST con cookies | Sí | Sin cookies; aun así, JSON obligatorio, `Sec-Fetch-Site` y lista blanca de `Host` (AM-20) | Implementado | F6-T02 |
| 13.2.5 | Verificar `Content-Type` en las peticiones | Sí | Ver 13.1.5 | Implementado | F6-T02 |
| 13.2.6 | Las cabeceras y la carga útil son confiables (firmas) | No | No hay webhooks hasta Wompi (F7-T02) | Fuera del MVP | F7-T02 |
| Contrato | Contrato OpenAPI 3.1 | Sí | Pendiente | Pendiente | F2-T10 |
| 13.3.x, 13.4.x | SOAP y GraphQL | No | No se usan | No aplica | — |

### V14. Configuración

| Req. | Requisito | Aplica | Control y dónde | Estado | Tarea |
|---|---|---|---|---|---|
| 14.1.1–14.1.5 | Compilación y despliegue automatizados, reproducibles e íntegros | Sí | CI con formato, lint, typecheck, pruebas, verificación de fixtures y gitleaks (`.github/workflows/ci.yml`); despliegue automatizado pendiente | Parcial | F3-T03; F8-T03 |
| 14.2.1 | Componentes al día | Sí | Dependabot semanal y `npm audit` en el CI | Implementado | F3-T03 (AM-19) |
| 14.2.2 | Quitar funciones, documentación y ejemplos innecesarios | Sí | `poweredByHeader: false`; parser `text/plain` eliminado; pdf.js sin XFA ni fuentes del sistema. La página `/diseno` (catálogo de componentes) sigue publicada | Parcial | F6-T01 |
| 14.2.3 | SRI para recursos externos | No | Las fuentes de `next/font/google` se sirven desde el propio sitio; no hay CDN | No aplica | — |
| 14.2.4 | Componentes de repositorios de confianza | Sí | npm con lockfile | Implementado | F3-T03 |
| 14.2.5 | Inventario de componentes (SBOM) | Sí | No se genera | Pendiente | F8-T04 (ASVS-G10) |
| 14.2.6 | Reducir la superficie de ataque con aislamiento | Sí | Lector de PDF en `worker_thread`; LLM sin herramientas (AM-03) | Implementado | F5-T03 |
| 14.3.2 | Modo de depuración desactivado en producción | Sí, al desplegar | `NODE_ENV` validado; `next start` en producción | Parcial | F3-T07 |
| 14.3.3 | Las cabeceras no revelan versiones | Sí | `poweredByHeader: false` en Next; Fastify no envía `Server` ni `X-Powered-By` | Implementado | F6-T01 |
| 14.4.1 | `Content-Type` con juego de caracteres | Sí | Fastify serializa JSON con `charset=utf-8`; la respuesta 421 de la web declara `text/plain; charset=utf-8` | Implementado | — |
| 14.4.2 | `Content-Disposition` en respuestas de API | No | La API no devuelve archivos | No aplica | — |
| 14.4.3 | Política CSP | Sí | `frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'` (`apps/web/next.config.ts`). **Falta** `default-src`/`script-src` con nonce, que el propio archivo deja para F6-T04 | Parcial | F6-T04 (ASVS-G01) |
| 14.4.4 | `X-Content-Type-Options: nosniff` | Sí | En la web (`next.config.ts`). La API no la envía, pero el navegador no la consume | Implementado (web) | F6-T01 |
| 14.4.5 | HSTS | Sí, al desplegar | Sin HTTPS en la demo | Fuera del MVP | F8-T03 |
| 14.4.6 | `Referrer-Policy` | Sí | `strict-origin-when-cross-origin`; los enlaces a SECOP llevan `rel="noopener noreferrer"` (`citation.tsx`) | Implementado | F6-T01 |
| 14.4.7 | Prohibir el enmarcado | Sí | `frame-ancestors 'none'` | Implementado | F6-T01 |
| 14.5.1 | Solo los métodos HTTP necesarios | Sí | Ver 13.2.1 | Implementado | — |
| 14.5.2 | `Origin` no se usa para autenticar | Sí | `Origin` no decide nada en la API; la decisión es `Host` + tipo de contenido | Implementado | F6-T02 |
| 14.5.3 | CORS con lista blanca estricta | Sí | La API **no habilita CORS** | Implementado | F6-T02 (AM-20) |
| 14.5.4 | Cabeceras de proxies de confianza | No | No hay proxy inverso en la demo | Fuera del MVP | F3-T07 |

## 5. Mapeo al OWASP Top 10 (2021)

| Riesgo | Qué significa en Licita | Capítulos ASVS | Amenazas | Estado en el MVP |
|---|---|---|---|---|
| **A01 Pérdida de control de acceso** | Leer o modificar el perfil de otra empresa; DNS rebinding y CSRF contra la demo local | V4, V13.2.3, V14.5 | AM-05, AM-20 | **Parcial.** Lista blanca de `Host`, JSON obligatorio, `Sec-Fetch-Site`, filtro `is_sample`. Sin cuentas ni inquilinos hasta F3-T06 |
| **A02 Fallas criptográficas** | Secretos expuestos; tráfico sin cifrar | V6, V9 | AM-09, AM-12 | **Parcial.** Salientes por HTTPS; local sin TLS (aceptado); cifrado en reposo al desplegar |
| **A03 Inyección** | SQL en los filtros; XSS con datos de SECOP o del LLM; SoQL hacia SODA | V5 | AM-04, AM-08, AM-10 | **Implementado.** Drizzle parametrizado, `escapeLike`, `soqlString`, React. Inyección de instrucciones al LLM: ver [owasp-llm-top10.md](owasp-llm-top10.md) |
| **A04 Diseño inseguro** | Que el LLM decida el score; gasto sin límite | V1, V11 | AM-01, AM-14 | **Implementado en lo esencial.** Score determinista (`compatibility.ts`), citas verificadas, límites atómicos. Cifras de D-027 pendientes |
| **A05 Configuración de seguridad incorrecta** | API escuchando en la red; cabeceras ausentes; parsers permisivos | V14 | AM-05, AM-18, SEC-008 | **Parcial.** `HOST` solo loopback, cabeceras básicas; falta CSP estricta (F6-T04) |
| **A06 Componentes vulnerables y desactualizados** | Vulnerabilidad en pdf.js, Next.js o Fastify | V10, V14.2 | AM-06, AM-19 | **Parcial.** Dependabot y `npm audit`; acciones sin fijar por SHA y sin SBOM |
| **A07 Fallas de identificación y autenticación** | No hay autenticación | V2, V3 | AM-05 | **Fuera del MVP** (F3-T06, F6-T07). Riesgo aceptado para la demo local |
| **A08 Fallas de integridad de software y datos** | Caché envenenada; PDF falso como pliego de un proceso; CI comprometido | V10, V1.14 | AM-01, AM-19 | **Parcial.** Caché por huella y revalidada con esquema; el pliego no se ata a la empresa que lo sube (ASVS-G08) |
| **A09 Fallas de registro y monitoreo** | Datos del perfil en los logs; ataques sin registrar | V7 | AM-12, AM-16 | **Parcial.** Logs sin datos sensibles (SEC-002); faltan eventos de seguridad y monitoreo (F8-T01) |
| **A10 SSRF** | La API pide URL de terceros | V5.2.6, V12.6 | AM-11 | **Implementado.** Ninguna URL viene del usuario ni de SECOP; `redirect: "error"` |

## 6. Brechas encontradas

Brechas **nuevas o débiles** que salen de esta revisión, además de lo «fuera del MVP». No se editó `docs/PLAN.md`: las que no tienen tarea quedan como propuesta.

| ID | Severidad | ASVS / Top 10 | Brecha | Dónde | Recomendación | Tarea |
|---|---|---|---|---|---|---|
| ASVS-G01 | Media | 14.4.3 · A03, A05 | La CSP no tiene `default-src` ni `script-src`: no frena un XSS si apareciera. El modelo de amenazas (AM-04) la da por «estricta» | `apps/web/next.config.ts` | CSP con nonce generado en `src/proxy.ts`, `script-src 'self' 'nonce-…' 'strict-dynamic'`, `default-src 'self'`, `connect-src 'self'`. Debe estar **antes** de pintar texto del LLM | F6-T04 |
| ASVS-G02 | Media | 11.1.4 · A04 | Sin límite de tasa por cliente; el único freno de costo es el límite diario de análisis | `apps/api/src/app.ts` | Límite de tasa por IP y, con cuentas, por usuario, antes de cualquier exposición | F3-T06, antes de F6-T07 |
| ASVS-G03 | Media | 12.1.2 · A05 | El vigía de memoria no protege contra una sola asignación enorme | `apps/api/src/infra/pdf/pdfjs-reader.ts` | Límite de memoria del contenedor de la API | F3-T07 |
| ASVS-G04 | Baja | 1.1.7 · A05 | AM-05 prevé una advertencia en el README contra exponer la demo; el README solo da las URL locales | `README.md` | Añadir el aviso «no exponer a Internet ni a la red local sin el inicio de sesión de F6-T07» | F9-T02 |
| ASVS-G05 | Baja | 8.2.1 · A04 | `no-store` en `/perfil` de la web sin verificar (AM-18) | `apps/web/src/app/perfil/page.tsx` | Prueba e2e que lea las cabeceras de `/perfil` | F6-T06 |
| ASVS-G06 | Baja | 7.1.3 · A09 | Los rechazos de seguridad (421, 403, 415, 429, PDF rechazado) no se registran como eventos | `apps/api/src/http/request-guards.ts` | `request.log.warn` con el código, sin datos del cuerpo | F8-T01 |
| ASVS-G07 | Baja | 12.1.3 · A04 | Sin cuota de almacenamiento de PDF; los reemplazados quedan en disco | `apps/api/src/documents/pdf-store.ts` | Cuota por empresa y limpieza de huellas sin referencia | F3-T06, F7-T04 |
| ASVS-G08 | Media (post-MVP) | 4.2.1, 11.1 · A01, A08 | `pliego_files` y `analyses` pertenecen al proceso, no a la empresa: con varias cuentas, quien sube un PDF falso como «pliego» de un proceso público cambia el análisis que ven los demás (ver LLM04) | `apps/api/src/infra/db/schema.ts`, `apps/api/src/documents/pliego-upload.ts` | Atar la carga y el análisis a la cuenta, o compartir solo análisis de PDF cuya huella coincida con otra fuente | F3-T06 |
| ASVS-G09 | Baja | 7.4.2, 11.1.6 · A04 | `LocalPdfStore.save` ignora todo error de escritura (no solo `EEXIST`), y el reemplazo del pliego borra e inserta sin transacción | `apps/api/src/documents/pdf-store.ts`, `apps/api/src/documents/pliego-upload.ts` | Ignorar solo `EEXIST`; envolver borrado e inserción en una transacción | F4-T05 (corrección menor) |
| ASVS-G10 | Baja | 10.3.1, 14.2.5 · A06, A08 | Acciones de GitHub fijadas por etiqueta e imágenes por versión; sin SBOM | `.github/workflows/ci.yml`, `docker-compose.yml` | Fijar por SHA (Dependabot las actualiza) y generar un SBOM CycloneDX en el CI | F8-T04 |

## 7. Riesgos aceptados

Son los del [modelo de amenazas, §3](modelo-amenazas.md#3-riesgos-aceptados-en-el-mvp), más la ausencia de límite de tasa (ASVS-G02) y de TLS local (V9.1), ambos condicionados a que la demo no salga de `127.0.0.1`.

## 8. Mantenimiento

- Se actualiza en cada `/auditoria` y al cerrar F3-T06, F3-T07 y F6-T07.
- **Cierre:** F8-T04 (DAST, pruebas de carga y revisión completa con ASVS vigente).
