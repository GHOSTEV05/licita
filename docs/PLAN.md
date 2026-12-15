# Plan de Licita

Fuente de verdad de las tareas. Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[BLOQUEADA por D-NNN]` espera una decisión de Santiago ([PENDIENTES.md](decisiones/PENDIENTES.md)).
Cada tarea tiene un ID, dependencias (`dep:`) y criterios de aceptación (CA). `/siguiente-tarea` toma la primera tarea no bloqueada cuyas dependencias estén hechas.

---

## Fase 1 — Negocio y requisitos

- [x] **F1-T01** Glosario y modelo del dominio de contratación pública (SECOP II, modalidades, habilitantes, RUP, UNSPSC, OCDS) en `docs/negocio/dominio.md`. CA: fuentes normativas citadas; glosario de CLAUDE.md ampliado y coherente. ✅ 2026-12-14
- [x] **F1-T02** Análisis de competidores y alternativas (servicios de alertas de licitaciones, consultores, búsqueda manual en SECOP) en `docs/negocio/competencia.md`. CA: ≥5 alternativas con precio público si existe, fuentes y diferenciadores. dep: F1-T01 ✅ 2026-12-14
- [ ] **F1-T11** Prueba comparativa de competidores con IA: protocolo de prueba (Claude) y ejecución con planes gratuitos de Licitta, Leadcitaciones y otros con prueba gratuita sobre 2-3 pliegos de TI (Santiago crea las cuentas; sin pagos). Resultados en `docs/negocio/prueba-competidores.md`. CA: misma rúbrica para todos (exactitud de habilitantes, citas, errores). Insumo para D-024. dep: F1-T02
- [ ] **F1-T03** Lean Canvas en `docs/negocio/lean-canvas.md`. CA: 9 bloques; supuestos marcados; precios como opciones con referencia a D-006. dep: F1-T02 [BLOQUEADA por D-024]
- [ ] **F1-T04** Business Model Canvas en `docs/negocio/business-model-canvas.md`. CA: 9 bloques, coherente con Lean Canvas. dep: F1-T03
- [ ] **F1-T05** Personas y mapa de viaje (gerente pyme, analista comercial, consultor) en `docs/requisitos/personas.md`. dep: F1-T01
- [ ] **F1-T06** BPMN 2.0 «as-is» y «to-be» del proceso de una pyme para encontrar, evaluar y presentarse a un proceso, en `docs/requisitos/bpmn/`. CA: XML BPMN 2.0 válido (abre en bpmn.io) + descripción. dep: F1-T05
- [ ] **F1-T07** Historias de usuario con criterios de aceptación (Gherkin) en `docs/requisitos/historias.md`. dep: F1-T06
- [ ] **F1-T08** SRS ISO/IEC/IEEE 29148 (borrador con todos los requisitos candidatos) en `docs/requisitos/SRS.md`. CA: RF/RNF con ID, verificables, mapeados a ISO 25010, trazados a historias. dep: F1-T07
- [ ] **F1-T09** Priorización MoSCoW del SRS según el alcance del MVP. dep: F1-T08
- [x] **F1-T10** Análisis legal inicial: Ley 1581 (datos de contactos de empresas, RUP), términos de uso de datos abiertos de SECOP, `docs/legal/tratamiento-datos.md`. CA: obligaciones listadas y supuestos marcados para revisión de un abogado. ✅ 2026-12-14

## Fase 2 — Arquitectura y seguridad

- [ ] **F2-T01** arc42 secciones 1-5 (objetivos, restricciones, contexto, estrategia de solución con decisiones pendientes encapsuladas, bloques) en `docs/arquitectura/arc42.md`. dep: F1-T08
- [ ] **F2-T02** C4 nivel 1 (contexto) y nivel 2 (contenedores) con tecnologías genéricas. dep: F2-T01
- [ ] **F2-T03** Modelo de dominio UML (clases) y diagramas de secuencia de ingesta y análisis de pliego. dep: F2-T01 [BLOQUEADA por D-026]
- [ ] **F2-T04** Escenarios de calidad ISO/IEC 25010 (arc42 §10): precisión de extracción, latencia de análisis, costo por pliego, disponibilidad, seguridad multi-tenant. dep: F2-T01
- [ ] **F2-T05** Modelo de amenazas STRIDE con diagrama de flujo de datos en `docs/seguridad/modelo-amenazas.md`. dep: F2-T02
- [ ] **F2-T06** Matriz OWASP ASVS L2 aplicable + OWASP Top 10 en `docs/seguridad/asvs-l2.md`. dep: F2-T05
- [ ] **F2-T07** OWASP Top 10 for LLM: riesgos y controles (prompt injection indirecta en pliegos, aislamiento de tenants) en `docs/seguridad/owasp-llm-top10.md`. dep: F2-T05
- [ ] **F2-T08** Gestión de riesgos de IA (referencia ISO/IEC 42001 + NIST AI RMF: gobernar, mapear, medir, gestionar) en `docs/ia/gestion-riesgos-ia.md`. dep: F2-T07
- [ ] **F2-T09** Estrategia de pruebas ISO/IEC/IEEE 29119 en `docs/calidad/estrategia-pruebas.md` (sin herramientas concretas). dep: F2-T04
- [ ] **F2-T10** Borrador de contrato API OpenAPI 3.1 en `docs/api/openapi.yaml`. dep: F2-T03
- [ ] **F2-T11** arc42 secciones 6-12 con tecnologías concretas, C4 nivel 3 y diagrama de despliegue. dep: F2-T02

## Fase 3 — Esqueleto e infraestructura

- [ ] **F3-T01** Estructura del repositorio (monorepo o no), gestor de paquetes, TypeScript estricto, lint y formato.
- [ ] **F3-T02** Framework de pruebas y primeras pruebas de humo. dep: F3-T01
- [ ] **F3-T03** CI (lint, typecheck, test, build, auditoría de dependencias, escaneo de secretos). dep: F3-T02
- [ ] **F3-T04** Base de datos local en contenedor, migraciones y semilla. dep: F3-T01
- [ ] **F3-T05** Configuración y gestión de secretos por entorno (validación de variables al arrancar). dep: F3-T01
- [ ] **F3-T06** Autenticación y multi-tenant (empresa/usuarios/roles) según ASVS L2. dep: F3-T04, F2-T06
- [ ] **F3-T07** Contenedores de la app y entorno de staging. dep: F3-T03

## Fase 4 — Ingesta SECOP

- [ ] **F4-T01** Investigación de fuentes: conjuntos de datos de SECOP II en datos.gov.co (API Socrata/SODA), publicación OCDS, límites, frecuencia y licencias, en `docs/datos/fuentes-secop.md`. CA: ejemplos reales de respuesta guardados como fixtures.
- [ ] **F4-T02** Mapeo de campos SECOP → OCDS → modelo de dominio en `docs/datos/ocds-mapeo.md`. dep: F4-T01, F2-T03
- [ ] **F4-T03** Cliente de la API de datos abiertos con paginación, reintentos y límites de tasa. dep: F4-T01, F3-T02
- [ ] **F4-T04** Normalización y persistencia de procesos, entidades y UNSPSC; idempotencia. dep: F4-T02, F4-T03, F3-T04
- [ ] **F4-T05** Descarga y almacenamiento de documentos del proceso (pliegos, adendas) con control de versiones. dep: F4-T04
- [ ] **F4-T06** Programación de la ingesta incremental y detección de adendas. dep: F4-T05
- [ ] **F4-T07** Búsqueda y filtros (texto, UNSPSC, cuantía, ubicación, modalidad, fechas). dep: F4-T04

## Fase 5 — Motor de IA

- [ ] **F5-T01** Conjunto dorado de evals: 20-30 pliegos reales anotados a mano (requisitos habilitantes, experiencia, factores) en `evals/`. CA: guía de anotación y formato documentados. dep: F4-T01
- [ ] **F5-T02** Esquema de salida estructurada de requisitos (JSON Schema) y del perfil de empresa. dep: F2-T03
- [ ] **F5-T03** Parsing de PDF con páginas y secciones (incluye PDFs escaneados/OCR). dep: F4-T05
- [ ] **F5-T04** Interfaces `LlmClient` / `EmbeddingStore` y adaptador del proveedor elegido. dep: F3-T01
- [ ] **F5-T05** Chunking, embeddings e indexación de pliegos. dep: F5-T03, F5-T04
- [ ] **F5-T06** Extracción estructurada de requisitos con citas, prompts versionados y defensa contra prompt injection. dep: F5-T02, F5-T05
- [ ] **F5-T07** Scoring de compatibilidad explicable (reglas deterministas + LLM) con citas. dep: F5-T06
- [ ] **F5-T08** Runner de evals, métricas y umbral de regresión en CI. dep: F5-T01, F5-T06
- [ ] **F5-T09** Medición y control de costos (tokens por pliego, caché, presupuestos por tenant) en `docs/ia/costos.md`. CA: incluye la evaluación de un canal tipo conector/MCP para asistentes de IA (DD-C4 de `docs/negocio/anexos/competencia-detallada.md`). dep: F5-T06
- [ ] **F5-T10** Alertas de oportunidades (coincidencia perfil ↔ proceso, canales y frecuencia). dep: F5-T07, F4-T06

## Fase 6 — Frontend

- [ ] **F6-T01** Sistema de diseño y layout accesible (WCAG 2.2 AA).
- [ ] **F6-T02** Registro, inicio de sesión y onboarding con perfil de empresa (RUP, UNSPSC, indicadores, experiencia). dep: F6-T01, F3-T06
- [ ] **F6-T03** Búsqueda y listado de procesos. dep: F6-T01, F4-T07
- [ ] **F6-T04** Detalle del proceso con requisitos extraídos, score, explicación y citas navegables al PDF. dep: F6-T03, F5-T07
- [ ] **F6-T05** Configuración de alertas y notificaciones. dep: F6-T02, F5-T10
- [ ] **F6-T06** Pruebas e2e y de accesibilidad automatizadas. dep: F6-T04

## Fase 7 — Suscripciones y facturación

- [ ] **F7-T01** Definición de planes y límites (consumo por plan). [BLOQUEADA por D-026]
- [ ] **F7-T02** Integración con la pasarela de pagos (suscripciones, webhooks firmados, idempotencia). dep: F7-T01, F3-T06
- [ ] **F7-T03** Facturación electrónica DIAN. dep: F7-T02 [BLOQUEADA por D-016]
- [ ] **F7-T04** Aplicación de límites por plan y medición de uso. dep: F7-T01, F5-T09
- [ ] **F7-T05** Páginas legales: términos, política de tratamiento de datos (Ley 1581), aviso de privacidad. CA: cubre LEG-01 a LEG-04, LEG-08 y LEG-22 a LEG-25 y LEG-28 de `docs/legal/tratamiento-datos.md`. dep: F1-T10 [BLOQUEADA por D-016, D-025]
- [ ] **F7-T06** Revisión legal externa de `docs/legal/tratamiento-datos.md` y de las páginas legales (cerrar las obligaciones marcadas ⚖). Acción de Santiago. dep: F7-T05

## Fase 8 — Calidad, observabilidad y despliegue

- [ ] **F8-T01** Observabilidad de la app (logs estructurados, métricas, trazas). dep: F3-T07
- [ ] **F8-T02** Observabilidad LLM (trazas de prompts, costos, calidad). dep: F5-T06
- [ ] **F8-T03** Despliegue a producción con CD, backups y recuperación. dep: F3-T07, F7-T06 [BLOQUEADA por D-025]
- [ ] **F8-T04** Pruebas de carga y de seguridad (DAST) + cierre de la matriz ASVS L2. dep: F8-T03
- [ ] **F8-T06** Programa de cumplimiento Ley 1581: manual interno, inventario de bases de datos y encargados, contratos de transmisión, evaluación de RNBD y revisión anual (LEG-12, LEG-15, LEG-16). dep: F7-T05
- [ ] **F8-T05** Runbooks y gestión de incidentes en `docs/operacion/`. dep: F8-T03

## Fase 9 — Material de portafolio

- [ ] **F9-T01** Caso de estudio técnico (problema, arquitectura, decisiones, evals, costos, lecciones) en `docs/portafolio/caso-de-estudio.md`. dep: F5-T08
- [ ] **F9-T02** README final con capturas, diagrama C4 y resultados de evals. dep: F6-T04
- [ ] **F9-T03** Guion de demo y video corto. dep: F6-T04
- [ ] **F9-T04** Artículo/post técnico (extracción con citas sobre pliegos colombianos). dep: F9-T01

---

## Registro de decisiones menores 🟢

| Fecha | Decisión | Contexto |
|---|---|---|
| 2026-12-14 | Documentación en español; identificadores de código en inglés | CLAUDE.md §5 |
| 2026-12-14 | Hooks de calidad independientes del stack (detectan herramientas instaladas) | El stack está pendiente (D-001/D-002) |
