# Decisiones pendientes

Decisiones 🔴 **BLOQUEANTES** que solo Santiago puede tomar. Para responder: escribe la opción elegida en **«Decisión de Santiago:»** y ejecuta `/aplicar-decisiones`. Claude creará el ADR y desbloqueará las tareas.

## Resumen

| ID | Decisión | Opción elegida / recomendación | Bloquea / bloqueaba | Estado |
|---|---|---|---|---|
| D-001 | Stack backend | A — Node.js + TypeScript (Fastify) | F2-T11, F3-T01, F5-T04 (+ dependientes) | ✅ [ADR-0002](adr/0002-backend-node-typescript-fastify.md) |
| D-002 | Stack frontend | A — Next.js (React + TS) | F2-T11, F3-T01, F6-T01 | ✅ [ADR-0003](adr/0003-frontend-nextjs.md) |
| D-003 | Base de datos y vector store | A — PostgreSQL + pgvector | F2-T11, F3-T04, F5-T04 | ✅ [ADR-0004](adr/0004-postgresql-pgvector.md) |
| D-004 | Proveedor de LLM | D — Claude detrás de una capa de abstracción | F5-T04 | ✅ [ADR-0005](adr/0005-llm-multiproveedor-claude-principal.md) |
| D-005 | Alcance del MVP | B — Búsqueda + análisis de pliego + score, sector piloto | F1-T09 | ✅ [ADR-0006](adr/0006-alcance-mvp-sector-tecnologia.md) |
| D-006 | Modelo de precios | A — Freemium + niveles mensuales en COP | F7-T01 | ✅ [ADR-0007](adr/0007-precios-freemium-cop.md) |
| D-007 | Pasarela de pagos colombiana | A — Wompi (verificar cobro recurrente) | F7-T02 | ✅ [ADR-0008](adr/0008-pasarela-pagos-wompi.md) |
| D-008 | Nube / hosting | C — PaaS (Railway/Render) + Postgres gestionado | F2-T11, F3-T07 | ✅ [ADR-0009](adr/0009-hosting-paas.md) |
| D-009 | Observabilidad de LLM | A — Langfuse | F8-T02 | ✅ [ADR-0010](adr/0010-observabilidad-llm-langfuse.md) |
| D-010 | Facturación electrónica DIAN | A al inicio → B al automatizar (validar con contador) | F7-T03 | ✅ [ADR-0011](adr/0011-facturacion-electronica-dian.md) |
| D-011 | Modalidades que cubre el MVP | B — Licitación, menor cuantía, concurso de méritos y mínima cuantía | F1-T09, F5-T01, F4-T07 | ✅ [ADR-0012](adr/0012-modalidades-mvp.md) |
| D-012 | Alcance del score | B — Habilitantes + factores legales | F1-T09, F5-T07 | ✅ [ADR-0013](adr/0013-alcance-score-habilitantes-factores-legales.md) |
| D-013 | Proponentes plurales (consorcio/UT) | A — Fuera del MVP, modelo preparado | F1-T09, F5-T07 | ✅ [ADR-0014](adr/0014-proponentes-plurales-fuera-del-mvp.md) |
| D-014 | Obtención del perfil RUP | A → B — Manual, luego PDF con IA | F1-T09, F6-T02 | ✅ [ADR-0015](adr/0015-perfil-rup-manual-luego-pdf.md) |
| D-015 | Régimen especial y SECOP I en la ingesta | B — SECOP II con régimen especial marcado | F4-T04 | ✅ [ADR-0016](adr/0016-ingesta-secop2-regimen-especial-marcado.md) |
| D-016 | Figura jurídica (persona natural o SAS) | C — Persona natural en la beta, SAS antes de cobrar | F7-T03, F7-T05 | ✅ [ADR-0024](adr/0024-persona-natural-en-beta-sas-antes-de-cobrar.md) |
| D-017 | Región de alojamiento de los datos | A — EE. UU. | F3-T07 | ✅ [ADR-0017](adr/0017-region-datos-eeuu.md) |
| D-018 | Langfuse en la nube o autoalojado | A — Nube con redacción estricta | F8-T02 | ✅ [ADR-0018](adr/0018-langfuse-nube-redaccion-estricta.md) |
| D-019 | Retención y uso secundario de datos | C — Fijar plazos tras la revisión legal | F7-T05, F8-T03 | ✅ [ADR-0019](adr/0019-retencion-tras-revision-legal.md) |
| D-020 | Redistribución de documentos de SECOP | A — Fragmento + enlace a SECOP | F6-T04 | ✅ [ADR-0020](adr/0020-citas-fragmento-enlace-secop.md) |
| D-021 | Visibilidad del repo y datos reales en evals | C — Público, conjunto dorado real privado | F4-T01, F5-T01 | ✅ [ADR-0021](adr/0021-repo-publico-evals-privadas.md) |
| D-022 | Proveedor de correo transaccional | A — Resend (verificar) | F3-T06, F5-T10 | ✅ [ADR-0022](adr/0022-correo-transaccional-resend.md) |
| D-023 | Contratación de la revisión legal | D — Conocidos con experiencia en consultorios | F7-T06 | ✅ [ADR-0023](adr/0023-revision-legal-con-conocidos.md) |
| D-024 | Posicionamiento frente a competidores con IA | B + D — Calidad verificable, portafolio como red | F1-T03 | ✅ [ADR-0025](adr/0025-posicionamiento-calidad-verificable.md) |
| D-025 | Marca comercial (colisión con «Licita») | C — Nombre interno; marca antes del lanzamiento | F7-T05, F8-T03 | ✅ [ADR-0026](adr/0026-licita-nombre-interno-marca-antes-del-lanzamiento.md) |
| D-026 | Cuentas con varias empresas (consultores) | B — Modelo preparado, interfaz de una empresa | F2-T03, F7-T01 | ✅ [ADR-0027](adr/0027-modelo-multiempresa-interfaz-de-una.md) |
| D-027 | Presupuesto y uso de la API de Claude | A + B + C + D — USD 30/mes con tope prepagado, Haiku/Sonnet, caché y límites | F5-T08, F9-T03 | ✅ [ADR-0028](adr/0028-presupuesto-api-claude-tope-prepago.md) |
| D-028 | Obtención de los PDF de los pliegos después del MVP | A — Carga manual asistida (sin derecho de petición por ahora) | F4-T06 | ✅ [ADR-0029](adr/0029-pdf-carga-manual-asistida.md) |
| D-029 | Datos reales en el video y las capturas de la demo | B — Procesos reales con nombres difuminados | F9-T02, F9-T03 | ✅ [ADR-0030](adr/0030-demo-procesos-reales-nombres-difuminados.md) |
| D-030 | Aislamiento de pliegos y análisis entre empresas | C — Híbrido: por empresa, caché de extracción por huella | F3-T06, F6-T07 | ✅ [ADR-0031](adr/0031-aislamiento-por-empresa-cache-por-huella.md) |
| D-031 | Ejecución asíncrona del análisis al desplegar | B — Cola en PostgreSQL con trabajador separado | F3-T07, F2-T11 | ✅ [ADR-0032](adr/0032-cola-postgresql-con-trabajador.md) |
| D-032 | Entrevistas de validación de las personas | Recomendación: A — notas anonimizadas sin grabación, con consentimiento verbal | Validación de S-P-01 a S-P-19 (insumo de F1-T07 y F1-T09) | ⏳ |
| D-033 | Licencia del repositorio y del contrato de la API | Recomendación: A — Todos los derechos reservados, explícito | F9-T02, F8-T03 | ⏳ Pendiente |
| D-034 | Historias candidatas en el alcance y su orden | Recomendación: B — Formalizar lo construido y añadir HU-042 y HU-054 | F1-T09 | ⏳ Pendiente |
| D-035 | Proveedor del almacenamiento S3-compatible de los PDF | Recomendación: B — Cloudflare R2 con ubicación en EE. UU. (por verificar) | Staging de F3-T07, F8-T03 | ⏳ Pendiente |

---

## Pendientes

### D-032 — Cómo se hacen las entrevistas de validación de las personas

- **Estado:** ⏳ Pendiente
- **Fecha:** 2026-12-19
- **Categoría:** legal
- **Bloquea:** la validación de los supuestos S-P-01 a S-P-19 de [personas.md](../requisitos/personas.md#8-supuestos-por-validar-con-entrevistas) (sin tarea propia en el plan); insumo para F1-T07 y F1-T09

**Contexto**
[personas.md](../requisitos/personas.md) (F1-T05) describe tres arquetipos ficticios: gerente de pyme, analista de licitaciones y consultora. Tiene 19 supuestos que solo se validan hablando con usuarios reales: tiempos de lectura de un pliego, cómo deciden presentarse, cuánto confían en la IA y cuánto pagarían.

Entrevistar es un **tratamiento nuevo de datos personales**: nombre, cargo, empresa y opiniones de los entrevistados (Ley 1581 de 2012). Hay que decidir cómo se recogen y se guardan antes de la primera entrevista. Si no se decide, las personas y las metas de éxito siguen siendo supuestos, y el SRS completo (F1-T09) se prioriza sin evidencia de usuarios.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Notas sin grabación**, anonimizadas al escribirlas, con consentimiento verbal y sin guardar contactos en el repositorio | Mínimo tratamiento: no queda ningún dato personal en el repositorio ni en servicios externos | Menos detalle y sin cita textual; depende de la toma de notas | Sin costo; reversible |
| B | **Encuesta anónima en línea** | Más respuestas y datos comparables | Requiere una herramienta externa (posible nuevo encargado y su política de datos); respuestas superficiales | Gratis o de bajo costo según la herramienta; reversible |
| C | **Grabación con autorización escrita** | Máximo detalle; citas textuales para el portafolio | Exige aviso de privacidad, autorización, almacenamiento seguro y política de retención; intimida a algunos entrevistados | Trabajo legal y de almacenamiento; difícil de revertir una vez grabado |

**Recomendación de Claude:** **A**, porque basta para validar los supuestos con 5 a 8 entrevistas y casi no trata datos personales. Para hacerlo práctico, propongo:
* un guion corto con las preguntas de la §8 de personas.md;
* una frase de consentimiento verbal al inicio;
* notas con códigos (E-01, E-02…) en lugar de nombres.

Si más adelante se quiere una muestra más grande, se agrega B con una herramienta cuya política de datos se haya revisado.

**Decisión de Santiago:**
<!-- Escribe aquí la opción elegida (p. ej. "A") y cualquier matiz. Luego ejecuta /aplicar-decisiones. -->

---

### D-033 — Licencia del repositorio y del contrato de la API

- **Estado:** ⏳ Pendiente
- **Fecha:** 2026-12-20
- **Categoría:** legal
- **Bloquea:** F9-T02, F8-T03

**Contexto**
El repositorio es público para el portafolio (ADR-0021), pero no tiene archivo `LICENSE`. Sin licencia rige la reserva de todos los derechos de autor: se puede ver el código, pero no copiarlo, modificarlo ni redistribuirlo. Lo detectó F2-T10: el contrato `docs/api/openapi.yaml` queda sin `info.license` y el lint lo avisa. Hay que decidirlo antes del README público con capturas (F9-T02) y del lanzamiento (F8-T03). Licita busca facturar: una licencia permisiva deja a cualquiera montar un competidor con el mismo código. Abrir el código más adelante es fácil; cerrarlo después de una licencia libre no, porque las copias ya publicadas conservan la licencia.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | Todos los derechos reservados, explícito (`LICENSE` con el aviso y permiso de lectura para evaluar el portafolio) | Protege el producto; sigue sirviendo de portafolio; se puede abrir después | No es código abierto; nadie puede contribuir ni reutilizar | Gratis; reversible hacia cualquier otra |
| B | Fuente disponible (p. ej. BUSL-1.1 o PolyForm Noncommercial) | Permite estudiar y usar sin fines comerciales; impide la competencia directa | Licencias menos conocidas; conviene revisión legal | Gratis; volver a A es difícil |
| C | Libre permisiva (MIT o Apache-2.0) | Máxima visibilidad y reutilización; Apache-2.0 cubre patentes | Cualquiera puede comercializar el mismo producto | Gratis; prácticamente irreversible |
| D | Libre con copyleft de red (AGPL-3.0) | Quien ofrezca un servicio derivado debe publicar su código | Ahuyenta a empresas; no impide competir | Gratis; prácticamente irreversible |

**Recomendación de Claude:** A, porque protege la opción de facturar sin perder el valor de portafolio, y es la única que deja abiertas todas las demás. Si más adelante se quiere comunidad, se pasa a B o C en un commit. Riesgo: la redacción del aviso; mitigación: un texto corto que se revisa en F7-T06 con el abogado.

**Decisión de Santiago:**
<!-- Escribe aquí la opción elegida (p. ej. "A") y cualquier matiz. Luego ejecuta /aplicar-decisiones. -->

---

### D-034 — Qué historias candidatas entran en el alcance y en qué orden

- **Estado:** ⏳ Pendiente
- **Fecha:** 2026-12-28
- **Categoría:** negocio
- **Bloquea:** F1-T09

**Contexto**
F1-T07 dejó 76 historias en [historias.md](../requisitos/historias.md). Hay 23 sin requisito en el SRS corto: 5 ya están construidas (HU-006, HU-010, HU-031 parcial, HU-060 y HU-061) y 18 son candidatas, pendientes o parciales ([historias.md §16.2](../requisitos/historias.md)). El SRS no describe todo lo que el producto ya hace (por ejemplo, el flujo de adendas figura como «fuera del MVP» en el SRS §5 y en el BPMN), y F1-T09 necesita saber qué candidatas entran y en qué orden. Es una decisión de alcance del producto. Si no se toma, F1-T09 no puede priorizar y el SRS sigue desalineado con el código. Las personas siguen como supuesto hasta D-032.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | Ninguna en el MVP del 10-ene; en F1-T09 se priorizan por valor para la analista (persona A) | Protege la fecha de la demo | El SRS sigue sin describir lo ya construido; la demo no muestra confianza medida | Sin costo; reversible |
| B | Para el MVP, formalizar en el SRS lo ya construido (HU-006, HU-010, HU-031, HU-060, HU-061) y añadir dos de costo mínimo que refuerzan ADR-0025: el origen del análisis (HU-042) y el criterio de mínima cuantía (HU-054). El resto, en F1-T09 | El SRS describe el producto real; la demo gana credibilidad con poco trabajo | Suma trabajo antes del 10-ene | Poco trabajo; reversible |
| C | Priorizar en F1-T09 la épica de la consultora (EC), por si se hace el giro de ADR-0025 opción C | Segmento con planes de pago en el mercado | Sin validación (D-032); depende de F3-T06 (cuentas y empresas) | Trabajo alto; reversible |

**Recomendación de Claude:** B, porque alinea el SRS con lo que ya existe y las dos historias nuevas son pequeñas y apoyan el posicionamiento de calidad verificable (ADR-0025). Riesgo: el trabajo extra antes del 10-ene; se mitiga dejando todo lo demás para F1-T09.

**Decisión de Santiago:**
<!-- Escribe aquí la opción elegida (p. ej. "A") y cualquier matiz. Luego ejecuta /aplicar-decisiones. -->

---

### D-035 — Proveedor del almacenamiento S3-compatible de los PDF

- **Estado:** ⏳ Pendiente
- **Fecha:** 2026-12-28
- **Categoría:** infraestructura
- **Bloquea:** el entorno de staging de F3-T07, F8-T03

**Contexto**
[ADR-0009](adr/0009-hosting-paas.md) eligió un almacenamiento S3-compatible solo en abstracto. En la demo, los PDF de los pliegos se guardan en disco local detrás del puerto `PdfStore`. Para el staging y la producción hace falta un proveedor concreto. Es un servicio de pago que guardará pliegos que pueden tener datos personales (Ley 1581), alojados en EE. UU. según [ADR-0017](adr/0017-region-datos-eeuu.md), con retención según [ADR-0019](adr/0019-retencion-tras-revision-legal.md) y F8-T07. Lo detectó F2-T11 (arc42 §11.3). Si no se decide, el staging no puede guardar pliegos. Los precios de la tabla son orientativos y **hay que verificarlos** antes de contratar.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | Almacenamiento del propio PaaS (volumen o buckets de Railway/Render, según lo que ofrezca el elegido) | Un solo proveedor y una sola factura; menos credenciales | Puede no ser S3-compatible ni tener garantías de durabilidad; ata los datos al PaaS | Bajo; migrar exige copiar los archivos |
| B | Cloudflare R2 con ubicación en EE. UU. | API S3, sin costo de salida de datos, capa gratuita | Otro proveedor más; confirmar la jurisdicción de los datos y el contrato de encargo | Gratis o casi gratis al inicio; reversible (API S3) |
| C | Backblaze B2 (región de EE. UU.) | API S3, muy barato, región explícita | Otro proveedor; latencia según la región | Muy bajo; reversible (API S3) |
| D | AWS S3 (región de EE. UU.) | Estándar del mercado; facilita la migración a AWS que prevé ADR-0009 | Costo de salida de datos; configuración de IAM más compleja | Bajo con poco volumen; reversible |

**Recomendación de Claude:** B, porque el volumen de la beta es pequeño, no cobra la salida de datos (los PDF se descargan para analizarlos) y su API S3 permite cambiar a D cuando llegue la migración a AWS de ADR-0009. Riesgo: confirmar que los datos quedan en EE. UU. y firmar el contrato de encargo (Ley 1581); se revisa en F7-T06.

**Decisión de Santiago:**
<!-- Escribe aquí la opción elegida (p. ej. "A") y cualquier matiz. Luego ejecuta /aplicar-decisiones. -->

---

## Provisionales 🟡

Decisiones reversibles tomadas por Claude con un default. Puedes cambiarlas cuando quieras.

| Fecha | Decisión | Default elegido | Dónde | Revisar cuando |
|---|---|---|---|---|
| 2026-12-14 | Identidad visual del MVP | Paleta papel frío, tinta azul y acento «violeta de sello» (#4F3A9E); Public Sans para la interfaz y Source Serif 4 solo para fragmentos citados; tokens en `apps/web/src/app/globals.css` | `apps/web`, página `/diseno` | Al elegir la marca comercial ([ADR-0026](adr/0026-licita-nombre-interno-marca-antes-del-lanzamiento.md)) |
| 2026-12-15 | Comunicación web → API | El servidor de la web llama a la API por HTTP con `LICITA_API_URL` (por defecto `http://127.0.0.1:3001`); el navegador nunca llama a la API y la API no habilita CORS | `apps/web/src/server/licita-api.ts`, `.env.example` | Al definir el despliegue (post-MVP) |
| 2026-12-18 | Tope de la cola de lecturas de PDF | 4 lecturas admitidas a la vez (1 leyendo y 3 en espera); la siguiente recibe 503 con `Retry-After: 60` (SEC-108) | `apps/api/src/infra/pdf/pdfjs-reader.ts` (`DEFAULT_MAX_PENDING_READS`) | Al desplegar con varias empresas (F3-T07) o si los usuarios reciben 503 con frecuencia |
| 2026-12-28 | Tolerancia de página en la métrica de citas | 0 páginas (`--tolerancia-paginas`) | `apps/api/src/evals/metrics.ts` | Con el mini conjunto dorado anotado (F5-T01) |
| 2026-12-28 | Respuesta del cliente falso en los evals | Sin `predicciones/<id>.json`, modo oráculo: devuelve la propia anotación (valida la anotación, debe dar 100 %) | `apps/api/src/evals/runner.ts` | Al correr con la API real |
| 2026-12-28 | Estructura del conjunto de evals | `anotaciones/`, `pdf/<id>/<fileName>`, y `texto/` y `predicciones/` opcionales | `evals/README.md` | Al crear el conjunto extenso (F5-T12) |
| 2026-12-28 | Emparejamiento y agregación en los evals | Requisitos emparejados por tipo e indicador con asignación codiciosa; micro-promedio al agregar casos | `apps/api/src/evals/metrics.ts` | Si hay varios requisitos del mismo indicador por pliego |
| 2026-12-15 | Lector de PDF | pdf.js (`pdfjs-dist` 6, Mozilla, Apache-2.0) detrás del puerto `PdfReader`; pdf-lib (MIT) solo para generar PDF de prueba | `apps/api/src/infra/pdf/pdfjs-reader.ts` | Si el mini conjunto dorado muestra mala extracción (tablas, columnas) |
| 2026-12-19 | Ingesta incremental (F4-T06) | Traslape de 1 día con el inicio de la última ejecución completa; hasta 200 procesos seguidos (con pliego cargado y sin cerrar) por ejecución; una ejecución «en curso» de más de 6 h se da por caída; con la cola la programa el crontab del trabajador (`INGESTION_SCHEDULE`); sin trabajador, el sistema operativo (cron o Programador de tareas) con `npm run ingest -w @licita/api` | `apps/api/src/infra/secop/incremental-ingestion.ts`, `apps/api/src/cli/ingest.ts` | Al implementar la cola de ADR-0032 (F3-T07) o si SODA limita las consultas |
| 2026-12-28 | Biblioteca de la cola (ADR-0032) | graphile-worker 0.18 (MIT) en lugar de pg-boss: `add_job` es SQL y entra en la misma transacción que crea el análisis | `apps/api/src/infra/queue/graphile.ts`, `apps/api/src/analysis/analysis-queue.ts` | Al desplegar (F3-T07) o si la cola limita el rendimiento |
| 2026-12-28 | Parámetros de la cola y del trabajador | `ANALYSIS_EXECUTION=in-process` por defecto; `WORKER_CONCURRENCY=2` (máximo 8); `INGESTION_SCHEDULE=0 */6 * * *`; 3 intentos por análisis; sondeo cada 2 s | `apps/api/src/config.ts`, `apps/api/src/worker/tasks.ts`, `.env.example` | Al desplegar (F3-T07) |
| 2026-12-28 | Recuperación de análisis atascados | Tarea `recuperar-analisis` cada 5 min y al arrancar; «atascado» tras 45 min en proceso (por encima de los 10 min de QS-08, porque el cliente LLM espera hasta 10 min por intento con 2 reintentos) | `apps/api/src/analysis/analysis-service.ts` (`DEFAULT_STUCK_AFTER_MS`), `apps/api/src/worker/tasks.ts` | Al medir la duración real del análisis (F5-T09) |
| 2026-12-18 | Anclaje de `classMatch` en experiencia | Si la cita no dice «todas las clases» (all) o «alguna de» (any), el requisito queda «solo cita verificada» y no cuenta para la compatibilidad; con una sola clase no se exige | `packages/domain/src/grounding.ts` (rama fix/auditoria-dominio, SEC-101) | Con el mini conjunto dorado (F5-T01) |
| 2026-12-18 | Tope de combinaciones de contratos | 2.000 combinaciones; con «any» se toman los N de mayor valor; con «all» y más combinaciones, voraz, y si el voraz no alcanza el veredicto es «no determinable» (nunca «no cumple») | `packages/domain/src/compatibility.ts` (`MAX_CONTRACT_COMBINATIONS`, SEC-102) | Si aparecen perfiles con muchos contratos |
| 2026-12-18 | Tamaño máximo del PDF en la web | `PLIEGO_MAX_BYTES` = 30 MB, igual que PDF_MAX_BYTES de la API (que lo vuelve a validar) | `apps/web/src/features/process/upload-guard.ts` (F6-T04) | Si cambia el límite de la API |
| 2026-12-18 | Consulta del estado del análisis | Cada 3 s, máximo 200 consultas (unos 10 min) | `apps/web/src/features/process/analysis-panel.tsx` (F6-T04) | Al medir la duración real con la API ([ADR-0028](adr/0028-presupuesto-api-claude-tope-prepago.md)) |
| 2026-12-19 | Persona principal para el diseño de la interfaz | La analista de licitaciones (persona A), porque ejecuta CU-02 a CU-07; la gerente consume el resultado | [personas.md §1](../requisitos/personas.md#1-resumen-de-las-personas) | Tras las entrevistas (D-032) |
| 2026-12-19 | Metas de los criterios de éxito de las personas | Las de personas.md §2.8, §3.8 y §4.8, sin línea base | [personas.md](../requisitos/personas.md) | Tras las entrevistas (D-032) y el piloto |
| 2026-12-19 | Nivel de detalle de los BPMN (F1-T06) | Se omiten la audiencia de riesgos, la manifestación de interés y el sorteo de menor cuantía; las adendas van como un ciclo antes de recibir ofertas y la subsanación es una sola tarea | `docs/requisitos/bpmn/` | Tras las entrevistas de validación (D-032) |
| 2026-12-15 | Filtro del sector TI | Segmento UNSPSC 43 completo y familias 8111 y 8116 del 81 (no el 81 completo), más revisión del objeto por palabras clave | `packages/domain/src/unspsc.ts` (`IT_FAMILIES_81`), aplicado en F4-T04; evidencia en `evals/mini/seleccion.md` (en la primera ingesta real, 65 de 300 procesos del segmento 81 quedaron fuera) | Con el mini conjunto dorado o si aparecen procesos de TI descartados |
| 2026-12-15 | Conjunto dorado: ubicación y formato | Carpeta privada `../licita-evals/` (o `LICITA_EVALS_DIR`); anotaciones JSON `formatVersion: 1`; pre-anotación de Claude permitida con verificación humana y marcada como `preanotada-verificada` | `evals/README.md`, `evals/guia-anotacion.md` | Al hacer F5-T02 (esquema de extracción) |
| 2026-12-14 | Base de datos local de la demo | Contenedor `pgvector/pgvector:pg18` en `127.0.0.1:55432` (el 5432 lo usa otro PostgreSQL de la máquina), usuario y contraseña `licita` solo para desarrollo; cliente `postgres` (postgres.js) con Drizzle | `docker-compose.yml`, `apps/api/src/config.ts` | Al desplegar (credenciales del PaaS, ADR-0009) |
| 2026-12-14 | Almacén de los PDF en la demo | Disco local (volumen de Docker) detrás del puerto `PdfStore` (antes llamado `FileStorage` en los diagramas); S3-compatible al desplegar (ADR-0009, proveedor en D-035) | C4 contenedores, F4-T05 | Al desplegar en la nube |
| 2026-12-14 | Herramientas del MVP (se confirman en F3-T01) | Monorepo con **npm workspaces** (pnpm descartado: Node 26 ya no trae corepack), Node 26 ejecutando TypeScript sin compilar (`erasableSyntaxOnly`), TypeScript 6, ESLint 10 + typescript-eslint, Prettier, Vitest, Drizzle ORM, Tailwind + shadcn/ui, unpdf para leer PDF | F3-T01, F5-T03, F6-T01 | Si alguna bloquea el avance del MVP |
| 2026-12-14 | Ubicación del conjunto dorado real (privado) | Carpeta local fuera del repo + copia en el almacenamiento S3-compatible | [ADR-0021](adr/0021-repo-publico-evals-privadas.md) | F5-T01 |
| 2026-12-14 | Valores por defecto del SRS del MVP | Ventana de ingesta 60 días; 20 resultados por página, orden por cierre; PDF ≤ 30 MB y ≤ 300 páginas; umbral de PDF sin texto; fragmento de cita ≥ 20 caracteres; 1 reintento por salida inválida; 5 reintentos a SODA; intentos fallidos cuentan para el límite; metas de desempeño (búsqueda 1 s, ficha 2 s, análisis 5 min, ingesta 10 min); meta de exactitud ≥ 80 %; cobertura ≥ 80 % en compatibilidad; navegadores; dependency-cruiser; empresa de ejemplo sintética persona jurídica; palabras clave de TI | [SRS.md](../requisitos/SRS.md) (marcas 🟡) | F5-T09 y primera corrida del mini conjunto dorado (F5-T08) |
| 2026-12-20 | Versión del contrato de la API | `info.version: 0.0.0`, la de `apps/api/package.json`, sin política de versionado | `docs/api/openapi.yaml` | Con F3-T06 o el primer despliegue |
| 2026-12-28 | Criterio del estado de las historias | «Hecha» = en el código integrado y con prueba automatizada; corte en `bb13d9c` | `docs/requisitos/historias.md` §1.4 | Al actualizar el documento (F1-T09, F6-T06) |
| 2026-12-28 | Regla de alcance de las historias | `@mvp` si un RF/RNF del SRS corto la exige o la construye una tarea del bloque MVP; `@post-mvp` en otro caso, aunque esté construida | `docs/requisitos/historias.md` §1.3 | Al resolver D-034 o en F1-T09 |
| 2026-12-28 | Prioridad de las historias candidatas | Could y Won't solo como propuesta, sin efecto de alcance | `docs/requisitos/historias.md` §1.3 | F1-T09 |
| 2026-12-28 | El operador como actor de historias | HU-008, HU-009, HU-010, HU-070 y HU-074 se escriben para el operador | `docs/requisitos/historias.md` §1.2, §14.2 | F1-T09 |
| 2026-12-28 | Exposición de la API al desplegar | Solo la web es pública; la API queda en la red privada del PaaS y la web la llama por esa red (arc42 §7.2) | `docs/arquitectura/arc42.md` §7.2 | Al crear el staging (F3-T07) |
| 2026-12-28 | Palabras clave del sector TI (HU-012) | Lista corta de raíces sin tildes (`IT_KEYWORD_STEMS`); un proceso sin ninguna en el nombre ni en la descripción se marca `possiblyOutOfSector`, no se descarta; las cortas o ambiguas («ti», «tic», «red», «erp») se exigen como palabra completa | `packages/domain/src/sector-keywords.ts` | Con datos reales de la ingesta (RF-006) o el mini conjunto dorado (F5-T01) |
| 2026-12-28 | `analyses.company_id` sin llave foránea | Columna `company_id` sin llave foránea ni `not null`; en el MVP es la empresa de ejemplo (SEC-120) | `apps/api/src/infra/db/schema.ts` | F3-T06 (inicio de sesión y empresas, ADR-0031) |
| 2026-12-28 | Imagen base de la demo con Docker | `node:26-trixie-slim` por etiqueta, igual que `.nvmrc`, sin digest fijado (SEC-125) | `Dockerfile` (`NODE_IMAGE`) | Con el pipeline de imágenes (F8-T03): fijar `@sha256:…` y actualizarlo con Dependabot |
| 2026-12-28 | Límites de memoria de la demo con Docker | `LICITA_API_MEM_LIMIT` 1536m (límite duro de SEC-108), `LICITA_WORKER_MEM_LIMIT` 1g, `LICITA_WEB_MEM_LIMIT` 768m y `migrate` 512m, todos sin swap (`memswap_limit` igual) | `docker-compose.yml`, `.env.example` | Al medir el consumo real (F5-T09) o al desplegar (F3-T07) |
| 2026-12-28 | Ejecución del análisis en la demo con Docker | `ANALYSIS_EXECUTION=queue` por defecto (`DEMO_ANALYSIS_EXECUTION`), el mismo valor para `api` y `worker`; fuera de Docker sigue `in-process` | `docker-compose.yml`, `.env.example` | Al desplegar (F3-T07) |
| 2026-12-28 | Red de la API en contenedores | Opt-in `API_ALLOW_NON_LOOPBACK=true` para escuchar en `0.0.0.0` sin puerto publicado y `API_ALLOWED_HOSTS=api` para la cabecera `Host` (nombres y forma reversibles) | `apps/api/src/config.ts`, `docker-compose.yml`, `.env.example` | Con el inicio de sesión (F3-T06) o al desplegar (F3-T07) |
| 2026-12-28 | Trabajador de la demo sin healthcheck | `healthcheck: { disable: true }`: no tiene puerto HTTP; si el proceso cae, Docker lo reinicia (SEC-128) | `docker-compose.yml` (servicio `worker`) | Al desplegar (F3-T07) o si el trabajador se cuelga sin caer |
| 2026-12-28 | Caché de Next en la demo con Docker | `.next/cache` en `tmpfs` (memoria) porque el sistema de archivos del contenedor es de solo lectura | `docker-compose.yml` (servicio `web`) | Si la web consume demasiada memoria o al desplegar (F3-T07) |
| 2026-12-28 | Proveedor de IA de la demo con Docker | Variables propias `DEMO_LLM_PROVIDER` (`fake` por defecto), `DEMO_LLM_MODEL_ANALYSIS` y `DEMO_ANTHROPIC_API_KEY`, para que un `.env` de desarrollo no active el gasto (SEC-124) | `docker-compose.yml`, `.env.example` | Al desplegar (F3-T07) |

## Resueltas

### D-001 — Stack backend

- **Estado:** ✅ Resuelta → [ADR-0002](adr/0002-backend-node-typescript-fastify.md)
- **Fecha:** 2026-12-14
- **Categoría:** stack
- **Bloquea:** F2-T11, F3-T01, F5-T04 (y por dependencia casi todas las fases 3-8)

**Contexto**
El backend expone la API, ejecuta la ingesta de SECOP, orquesta el motor de IA (parsing de PDF, embeddings, llamadas al LLM, scoring) y la facturación. Santiago quiere **fortalecer Node/TypeScript**. El ecosistema de IA está muy maduro en Python (parsing de PDF, OCR, evals), pero los SDK de los proveedores LLM son de primera clase en TypeScript también. Es una decisión costosa de revertir.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Node.js + TypeScript** (Fastify o NestJS) para todo | Cumple el objetivo de aprendizaje; un solo lenguaje con el frontend; tipos compartidos; buenos SDK de LLM y zod para salidas estructuradas | Parsing de PDF/OCR menos maduro que en Python (pdf.js, unpdf; OCR suele requerir servicio externo); menos librerías de evals | Bajo costo; difícil revertir una vez construido |
| B | **Python + FastAPI** para todo | Mejor ecosistema de IA/PDF/OCR/evals; muy usado en roles de AI Engineer | No cumple el objetivo de Node/TS; dos lenguajes si el frontend es TS | Igual |
| C | **Híbrido:** API y dominio en Node/TS + worker de documentos/IA en Python | Lo mejor de cada ecosistema; muestra arquitectura distribuida en el portafolio | Más complejidad operativa (2 runtimes, cola, contratos); más lento para un MVP de una persona | Medio; se puede llegar a C desde A añadiendo un worker después |

Sub-elección dentro de A (se puede decidir junto): **Fastify** (ligero, rápido, buen soporte de JSON Schema/OpenAPI, aprendes más de lo fundamental) vs **NestJS** (estructura opinada, DI, módulos; más ceremonia).

**Recomendación de Claude:** **A con Fastify**, diseñado con puertos y adaptadores para que el procesamiento de PDF pueda moverse a un worker Python (opción C) solo si las evals muestran que el parsing en Node no alcanza. Cumple tu objetivo de aprendizaje sin cerrar la puerta.

**Decisión de Santiago:** A con Fastify (Node.js + TypeScript), con puertos y adaptadores para poder mover el procesamiento de PDF a un worker Python si las evals lo exigen. (2026-12-14)

---

### D-002 — Stack frontend

- **Estado:** ✅ Resuelta → [ADR-0003](adr/0003-frontend-nextjs.md)
- **Fecha:** 2026-12-14
- **Categoría:** stack
- **Bloquea:** F2-T11, F3-T01, F6-T01 (y toda la fase 6)

**Contexto**
La UI necesita: onboarding de perfil de empresa, búsqueda con filtros, detalle con requisitos y **citas navegables al PDF**, páginas públicas (landing, precios) indexables para captar clientes, y WCAG 2.2 AA.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Next.js** (React + TS) | SSR/SSG para landing y SEO; el framework React más demandado en empleos; gran ecosistema (visores PDF, componentes accesibles) | Complejidad del App Router y server components; tentación de mezclar backend en el frontend | Bajo costo; revertir implica reescribir la UI |
| B | **React + Vite (SPA)** + landing estática aparte | Simple, rápido de aprender, separación clara con la API | SEO de la app limitado; dos proyectos para landing y app | Igual |
| C | **SvelteKit** | Muy productivo y ligero | Menos demanda laboral; ecosistema más pequeño | Igual |

**Recomendación de Claude:** **A — Next.js**, usado solo como frontend (la lógica de negocio vive en el backend de D-001). Es lo más valioso para el portafolio y resuelve landing + app en un proyecto.

**Decisión de Santiago:** A — Next.js (React + TS), usado solo como frontend. (2026-12-14)

---

### D-003 — Base de datos y vector store

- **Estado:** ✅ Resuelta → [ADR-0004](adr/0004-postgresql-pgvector.md)
- **Fecha:** 2026-12-14
- **Categoría:** datos
- **Bloquea:** F2-T11, F3-T04, F5-T04 (y la persistencia de las fases 4-7)

**Contexto**
Datos relacionales (empresas, usuarios, procesos, requisitos, suscripciones) + embeddings de fragmentos de pliegos para RAG + búsqueda de texto en español. Volumen inicial moderado (decenas de miles de procesos, miles de pliegos). Se requiere aislamiento por tenant.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **PostgreSQL + pgvector** | Una sola base; transacciones entre datos y vectores; búsqueda de texto completo en español incluida; Row Level Security para multi-tenant; disponible en casi todos los proveedores | Rendimiento vectorial menor que motores dedicados a gran escala (irrelevante en el MVP) | Barato; migrar los vectores a otro motor después es factible |
| B | **PostgreSQL + Qdrant** | Motor vectorial dedicado, filtros potentes, búsqueda híbrida | Dos sistemas que sincronizar y operar; más costo | Medio |
| C | **Supabase** (Postgres gestionado + pgvector + auth + storage) | Muy rápido para arrancar; incluye auth y almacenamiento de archivos | Acoplamiento a la plataforma; se cruza con D-008 | Medio; sigue siendo Postgres, se puede migrar |

**Recomendación de Claude:** **A — PostgreSQL + pgvector**. Simplicidad operativa, RLS para multi-tenant y es la habilidad más transferible. Dónde se aloja se decide en D-008 (Supabase o Neon son compatibles con esta opción).

**Decisión de Santiago:** A — PostgreSQL + pgvector. (2026-12-14)

---

### D-004 — Proveedor de LLM

- **Estado:** ✅ Resuelta → [ADR-0005](adr/0005-llm-multiproveedor-claude-principal.md)
- **Fecha:** 2026-12-14
- **Categoría:** IA
- **Bloquea:** F5-T04 (y por dependencia F5-T05 a F5-T10)

**Contexto**
Tareas: extracción estructurada de requisitos de pliegos largos (decenas a cientos de páginas, español jurídico), razonamiento para el score con citas, embeddings. Importan: calidad en español, contexto largo, salidas estructuradas, caché de prompts para bajar costo, costo por pliego, y **Ley 1581**: enviar datos a un proveedor fuera de Colombia es una transferencia internacional (los pliegos son públicos, pero el perfil de la empresa puede contener datos personales).

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Anthropic Claude** (API directa) | Fuerte en documentos largos y extracción con citas; caché de prompts; varios niveles de modelo para equilibrar costo/calidad | Embeddings requieren otro proveedor | Pago por uso; reversible si hay abstracción |
| B | **OpenAI** | Ecosistema amplio, embeddings propios, salidas estructuradas | Dependencia de un solo proveedor | Igual |
| C | **Google Gemini** | Contexto muy largo, buen precio, embeddings propios | Variaciones de API entre versiones | Igual |
| D | **Multi-proveedor con capa de abstracción** (un proveedor principal + otro de respaldo/embeddings) | Permite comparar con evals, evita lock-in, mejor historia para el portafolio | Algo más de código y pruebas | Muy reversible |

**Recomendación de Claude:** **D con Claude como principal** para extracción y scoring, y el proveedor de embeddings elegido por evals (🟡 provisional). La interfaz `LlmClient` permite medir con el conjunto dorado y cambiar de modelo sin reescribir. Hay un posible conflicto de interés porque yo soy Claude: por eso la recomendación descansa en que las evals decidan con datos.

**Decisión de Santiago:** D — Multi-proveedor con capa de abstracción (LlmClient), Claude como principal; el proveedor de embeddings lo deciden las evals. (2026-12-14)

---

### D-005 — Alcance del MVP

- **Estado:** ✅ Resuelta → [ADR-0006](adr/0006-alcance-mvp-sector-tecnologia.md)
- **Fecha:** 2026-12-14
- **Categoría:** negocio
- **Bloquea:** F1-T09 (priorización del SRS y, en la práctica, el orden de las fases 4-7)

**Contexto**
Hay que equilibrar tiempo de una persona, valor para el portafolio (la parte de IA es la que diferencia) y capacidad de cobrar pronto.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Búsqueda + alertas** (sin IA sobre pliegos) | Rápido de lanzar; valida demanda | Poco diferenciado; poco valor de portafolio de IA | Bajo |
| B | **Búsqueda + análisis de pliego + score con citas**, enfocado en **un sector piloto** (p. ej. tecnología/software o construcción) y modalidades seleccionadas | Muestra la propuesta de valor completa; evals más fáciles en un dominio acotado | Más tiempo antes de lanzar; el sector piloto debe elegirse | Medio |
| C | **Completo:** todo lo anterior + alertas + suscripciones, todos los sectores | Producto listo para cobrar | Alto riesgo de no terminar; evals difíciles | Alto |

**Recomendación de Claude:** **B**, con alertas simples por correo y pagos dejados para la fase 7. Si eliges B, indica también el **sector piloto**.

**Decisión de Santiago:** B — Búsqueda + análisis de pliego + score con citas, sector piloto tecnología/software; alertas simples por correo; pagos en fase 7. (2026-12-14)

---

### D-006 — Modelo de precios

- **Estado:** ✅ Resuelta → [ADR-0007](adr/0007-precios-freemium-cop.md)
- **Fecha:** 2026-12-14
- **Categoría:** negocio
- **Bloquea:** F7-T01 (y por dependencia F7-T02, F7-T04)

**Contexto**
El costo variable principal es el análisis de pliegos con LLM (tokens). Las pymes colombianas son sensibles al precio y valoran precios en COP. F1-T02 (competencia) aportará referencias reales antes de cerrar cifras; aquí se decide el **modelo**, no el precio exacto.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Freemium + niveles mensuales en COP** (gratis: búsqueda y pocos análisis; planes con cupos de análisis y alertas) | Baja fricción de adopción; ingreso recurrente predecible | Requiere controlar el costo del plan gratuito | Medio: cambiar precios a clientes existentes es delicado |
| B | **Pago por pliego analizado** (créditos) | Ingreso alineado con el costo; fácil de entender | Ingreso irregular; frena el uso | Medio |
| C | **Suscripción + créditos adicionales** (híbrido) | Recurrencia + cobertura del uso intensivo | Más complejo de explicar y facturar | Medio |

**Recomendación de Claude:** **A**, con un cupo mensual de análisis por plan y posibilidad de evolucionar a C. Cifras concretas después de F1-T02 y de medir el costo por pliego (F5-T09).

**Decisión de Santiago:** A — Freemium + niveles mensuales en COP con cupo de análisis por plan; cifras después de F1-T02 y F5-T09. (2026-12-14)

---

### D-007 — Pasarela de pagos colombiana

- **Estado:** ✅ Resuelta → [ADR-0008](adr/0008-pasarela-pagos-wompi.md)
- **Fecha:** 2026-12-14
- **Categoría:** pagos
- **Bloquea:** F7-T02

**Contexto**
Se necesita cobrar suscripciones en COP con medios locales (tarjeta, PSE, Nequi/Bancolombia), con webhooks firmados. **Requisito clave: cobro recurrente** (tarjeta tokenizada o suscripciones nativas). Las comisiones y condiciones cambian: se verifican en la documentación oficial antes de integrar.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Wompi** (Grupo Bancolombia) | Muy usado en Colombia; PSE, Nequi, Bancolombia; API moderna y bien documentada; tokenización de tarjetas para cobros recurrentes | La lógica de suscripción (reintentos, ciclos) se implementa del lado propio | Comisión por transacción; reversible con capa de abstracción |
| B | **ePayco** | Módulo de suscripciones nativo; medios locales | API menos moderna | Igual |
| C | **Mercado Pago** | Suscripciones (preapproval) nativas; marca conocida | Medios locales más limitados que A | Igual |
| D | **PayU Latam** | Trayectoria y cobertura regional | Integración más pesada; verificar estado del cobro recurrente | Igual |

**Recomendación de Claude:** **A — Wompi**, implementando la suscripción con tarjeta tokenizada detrás de una interfaz `PaymentGateway`, **condicionado a verificar** en su documentación vigente el cobro recurrente y los requisitos de afiliación (persona natural o jurídica). Si eso falla, B.

**Decisión de Santiago:** A — Wompi con tarjeta tokenizada detrás de PaymentGateway, condicionado a verificar cobro recurrente y afiliación; si falla, ePayco. (2026-12-14)

---

### D-008 — Nube / hosting

- **Estado:** ✅ Resuelta → [ADR-0009](adr/0009-hosting-paas.md)
- **Fecha:** 2026-12-14
- **Categoría:** infraestructura
- **Bloquea:** F2-T11, F3-T07 (y por dependencia la fase 8)

**Contexto**
Presupuesto inicial bajo, una persona operando, cargas: API, workers de ingesta/IA con colas, Postgres con pgvector, almacenamiento de PDFs. Valor de portafolio: mostrar infraestructura como código y CI/CD. Ley 1581: considerar la ubicación de los datos.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **AWS** (ECS/Fargate o App Runner, RDS, S3) | Estándar de la industria; muy valorado en el CV; escala | Curva y costo base más altos; fácil gastar de más | $$; migrar después es costoso |
| B | **GCP** (Cloud Run, Cloud SQL, GCS) | Cloud Run es simple y escala a cero; buenos créditos iniciales | Menos demanda laboral local que AWS | $$ |
| C | **PaaS:** Railway o Render + Postgres gestionado (Neon/Supabase) + almacenamiento S3-compatible | Muy rápido, barato al inicio, poca operación | Menos control; puede encarecerse al escalar; menos valor de CV | $; migrar a A/B con contenedores es razonable |
| D | **Vercel (frontend) + Fly.io (backend/workers)** | Excelente DX para Next.js; contenedores cerca de los usuarios | Dos proveedores; Fly requiere más operación | $ |

**Recomendación de Claude:** **C para el MVP**, con todo en contenedores y la infraestructura descrita como código, para poder migrar a AWS (A) cuando haya clientes o si quieres esa experiencia en el portafolio.

**Decisión de Santiago:** C — PaaS (Railway/Render) + Postgres gestionado + almacenamiento S3-compatible, en contenedores e IaC para migrar a AWS después. (2026-12-14)

---

### D-009 — Observabilidad de LLM

- **Estado:** ✅ Resuelta → [ADR-0010](adr/0010-observabilidad-llm-langfuse.md)
- **Fecha:** 2026-12-14
- **Categoría:** IA
- **Bloquea:** F8-T02

**Contexto**
Se necesita trazar cada llamada al LLM (prompt, versión, modelo, tokens, costo, latencia), enlazarla con el pliego y el tenant, y registrar resultados de evals. No debe enviarse información sensible a terceros sin control (Ley 1581).

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Langfuse** (open source, cloud o autoalojado) | Trazas, costos, gestión de prompts y evals; autoalojable (control de datos); integraciones con OpenTelemetry | Autoalojarlo es otro servicio que operar | Plan gratuito cloud / costo de infraestructura si se autoaloja; reversible |
| B | **LangSmith** | Muy completo para evals | Muy ligado al ecosistema LangChain; propietario | De pago al crecer |
| C | **Helicone** | Integración tipo proxy, muy sencilla | El proxy queda en el camino crítico | Plan gratuito limitado |
| D | **OpenTelemetry propio** (convenciones GenAI) hacia un backend genérico | Sin dependencia; estándar abierto | Hay que construir los paneles de costos y evals | Tiempo de desarrollo |

**Recomendación de Claude:** **A — Langfuse**, instrumentado a través de una interfaz propia para poder emitir también OpenTelemetry.

**Decisión de Santiago:** A — Langfuse, instrumentado detrás de una interfaz propia que también emita OpenTelemetry. (2026-12-14)

---

### D-010 — Facturación electrónica DIAN

- **Estado:** ✅ Resuelta → [ADR-0011](adr/0011-facturacion-electronica-dian.md)
- **Fecha:** 2026-12-14
- **Categoría:** legal
- **Bloquea:** F7-T03

**Contexto**
Si Licita cobra en Colombia, debe expedir factura electrónica válida ante la DIAN por cada venta. La obligación concreta depende de cómo facture Santiago (persona natural o jurídica, régimen tributario), así que **requiere validación con un contador**. Esta decisión no la pediste explícitamente; la registro porque bloquea poder facturar.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Facturador gratuito de la DIAN** (manual) | Sin costo | Manual; no escala con suscripciones | Gratis; fácil de cambiar |
| B | **Proveedor tecnológico autorizado con API** (p. ej. Alegra, Siigo u otro), integrado con los webhooks de pago | Automático; validado ante la DIAN | Costo mensual o por documento | $; reversible |
| C | **Facturación desde la pasarela o plataforma de cobro**, si D-007 la ofrece | Un solo proveedor | Depende de la pasarela elegida; verificar si existe | Depende |

**Recomendación de Claude:** **A** mientras haya pocos clientes y **B** al automatizar las suscripciones; validar antes con un contador la figura con la que vas a facturar.

**Decisión de Santiago:** A → B — Facturador gratuito DIAN al inicio; proveedor autorizado con API al automatizar. Validar antes con contador. (2026-12-14)

---

### D-011 — Modalidades que cubre el MVP

- **Estado:** ✅ Resuelta → [ADR-0012](adr/0012-modalidades-mvp.md)
- **Fecha:** 2026-12-14
- **Categoría:** negocio
- **Bloquea:** F1-T09, F5-T01, F4-T07

**Contexto**
El ADR-0006 fijó el alcance B en el sector tecnología/software, pero no dice qué modalidades de selección cubren el análisis de pliego y el score. Cada modalidad tiene documentos y reglas distintos (ver [dominio.md §2](../negocio/dominio.md#2-modalidades-de-selección)). La mínima cuantía usa invitaciones cortas, el concurso de méritos evalúa calidad y no precio, y la subasta inversa decide casi solo por precio. Esta decisión define el conjunto dorado de evals (F5-T01) y los filtros (F4-T07).

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | Solo **licitación pública** y **selección abreviada de menor cuantía** | Pliegos completos y estructura homogénea; conjunto dorado más fácil y evals más estables | Deja fuera la mínima cuantía, donde compiten muchas pymes pequeñas | Bajo; añadir modalidades después = ampliar evals |
| B | A + **concurso de méritos** + **mínima cuantía** | Cubre la mayoría de procesos a los que se presenta una pyme de TI; más volumen para alertas | Documentos más variados; conjunto dorado más grande (estratificado por modalidad) | Medio |
| C | Todas las competitivas; **subasta inversa** solo con habilitantes | Máxima cobertura | La más costosa de evaluar; la subasta aporta poco al score | Alto |

**Recomendación de Claude:** **B**, porque la mínima cuantía y la menor cuantía son donde más compite una pyme de TI. El conjunto dorado se estratifica por modalidad y se reportan métricas por modalidad. Si el tiempo aprieta, se empieza con A y se añade B en una segunda iteración de evals.

**Decisión de Santiago:** B — Licitación pública, selección abreviada de menor cuantía, concurso de méritos y mínima cuantía. (2026-12-14)

---

### D-012 — Alcance del score: habilitación o también puntaje

- **Estado:** ✅ Resuelta → [ADR-0013](adr/0013-alcance-score-habilitantes-factores-legales.md)
- **Fecha:** 2026-12-14
- **Categoría:** negocio
- **Bloquea:** F1-T09, F5-T07

**Contexto**
Los habilitantes deciden si la oferta se evalúa; los factores de ponderación dan el puntaje ([dominio.md §4](../negocio/dominio.md#4-requisitos-habilitantes-frente-a-factores-de-ponderación)). Algunos factores siguen reglas legales deterministas: industria nacional (Ley 816), mipyme y emprendimientos de mujeres (Ley 2069 / Decreto 1860), discapacidad (Decreto 287/2026) y la resta por multas (Ley 2195, art. 58). Otros, como calidad y precio, dependen de la oferta concreta. Esta decisión define qué promete el producto y qué se mide en las evals.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Solo habilitantes** | Simple, verificable y fácil de citar | Responde «¿puedo presentarme?» pero no «¿tengo opción de ganar?» | Bajo |
| B | Habilitantes + **factores con reglas legales** (industria nacional, mipyme, mujeres, discapacidad, multas) | Más valor y aún determinista y citable; diferencia frente a alertas simples | Requiere que el perfil capture esos atributos (que también son datos de la empresa) | Medio |
| C | B + **estimación de calidad y precio** | Visión completa | Depende de la oferta que aún no existe; difícil de evaluar y fácil de prometer de más | Alto |

**Recomendación de Claude:** **B**. Los factores legales se calculan con reglas deterministas y se citan con el pliego y la norma, así que suben el valor sin sacrificar la explicabilidad. Calidad y precio quedan fuera del MVP.

**Decisión de Santiago:** B — Habilitantes + factores con reglas legales (industria nacional, mipyme, mujeres, discapacidad, multas). (2026-12-14)

---

### D-013 — Proponentes plurales (consorcio / unión temporal)

- **Estado:** ✅ Resuelta → [ADR-0014](adr/0014-proponentes-plurales-fuera-del-mvp.md)
- **Fecha:** 2026-12-14
- **Categoría:** negocio
- **Bloquea:** F1-T09, F5-T07

**Contexto**
Muchas pymes se presentan en consorcio o unión temporal para sumar experiencia e indicadores. Las reglas para sumarlos las fija cada pliego (ponderadas por porcentaje de participación, suma simple…), y algunas fórmulas generales están «⚠ por verificar» ([dominio.md §5](../negocio/dominio.md#5-rup-unspsc-y-proponentes-plurales)). Admitirlos cambia el modelo de datos del perfil y la lógica del score.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Fuera del MVP**: solo proponente individual | Simple; el score se valida más rápido | No cubre un caso frecuente; el usuario debe calcular el consorcio a mano | Bajo si el modelo de datos ya prevé integrantes |
| B | **Simulación básica**: integrantes con porcentaje, metodología tomada del pliego | Responde «¿con quién me asocio?», que es una propuesta de valor fuerte | La extracción debe captar la regla del pliego; más casos de prueba | Medio |
| C | **Completo**: reglas de experiencia e indicadores por pliego, varias configuraciones | Máximo valor | Alto riesgo de errores; evals complejas | Alto |

**Recomendación de Claude:** **A en el MVP, con el modelo de datos preparado para B** (un proponente tiene uno o varios integrantes con participación). Así se valida primero el score individual y B llega como mejora visible poco después.

**Decisión de Santiago:** A — Fuera del MVP (solo proponente individual), con el modelo de datos preparado para integrantes con participación. (2026-12-14)

---

### D-014 — Cómo se obtiene el perfil RUP de la empresa

- **Estado:** ✅ Resuelta → [ADR-0015](adr/0015-perfil-rup-manual-luego-pdf.md)
- **Fecha:** 2026-12-14
- **Categoría:** datos
- **Bloquea:** F1-T09, F6-T02

**Contexto**
El score necesita el perfil de la empresa: indicadores financieros y organizacionales, clasificación UNSPSC y experiencia en SMMLV. Esa información está en el certificado RUP que expide la Cámara de Comercio. El certificado también contiene datos personales (representante legal, socios), regulados por la **Ley 1581**. Una integración con RUES o con un proveedor de datos podría tener costo y condiciones de uso.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Captura manual** por el usuario en el onboarding | Sin costo; el usuario controla qué entrega; mínimos datos personales | Fricción en el onboarding; errores de digitación | Bajo |
| B | **Carga del certificado RUP en PDF** con extracción por IA y confirmación del usuario | Onboarding rápido; buena demostración de IA para el portafolio | Trata datos personales del certificado (requiere aviso, autorización y minimización); el PDF se envía al LLM (transferencia internacional) | Medio |
| C | **Integración con RUES** u otro proveedor de datos | Datos oficiales y actualizables | Posible costo y condiciones contractuales; disponibilidad de API por verificar | Alto / desconocido |

**Recomendación de Claude:** **A en el MVP y B como evolución**, una vez que F1-T10 defina aviso, autorización y minimización (por ejemplo, descartar los datos de socios y quedarse solo con indicadores, UNSPSC y experiencia). C se reevalúa cuando haya clientes que paguen.

**Decisión de Santiago:** A → B — Captura manual en el MVP; carga del PDF del RUP con IA después de que F1-T10 defina autorización y minimización. (2026-12-14)

---

### D-015 — Cobertura de la ingesta: régimen especial y SECOP I

- **Estado:** ✅ Resuelta → [ADR-0016](adr/0016-ingesta-secop2-regimen-especial-marcado.md)
- **Fecha:** 2026-12-14
- **Categoría:** datos
- **Bloquea:** F4-T04

**Contexto**
Las entidades de **régimen especial** (empresas de servicios públicos, universidades públicas, ESE…) contratan con sus propios manuales y no con el Estatuto General (Ley 80). Muchas publican en SECOP II y compran bastante tecnología. **SECOP I** es la plataforma anterior: todavía tiene registros, pero su uso va en retirada. La investigación de fuentes (F4-T01) aporta datos de volumen para esta decisión y no queda bloqueada.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Solo SECOP II, régimen general** | Reglas homogéneas (Decreto 1082) y un score más confiable | Pierde oportunidades reales de TI de entidades de régimen especial | Bajo |
| B | **SECOP II completo**, con el régimen especial **marcado** y un aviso en el score | Más oportunidades; el usuario sabe que las reglas pueden ser distintas | El score debe tratar con más cuidado reglas atípicas | Medio |
| C | B + **SECOP I** | Máxima cobertura histórica | Otro esquema de datos; poco valor para oportunidades vigentes | Alto |

**Recomendación de Claude:** **B**. La ingesta y las alertas ganan volumen a bajo costo, y el score indica cuándo un proceso no sigue el Estatuto General. SECOP I solo valdría para análisis histórico, que no forma parte del MVP.

**Decisión de Santiago:** B — SECOP II completo, con el régimen especial marcado y aviso en el score. (2026-12-14)

---

### D-017 — Región de alojamiento de los datos

- **Estado:** ✅ Resuelta → [ADR-0017](adr/0017-region-datos-eeuu.md)
- **Fecha:** 2026-12-14
- **Categoría:** infraestructura
- **Bloquea:** F3-T07

**Contexto**
El [ADR-0009](adr/0009-hosting-paas.md) dejó como 🟡 la elección entre Railway/Render y Neon/Supabase, pero la **región** donde quedan la base de datos, el almacenamiento y la app tiene impacto legal. Alojar datos personales fuera de Colombia implica una transmisión internacional (Decreto 1377, arts. 24-25), y la SIC mantiene una lista de países con nivel adecuado de protección (⚠ vigencia por verificar). Ver DD-L2 en [tratamiento-datos.md](../legal/tratamiento-datos.md#10-decisiones-detectadas).

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **EE. UU.** | Mayor oferta y menor precio en los PaaS; país incluido en la lista de la SIC; los proveedores del LLM también están allí | Latencia algo mayor desde Colombia | Bajo; migrar de región = migrar la base |
| B | **Unión Europea** | Estándar alto de protección (RGPD); país en la lista de la SIC | Más latencia; no aporta ventaja legal adicional en Colombia | Bajo |
| C | **Sudamérica** (p. ej. São Paulo), si el proveedor la ofrece | Menor latencia | Menor oferta en los PaaS; ⚠ verificar si el país está en la lista de la SIC | Medio |

**Recomendación de Claude:** **A — EE. UU.**, porque concentra la oferta de los PaaS, coincide con la jurisdicción del proveedor del LLM y está en la lista de la SIC (⚠ por verificar vigencia). Con contratos de transmisión con cada encargado (LEG-16).

**Decisión de Santiago:** A — EE. UU. (2026-12-14)

---

### D-018 — Langfuse en la nube o autoalojado

- **Estado:** ✅ Resuelta → [ADR-0018](adr/0018-langfuse-nube-redaccion-estricta.md)
- **Fecha:** 2026-12-14
- **Categoría:** infraestructura
- **Bloquea:** F8-T02

**Contexto**
El [ADR-0010](adr/0010-observabilidad-llm-langfuse.md) dejó como 🟡 si Langfuse se usa en la nube o autoalojado. El análisis legal ([tratamiento-datos.md](../legal/tratamiento-datos.md#10-decisiones-detectadas), DD-L3) lo reclasifica a 🔴: en la nube es un nuevo encargado con transmisión internacional y acuerdo de tratamiento (DPA), y puede tener costo. Autoalojarlo es otro servicio que operar.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Langfuse en la nube** con redacción estricta (solo IDs; ningún dato personal en las trazas) | Sin operación; plan gratuito para empezar (⚠ verificar límites vigentes) | Nuevo encargado y DPA; dependencia de su plan gratuito | Bajo; se puede autoalojar después |
| B | **Autoalojado** en el mismo PaaS | Los datos no salen de la infraestructura propia | Más servicios que operar y pagar (Langfuse requiere varias piezas) | Costo de infraestructura |
| C | **Solo OpenTelemetry propio** en el MVP, Langfuse después | Sin nuevo encargado | Hay que construir los paneles de costo y evals | Tiempo de desarrollo |

**Recomendación de Claude:** **A**, con redacción obligatoria antes de enviar la traza (los pliegos son públicos y del perfil solo viajan IDs) y DPA firmado. Si la revisión legal lo objeta, se pasa a B sin cambiar el código, gracias a la interfaz propia del ADR-0010.

**Decisión de Santiago:** A — Langfuse en la nube con redacción estricta (solo IDs, sin datos personales en las trazas) y DPA. (2026-12-14)

---

### D-019 — Retención y uso secundario de datos de clientes

- **Estado:** ✅ Resuelta → [ADR-0019](adr/0019-retencion-tras-revision-legal.md)
- **Fecha:** 2026-12-14
- **Categoría:** legal
- **Bloquea:** F7-T05, F8-T03

**Contexto**
La política de tratamiento debe declarar finalidades y plazos de conservación. [tratamiento-datos.md §3](../legal/tratamiento-datos.md#3-inventario-de-datos-personales) propone plazos por tipo de dato. También hay que decidir si los datos de los clientes (perfiles, análisis, correcciones) se usan para mejorar el producto o para evals. Ver DD-L4.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Plazos mínimos de la §3 y ningún uso secundario** | Riesgo legal mínimo; mensaje de confianza para los clientes | No se aprovechan las correcciones de los usuarios para mejorar las evals | Fácil ampliar después con nueva autorización |
| B | Plazos de la §3 + **uso agregado y anonimizado** con autorización específica | Mejora del producto con datos reales | Autorización adicional; hay que garantizar la anonimización | Medio |
| C | **Esperar al abogado** antes de fijar plazos | Plazos validados | Retrasa la política de tratamiento | Bajo |

**Recomendación de Claude:** **A en el MVP**, con el abogado validando los plazos (sin bloquear). Las evals se construyen con pliegos públicos y perfiles sintéticos, así que no necesitan datos de clientes. B se reevalúa con clientes reales.

**Decisión de Santiago:** C — Esperar al abogado antes de fijar plazos de retención y uso secundario. (2026-12-14)

---

### D-020 — Redistribución de documentos y datos de SECOP

- **Estado:** ✅ Resuelta → [ADR-0020](adr/0020-citas-fragmento-enlace-secop.md)
- **Fecha:** 2026-12-14
- **Categoría:** legal
- **Bloquea:** F6-T04

**Contexto**
Los datasets de SECOP II en datos.gov.co están bajo **CC BY-SA 4.0**: se permite el uso comercial con atribución y «compartir igual». Los PDF de los procesos son documentos públicos, pero su redistribución desde Licita (visor de citas de F6-T04) y el alcance de «compartir igual» sobre datos derivados necesitan criterio legal. Ver DD-L5 en [tratamiento-datos.md §6](../legal/tratamiento-datos.md#6-datos-abiertos-de-secop-reutilización-comercial-y-datos-personales).

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Mostrar solo fragmentos citados** con página y **enlazar al PDF original** en SECOP | Mínima redistribución; cita verificable en la fuente oficial | La navegación depende de que SECOP esté disponible y del enlace estable | Bajo |
| B | **Servir el PDF desde Licita** con atribución | Mejor experiencia: el visor salta a la página exacta | Redistribuye documentos que pueden contener datos personales | Medio |
| C | B + **publicar los datos derivados bajo CC BY-SA** | Contribución abierta y valor de portafolio | Obliga a licenciar lo derivado y puede exponer trabajo propio | Alto |

**Recomendación de Claude:** **A en el MVP**, guardando los PDF internamente solo para el análisis. Preguntar al abogado si B es viable (pregunta añadida a la §9) antes de cambiar el visor.

**Decisión de Santiago:** A — Mostrar fragmentos citados con página y enlazar al PDF original en SECOP; pasar a B solo si el abogado lo aprueba. (2026-12-14)

---

### D-021 — Visibilidad del repositorio y datos reales en fixtures y evals

- **Estado:** ✅ Resuelta → [ADR-0021](adr/0021-repo-publico-evals-privadas.md)
- **Fecha:** 2026-12-14
- **Categoría:** legal
- **Bloquea:** F4-T01, F5-T01

**Contexto**
El repositorio es parte del portafolio (conviene que sea público), pero F4-T01 guarda respuestas reales de SECOP como fixtures y F5-T01 anota pliegos reales. Esos datos pueden contener datos personales (el dataset de contratos incluye cédulas, género y cuentas bancarias) y material licenciado. Ver DD-L6.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Repositorio privado** | Sin riesgo de redistribución | Pierde valor de portafolio | Bajo; hacerlo público después exige limpiar el historial |
| B | **Público con fixtures redactados o sintéticos** y conjunto dorado también redactado | Portafolio visible y sin datos personales | Trabajo extra de redacción; el conjunto dorado redactado puede perder realismo | Medio |
| C | **Público, con el conjunto dorado real fuera del repo** (almacenamiento privado) y fixtures redactados | Portafolio visible; evals con pliegos reales | Las evals no son reproducibles por terceros sin acceso | Medio |

**Recomendación de Claude:** **C**. El código y los fixtures redactados van públicos; los pliegos reales anotados quedan en almacenamiento privado, y en el repo solo se publican métricas y unos pocos ejemplos redactados. Cualquier opción pública requiere revisar el historial antes de publicar.

**Decisión de Santiago:** C — Repositorio público; el conjunto dorado con pliegos reales queda en almacenamiento privado y los fixtures del repo van redactados. (2026-12-14)

---

### D-022 — Proveedor de correo transaccional

- **Estado:** ✅ Resuelta → [ADR-0022](adr/0022-correo-transaccional-resend.md)
- **Fecha:** 2026-12-14
- **Categoría:** infraestructura
- **Bloquea:** F3-T06, F5-T10

**Contexto**
Las alertas (F5-T10) y la verificación de cuenta y recuperación de contraseña (F3-T06) envían correos. El proveedor es un nuevo encargado de datos personales (correos de los usuarios) y puede tener costo. No existía decisión ni tarea. Ver DD-L7. Los precios y planes gratuitos cambian: ⚠ verificar antes de decidir.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Resend** | API moderna con SDK de Node/TS; plan gratuito para empezar (⚠ verificar límites) | Proveedor joven | Bajo; reversible con interfaz `Mailer` |
| B | **Amazon SES** | Muy barato por volumen; estándar | Configuración más pesada; salir del sandbox requiere solicitud | Bajo |
| C | **Postmark** | Excelente entregabilidad para correo transaccional | Sin plan gratuito permanente (⚠ verificar) | $ |
| D | **Brevo** | Plan gratuito diario; también sirve para correo de marketing | API menos enfocada en lo transaccional | Bajo |

**Recomendación de Claude:** **A — Resend** detrás de una interfaz `Mailer`, verificando antes sus límites, la región de los datos y el DPA. SES es la alternativa si crece el volumen.

**Decisión de Santiago:** A — Resend, verificando antes límites, región de datos y DPA. (2026-12-14)

---

### D-023 — Contratación de la revisión legal

- **Estado:** ✅ Resuelta → [ADR-0023](adr/0023-revision-legal-con-conocidos.md)
- **Fecha:** 2026-12-14
- **Categoría:** legal
- **Bloquea:** F7-T06

**Contexto**
[tratamiento-datos.md](../legal/tratamiento-datos.md) tiene 21 obligaciones marcadas «⚖ revisar con abogado» y 20 preguntas para el abogado (§9). Sin esa revisión no se deben publicar la política, el aviso ni los términos, ni lanzar con usuarios reales. Tiene costo. Ver DD-L8.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Abogado independiente** de protección de datos y tecnología, por horas | Experto; responde rápido | Costo por horas | $$ |
| B | **Consultorio jurídico universitario** | Gratis o muy barato | Tiempos largos; calidad variable; puede no cubrir temas especializados | Gratis |
| C | **Plantillas comerciales** de política y términos + revisión puntual | Barato y rápido | Las plantillas no cubren lo específico de IA ni el uso de datos de SECOP | $ |

**Recomendación de Claude:** **B primero y A puntual** para lo que quede abierto (transmisión internacional al LLM, licencia CC BY-SA, datos sensibles). Llevar el documento con las preguntas de la §9 reduce las horas facturables.

**Decisión de Santiago:** «Solo tengo acceso a conocidos con experiencia en consultorios jurídicos y algunos egresados» — revisión con conocidos (egresados con experiencia en consultorios jurídicos). (2026-12-14)

---

### D-016 — Figura jurídica del responsable del tratamiento y titular del negocio

- **Estado:** ✅ Resuelta → [ADR-0024](adr/0024-persona-natural-en-beta-sas-antes-de-cobrar.md)
- **Fecha:** 2026-12-14
- **Categoría:** legal
- **Bloquea:** F7-T03, F7-T05

**Contexto**
La política de tratamiento de datos, el aviso de privacidad, los términos, el posible registro en el RNBD y la facturación DIAN deben nombrar a un **responsable**. Puede ser Santiago como persona natural o una sociedad (SAS). La figura cambia la responsabilidad personal, los impuestos y la afiliación a Wompi ([ADR-0008](adr/0008-pasarela-pagos-wompi.md), [ADR-0011](adr/0011-facturacion-electronica-dian.md)). Ver [tratamiento-datos.md §10](../legal/tratamiento-datos.md#10-decisiones-detectadas), DD-L1.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Persona natural** (Santiago) | Sin costo de constitución; rápido | Responsabilidad personal ilimitada; menos imagen frente a clientes empresa | Bajo costo; cambiar después obliga a actualizar política, términos y contratos |
| B | **SAS** antes del lanzamiento | Limita la responsabilidad; imagen empresarial; facilita contratos B2B | Costo de constitución y contabilidad formal | Costo fijo mensual (contador) |
| C | **Persona natural en la beta privada, SAS antes de cobrar** | Sin costo mientras no haya ingresos; protección cuando hay clientes que pagan | Hay que migrar documentos legales una vez | Medio |

**Recomendación de Claude:** **C**, sujeta a lo que diga el contador (preguntas de ADR-0011). Mientras no se cobre, el riesgo es bajo y la SAS se constituye cuando haya ingresos que la justifiquen.

**Decisión de Santiago:** «C. Persona natural en la beta, SAS al cobrar». (2026-12-18)

---

### D-024 — Posicionamiento frente a competidores con IA

- **Estado:** ✅ Resuelta → [ADR-0025](adr/0025-posicionamiento-calidad-verificable.md)
- **Fecha:** 2026-12-14
- **Categoría:** negocio
- **Bloquea:** F1-T03

**Contexto**
El análisis de competencia ([competencia.md](../negocio/competencia.md); detalle en [anexos/competencia-detallada.md](../negocio/anexos/competencia-detallada.md)) encontró **al menos 7 productos colombianos que analizan pliegos de SECOP II con IA**: Licitarus, Licitta, Yiki AI, Highteck, iaLicitaciones, Pura Licitación y El País Licita Pro. Tres de ellos declaran hacer lo central de Licita: cruce con el RUP, veredicto por requisito y cita a la página del pliego. Los precios van de COP 18.750/mes (solo alertas) a COP 99.000 + IVA por 20 análisis con citas, y hasta COP 1.500.000/mes. **Las citas y el cruce con el RUP ya no diferencian a Licita.** Los diferenciadores posibles (puntaje legal estimado con cita a la norma, exactitud medida y publicada, nicho TI) son afirmaciones de marketing ajenas que aún no se han comparado en producto. Esta decisión define la propuesta de valor del Lean Canvas (F1-T03) y, con ella, el resto del modelo de negocio.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Mantener ADR-0006** tal cual: MVP de TI con análisis y score con citas | Sin cambios de plan | Producto parecido a otros ya en el mercado; difícil de vender | Bajo ahora; alto si no se vende |
| B | **Diferenciación por calidad verificable**: exactitud medida con evals y **publicada**, puntaje legal con cita a la norma, explicación honesta de la incertidumbre, nicho TI | Nadie publica métricas; se alinea con el portafolio de AI Engineering; difícil de copiar sin un conjunto dorado | No está probado que las pymes paguen por precisión medida; hay que sostener la calidad | Medio |
| C | **Reenfocar en consultores de licitaciones TI** (multiempresa, volumen) | Segmento que paga más y usa la herramienta a diario | Licitta y Licitarus ya tienen planes para consultores; mercado más pequeño | Medio; afecta el modelo de datos (ver D-026) |
| D | **Priorizar el valor de portafolio** y aceptar una facturación modesta | Objetivo (a) asegurado; menos presión comercial | Se debilita el objetivo (b) de facturar | Bajo |

**Recomendación de Claude:** **B, con D como red de seguridad.** La calidad medida y publicada es lo único que ningún competidor muestra, y es justo lo que da valor al portafolio. Antes de confirmar, conviene hacer la prueba comparativa F1-T11: probar con los planes gratuitos de Licitta y Leadcitaciones (y otros si tienen prueba gratuita) usando 2-3 pliegos de TI, para ver si su calidad real deja espacio. Si la prueba muestra que ya son muy precisos, se reconsidera C o D.

**Decisión de Santiago:** «B+D. Calidad medida». (2026-12-18)

---

### D-025 — Marca comercial: colisión con el nombre «Licita»

- **Estado:** ✅ Resuelta → [ADR-0026](adr/0026-licita-nombre-interno-marca-antes-del-lanzamiento.md)
- **Fecha:** 2026-12-14
- **Categoría:** marca
- **Bloquea:** F7-T05, F8-T03

**Contexto**
Existen **«Licitta»** (licitta.co, competidor directo con IA) y **«El País Licita»** (producto del diario El País con la Cámara de Comercio de Cali), y nombres cercanos como Licitarus e iaLicitaciones. Usar «Licita» como marca comercial puede confundir a los clientes y chocar con derechos marcarios (búsqueda en la SIC pendiente). El repositorio y la documentación ya usan «Licita» como nombre del proyecto. El dominio del remitente de correo ([ADR-0022](adr/0022-correo-transaccional-resend.md)) y las páginas legales dependen de la marca.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Mantener «Licita»** tras buscar antecedentes en la SIC | Sin cambios | Confusión casi segura con Licitta y El País Licita; riesgo de oposición | Cambiar después del lanzamiento es caro |
| B | **Cambiar de nombre ya** | Se evita invertir en una marca débil | Hay que renombrar repo y documentos ahora, sin saber aún el posicionamiento (D-024) | Medio |
| C | **«Licita» como nombre interno del proyecto**; la marca comercial se decide antes de las páginas legales y el lanzamiento, junto con la búsqueda en la SIC y el dominio | No frena el trabajo; el nombre se elige cuando el posicionamiento esté claro | Habrá un renombrado visible (landing, correos, documentos legales) | Bajo ahora |

**Recomendación de Claude:** **C.** El código y la documentación interna pueden seguir llamándose Licita sin riesgo. La marca comercial se elige después de D-024, con búsqueda de antecedentes en la SIC (consulta gratuita en su sitio) y verificación de dominio.

**Decisión de Santiago:** «C. Interno ahora, marca después». (2026-12-18)

---

### D-026 — Cuentas con varias empresas (consultores)

- **Estado:** ✅ Resuelta → [ADR-0027](adr/0027-modelo-multiempresa-interfaz-de-una.md)
- **Fecha:** 2026-12-14
- **Categoría:** negocio
- **Bloquea:** F2-T03, F7-T01

**Contexto**
Los consultores de licitaciones (usuarios previstos en CLAUDE.md) gestionan varias empresas cliente. Licitta (COP 490.000 + IVA por 5 empresas) y Licitarus ya ofrecen planes para ellos. Que una cuenta tenga varias empresas cambia el modelo de datos (F2-T03), el aislamiento multi-tenant y los planes (F7-T01). Prepararlo en el modelo desde el inicio es barato; añadirlo después obliga a migrar datos.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Una empresa por cuenta** en todo el MVP | Modelo más simple | Excluye a los consultores; migración costosa después | Alto si se añade luego |
| B | **El modelo admite varias empresas por cuenta desde F2-T03**; la UI del MVP gestiona una sola y el plan para consultores se define en F7-T01 | Barato ahora; abre la puerta a C de D-024 sin migraciones | Algo más de complejidad en el aislamiento (cuenta → empresas) | Bajo |
| C | **Plan para consultores completo en el MVP** | Sirve a un segmento que paga más | Más alcance en el MVP | Medio |

**Recomendación de Claude:** **B.** Cuesta poco en el diseño, cubre ambas salidas de D-024 y no amplía el MVP.

**Decisión de Santiago:** «B. Modelo listo, pantalla de 1». (2026-12-18)

---

### D-027 — Presupuesto y uso de la API de Claude dentro de la aplicación

- **Estado:** ✅ Resuelta → [ADR-0028](adr/0028-presupuesto-api-claude-tope-prepago.md)
- **Fecha:** 2026-12-14
- **Categoría:** IA
- **Bloquea:** F5-T08, F9-T03 (las ejecuciones con la API real; el desarrollo y las pruebas siguen con el cliente falso)

**Contexto**
El motor de IA de Licita llama a la API de Claude ([ADR-0005](adr/0005-llm-multiproveedor-claude-principal.md)). **Esa API se paga aparte del plan Claude Pro**: hace falta una cuenta en la Claude Console con créditos, y comprarlos es una acción de Santiago. El MVP debe estar listo el 10 de enero de 2027, con evals mínimas (5 pliegos) y una demo. Hay que fijar presupuesto, modelos, caché y límites antes de la primera ejecución real (≈ 28 de diciembre).

**Estimación del costo por pliego analizado**

*Supuestos, a medir en F5-T09 con `count_tokens` y `usage` sobre pliegos reales:*
- Pliego de 100 páginas a ~700 tokens por página (≈ 470 palabras por página × ~1,4 tokens por palabra en español): ≈ 70.000 tokens, más ~3.000 de instrucciones y esquema. **Entrada ≈ 73.000 tokens.**
- Salida: ~4.000 tokens de JSON con requisitos, fechas, presupuesto y citas, más ~4.000 de razonamiento con esfuerzo `medium`. **Salida ≈ 8.000 tokens.**
- Se envía el **texto extraído con su número de página**, no el PDF directo. El PDF directo cuenta además cada página como imagen y cuesta unas 2–3 veces más.

*Precios de Anthropic (USD por millón de tokens, entrada / salida), referencia de noviembre de 2026; ⚠ verificar en la página oficial de precios antes de comprar créditos:*

| Modelo | Precio | Cálculo (millones de tokens × precio) | Por pliego de 100 págs. | Rango de 50 a 150 págs. | ≈ COP (TRM 4.000 ⚠) |
|---|---|---|---|---|---|
| Haiku 5.5 | 0,10 / 0,50 (0,50 / 2,50 si la entrada pasa de 100.000 tokens) | 0,073×0,10 + 0,008×0,50 | **≈ USD 0,01** | USD 0,01 – 0,07 | ≈ 45 |
| Sonnet 5.5 | 2 / 10 | 0,073×2 + 0,008×10 | **≈ USD 0,23** | USD 0,13 – 0,33 | ≈ 900 |
| Opus 5.5 | 4 / 20 | 0,073×4 + 0,008×20 | **≈ USD 0,45** | USD 0,25 – 0,65 | ≈ 1.800 |

- **Compatibilidad:** son reglas deterministas más una explicación corta (≈ 5.000 tokens de entrada y 1.000 de salida). Con Sonnet cuesta ≈ USD 0,01–0,02.
- **Procesamiento por lotes:** cuesta 50 % menos en análisis que no son urgentes.
- **Caché de análisis:** volver a mostrar un pliego ya analizado cuesta USD 0.
- **Caché de prompts:** solo ahorra en las instrucciones fijas (~3.000 tokens), así que el impacto es menor.

*Presupuesto mensual estimado para el MVP:*

| Uso | Detalle | Costo |
|---|---|---|
| Desarrollo con Haiku | ~300 ejecuciones | ≈ USD 4 |
| Mini evals con Sonnet | 5 pliegos × 10 rondas | ≈ USD 12 |
| Una comparación con Opus | 5 pliegos | ≈ USD 3 |
| Demo con Sonnet | ~50 análisis | ≈ USD 12 |
| **Total** | | **≈ USD 30/mes** |

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Presupuesto y tope de gasto:** USD 30/mes con créditos prepagados de ~USD 40 **sin recarga automática**, que funcionan como tope duro, más alertas o límite de gasto en la consola si el tipo de cuenta lo permite (⚠ verificar) | Imposible gastar de más; cifra alineada con la estimación | Si se agotan los créditos, la demo se detiene hasta recargar | ~USD 30–40/mes; reversible |
| B | **Modelo por entorno:** Haiku 5.5 en desarrollo y Sonnet 5.5 (esfuerzo `medium`) para la demo; Opus 5.5 solo si el mini conjunto dorado muestra una mejora medida | Desarrollo casi gratis; calidad de la demo decidida con datos | Haiku puede comportarse distinto que Sonnet, así que hay que validar con Sonnet antes de la demo | Cambiar de modelo = cambiar la configuración |
| C | **Caché de análisis** por huella SHA-256 del PDF + versión del prompt + modelo; solo se reanaliza con una adenda, una nueva versión del pliego o un cambio de prompt o modelo | Ahorro grande en la demo y las evals, que repiten pliegos | Hay que invalidar bien la caché cuando cambian el prompt o el modelo | Sin costo |
| D | **Límites de uso:** 10 pliegos por empresa y por día, y 100 en total por día (configurables); se rechaza el análisis al superarlos, con un mensaje claro | Evita picos de gasto por error o abuso | Puede frenar una demo intensa (se sube el límite en la configuración) | Sin costo |

Las opciones se pueden combinar.

**Recomendación de Claude:** **A + B + C + D juntas.** Las cifras son configurables desde F3-T05 y F5-T04. Los riesgos son tres: que la estimación por página quede corta, que Haiku no represente bien a Sonnet y que la estimación de precio quede desactualizada. Se mitigan midiendo el costo real en F5-T09 con los primeros pliegos y ajustando las cifras; validando con Sonnet antes de la demo; y verificando los precios antes de comprar créditos. **Mientras D-027 esté pendiente**, el motor se construye con el modelo, el esfuerzo y los límites leídos de la configuración, y todas las pruebas usan el `FakeLlmClient` con datos de ejemplo, sin llamar a la API real.

**Decisión de Santiago:** «Todas: A+B+C+D» (primero marcó solo D; al preguntarle confirmó el paquete completo). (2026-12-18)

---

### D-028 — Cómo obtener los PDF de los pliegos después del MVP

- **Estado:** ✅ Resuelta → [ADR-0029](adr/0029-pdf-carga-manual-asistida.md)
- **Fecha:** 2026-12-14
- **Categoría:** Datos / legal
- **Bloquea:** F4-T06 (la detección de adendas puede usar los metadatos, pero su análisis necesita el PDF). **No bloquea el MVP**: F4-T05 usa la carga manual aprobada en la replanificación.

**Contexto**
F4-T01 comprobó el 14 de diciembre de 2026 ([fuentes-secop.md](../datos/fuentes-secop.md#5-documentos-y-pdf-del-pliego)) que el conjunto de datos abiertos «SECOP II - Archivos Descarga» (`dmgg-8hin` y sus históricos) lista los documentos de cada proceso. Incluye el proyecto de pliego, el pliego definitivo, los estudios previos y los avisos, con licencia CC BY-SA 4.0 y una URL de descarga en `community.secop.gov.co`. Pero esa URL responde **403** a un cliente automático: la protege un firewall de Azure con un **desafío JavaScript antibots** (`challengeType: jsc`). Descargar en automático exigiría **evadir un control técnico** del portal, con riesgo legal (los términos de uso del portal y el acceso abusivo a sistemas, art. 269A del Código Penal ⚖), riesgo de bloqueo de IP y daño reputacional. Por eso esa vía queda descartada y no aparece como opción. La carga manual funciona para la demo, pero frente a competidores que entregan el análisis sin que el usuario haga nada es una fricción importante.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Carga manual permanente, asistida:** Licita detecta en los metadatos los documentos nuevos (pliego, adenda), avisa y muestra el enlace directo; el usuario descarga el PDF en su navegador y lo sube | Legal sin dudas; ya está en el MVP; sin dependencias externas | Fricción en cada proceso; las alertas no pueden incluir el análisis | Sin costo; reversible |
| B | **Pedir acceso a Colombia Compra Eficiente** con un **derecho de petición** (Ley 1755 de 2015) o una solicitud formal: acceso automatizado a los documentos, una lista blanca o la inclusión de los PDF en los datos abiertos | Vía oficial; si la conceden, las alertas pueden incluir el análisis | Plazo de respuesta (15 días hábiles para peticiones, ⚖ verificar) y resultado incierto; requiere que Santiago firme como titular (relacionado con D-016) | Gratis; la solicitud es pública e irreversible una vez enviada |
| C | **Extensión de navegador o «descarga asistida»:** el usuario, con su propia sesión y pasando él mismo el desafío, descarga desde SECOP y la extensión envía el PDF a Licita con un clic | Menos fricción que A sin evadir controles (la acción la hace una persona) | Más desarrollo (extensión, publicación en tiendas); hay que revisar con el abogado si la automatización parcial es compatible con los términos del portal ⚖ | Semanas de trabajo; reversible |

Las opciones se pueden combinar.

**Recomendación de Claude:** **A ya (es lo que construye el MVP) + B en paralelo**, porque no cuesta nada y, si sale bien, resuelve el problema de raíz. **C** se evalúa después del MVP, con la opinión del revisor legal (ADR-0023), solo si B no prospera. Riesgo: B puede tardar o ser negada; mientras tanto, A sigue funcionando. Si eliges B, Claude redacta la petición y Santiago la revisa y la envía.

**Decisión de Santiago:** «A. Carga manual asistida» (sin B ni C por ahora). (2026-12-18)

---

### D-029 — Datos reales en el video de la demo y en las capturas del README

- **Estado:** ✅ Resuelta → [ADR-0030](adr/0030-demo-procesos-reales-nombres-difuminados.md)
- **Fecha:** 2026-12-14
- **Categoría:** Legal / datos personales
- **Bloquea:** F9-T02 (README con capturas), F9-T03 (guion y video)

**Contexto**
El video y las capturas son públicos y forman parte del portafolio. Si muestran procesos y pliegos reales, los fragmentos citados pueden incluir **nombres de funcionarios, supervisores o contratistas** (personas naturales). Son datos publicados por las entidades, pero publicarlos de nuevo en otro contexto y con otra finalidad sigue siendo un tratamiento según la Ley 1581 (finalidad y circulación restringida, [tratamiento-datos.md](../legal/tratamiento-datos.md), LEG-19 y LEG-23). [ADR-0021](adr/0021-repo-publico-evals-privadas.md) cubre el repositorio y las evals, pero no el material de difusión. También hay una cuestión de imagen: la demo puede mostrar a una entidad real con un mal resultado de compatibilidad.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Procesos reales sin redactar** | Lo más creíble; cero trabajo extra | Republica nombres de personas; riesgo legal y reputacional; un video publicado es difícil de retirar | Sin costo; difícil de revertir |
| B | **Procesos reales con los nombres de personas naturales difuminados** en el video y las capturas (las entidades y los datos del proceso se ven) | Creíble y conserva el valor de la demo; minimiza datos personales | Hay que revisar cada fotograma y cada captura; algo de edición | Unas horas de edición; reversible antes de publicar |
| C | **Procesos y pliegos sintéticos** escritos para la demo | Sin riesgo de datos personales | Menos creíble para el portafolio («¿funciona con pliegos reales?»); hay que redactar un pliego verosímil | Un día de trabajo; reversible |

**Recomendación de Claude:** **B.** Mantiene la credibilidad de mostrar SECOP real y reduce el riesgo a lo que se ve en pantalla. Para que sea práctico: (1) elegir para la demo procesos cuyos fragmentos citados no muestren nombres; (2) usar la empresa sintética del MVP, que ya no tiene datos personales; (3) revisar el video completo antes de publicarlo. Riesgo: que se escape un nombre en un fotograma. Se mitiga con una lista de verificación en F9-T03.

**Decisión de Santiago:** «B. Reales, nombres difuminados». (2026-12-18)

---

### D-030 — Aislamiento de pliegos y análisis entre empresas

- **Estado:** ✅ Resuelta → [ADR-0031](adr/0031-aislamiento-por-empresa-cache-por-huella.md)
- **Fecha:** 2026-12-18
- **Categoría:** datos
- **Bloquea:** F3-T06, F6-T07

**Contexto**
Hoy los PDF cargados (`pliego_files`) y los análisis (`analyses`) cuelgan del **proceso**, no de la empresa que los subió. En la demo sin cuentas da igual, pero con varias cuentas (D-026) un cliente que suba un PDF alterado o equivocado cambiaría «el pliego» del proceso, y con él el análisis y la compatibilidad que ven todos los demás (integridad, AM-01 y AM-17). Además, la búsqueda mostraría a cualquiera que un competidor está analizando un proceso, y `GET /analyses/:id` dejaría leer análisis ajenos por su id (auditoría 2026-12-18, SEC-111; arc42 §5.7, SA-02). Hay que decidirlo antes de F3-T06 (autenticación y multi-tenant), porque cambia el modelo de datos, la caché y el costo del LLM. Una observación importante: compartir la **extracción** entre empresas es seguro cuando los bytes son idénticos (misma huella SHA-256 → mismo texto y misma extracción); lo inseguro es que la carga de un cliente reemplace lo que ven otros.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Compartido por proceso** (como hoy): un pliego y un análisis por proceso, visibles para todas las empresas | El más barato en LLM: cada pliego se analiza una vez | Un PDF alterado contamina a todos; filtra qué procesos analiza cada empresa; exige moderación o confianza en los clientes | Bajo hoy; migrar después a B o C exige reasignar cargas y análisis |
| B | **Todo por empresa:** cargas, análisis y caché con `company_id`; nada se comparte | Aislamiento total y simple de razonar (RLS en PostgreSQL) | Cada empresa paga su propio análisis del mismo pliego: más costo de LLM y más latencia | Medio; es fácil pasar de B a C añadiendo la caché compartida |
| C | **Híbrido:** cargas y análisis visibles por empresa (`company_id` y filtro en el `WHERE`), pero la **caché de extracción se comparte por huella** (SHA-256 del PDF + versión del prompt + modelo). Si dos empresas suben el mismo archivo, la segunda reutiliza la extracción sin pagar; si suben archivos distintos, cada una ve el suyo. La compatibilidad siempre se calcula con el perfil propio | Aísla lo que importa (qué subió y qué analiza cada empresa) sin pagar dos veces por el mismo archivo | Un poco más de diseño: caché global con claves por contenido; conviene no revelar por tiempos de respuesta si otro ya subió el archivo (riesgo bajo) | Medio; es la evolución natural del código actual (la caché ya usa la huella) |

**Recomendación de Claude:** **C**, porque conserva el ahorro de costo que ya da la caché por huella (D-027) y elimina el riesgo de contaminación y de fuga entre empresas. Mitigación del riesgo residual: la caché compartida solo guarda la extracción (sin perfil ni datos de la empresa), y la verificación de citas se hace contra el texto del PDF de cada empresa. Implementarla en F3-T06 con RLS o filtro obligatorio por `company_id`.

**Decisión de Santiago:** «C. Híbrido». (2026-12-18)

---

### D-031 — Ejecución asíncrona del análisis al desplegar

- **Estado:** ✅ Resuelta → [ADR-0032](adr/0032-cola-postgresql-con-trabajador.md)
- **Fecha:** 2026-12-18
- **Categoría:** infraestructura
- **Bloquea:** F3-T07, F2-T11

**Contexto**
En el MVP el análisis corre en segundo plano **dentro del proceso de la API** (🟡 PROVISIONAL): si la API se reinicia, los análisis en curso se marcan «interrumpidos» y hay que relanzarlos. En la demo local basta, pero al desplegar en el PaaS de [ADR-0009](adr/0009-hosting-paas.md) (Railway o Render, en contenedores) habrá reinicios por despliegue, varias instancias y análisis de minutos con la API real. Elegir una cola implica tecnología o un servicio (posible costo), así que es 🔴 (arc42 §5.7, SA-07). Si no se decide, F3-T07 (contenedores y staging) y la vista de despliegue de arc42 (F2-T11) quedan sin base.

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | **Seguir en el proceso de la API** con recuperación al arrancar (como hoy) | Cero infraestructura nueva | Pierde trabajo en cada despliegue; no reparte carga entre instancias; difícil de escalar | Nulo; reemplazable después |
| B | **Cola en PostgreSQL** (p. ej. pg-boss o graphile-worker) con un **proceso trabajador** separado en el mismo PaaS | Sin servicio adicional (usa la base que ya existe); reintentos, plazos y concurrencia controlada; transaccional con los datos | Un proceso más que desplegar y vigilar; carga extra pequeña sobre PostgreSQL | Bajo (un servicio trabajador más en Railway/Render); se puede migrar a C después |
| C | **Cola gestionada**: Redis del PaaS + BullMQ, o un servicio de colas en la nube (p. ej. AWS SQS) cuando se migre a AWS | Escala mejor y separa responsabilidades | Otro servicio con costo y otra pieza que asegurar; más complejidad para una persona | Medio y con costo mensual |

**Recomendación de Claude:** **B**, porque aprovecha PostgreSQL (ADR-0004), no añade servicios de pago y da reintentos y tolerancia a reinicios, que es lo que hoy falta. La elección concreta de la librería (pg-boss o graphile-worker) se haría en F3-T07 con una prueba corta. Riesgo: más carga en la base; mitigación: concurrencia baja y limpieza de trabajos terminados.

**Decisión de Santiago:** «B. Cola en PostgreSQL». (2026-12-18)
