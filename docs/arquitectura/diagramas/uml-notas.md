# Notas de los diagramas UML (F2-T03)

Diagramas UML 2.5.1 en PlantUML, al 2026-12-19. Representan el código integrado (`apps/api`, `apps/web`, `packages/domain`). Donde los ADR aceptados fijan un diseño que todavía no tiene código, se dibuja en gris con el estereotipo «futuro».

Convención: los títulos y las notas van en español; los nombres de clases, métodos y valores van tal como están en el código.

## Generar los SVG

Se usa el mismo comando de [README.md](../README.md):

```bash
docker run --rm -v "$PWD:/data" plantuml/plantuml -tsvg -failfast2 /data/*.puml
```

`uml-estados-analisis.puml` tiene **dos** bloques `@startuml`, así que produce dos SVG: `uml-estados-analisis.svg` y `uml-estados-proceso.svg`. Los cinco SVG se generaron sin errores con `-failfast2` el 2026-12-19.

## 1. Casos de uso — `uml-casos-de-uso.puml`

**Qué muestra.** Muestra los casos de uso CU-01 a CU-07 con sus actores. Los actores principales son el usuario, que puede ser consultor, y el operador. Los secundarios son la API SODA, el LLM a través de `LlmClient` y el portal SECOP II, al que Licita solo enlaza.

Las inclusiones son comportamiento obligatorio del caso base:

- leer el PDF con límites (CU-04);
- validar la salida con el esquema (CU-05);
- verificar las citas y anclar los valores (CU-05);
- calcular la compatibilidad determinista (CU-07).

Las extensiones dependen de una condición:

- sincronizar la lista de documentos cuando está vencida (CU-03);
- reutilizar un análisis igual ya completado (CU-05);
- restaurar el perfil de ejemplo (CU-06).

**De dónde sale.**

- SRS §4 (actores, CU y flujos alternos) y §3.1 (RF).
- `http/process-routes.ts`: sincronización vencida a los 10 min sin documentos o a las 6 h con documentos.
- `analysis-service.ts`: caso `existing`.
- `profile-service.ts`: `restoreSample`.

**Diseño futuro** (sin código):

- registro e inicio de sesión (F3-T06, F6-T07);
- gestión de empresas y miembros (ADR-0027, F7-T01);
- alertas (F5-T10, F6-T05; correo según ADR-0022);
- suscripción a planes (F7-T01, F7-T02; pasarela según ADR-0008).

En el MVP no hay inicio de sesión y hay una sola empresa de ejemplo.

## 2. Clases del dominio — `uml-clases-dominio.puml`

**Qué muestra.** Estos son los equivalentes en el código de los conceptos pedidos:

| Concepto | Clase en el diagrama |
|---|---|
| Proceso | `Process` |
| Pliego | `PliegoFile`, `PliegoPage` |
| Requisito | `Requirement`, con `IndicatorRule` y `ExperienceRule` |
| Empresa | `Company`, `CompanyProfile` |
| Experiencia | `ExperienceEntry` |
| Compatibilidad | `CompatibilityResult`, `RequirementVerdict`, `LegalScore` |
| Cita | `Citation`, `CitationCheck` |

También aparecen `Analysis`, con su `ElementCheck`, y los módulos de funciones puras (`citations`, `grounding`, `extraction`, `compatibility`).

Los estereotipos indican cómo existe cada clase en el código:

- «entidad»: fila de una tabla (el nombre va en el separador).
- «valor»: objeto Zod o jsonb.
- «calculado»: resultado que no se persiste.
- «utility»: módulo de funciones puras.

**De dónde sale.**

- `infra/db/schema.ts`: tablas, índices únicos y el índice parcial `analyses_one_active_uq`.
- `extraction.ts`: multiplicidades tomadas de los `.max()` y `.min()` del esquema.
- `company-profile.ts`, `compatibility.ts`, `citations.ts`, `grounding.ts`.
- `pliego-analyzer.ts`: `ElementCheck` y `AnalysisFailure`.
- `analysis-service.ts`: los derivados `/stale` y `/compatibility`, y los motivos `ai-disabled` e `interrupted`.

**Nombres que no existen como tipo en el código.** El código usa tipos anónimos o inferidos, y el diagrama les pone nombre:

| Nombre en el diagrama | Origen en el código |
|---|---|
| `Rup`, `Financial`, `Organizational`, `ScoringAttributes` | Esquemas `rupSchema`, `financialSchema`… |
| `Budget`, `IndicatorRule`, `ExperienceRule` | `budgetSchema`, `indicatorRuleSchema`, `experienceRuleSchema` |
| `TotalPoints`, `PluralBidders` | Objetos dentro de `pliegoExtractionSchema` |
| `LegalScore`, `MissingItem`, `EligibilityStatus` | Partes de `CompatibilityResult` |
| `CitationFailureReason` | Unión literal de `CitationCheck.reason` |
| `RequirementType`, `ScoringFactorType`, `DateKind`, `Indicator` | Constantes `REQUIREMENT_TYPES`, `SCORING_FACTOR_TYPES`, `DATE_KINDS` e `INDICATORS` |

**Diseño futuro** (gris, «futuro»):

- **ADR-0027:** `Account`, `User` y `Membership`, y `Company.accountId`. Los valores de `role` no se fijan aquí: se definen en F3-T06.
- **ADR-0031:** `companyId` en `PliegoFile` y `Analysis`, y `ExtractionCacheEntry`, una caché global persistente que hoy es `InMemoryAnalysisCache` (🟡).
- **ADR-0014 y RF-038:** `Bidder` y `BidderMember`, para proponentes con integrantes y porcentaje de participación. Hoy solo existe `PluralBidders` como texto informativo.

## 3. Secuencia del análisis — `uml-secuencia-analisis.puml`

**Qué muestra.** El diagrama tiene cuatro fases.

**(1) Carga del PDF.**

1. El servidor de Next valida la petición.
2. La API calcula la huella SHA-256 y detecta duplicados.
3. `PdfjsReader` hace los filtros previos (firma, tamaño, `/Encrypt`) y aplica la cola con tope (`busy`).
4. El PDF se lee en un `worker_thread` con plazo, heap acotado y vigía de memoria.
5. Se guarda bajo candados de proceso y de huella, y el PDF reemplazado se borra si ya no se usa.

**(2) Inicio del análisis.**

1. Se valida que el proceso exista, sea analizable y tenga pliego.
2. Si ya hay un análisis igual completado, se reutiliza (`existing`).
3. Un candado de transacción `pg_advisory_xact_lock` serializa los inicios; dentro se comprueba si ya hay un análisis en curso y el límite diario, y se inserta el análisis en cola.
4. El índice único parcial es la barrera final.

**(3) Ejecución en segundo plano** (`run()`):

1. Con `aiEnabled = false`, que es el valor por defecto con `LLM_PROVIDER=fake`, el análisis falla de inmediato con `ai-disabled`. `FakeLlmClient` solo responde en pruebas y evals.
2. Se seleccionan las páginas y se delimita el texto.
3. Se consulta la caché por huella y se llama a `LlmClient.generateStructured`, que valida con el esquema, con un reintento ante `LlmInvalidOutputError`.
4. `redactExtractionFreeText` limpia los textos libres del modelo.
5. `checkElements` verifica cada cita (`groundingIssues` y `prepared.check`, que equivale a `verifyCitation`) y produce los estados `verified`, `citation-only` o `unverified`.
6. Se generan las advertencias de topes legales.

**(4) Consulta.** La web consulta el estado cada 3 s. Al leer el análisis, `AnalysisService.get` calcula `stale` («desactualizado») y llama a `computeCompatibility` con el perfil actual: es determinista, no usa LLM y no se persiste.

**De dónde sale.**

- Web: `pliego/route.ts`, `actions.ts`, `analysis-panel.tsx`.
- API: `pliego-routes.ts`, `analysis-routes.ts`, `pliego-upload.ts`, `pdfjs-reader.ts`, `analysis-service.ts`, `pliego-analyzer.ts`, `analysis-cache.ts`, `fake-llm-client.ts`, `claude-llm-client.ts`, `server.ts`.

**Diseño futuro** (notas grises):

- **ADR-0032:** el análisis se encola en la misma transacción (puerto `AnalysisQueue`) y lo ejecuta un trabajador separado.
- **ADR-0031:** todo se filtra por `company_id`; la compatibilidad usa el perfil de la empresa de la sesión; la caché es global y persistente; las citas se verifican contra el PDF de cada empresa.

## 4. Estados — `uml-estados-analisis.puml` (dos diagramas)

**`uml-estados-analisis`: máquina de estados de `Analysis.status`.**

- Estados persistidos: `en-cola`, `en-proceso`, `completado` y `fallido`.
- `en-proceso` tiene subestados lógicos que no se guardan: comprobación, preparación, generación (con el reintento) y verificación. Los fallos salen del estado compuesto con el disparador `fallo(motivo)`, y una nota indica de qué subestado sale cada motivo.
- «desactualizado» es un subestado **derivado** de `completado` (`stale` en `get`), no un valor de `status`.
- «interrumpido» **no es un estado**: es `fallido` con `failureReason = interrupted`. Lo producen `recoverInterrupted()` al arrancar la API o la falta de un PDF registrado.
- Diseño futuro (flechas grises): con la cola de ADR-0032, un reinicio del trabajador devuelve el trabajo a la cola en lugar de dejarlo interrumpido.

**`uml-estados-proceso`: el proceso de contratación tal como lo ve Licita.** Licita no modela el ciclo de vida de SECOP II, que está en dominio.md §3.2. Guarda `phase`, `status` y `openingStatus` como texto, sin interpretarlos. El diagrama tiene tres regiones ortogonales:

1. La vigencia, derivada de `closingAt` y del filtro «abiertos» de la búsqueda.
2. La sincronización de la lista de documentos desde SODA.
3. La carga del pliego y de las adendas.

Diseño futuro: alertas (F5-T10). La ingesta incremental y el aviso de adendas de F4-T06 se implementaron en la rama `feat/f4-t06-adendas` (pendiente de fusión); al fusionarla, la región 3 pasa a mostrar el aviso de documentos nuevos.

## Diferencias entre el código y la documentación

| # | Documento | Qué dice | Qué hace el código |
|---|---|---|---|
| UML-01 | ADR-0032 | Habla de análisis «interrumpidos» | No hay estado «interrumpido»: es `fallido` con `failureReason = interrupted` |
| UML-02 | RNF-010, ADR-0028 (C) | Reanalizar si cambia el modelo | `start()` reutiliza un análisis completado con las mismas huellas y la misma `promptVersion`, **sin comparar el modelo**. Si se cambia de Haiku a Sonnet, devuelve el análisis del modelo anterior. La caché sí incluye el modelo, pero vive en memoria |
| UML-03 | ADR-0028 (C), ADR-0031; comentarios de `analysis-cache.ts` y `extraction.ts` | La clave es «SHA-256 del PDF + versión del prompt + modelo»; la versión del esquema forma parte de la clave | La clave usa la huella del **conjunto** (claves de documento, huellas y páginas enviadas). `schemaVersion` no entra en la clave, aunque la salida guardada se revalida con el esquema actual |
| UML-04 | SRS S-05 | Un análisis procesa un solo PDF | Se analizan juntos el pliego y sus adendas, hasta 10 documentos |
| UML-05 | SRS RNF-027 | El perfil se envía al LLM seudonimizado | El perfil **no** se envía al LLM; solo entra a `computeCompatibility`. Es más estricto que el RNF (ver también DIF-06 de arc42) |
| UML-06 | SRS RF-001 | La ingesta filtra `estado_de_apertura_del_proceso = 'Abierto'` | La ingesta filtra por fecha de última publicación y segmento UNSPSC; guarda `openingStatus` sin filtrar |
| UML-07 | arc42 SA-08 | La ingesta trae 30 días por defecto | Ya trae 60 días (`cli/ingest.ts`) |
| UML-08 | Mensaje `ai-disabled`, comentarios de `analysis-service.ts` y `llm-client.ts`, `c4-componentes-api.puml` | «D-027 pendiente» | D-027 está resuelta (ADR-0028) |
| UML-09 | SRS RNF-019 | Tiempo máximo configurable por llamada al LLM | `ClaudeLlmClient` fija 10 min en el SDK, sin configuración; `FakeLlmClient` no tiene plazo |
| UML-10 | SRS RF-015 | Deshabilitar la carga en modalidades fuera del análisis | Solo la web oculta la carga; la API la acepta (aunque `start()` rechaza el análisis) |
| UML-11 | `apps/web/src/features/process/presentation.ts` | El comentario dice que `no-aplica` «llega con el dominio de la auditoría» | `no-aplica` ya está en `Verdict` del dominio; `ShownVerdict` es redundante |
