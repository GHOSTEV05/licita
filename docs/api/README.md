# Contrato de la API (F2-T10)

[`openapi.yaml`](openapi.yaml) es el contrato **OpenAPI 3.1** de la API interna de Licita, con esquemas JSON Schema 2020-12 (dialecto base de OAS 3.1). Describe el código integrado al 2026-12-19, incluida la ingesta incremental y el aviso de adendas (F4-T06). No describe funciones que aún no existen: no hay nada marcado con `x-licita-futuro`.

Contenido: 10 operaciones en 8 rutas, 58 esquemas, 9 respuestas, 3 parámetros, 3 cabeceras, 1 cuerpo y 6 ejemplos reutilizables. Todos los ejemplos usan datos ficticios: la empresa de ejemplo de la semilla, el portafolio `CO1.BDOS.0000001` y huellas inventadas.

## Fuente de verdad

**La fuente de verdad es el código.** El contrato lo describe y no se genera a partir de él (ver API-02). Si el código y el contrato no coinciden, el contrato está desactualizado, salvo que la diferencia esté registrada como defecto en la tabla de abajo.

| Operación (`operationId`) | Ruta | Código que la define |
|---|---|---|
| `getHealth` | `GET /health` | `apps/api/src/app.ts` |
| `searchProcesses` | `GET /processes` | `http/process-routes.ts`; `processes/process-search.ts` (`searchQuerySchema`, `SearchPage`) |
| `getProcessDetail` | `GET /processes/{portfolioId}` | `http/process-routes.ts`; `processes/process-search.ts` (`getProcessDetail`); `processes/new-documents.ts` |
| `listPliegos` | `GET /processes/{portfolioId}/pliegos` | `http/pliego-routes.ts`; `documents/pliego-upload.ts` (`UploadedPliego`) |
| `uploadPliego` | `POST /processes/{portfolioId}/pliegos` | `http/pliego-routes.ts`; `documents/pliego-upload.ts`; `documents/pdf-reader.ts` (`PdfRejection`) |
| `startAnalysis` | `POST /processes/{portfolioId}/analyses` | `http/analysis-routes.ts`; `analysis/analysis-service.ts` (`StartResult`) |
| `getAnalysis` | `GET /analyses/{id}` | `http/analysis-routes.ts`; `analysis/analysis-service.ts` (`AnalysisView`); `ai/pliego-analyzer.ts` (`ElementCheck`) |
| `getCompanyProfile` | `GET /companies/{companyId}/profile` | `http/profile-routes.ts`; `companies/profile-service.ts` |
| `updateCompanyProfile` | `PUT /companies/{companyId}/profile` | Igual que la anterior |
| `restoreSampleProfile` | `POST /companies/{companyId}/profile/restore` | Igual que la anterior |

Estas partes son comunes a todas las rutas:

- Guardas `onRequest` (421, 403 y 415): `http/request-guards.ts`.
- Manejador de errores (forma `{ error, message }` y 500 sin detalles): `app.ts`.
- Esquemas del dominio: `packages/domain/src/company-profile.ts`, `extraction.ts`, `citations.ts` y `compatibility.ts`.
- Límites del cuerpo: `bodyLimit` de cada ruta y `PDF_MAX_BYTES` en `config.ts`.

Las rutas de los archivos de `http/` y de los servicios son relativas a `apps/api/src/`.

## Cómo se mantiene sincronizado

Cuando un cambio toque la API, en el mismo pull request:

1. **Nueva ruta, o ruta que cambia o se elimina** (`app.ts`, `http/*.ts`): actualice `paths`, el `operationId` y la tabla de arriba.
2. **Nuevo código de estado o nuevo código `error`**: agregue la respuesta y su ejemplo, y la lista de códigos de `Problem`. Revise cada `reply.code(…)` y cada `case` del `switch` de la ruta.
3. **Cambio en un esquema Zod o en una vista** (`searchQuerySchema`, `companyProfileSchema`, `pliegoExtractionSchema`, `CompatibilityResult`, `AnalysisView`, `getProcessDetail`, `UploadedPliego`): actualice el esquema de `components/schemas` y su ejemplo. Los límites (`max`, `min`, `regex`) se copian tal cual.
4. **Cambio en un límite** (`bodyLimit`, `PDF_MAX_BYTES`, límites de análisis): actualice `x-licita-body-limit-bytes` y las descripciones.
5. **Cambio en el cliente de la web** (`apps/web/src/server/licita-api.ts`): compruebe que sus tipos sigan siendo un subconjunto del contrato.
6. Valide el archivo (siguiente sección) y actualice la tabla 5.1.1 de [arc42](../arquitectura/arc42.md), que debería remitir a este contrato.

**Para automatizar después** (propuesta, sin decidir): una prueba de contrato en `apps/api/test` que compare las rutas registradas (`app.printRoutes()`) con `paths` y valide las respuestas de `app.inject()` contra los esquemas. Otra opción es generar los esquemas desde Zod (`z.toJSONSchema` de Zod 4) y compararlos con `components/schemas`. Cualquiera de las dos agrega una dependencia de desarrollo (🟡) y se haría en una tarea propia.

## Cómo validarlo

No se ejecutó en esta tarea porque el agente no tenía consola. Para validarlo:

```bash
npx @redocly/cli lint docs/api/openapi.yaml
```

`npx` descarga el paquete de npm, sin costo y sin agregarlo al repositorio. Se espera un **aviso** de la regla `info-license`, porque el contrato no declara licencia: la licencia del repositorio no está decidida y es una decisión 🔴 que no se toma aquí. Cualquier **error** sí hay que corregirlo. La regla `no-invalid-media-type-examples` valida los ejemplos contra sus esquemas, así que si un ejemplo falla, hay que revisar el ejemplo o el esquema.

Para ver la documentación en el navegador sin guardarla en el repositorio:

```bash
npx @redocly/cli build-docs docs/api/openapi.yaml -o /tmp/licita-api.html
```

## Convenciones del contrato

- **Sin autenticación.** Cada operación declara `security: []` y no hay `securitySchemes`. El esquema de seguridad se agrega con F3-T06 (ADR-0027, ADR-0031).
- **Errores.** Todos los errores comparten el esquema `Problem` (`error` y `message`). `ValidationProblem` agrega `fieldErrors`, y `PdfRejectedProblem` y `PdfBusyProblem` agregan `reason`. `error` se documenta como texto abierto con la lista de códigos conocidos, no como `enum`, porque Fastify puede producir otros `FST_ERR_*`.
- **Identificadores.** Los nombres de los parámetros de ruta son los del código (`portfolioId`, `companyId` e `id`). Un identificador mal formado responde 404.
- **Límites del cuerpo.** La extensión `x-licita-body-limit-bytes` de cada operación da el `bodyLimit` real: 30 MiB en la carga (configurable), 64 KiB en el perfil y 1 KiB en los POST sin datos.
- **Carga del PDF.** Es el PDF **crudo** con `Content-Type: application/pdf`, no `multipart/form-data`. La web tampoco acepta multipart (`upload-guard.ts` responde 415).
- **Valores 🟡.** Los provisionales del código (límites, tiempos de resincronización, tamaño de página) se marcan con 🟡 en las descripciones.

## Diferencias entre el código, la web y la documentación

Se encontraron al escribir el contrato. El contrato describe lo que hace el **código**. Las correcciones se harán en otras tareas; esta no cambia código.

| # | Dónde | Qué dice o espera | Qué hace el código |
|---|---|---|---|
| API-01 | [arc42](../arquitectura/arc42.md) §5.1.1 | En la carga lista 201, 200, 400, 422 y 404. En el análisis lista 202, 404, 409 y 429. La ficha «sincroniza con SODA si no hay» documentos | La carga también responde **413**, **415** y **503 con `Retry-After: 60`** (SEC-108). El análisis también responde **200 `reused`**, 413 y 400 de JSON. La ficha vuelve a sincronizar cada 6 h aunque tenga documentos (10 min si no tiene) y devuelve **`newDocuments`** (F4-T06). La tabla debería remitir a este contrato |
| API-02 | [PLAN](../PLAN.md) F2-T10 | El contrato «puede generarse desde los esquemas de Fastify» | Ninguna ruta declara `schema` de Fastify. La validación usa Zod (`searchQuerySchema`, `companyProfileSchema`) y expresiones regulares en cada ruta. Por eso el contrato se escribió a mano |
| API-03 | SRS RNF-021 | «Validar toda entrada de la API con esquema y responder 400 a lo inválido» | Un `portfolioId`, `companyId` o `id` mal formado responde **404**, no 400. Los cuerpos de `POST …/analyses` y `POST …/restore` no se validan: se acepta cualquier JSON de hasta 1 KiB y se ignora |
| API-04 | SRS RNF-015 y RNF-016 (español, mensajes claros) | Mensajes en español que dicen qué hacer | Los errores de Fastify llegan en inglés: 413 `Request body is too large` y 400 de JSON vacío o mal formado. En `GET /processes`, los `fieldErrors` de clave desconocida, opción inválida o número inválido traen el mensaje por defecto de Zod, en inglés. El perfil sí los traduce (`spanishMessage`), pero la búsqueda no |
| API-05 | arc42 §5.1.1: todas las rutas responden `{ error, message }` | Una sola forma de error | Las rutas o métodos no registrados, y los parámetros de más de 100 caracteres (`maxParamLength` de Fastify), responden el 404 por defecto de Fastify: `{ "message": "Route GET:/… not found", "error": "Not Found", "statusCode": 404 }`. Ahí `error` no es un código. No hay `setNotFoundHandler` |
| API-06 | `apps/web/src/server/licita-api.ts` (`SEARCH_KEYS`) y SRS RF-009 | RF-009 pide filtrar por rango de fecha de publicación | La API acepta `publishedFrom` y `publishedTo`, pero la web no los envía porque no están en `SEARCH_KEYS`. La interfaz no puede filtrar por publicación |
| API-07 | 429 `LIMIT_REACHED` (`analysis-routes.ts`, `analysis-service.ts`) | El mensaje dice «límite diario… Intente de nuevo mañana» | La ventana es **móvil de 24 h**, no el día calendario. El límite efectivo es `min(ANALYSIS_LIMIT_PER_COMPANY_PER_DAY, ANALYSIS_LIMIT_GLOBAL_PER_DAY)`. La respuesta no envía `Retry-After`, a diferencia del 503 de la carga |
| API-08 | `PdfRejection` (`pdf-reader.ts`) | 422 `PDF_REJECTED` con `reason: too-large` y mensaje en español | En la práctica no ocurre, porque el `bodyLimit` de Fastify usa el mismo `PDF_MAX_BYTES` y responde antes **413** `FST_ERR_CTP_BODY_TOO_LARGE`, en inglés. La web lo compensa con su propio mensaje (`upload-guard.ts`) |
| API-09 | Forma del «pliego cargado» | Una sola vista del PDF cargado | `GET /processes/{id}` devuelve `pliegos[]` con `sha256` y sin `sectionCount`. `GET` y `POST …/pliegos` devuelven `sectionCount`. `LoadedPliego` de la web no tiene ninguno de los dos. `newDocuments[]` no trae `sizeBytes`, a diferencia de `documents[]` |
| API-10 | Tipos de la web (`licita-api.ts`) | `secopProcessId: string \| null`; `documentsSyncedAt?` y `stale?` opcionales. `AnalysisView` sin `promptVersion`, `model` ni `pdfSha256s`. `AnalysisElement` sin `verified` y con `citations` y `problems` opcionales | `secopProcessId` nunca es `null`. `documentsSyncedAt` y `stale` siempre vienen. La vista trae los tres campos de trazabilidad (RF-033). Cada elemento trae `verified`, `citations` y `problems`. No rompe nada, porque la web lee un subconjunto, pero los tipos se están alejando del contrato |
| API-11 | `PORTFOLIO_ID_PATTERN` de la web | `^CO1\.BDOS\.\d{1,20}$` | La API acepta `^CO1\.BDOS\.\d+$` hasta el tope de 100 caracteres de Fastify. La web es más estricta. No rompe nada, pero conviene una sola definición, por ejemplo en `@licita/domain` |
| API-12 | Cliente de la web (`call`) ante el 503 de la carga | Reintentar después de `Retry-After` | `CallResult` no expone cabeceras y clasifica el 503 como `unexpected`. La web muestra el `message` («Vuelva a cargar el archivo en un minuto»), pero no lee `Retry-After` |
| API-13 | RFC 9110 §13.1.1 (`If-Match`) | Una precondición fallida responde **412**. Se admiten `*` y ETag débiles | El conflicto de versión responde **409** `VERSION_CONFLICT`. `*` y `W/"3"` responden 400 `INVALID_IF_MATCH`. `If-Match` es opcional: sin él, el `PUT` guarda siempre (no hay 428). El contrato lo documenta tal cual |
| API-14 | Mensaje de `ai-disabled` (ejemplo `AnalysisFailed`) | «…decisión D-027 pendiente» | D-027 está resuelta (ADR-0028). Es la misma diferencia que UML-08 de [uml-notas.md](../arquitectura/diagramas/uml-notas.md). El texto sale tal cual en la respuesta de la API: al corregirlo, hay que actualizar el ejemplo |
| API-15 | arc42 §3.2, I-02 | La web llama a la API con un tiempo máximo de 5 s | Ese es el valor por defecto, pero la ficha espera 15 s (por la sincronización con SODA) y la carga del PDF 120 s (`licita-api.ts`) |
