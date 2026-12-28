# Caso de estudio: Licita, extracción con citas verificadas sobre pliegos de contratación pública

> **Tarea:** F9-T01 (2026-12-28). Caso de estudio técnico para el portafolio de AI Engineering. Todo lo que se afirma aquí remite a un archivo del repositorio. Las cifras que todavía no se han medido aparecen como **«pendiente de medir»**, no como resultados.

## 1. El problema

Una pyme colombiana que quiere venderle al Estado tiene que leer pliegos de condiciones de SECOP II que suelen tener decenas o cientos de páginas. En ellos están los **requisitos habilitantes** (jurídicos, financieros como liquidez y endeudamiento, organizacionales, técnicos y de experiencia en códigos UNSPSC y SMMLV), los factores que dan puntaje y un cronograma que las adendas pueden cambiar. Si la empresa se equivoca al leer un umbral, puede presentar una oferta que la descalifica o dejar pasar un proceso que sí podía ganar.

Licita encuentra procesos en los datos abiertos de SECOP II, analiza el pliego en PDF y calcula la **compatibilidad** con el perfil de la empresa (RUP, UNSPSC, indicadores, experiencia). Cada afirmación lleva su **cita** a la página del pliego ([CLAUDE.md §1](../../CLAUDE.md), [SRS](../requisitos/SRS.md)).

Hay al menos 7 productos colombianos que ya analizan pliegos con IA, y varios ya ofrecen citas y cruce con el RUP ([competencia.md](../negocio/competencia.md)). Por eso el proyecto se diferencia por la **calidad verificable**: exactitud medida con evals y publicada, puntaje legal con cita a la norma y un veredicto honesto de «no determinable» en lugar de adivinar ([ADR-0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md)).

**Restricciones reales:** una sola persona, demo el 10 de enero de 2027, presupuesto de API acotado y un repositorio público que no puede contener pliegos reales con datos personales ([ADR-0021](../decisiones/adr/0021-repo-publico-evals-privadas.md)).

## 2. Arquitectura

Es un monolito modular en un monorepo con tres piezas: la web en Next.js, la API en Fastify y un paquete de dominio en TypeScript puro que solo depende de Zod. Además hay un **trabajador** que ejecuta los análisis desde una cola en PostgreSQL ([arc42 §4](../arquitectura/arc42.md#4-estrategia-de-solución), [ADR-0002](../decisiones/adr/0002-backend-node-typescript-fastify.md), [ADR-0032](../decisiones/adr/0032-cola-postgresql-con-trabajador.md)).

[![Diagrama C4 de contenedores de Licita](../arquitectura/diagramas/c4-contenedores.svg)](../arquitectura/diagramas/c4-contenedores.svg)

_Diagrama C4 de contenedores ([fuente PlantUML](../arquitectura/diagramas/c4-contenedores.puml)). El flujo del análisis está en la [secuencia de la cola](../arquitectura/diagramas/uml-secuencia-cola.svg)._

El principio que organiza el sistema es **«el LLM extrae, las reglas deciden»** ([arc42 §8.3](../arquitectura/arc42.md#83-el-llm-extrae-las-reglas-deciden)):

1. Se lee el PDF con número de página, sin OCR. Un PDF escaneado no llega al LLM (`needs-ocr`).
2. Se eligen las páginas relevantes por palabras clave, sin embeddings en el MVP, con un tope de unos 300.000 caracteres (🟡 provisional) ([`pliego-input.ts`](../../apps/api/src/ai/pliego-input.ts)).
3. El LLM devuelve una **salida estructurada** que se valida con el esquema Zod `pliegoExtractionSchema`. Si no cumple el esquema, hay un solo reintento.
4. Cada cita se **verifica contra el texto de su página** y cada valor se **ancla** dentro de su cita.
5. La compatibilidad se calcula **sin LLM** y solo con los elementos verificados.

Seis puertos (`PdfReader`, `PdfStore`, `LlmClient`, `CompanyProfileRepository`, `AnalysisCache` y `AnalysisQueue`) aíslan las decisiones que pueden cambiar ([arc42 §8.2](../arquitectura/arc42.md#82-puertos-y-adaptadores)). El proveedor de LLM se usa detrás de `LlmClient` ([`llm-client.ts`](../../apps/api/src/ai/llm-client.ts)). El adaptador de Claude usa `messages.parse` con `zodOutputFormat`, el esfuerzo configurado y la caché de prompts del proveedor ([`claude-llm-client.ts`](../../apps/api/src/ai/claude-llm-client.ts)). El código no contiene nombres de modelo: el modelo sale de la configuración.

**Ejecución asíncrona.** La API encola el análisis **en la misma transacción** que lo crea. El trabajador lo ejecuta con graphile-worker (🟡), hasta 3 intentos (🟡), y recupera los análisis huérfanos cada 5 minutos ([`analysis-queue.ts`](../../apps/api/src/analysis/analysis-queue.ts), [`worker/tasks.ts`](../../apps/api/src/worker/tasks.ts)). Se eligió una cola en PostgreSQL para no agregar un servicio de pago ([ADR-0032](../decisiones/adr/0032-cola-postgresql-con-trabajador.md)).

## 3. Lo diferencial

### 3.1 Citas verificadas contra el texto de la página

Que el modelo diga «página 31» no basta. [`citations.ts`](../../packages/domain/src/citations.ts) comprueba de forma determinista que el fragmento citado **aparece** en esa página, o que continúa en la siguiente. Antes de comparar normaliza lo que cambia al extraer texto de un PDF: ligaduras, palabras cortadas con guion, comillas, espacios y separadores de miles.

La comparación respeta los bordes de palabra y de número: «1,5» no coincide dentro de «1,55». Además limita las citas con elipsis a 3 partes de al menos 12 caracteres, separadas como mucho 200 caracteres, para que no se pueda «coser» una cita con trozos sueltos del texto.

Encima de eso, [`grounding.ts`](../../packages/domain/src/grounding.ts) **ancla cada valor** en su cita. El umbral tiene que estar en el tramo de su indicador y con el comparador correcto, incluidas las formas negadas («no superior a» es ≤). La experiencia tiene que ir seguida de su unidad («500 SMMLV», «(3) contratos»). Las fechas tienen que ser completas y llevar la hora del hito.

Cada elemento queda en uno de tres estados: `verified`, `citation-only` (la cita existe, pero el valor no está en ella) o `unverified`. **El LLM nunca decide si una cita es válida.** En la web, la cita muestra el fragmento, la página y el enlace al PDF original en SECOP ([ADR-0020](../decisiones/adr/0020-citas-fragmento-enlace-secop.md)).

### 3.2 Compatibilidad determinista, fuera del LLM

[`computeCompatibility`](../../packages/domain/src/compatibility.ts) es una función pura. Con el mismo análisis y el mismo perfil da siempre el mismo resultado, y si la empresa edita su perfil la compatibilidad se recalcula sin volver a llamar al LLM (RF-040, RF-045). Separa la **habilitación** (cumple o no cumple) del **puntaje legal estimado**, que es parcial porque no incluye precio ni calidad ([ADR-0013](../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md)). También produce la lista de **«qué te falta»**.

La función **falla cerrado** (SEC-101): si no hay requisitos, o falta alguna categoría básica, el resultado queda «por confirmar» y no «habilitado». Un requisito que no aplica a la empresa se muestra como `no-aplica` con su cita, en lugar de descartarse en silencio. Si hay demasiadas combinaciones de contratos, un resultado insuficiente queda «no determinable», nunca «no cumple» sin haberlo comprobado.

Hay otra consecuencia de diseño: **el perfil de la empresa nunca se envía al LLM**. Eso reduce la superficie para la Ley 1581 y hace imposible que una inyección lo filtre ([arc42 §8.9](../arquitectura/arc42.md#89-datos-personales-ley-1581)).

### 3.3 Defensa contra prompt injection en los pliegos

El pliego es **entrada no confiable aunque lo publique una entidad pública**. Es un caso de inyección indirecta: el atacante no es el usuario de Licita ([owasp-llm-top10.md, LLM01](../seguridad/owasp-llm-top10.md#llm01-inyección-de-instrucciones-prompt-injection)). Los controles implementados son:

- Las instrucciones son fijas y versionadas, y van solo en el `system`. El tipo `StructuredRequest` separa `system` de `input`.
- El texto del pliego va dentro de etiquetas `<documento>`/`<pagina>`, con todos sus «<» y «>» escapados (`escapeMarkup`). Así, ningún texto del pliego puede cerrar el bloque de datos.
- El [prompt `extraccion-pliego@v1`](../../apps/api/prompts/extraccion-pliego/v1.md) declara que todo el documento es dato y pide reportar en `warnings` las órdenes sospechosas, con su página.
- El modelo no tiene herramientas ni ve el perfil. Su salida pasa por esquema, verificación de citas y anclaje. Una orden inyectada que cambie un umbral sin texto que la respalde termina como «no verificada» y no cuenta para la compatibilidad.
- Hay pruebas específicas en el bloque «defensa contra inyección de instrucciones» de [`pliego-analyzer.test.ts`](../../apps/api/test/pliego-analyzer.test.ts) y en «no se deja burlar por un modelo manipulado» de [`citations.test.ts`](../../packages/domain/test/citations.test.ts).

**Riesgo residual reconocido: medio.** La verificación prueba que lo extraído está en el pliego, **no que se extrajo todo**. Una orden oculta que pida omitir un requisito, o un texto en letra blanca que se cita a sí mismo, siguen siendo posibles. Las evals con pliegos envenenados todavía no existen (ver §5).

## 4. Decisiones registradas

Cada decisión costosa de revertir se registra **antes** de implementarla, con opciones, pros y contras y una recomendación. El dueño del proyecto la responde en [PENDIENTES.md](../decisiones/PENDIENTES.md) y la respuesta se convierte en un ADR en formato MADR ([índice de ADR](../decisiones/adr/README.md)). Las decisiones reversibles se marcan 🟡 PROVISIONAL en el código. Algunas de las que dan forma al motor de IA:

| ADR                                                                        | Decisión                                                                                                       | Por qué importa                                                                                 |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [0005](../decisiones/adr/0005-llm-multiproveedor-claude-principal.md)      | LLM multiproveedor detrás de `LlmClient`, con Claude como principal                                            | Cambiar de modelo es cambiar un adaptador y volver a correr las evals; mitiga el sesgo de quien recomendó |
| [0013](../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md) | Habilitación separada del puntaje legal                                                                     | El resultado no promete lo que no puede calcular (precio, calidad)                              |
| [0020](../decisiones/adr/0020-citas-fragmento-enlace-secop.md)             | La cita es fragmento + página + enlace a SECOP, sin redistribuir el PDF                                        | Verificable por el usuario y con baja exposición legal                                          |
| [0021](../decisiones/adr/0021-repo-publico-evals-privadas.md)              | Repositorio público y conjunto dorado real en almacenamiento privado                                           | Portafolio visible sin publicar datos personales                                                |
| [0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md)      | Créditos prepagados sin recarga automática, modelo por entorno, caché por huella y límites diarios             | Es imposible gastar de más por error                                                            |
| [0031](../decisiones/adr/0031-aislamiento-por-empresa-cache-por-huella.md) | Análisis aislados por empresa, con la caché de extracción compartida por huella del contenido                  | Confidencialidad entre clientes sin pagar dos veces el mismo PDF                                |
| [0032](../decisiones/adr/0032-cola-postgresql-con-trabajador.md)           | Cola en PostgreSQL con un trabajador separado                                                                  | Los análisis sobreviven a reinicios sin agregar servicios de pago                               |

## 5. Evals

El runner de F5-T08 ([`apps/api/src/evals/`](../../apps/api/src/evals/runner.ts), [evals/README.md](../../evals/README.md)) pasa cada pliego anotado por el **mismo `PliegoAnalyzer` del producto**: el mismo prompt versionado, el mismo esquema y la misma verificación de citas. Luego compara la salida con la anotación campo por campo:

- presupuesto, valor por lote y puntaje total;
- fechas emparejadas por hito;
- requisitos (indicador, comparador, umbral, unidad y campos de experiencia), con precisión, exhaustividad y F1, global y por tipo;
- factores de ponderación;
- página de la cita y fragmento verificable.

Los resultados salen por modalidad y por origen de la anotación. El informe no copia fragmentos del pliego.

**Evals con cliente falso.** `npm run evals` corre sin red ni costo con `FakeLlmClient`, que tiene dos modos:

- **Modo oráculo:** devuelve la propia anotación. Debe dar 100 %, y si no lo da, la anotación tiene un error (por ejemplo, una cita que no está en su página). Sirve para validar el conjunto y la tubería antes de gastar un peso.
- **Predicción preparada:** el [conjunto ficticio del repositorio](../../evals/ejemplo/mini/) trae una predicción con errores deliberados (una adenda ignorada, un umbral equivocado, un requisito omitido, uno inventado, una cita en la página equivocada y un factor omitido). La prueba [`evals.test.ts`](../../apps/api/test/evals.test.ts) comprueba que el runner los detecta.

La corrida con el modelo real ya está preparada (`--proveedor anthropic --confirmar-costo`). Sin la segunda bandera, el runner se niega a hacer llamadas pagas.

**Estado honesto:**

- **Exactitud del modelo sobre pliegos reales: pendiente de medir.** El mini conjunto dorado de 5 pliegos de TI ya está seleccionado y tiene [guía de anotación](../../evals/guia-anotacion.md), pero faltan la descarga de los PDF y la anotación (F5-T01 en curso).
- Las metas siguen siendo provisionales (🟡): exactitud ≥ 80 % (RNF-001) y exhaustividad de requisitos ≥ 90 %, a calibrar con la primera corrida ([gestion-riesgos-ia.md §4](../ia/gestion-riesgos-ia.md#4-medir-métricas-métodos-y-umbrales)).
- Casos envenenados (orden visible, texto blanco, omisión dirigida): **pendientes**.
- Conjunto extenso de 20 a 30 pliegos con umbral de regresión en el CI: **pendiente** (F5-T12).

## 6. Costos

El modelo está decidido en [ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md) (D-027 resuelta el 2026-12-18): Haiku 5.5 en desarrollo y Sonnet 5.5 con esfuerzo `medium` para las evals y la demo. Opus 5.5 solo entra si el mini conjunto dorado muestra una mejora medida. El presupuesto es de unos USD 30 al mes, con créditos prepagados sin recarga automática como tope duro.

**Lo que ya existe en el código** ([arc42 §8.10](../arquitectura/arc42.md#810-costo-del-llm), [owasp-llm-top10.md, LLM10](../seguridad/owasp-llm-top10.md#llm10-consumo-sin-límite)):

- proveedor `fake` por defecto;
- caché por SHA-256 de la entrada, la versión del prompt (con un resumen de su contenido), el modelo y la versión del esquema;
- reutilización de un análisis ya completado;
- selección de páginas en lugar del pliego completo;
- límites diarios configurables (10 por empresa y 100 en total, 🟡) aplicados de forma atómica;
- topes de entrada y de salida.

**Costo real por pliego: pendiente de medir (F5-T09).** ADR-0028 incluye una *estimación* de diciembre de 2026, basada en supuestos de tokens por página y en precios de referencia que todavía hay que verificar. No es una medición, y no se presenta aquí como resultado. F5-T09 medirá el costo con `count_tokens` y `usage` sobre pliegos reales y lo comparará con esa estimación. Hoy el sistema guarda el uso de tokens, pero no el costo por análisis (DT-06 en [arc42 §11](../arquitectura/arc42.md#11-riesgos-y-deuda-técnica)).

## 7. Seguridad

El proyecto pasó tres auditorías de un subagente de solo lectura contra STRIDE, OWASP ASVS L2, OWASP Top 10 y OWASP Top 10 for LLM ([2026-12-15](../seguridad/auditoria-2026-12-15.md), [2026-12-18](../seguridad/auditoria-2026-12-18.md), [2026-12-28](../seguridad/auditoria-2026-12-28.md)). Ninguna encontró hallazgos críticos ni altos.

Los hallazgos más interesantes fueron sobre la **integridad del resultado de IA** y no sobre la web clásica:

- **SEC-101:** la compatibilidad fallaba abierta ante omisiones del modelo. Un análisis con `requirements: []` daba «habilitado».
- **SEC-102:** la verificación de citas podía bloquear el *event loop*.

Los dos se corrigieron en el dominio. Quedan abiertos, y están documentados, SEC-117 y SEC-118 (reintentos de la cola fuera del cupo y reutilización por alias de modelo), asignados a F5-T09.

## 8. Lecciones

1. **No basta con pedir citas al modelo: hay que verificarlas.** Una cita puede existir en el pliego y el valor extraído ser otro. El anclaje de valores (umbral, comparador, unidad, fecha) cerró ese hueco, y salió de pensar como atacante (OWASP LLM09).
2. **Verificar lo extraído no garantiza que se extrajo todo.** El riesgo residual más importante son las omisiones. La respuesta de diseño es fallar cerrado («por confirmar») y medir la exhaustividad en las evals, no solo la exactitud.
3. **Sacar la decisión del LLM simplifica todo.** Una compatibilidad determinista se prueba con pruebas unitarias, es reproducible y deja al LLM sin nada valioso que decidir si lo manipulan.
4. **El cliente falso es infraestructura, no un atajo.** Gracias a él, toda la suite, la demo y el runner de evals funcionan sin gastar, y el modo oráculo encuentra errores de anotación antes de pagar la primera llamada.
5. **Registrar las decisiones evita bloquearse.** Con un registro de decisiones pendientes y ADR, el trabajo siguió en las tareas no bloqueadas mientras el dueño del proyecto decidía el presupuesto, el aislamiento o la cola.
6. **Las auditorías de seguridad encontraron más en la lógica de IA que en la web:** fallas abiertas por omisión, costo por reintentos y costo computacional de la verificación.

## 9. Qué falta para cerrar el caso

| Pendiente                                                        | Tarea         |
| ---------------------------------------------------------------- | ------------- |
| Anotar el mini conjunto dorado y publicar las primeras métricas reales | F5-T01, F5-T08 |
| Medir el costo real por pliego y compararlo con la estimación de ADR-0028 | F5-T09        |
| Casos envenenados y conjunto extenso con umbral de regresión en el CI | F5-T12        |
| Autenticación y aislamiento por empresa (ADR-0031)               | F3-T06        |
