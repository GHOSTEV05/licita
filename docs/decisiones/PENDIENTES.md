# Decisiones pendientes

Decisiones 🔴 **BLOQUEANTES** que solo Santiago puede tomar. Para responder: escribe la opción elegida en **«Decisión de Santiago:»** y ejecuta `/aplicar-decisiones`. Claude creará el ADR y desbloqueará las tareas.

## Resumen

| ID | Decisión | Opción elegida | Bloqueaba | Estado |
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

---

## Pendientes

_Ninguna por ahora._

---

## Provisionales 🟡

Decisiones reversibles tomadas por Claude con un default. Puedes cambiarlas cuando quieras.

| Fecha | Decisión | Default elegido | Dónde | Revisar cuando |
|---|---|---|---|---|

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

