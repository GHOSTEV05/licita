# Plan de Licita

Fuente de verdad de las tareas. Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[BLOQUEADA por D-NNN]` espera una decisión de Santiago ([PENDIENTES.md](decisiones/PENDIENTES.md)).
Cada tarea tiene un ID, dependencias (`dep:`) y criterios de aceptación (CA). Los ID conservan su fase original para mantener la trazabilidad.

**Replanificación 2026-12-14 (decisión de Santiago):** el trabajo se divide en dos bloques. El **MVP 10-ene** es una demo funcional para el portafolio con fecha límite del 10 de enero de 2027. **Post-MVP** contiene todo lo demás. No se borró ninguna tarea. Fecha para empezar a programar: **viernes 18 de diciembre**. `/siguiente-tarea` toma la primera tarea no bloqueada del bloque MVP, en orden de semana.

**Alcance del MVP:**
- Ingesta de procesos de SECOP II del sector TI.
- Análisis de un pliego (requisitos, fechas y presupuesto, con citas a la página).
- Compatibilidad con el perfil de la empresa y lista de «qué te falta».
- Un frontend pulido para esos flujos.
- Documentación mínima: SRS corto, C4 de contexto y contenedores, 4 diagramas UML, STRIDE básico y README.

**Recortes aprobados para el MVP:**
- Sin inicio de sesión: se usa una empresa de ejemplo con perfil editable.
- Sin embeddings: el análisis trabaja sobre el texto del pliego con su número de página.
- Si los datos abiertos no permiten descargar el pliego, el usuario sube el PDF y Licita enlaza al proceso en SECOP.
- La demo corre en local con Docker y se muestra en video.

---

# Bloque MVP 10-ene

## Semana 1 — 14 a 20 de diciembre: documentación corta y arranque

- [x] **F1-T01** Glosario y modelo del dominio de contratación pública (SECOP II, modalidades, habilitantes, RUP, UNSPSC, OCDS) en `docs/negocio/dominio.md`. CA: fuentes normativas citadas; glosario de CLAUDE.md ampliado y coherente. ✅ 2026-12-14
- [x] **F1-T10** Análisis legal inicial: Ley 1581 (datos de contactos de empresas, RUP), términos de uso de datos abiertos de SECOP, `docs/legal/tratamiento-datos.md`. CA: obligaciones listadas y supuestos marcados para revisión de un abogado. ✅ 2026-12-14
- [x] **F1-T02** Competencia en **1 página** en `docs/negocio/competencia.md`: 3-5 alternativas (incluida la búsqueda manual o con asesor), qué hacen, precio público o «por validar», y diferencia de Licita. El análisis completo está en `docs/negocio/anexos/competencia-detallada.md`. dep: F1-T01 ✅ 2026-12-14
- [x] **F4-T01** *(15 dic — riesgo principal)* Investigación de fuentes: conjuntos de datos de SECOP II en datos.gov.co (API Socrata/SODA), publicación OCDS, límites, frecuencia y licencias, y **cómo obtener legalmente el PDF del pliego** (si no se puede, se confirma el respaldo de carga manual), en `docs/datos/fuentes-secop.md`. CA: ejemplos reales de respuesta guardados como fixtures **redactados** (ADR-0021); campo que distingue el régimen especial (ADR-0016). ✅ 2026-12-14 — metadatos por API SODA; el PDF está detrás de un firewall antibots, así que el MVP usa carga manual (D-028 para después del MVP).
- [x] **F1-T08** *(15–16 dic)* **SRS corto** ISO/IEC/IEEE 29148 del MVP en `docs/requisitos/SRS.md`. CA: RF/RNF con ID, verificables y con prioridad (Must/Should) según el alcance del MVP; RNF mapeados a ISO 25010; casos de uso como trazabilidad (las historias son post-MVP). dep: F1-T01 ✅ 2026-12-14 — 52 RF, 42 RNF, 7 CU.
- [x] **F2-T02** *(16 dic)* C4 nivel 1 (contexto) y nivel 2 (contenedores) con las tecnologías elegidas (ADR-0002 a ADR-0005) en `docs/arquitectura/diagramas/`. dep: F1-T08 ✅ 2026-12-14 — índice en `docs/arquitectura/README.md`.
- [x] **F2-T03** *(16–17 dic)* **4 diagramas UML** en PlantUML: casos de uso, clases del dominio, secuencia del análisis de pliego y estados del proceso. dep: F1-T08 *(2026-12-19: 5 SVG en `docs/arquitectura/diagramas/uml-*`; diferencias con el código en `uml-notas.md`, UML-01 a UML-11)*
- [x] **F2-T05** *(17 dic)* Modelo de amenazas **STRIDE básico** con diagrama de flujo de datos en `docs/seguridad/modelo-amenazas.md`. CA: incluye la inyección de instrucciones dentro de los pliegos (prompt injection indirecta) y sus controles. dep: F2-T02 ✅ 2026-12-14 — 19 amenazas (AM-01 a AM-19), 4 de prompt injection.
- [x] **F3-T01** *(18 dic — se empieza a programar)* Estructura del repositorio, gestor de paquetes, TypeScript estricto, lint y formato. dep: F2-T02 ✅ 2026-12-14 — npm workspaces (`apps/api`, `packages/domain`), TS estricto, ESLint y Prettier; `npm run check`.
- [x] **F3-T02** *(18 dic)* Framework de pruebas y primeras pruebas de humo. dep: F3-T01 ✅ 2026-12-14 — Vitest 5, 14 pruebas, red externa bloqueada en las pruebas.
- [x] **F3-T05** *(18 dic)* Configuración por entorno con validación al arrancar, incluidos el modelo del LLM, el esfuerzo y los límites de análisis (D-027). dep: F3-T01 ✅ 2026-12-14 — `apps/api/src/config.ts` con Zod; proveedor `fake` por defecto; sin modelo en el código.
- [x] **F3-T03** *(19 dic)* **CI básico** (lint, typecheck, test, build, escaneo de secretos) en GitHub Actions. dep: F3-T02 ✅ 2026-12-14 — `.github/workflows/ci.yml` (npm audit, formato, lint, typecheck, fixtures, pruebas, gitleaks) y Dependabot. Se verá en verde con el primer PR.
- [x] **F3-T04** *(19–20 dic)* PostgreSQL + pgvector en contenedor local, migraciones y semilla con la empresa de ejemplo. dep: F3-T01 ✅ 2026-12-14 — `npm run db:setup`; tablas processes, process_documents y companies; pruebas de integración en el CI.

## Semana 2 — 21 a 27 de diciembre: ingesta y base del motor de IA

- [x] **F4-T02** Mapeo **mínimo** de campos SECOP → modelo de dominio en `docs/datos/ocds-mapeo.md` (el mapeo OCDS completo es post-MVP). dep: F4-T01, F2-T03 *(2026-12-18; los procesos son datos públicos compartidos y no dependen de D-026)*
- [x] **F4-T03** Cliente de la API de datos abiertos con paginación, reintentos y límites de tasa. dep: F4-T01, F3-T02 ✅ 2026-12-14 — `apps/api/src/infra/secop/`; 11 pruebas con fetch falso; el conjunto de datos tiene ~5 días de retraso.
- [x] **F4-T04** Normalización y persistencia de procesos, entidades y UNSPSC con filtro del sector TI (segmento 43 y familias 8111 y 8116 del 81, más revisión del objeto; ver [evals/mini/seleccion.md](../evals/mini/seleccion.md)); idempotencia. dep: F4-T02, F4-T03, F3-T04 *(2026-12-18: normalización en `packages/domain/src/secop-process.ts`, upsert idempotente, documentos bajo demanda y `npm run ingest -w @licita/api`)* *(2026-12-28: DV-01 y DV-02 corregidas: marca `possibly_out_of_sector` por palabras clave y resumen con nuevos y actualizados)*
- [x] **F4-T05** Obtención y almacenamiento del pliego: descarga por datos abiertos si F4-T01 la confirma; si no, **carga manual del PDF** asociada al proceso, con enlace a SECOP. dep: F4-T04 *(2026-12-18: carga manual por `POST /processes/:id/pliegos` (application/pdf), almacén local con la huella como nombre, texto por página en `pliego_files`; la descarga automática no es posible por el WAF de SECOP)*
- [x] **F5-T02** Esquema de salida estructurada (requisitos, fechas, presupuesto, citas con página) y del perfil de empresa. dep: F2-T03 *(2026-12-15: `pliegoExtractionSchema`, `verifyCitation` (RF-027) y `legalFactorWarnings` (RF-029) en `packages/domain`; el perfil se hizo en F6-T02. Se adelantó porque no depende de D-026, que solo afecta cuentas y empresas)*
- [x] **F5-T03** Lectura de PDF con número de página y secciones (**sin OCR** en el MVP). dep: F4-T05 *(2026-12-15: componente `PdfReader` con pdf.js, validación RF-018, texto por página, secciones y detección de OCR RF-020, y CLI `npm run pdf:inspect -w @licita/api`; se adelantó porque no depende del modelo de datos; F4-T05 lo conecta con la carga del PDF)*
- [x] **F5-T04** Interfaz `LlmClient` y adaptador de Claude. CA: **el modelo, el esfuerzo y los límites salen de la configuración**; las pruebas usan un `FakeLlmClient` con datos de ejemplo y **nunca llaman a la API real**; caché de análisis por huella del PDF + versión del prompt + modelo. dep: F3-T05 ✅ 2026-12-14 — `apps/api/src/ai/`; caché en memoria (la persistente llega con F5-T06); 14 pruebas sin red.

## Semana 3 — 28 de diciembre a 3 de enero: motor de IA y búsqueda

- [x] **F5-T06** Extracción estructurada de requisitos, fechas y presupuesto con citas a la página, prompts versionados y defensa contra prompt injection (sobre el texto paginado, sin embeddings). dep: F5-T02, F5-T03, F5-T04 *(2026-12-15: `PliegoAnalyzer` con prompt `extraccion-pliego@v1`, selección de páginas, verificación de citas y anclaje de valores; probado con el cliente falso. Falta la persistencia del análisis y el estado asíncrono de RF-022, que van con F4-T05/F6-T04, y las corridas con la API real, que esperan D-027)*
- [x] **F5-T07** Compatibilidad explicable (reglas deterministas + LLM) con habilitación y puntaje legal separados (ADR-0013), citas y **lista de «qué te falta»**. dep: F5-T06 *(2026-12-18: `computeCompatibility` en `packages/domain`, determinista y sin LLM; RF-039 a RF-048. SMMLV 2026 = $1.750.905 agregado a `SMMLV_BY_YEAR` el 2026-12-18, Decreto 1469 de 2025; el de 2027 se agrega cuando salga el decreto)*
- [~] **F5-T01** **Mini conjunto dorado: 5 pliegos de TI** anotados (requisitos, fechas, presupuesto) en `evals/` (pliegos reales fuera del repo, ADR-0021). CA: guía de anotación corta. dep: F4-T01 *(2026-12-15: selección de 5 procesos y guía listas en `evals/`; falta que Santiago descargue los PDF y la anotación)*
- [x] **F5-T08** Runner de evals **mínimo** (exactitud de campos y de citas) sobre el mini conjunto. CA: puede correr con el cliente falso; las ejecuciones con la API real requieren D-027. dep: F5-T01, F5-T06 *(2026-12-28: `npm run evals`, `apps/api/src/evals/`; métricas por campo (presupuesto, fechas, requisitos por indicador/comparador/umbral y experiencia, factores) y de citas (página, fragmento verificable); cliente falso con predicción preparada u oráculo; ejemplo ficticio en `evals/ejemplo/mini`; la corrida real está preparada con `--proveedor anthropic --confirmar-costo` y espera a F5-T01)*
- [ ] **F5-T09** Medición del costo real por pliego (tokens con `count_tokens` y `usage`) y aplicación de límites por empresa y por día, en `docs/ia/costos.md`. CA: compara la estimación de D-027 con lo medido; incluye la evaluación de un canal tipo conector/MCP (DD-C4 de `docs/negocio/anexos/competencia-detallada.md`) como nota para post-MVP. dep: F5-T06
- [x] **F4-T07** Búsqueda y filtros (texto, UNSPSC, cuantía, ubicación, modalidad, fechas). dep: F4-T04 *(2026-12-18: `GET /processes` con texto sin tildes y filtros combinables, `GET /processes/:id` con documentos bajo demanda)*
- [x] **F6-T01** Sistema de diseño y layout accesible (WCAG 2.2 AA). ✅ 2026-12-14 — Next.js 16 en `apps/web`, página `/diseno`, contrastes verificados en pruebas y axe sin violaciones en escritorio y móvil.

## Semana 4 — 4 a 10 de enero: frontend y cierre

- [x] **F6-T02** Perfil de la empresa de ejemplo (RUP, UNSPSC, indicadores, experiencia y atributos de factores legales), editable **sin inicio de sesión**. dep: F6-T01, F3-T04 *(2026-12-15: esquema en `packages/domain`, API GET/PUT/restaurar, página `/perfil`)*
- [x] **F6-T03** Búsqueda y listado de procesos. dep: F6-T01, F4-T07 *(2026-12-18: buscador en el inicio, formulario GET con filtros, 7 datos por proceso, paginación y estado vacío)*
- [x] **F6-T04** Detalle del proceso con requisitos, fechas, presupuesto, compatibilidad, «qué te falta» y citas (fragmento + página + enlace al PDF en SECOP, ADR-0020). dep: F6-T03, F5-T07 *(2026-12-18: ficha con datos, documentos, carga del pliego, análisis con estado, habilitación, puntaje legal parcial, «qué te falta» y citas; rama feat/f6-t04-ficha, hecha por un agente y verificada integrada con las correcciones de la auditoría)*
- [x] **F6-T06** Pruebas e2e y de accesibilidad automatizadas **básicas** de los flujos de la demo. dep: F6-T04 *(2026-12-18: 64 pruebas Playwright en escritorio y móvil, con axe WCAG 2.2 AA en cada pantalla, 320 px y cabeceras; `apps/web/e2e/demo.spec.ts` añade el recorrido completo búsqueda → ficha → carga → análisis → resultado → perfil y su versión solo con teclado, WCAG 2.1.1; corren en el CI)*
- [ ] **F9-T02** README con capturas, diagrama C4, cómo ejecutar la demo y resultados del mini conjunto dorado. dep: F6-T04 [BLOQUEADA por D-033]
- [ ] **F9-T03** *(8–9 ene)* Guion de demo y video corto. dep: F6-T04
- 10 de enero: margen para imprevistos.

---

# Bloque Post-MVP

## Negocio y requisitos

- [ ] **F1-T11** Prueba comparativa de competidores con IA: protocolo de prueba (Claude) y ejecución con planes gratuitos de Licitta, Leadcitaciones y otros con prueba gratuita sobre 2-3 pliegos de TI (Santiago crea las cuentas; sin pagos). Resultados en `docs/negocio/prueba-competidores.md`. CA: misma rúbrica para todos (exactitud de habilitantes, citas, errores). Insumo para D-024. dep: F1-T02
- [ ] **F1-T03** Lean Canvas en `docs/negocio/lean-canvas.md`. CA: 9 bloques; supuestos marcados; precios como opciones con referencia a D-006. dep: F1-T02
- [ ] **F1-T04** Business Model Canvas en `docs/negocio/business-model-canvas.md`. CA: 9 bloques, coherente con Lean Canvas. dep: F1-T03
- [x] **F1-T05** Personas y mapa de viaje (gerente pyme, analista comercial, consultor) en `docs/requisitos/personas.md`. dep: F1-T01 *(2026-12-19: 3 personas, mapa de viaje en 9 etapas, 27 necesidades trazadas a RF y CU, 14 huecos de requisitos (H-01 a H-14, insumo de F1-T09) y 19 supuestos por validar; D-032 registrada)*
- [x] **F1-T06** BPMN 2.0 «as-is» y «to-be» completo del proceso de una pyme para encontrar, evaluar y presentarse a un proceso, en `docs/requisitos/bpmn/`. CA: XML BPMN 2.0 válido (abre en bpmn.io) + descripción. dep: F1-T05 *(2026-12-19: `as-is.bpmn`, `to-be.bpmn` y `README.md`; ambos cargan sin avisos con bpmn-moddle 9, la librería de bpmn.io; el as-is es hipótesis hasta D-032)*
- [x] **F1-T07** Historias de usuario con criterios de aceptación (Gherkin) en `docs/requisitos/historias.md`. dep: F1-T06 *(2026-12-28: 76 historias HU-001 a HU-076 (54 MVP, 22 post-MVP; 45 hechas, 13 parciales, 18 pendientes); Gherkin validado con @cucumber/gherkin; escenarios WCAG 2.2 AA en las de interfaz; matrices HU ↔ RF/RNF/CU/necesidad (52 RF trazados); desviaciones DV-01 a DV-09 y huecos H-15 a H-21 para F1-T09; las personas siguen como supuesto hasta D-032)*
- [ ] **F1-T09** SRS completo: ampliación del SRS corto con todos los requisitos candidatos, trazados a historias, y priorización MoSCoW detallada. dep: F1-T08, F1-T07 [BLOQUEADA por D-034]

## Arquitectura y seguridad

- [x] **F2-T01** arc42 secciones 1-5 (objetivos, restricciones, contexto, estrategia de solución, bloques) en `docs/arquitectura/arc42.md`. dep: F1-T08 *(2026-12-18: incluye C4 nivel 3 de la API y 6 diferencias diagrama-código anotadas en §5.6)*
- [x] **F2-T04** Escenarios de calidad ISO/IEC 25010 (arc42 §10): precisión de extracción, latencia de análisis, costo por pliego, disponibilidad, seguridad multi-tenant. dep: F2-T01 *(2026-12-19: arc42 §10 con árbol de calidad y 17 escenarios QS-01 a QS-17 trazados a los RNF, con el estado de verificación de cada uno)*
- [x] **F2-T06** Matriz OWASP ASVS L2 aplicable + OWASP Top 10 en `docs/seguridad/asvs-l2.md`. dep: F2-T05 *(2026-12-18)*
- [x] **F2-T07** OWASP Top 10 for LLM completo: riesgos y controles (prompt injection indirecta en pliegos, aislamiento de tenants) en `docs/seguridad/owasp-llm-top10.md`. dep: F2-T05 *(2026-12-18)*
- [x] **F2-T08** Gestión de riesgos de IA (referencia ISO/IEC 42001 + NIST AI RMF: gobernar, mapear, medir, gestionar) en `docs/ia/gestion-riesgos-ia.md`. dep: F2-T07 *(2026-12-19: funciones GOBERNAR, MAPEAR, MEDIR y GESTIONAR; registro RIA-01 a RIA-12; métricas con umbrales; respuesta a incidentes; correspondencia con el Anexo A de ISO/IEC 42001)*
- [x] **F2-T09** Estrategia de pruebas ISO/IEC/IEEE 29119 en `docs/calidad/estrategia-pruebas.md`. dep: F2-T04 *(2026-12-19: riesgos de producto RP-01 a RP-10, niveles, técnicas de 29119-4, entornos y datos, criterios de salida, métricas, protocolo de evals y brechas)*
- [x] **F2-T10** Contrato API OpenAPI 3.1 en `docs/api/openapi.yaml` (puede generarse desde los esquemas de Fastify). dep: F2-T03 *(2026-12-20: escrito a mano, porque las rutas validan con Zod y no declaran esquemas de Fastify; `redocly lint` sin errores; diferencias API-01 a API-15 en `docs/api/README.md`)*
- [x] **F2-T11** arc42 secciones 6-12, C4 nivel 3 y diagrama de despliegue. dep: F2-T02 *(2026-12-28: arc42 §6 a §12; C4 nivel 3 del trabajador y de la web; despliegue local (Docker Compose) y PaaS objetivo (ADR-0009, ADR-0017) en `uml-despliegue.puml`; secuencia de la cola; riesgos RIE-01 a RIE-10 y deuda DT-01 a DT-10 en §11)*

## Infraestructura e ingesta

- [ ] **F3-T06** Autenticación y multi-tenant (cuenta, empresas, usuarios, roles) según ASVS L2. dep: F3-T04, F2-T06
- [~] **F3-T07** Contenedores de la app y entorno de staging. dep: F3-T03 *(2026-12-28: avance: cola de ADR-0032 implementada (graphile-worker, trabajador `npm run worker -w @licita/api`, recuperación de análisis huérfanos y reintento al apagar), con las pruebas de integración en verde contra PostgreSQL; faltan el Dockerfile, el servicio del trabajador en docker-compose y el entorno de staging)* CA adicionales (arc42 §11): mismo `ANALYSIS_EXECUTION` en api y worker (RIE-01); `HOST` y lista blanca de `Host` configurables para la red de Compose (RIE-02); volumen de `PDF_STORE_DIR` en api (RIE-04). *(2026-12-28: contenedores de la demo local hechos: `Dockerfile` multietapa (api/worker y web), perfil `demo` de Compose con migraciones, límites de memoria, solo lectura y web en 127.0.0.1; `npm run demo:up`. Falta el entorno de staging, que tiene costo (ADR-0009) y depende de D-035)*
- [x] **F4-T06** Programación de la ingesta incremental y detección de adendas. dep: F4-T05 (2026-12-19: `runIngestion` con registro en `ingestion_runs`, procesos seguidos y aviso en la ficha; sin descarga de PDF, ADR-0029)

## Motor de IA

- [ ] **F5-T05** Chunking, embeddings e indexación de pliegos (proveedor de embeddings según evals, ADR-0005). dep: F5-T03, F5-T04
- [ ] **F5-T12** Conjunto dorado extenso: de 20 a 30 pliegos, estratificados por modalidad (ADR-0012), y umbral de regresión en CI. dep: F5-T01, F5-T08
- [ ] **F5-T13** OCR para pliegos escaneados. dep: F5-T03
- [ ] **F5-T10** Alertas de oportunidades (coincidencia perfil ↔ proceso; correo con Resend, ADR-0022). dep: F5-T07, F4-T06

## Frontend

- [ ] **F6-T07** Registro, inicio de sesión y onboarding multiusuario (lo que F6-T02 deja fuera del MVP). dep: F6-T02, F3-T06
- [ ] **F6-T05** Configuración de alertas y notificaciones. dep: F6-T07, F5-T10

## Suscripciones, facturación y legal

- [ ] **F7-T01** Definición de planes y límites (consumo por plan).
- [ ] **F7-T02** Integración con Wompi (suscripciones, webhooks firmados, idempotencia). dep: F7-T01, F3-T06
- [ ] **F7-T03** Facturación electrónica DIAN. dep: F7-T02
- [ ] **F7-T04** Aplicación de límites por plan y medición de uso. dep: F7-T01, F5-T09
- [ ] **F7-T05** Páginas legales: términos, política de tratamiento de datos (Ley 1581), aviso de privacidad. CA: cubre LEG-01 a LEG-04, LEG-08 y LEG-22 a LEG-25 y LEG-28 de `docs/legal/tratamiento-datos.md`. dep: F1-T10
- [ ] **F7-T06** Revisión legal externa de `docs/legal/tratamiento-datos.md` y de las páginas legales (cerrar las obligaciones marcadas ⚖). Acción de Santiago. dep: F7-T05

## Calidad, observabilidad y despliegue

- [ ] **F8-T01** Observabilidad de la app (logs estructurados, métricas, trazas). dep: F3-T07
- [ ] **F8-T02** Observabilidad LLM con Langfuse (ADR-0010, ADR-0018). dep: F5-T06
- [ ] **F8-T03** Despliegue a producción con CD, backups y recuperación. dep: F3-T07, F7-T06 [BLOQUEADA por D-033, D-035]
- [ ] **F8-T04** Pruebas de carga y de seguridad (DAST) + cierre de la matriz ASVS L2. dep: F8-T03
- [ ] **F8-T05** Runbooks y gestión de incidentes en `docs/operacion/`. dep: F8-T03
- [ ] **F8-T06** Programa de cumplimiento Ley 1581: manual interno, inventario de bases de datos y encargados, contratos de transmisión, evaluación de RNBD y revisión anual (LEG-12, LEG-15, LEG-16). dep: F7-T05
- [x] **F8-T07** Trabajo programado de retención (LEG-18, SEC-112): borra los PDF, su texto por página y sus análisis 12 meses después del cierre del proceso, y los análisis desactualizados a los 30 días, con los plazos de la §3.1 de `docs/legal/tratamiento-datos.md` en la configuración. CA: prueba de integración que verifica el borrado de las filas y del archivo del almacén; los plazos se ajustan cuando F7-T06 los valide. dep: F3-T07 *(2026-12-28: `RetentionService`, tarea diaria `retencion-pliegos` en el trabajador y CLI `npm run retention -w @licita/api [-- --dry-run]`; prueba de integración de filas y almacén; plazos y definición de cierre 🟡 hasta F7-T06; el trabajador monta el volumen de PDF)*

## Material de portafolio

- [ ] **F9-T01** Caso de estudio técnico (problema, arquitectura, decisiones, evals, costos, lecciones) en `docs/portafolio/caso-de-estudio.md`. dep: F5-T08
- [ ] **F9-T04** Artículo/post técnico (extracción con citas sobre pliegos colombianos). dep: F9-T01

---

## Registro de decisiones menores 🟢

| Fecha | Decisión | Contexto |
|---|---|---|
| 2026-12-14 | Documentación en español; identificadores de código en inglés | CLAUDE.md §5 |
| 2026-12-14 | Hooks de calidad independientes del stack (detectan herramientas instaladas) | El stack está pendiente (D-001/D-002) |
| 2026-12-14 | Replanificación en bloques MVP 10-ene / Post-MVP; F5-T01 reducida a 5 pliegos; nuevas tareas F5-T12 (conjunto extenso), F5-T13 (OCR) y F6-T07 (inicio de sesión), separadas de F5-T01, F5-T03 y F6-T02 | Petición de Santiago: demo funcional antes del 10-ene |
| 2026-12-15 | El esquema del perfil de empresa se define en F6-T02 (`packages/domain/src/company-profile.ts`); F5-T02 lo reutiliza y solo añade el esquema de salida del análisis | F6-T02 no podía esperar a F5-T02 (bloqueada por D-026); el perfil no depende de D-026 |
| 2026-12-15 | Clases UNSPSC del perfil en el formato de 8 dígitos de SECOP II terminado en «00» (antes 6 dígitos en la semilla); la semilla reemplaza un perfil guardado con el formato anterior | RF-035; comparación directa con los códigos de los procesos |
| 2026-12-15 | Las rentabilidades del patrimonio y del activo admiten valores negativos | Una empresa con pérdidas tiene rentabilidad negativa; RF-035 se corrigió |
| 2026-12-15 | La API solo lee y modifica empresas con `is_sample = true` mientras no haya inicio de sesión | AM-05; evita exponer perfiles reales en el MVP |
| 2026-12-15 | Pruebas e2e de la web con la API real sobre un repositorio en memoria (`apps/api/test/support/e2e-server.ts`) | El job web del CI no tiene PostgreSQL; las rutas y la validación son las de producción |
| 2026-12-15 | `npm test` arranca Vitest con `scripts/run-vitest.mjs`, que normaliza la letra de unidad en Windows | Causa real de los fallos «reading config»: con el directorio en `c:\` (minúscula, como lo abre VS Code) Vitest 5 carga dos instancias de sí mismo. Ejecutar `npx vitest` directo desde VS Code puede fallar; usar `npm test` |
| 2026-12-15 | F5-T03 se adelanta como componente independiente | Su dependencia de F4-T05 es solo de integración; el lector no depende de D-026 |
| 2026-12-15 | F5-T02 se adelanta sin esperar F2-T03 | El esquema de extracción describe solo el pliego; D-026 (cuentas con varias empresas) no lo afecta. El diagrama de clases de F2-T03 deberá reflejarlo |
| 2026-12-15 | El formato de anotación del conjunto dorado usa el mismo esquema que la extracción (bloque `extraction`) | Una sola validación y comparación directa en el runner (F5-T08) |
| 2026-12-18 | F4-T02 y la cadena de procesos (F4-T04 a F6-T04) no esperan F2-T03 | Los procesos de SECOP son datos públicos compartidos; D-026 solo afecta cuentas y empresas. F2-T03 sigue bloqueada para el diagrama de clases de cuentas |
| 2026-12-28 | Runner de evals en `apps/api/src/evals` (reutiliza `PliegoAnalyzer` y `PdfReader`); el informe no copia fragmentos del pliego | Mide la tubería real y respeta ADR-0021 |
| 2026-12-28 | Límite diario por día de calendario en Colombia con −05:00 fijo (Colombia no cambia de hora), con conteo propio para la empresa y el global; fechas del aviso del RUP en `dd/mm/aaaa`; reutilización por `requested_model`; errores de la ingesta del trabajador con `safeErrorFields` | DV-04, DV-09, SEC-117 y SEC-119, rama `fix/desviaciones-api` |
| 2026-12-28 | Filtros de fecha de la búsqueda web como texto `AAAA-MM-DD`, no `type=date` | Conserva el valor inválido junto a su error y coincide con el mensaje de la API (DV-03, rama `fix/desviaciones-web`) |
| 2026-12-28 | Retención: un proceso vencido con análisis en cola o en curso se salta hasta el día siguiente; se borran filas completas sin métricas anónimas; al vencer se borran también los análisis fallidos | F8-T07 |
| 2026-12-28 | Retención (auditoría RET-01..08): código `RETENTION_EXPIRED`; la comprobación de escritura del almacén se omite en `--dry-run` y si no hay nada que borrar; lotes de 500 en la conciliación de huérfanos; la CLI sale con 1 si hubo errores de archivo | PR de `fix/retencion-auditoria` |
| 2026-12-28 | SEC-118: el plazo vencido usa el motivo `provider-error`; un apagado antes de llamar al LLM deja el análisis `en-proceso` para que el reintento lo retome; la señal va en `LlmCallOptions`, fuera de la clave de caché | Sin cambiar el enum de OpenAPI ni la web |
