# Personas y mapa de viaje

> **Tarea:** F1-T05 · **Versión:** 1.0 (borrador, 2026-12-19) · **Autor:** analista de negocio (Claude) · **Revisión:** pendiente de Santiago
>
> **Depende de:** [dominio.md](../negocio/dominio.md) (F1-T01). **Alimenta a:** BPMN «as-is» y «to-be» (F1-T06), historias de usuario (F1-T07) y SRS completo (F1-T09).
>
> **Qué es y qué no es.** Las tres personas son **arquetipos ficticios** construidos a partir del dominio, el análisis de competencia y los requisitos del MVP. **No se ha entrevistado a nadie todavía.** Los nombres de pila son inventados y no se nombra ninguna empresa. Todo lo que no sale de una fuente citada se marca como **supuesto `S-P-nn`, por validar con entrevistas** (lista en la §8). No se usan cifras de mercado sin fuente.

---

## Índice

1. [Resumen de las personas](#1-resumen-de-las-personas)
2. [Persona G: gerente de pyme](#2-persona-g-gerente-de-pyme)
3. [Persona A: analista de licitaciones de la pyme](#3-persona-a-analista-de-licitaciones-de-la-pyme)
4. [Persona C: consultora de licitaciones](#4-persona-c-consultora-de-licitaciones)
5. [Mapa de viaje del flujo principal](#5-mapa-de-viaje-del-flujo-principal)
6. [Diferencias de la consultora y encaje con ADR-0027](#6-diferencias-de-la-consultora-y-encaje-con-adr-0027)
7. [Trazabilidad persona → necesidad → requisito](#7-trazabilidad-persona--necesidad--requisito)
8. [Supuestos por validar con entrevistas](#8-supuestos-por-validar-con-entrevistas)
9. [Decisiones detectadas](#9-decisiones-detectadas)
10. [Fuentes](#10-fuentes)

---

## 1. Resumen de las personas

| | **G — «Claudia», gerente** | **A — «Andrés», analista de licitaciones** | **C — «Mónica», consultora** |
|---|---|---|---|
| Rol | Gerente general, socia y representante legal | Analista comercial que prepara las ofertas | Asesora independiente de varias pymes de TI |
| Relación con Licita | **Decide** si la empresa se presenta | **Opera** el flujo completo (busca, carga, revisa) | Opera el flujo **para varias empresas cliente** |
| Pregunta que quiere responder | «¿Nos presentamos o no, y qué riesgo corremos?» | «¿Cumplimos todo? ¿Qué nos falta y dónde lo dice el pliego?» | «¿A cuál de mis clientes le sirve este proceso, y qué le falta a cada uno?» |
| Tiempo que le dedica | Minutos por proceso (supuesto S-P-01) | Horas por proceso hoy (supuesto S-P-02) | Muchas horas a la semana, repartidas entre clientes (supuesto S-P-03) |
| Prioridad de diseño en el MVP | Secundaria: consume el resultado | **Primaria** 🟡 PROVISIONAL (es quien ejecuta CU-02 a CU-07) | Secundaria: el MVP maneja una empresa ([ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md)) |

El SRS ya reconoce a las tres como usuarios ([SRS §2.3](SRS.md#23-usuarios-y-otros-interesados)). Las tres trabajan en el **sector TI** (UNSPSC 43 y 81, [ADR-0006](../decisiones/adr/0006-alcance-mvp-sector-tecnologia.md)) y en las modalidades del MVP: licitación pública, selección abreviada de menor cuantía, concurso de méritos y mínima cuantía ([ADR-0012](../decisiones/adr/0012-modalidades-mvp.md)).

**Fuera de foco (anti-personas).** Grandes empresas con área jurídica y de licitaciones propia; contratistas de obra pública (capacidad residual, documentos tipo); personas naturales que buscan contratos de prestación de servicios, que se adjudican por **contratación directa** y quedan fuera del análisis ([ADR-0012](../decisiones/adr/0012-modalidades-mvp.md); [dominio.md §2.2](../negocio/dominio.md#22-modalidades)).

---

## 2. Persona G: gerente de pyme

### 2.1 Contexto

- **«Claudia», 45-55 años**, socia fundadora y gerente general de una **pequeña empresa de desarrollo de software y soporte** en una ciudad capital intermedia. Es la **representante legal**: firma la oferta, la carta de presentación y aprueba las garantías.
- Tamaño de la empresa: pequeña según el criterio de ingresos del Decreto 957 de 2019 ([dominio.md §7](../negocio/dominio.md#7-glosario-ampliado), **⚠ por verificar** los valores). Planta de 15 a 40 personas (**supuesto S-P-04**).
- El Estado es un cliente importante, pero no el único (**supuesto S-P-05**). La empresa tiene **RUP vigente** con clases UNSPSC de servicios informáticos (familia 8111) y de software (familia 4323) ([dominio.md §5.2](../negocio/dominio.md#52-clasificador-unspsc)).
- Se presenta sobre todo a **selección abreviada de menor cuantía** y **concurso de méritos** (consultorías de TI), a veces a licitaciones y a mínima cuantía (**supuesto S-P-06**; coherente con el volumen observado: de 333 procesos de TI abiertos en las modalidades del MVP, 116 son de menor cuantía y 114 de concurso de méritos, [fuentes-secop.md §4](../datos/fuentes-secop.md#4-volumen-observado-2026-12-14)).

### 2.2 Objetivos

1. Ganar contratos públicos rentables **sin arriesgar** la empresa (garantías, multas, contratos que no puede ejecutar).
2. No gastar horas del equipo en procesos donde **no quedará habilitada**.
3. Aprovechar los beneficios legales de su empresa (mipyme, y si aplica, empresa de mujeres) que suman puntaje ([dominio.md §4.3](../negocio/dominio.md#43-factores-de-ponderación)).
4. Mantener el RUP al día para no perder oportunidades (renovación antes del quinto día hábil de abril; firmeza a los 10 días hábiles, [dominio.md §5.1](../negocio/dominio.md#51-registro-único-de-proponentes-rup)).

### 2.3 Tareas frecuentes

- Revisar, a partir de un resumen del analista, si la empresa se presenta (decisión de «vamos o no vamos»).
- Aprobar el precio de la oferta y el margen.
- Firmar documentos y autorizar la expedición de la garantía de seriedad.
- Decidir si se asocia con otra empresa en **consorcio o unión temporal** para completar experiencia o indicadores (fuera del MVP, [ADR-0014](../decisiones/adr/0014-proponentes-plurales-fuera-del-mvp.md)).
- Pedir al contador los estados financieros del año para renovar el RUP.

### 2.4 Frustraciones actuales

- **No tiene tiempo de leer pliegos.** Depende del resumen del analista y no puede comprobarlo sin volver al PDF (supuesto S-P-01).
- **Se entera tarde de que no cumplía.** Un índice de endeudamiento por encima del máximo, o experiencia sin la clase UNSPSC exigida, aparece cuando el equipo ya invirtió horas en la oferta o en el informe de evaluación (supuesto S-P-07).
- **Las reglas de puntaje legal no son obvias**: cuánto suma ser mipyme (hasta 0,25 %), empresa de mujeres (hasta 0,25 %), servicios nacionales (10 % a 20 % del total) o cuánto resta una multa del último año (2 %) ([dominio.md §4.3](../negocio/dominio.md#43-factores-de-ponderación)).
- **Las adendas cambian las reglas a última hora.** En licitación pueden expedirse hasta 3 días hábiles antes del cierre y en menor cuantía hasta el día hábil anterior ([dominio.md §2.2](../negocio/dominio.md#22-modalidades)).
- **Desconfía de las herramientas que «prometen»**: un «sí cumple» sin respaldo le parece peligroso porque la responsabilidad de la oferta es suya (supuesto S-P-08).

### 2.5 Cómo decide si se presenta

1. **Compuerta de habilitación**: si un habilitante sustancial no se cumple y no se puede subsanar ni cubrir con un socio, no se presenta ([dominio.md §8.2.1](../negocio/dominio.md#82-cálculo-del-score-de-compatibilidad)).
2. **Capacidad de ejecución**: equipo disponible, plazo, ubicación de la ejecución.
3. **Economía**: presupuesto oficial frente al costo estimado; garantías y pólizas.
4. **Probabilidad de ganar**: puntaje legal que puede sumar y competencia probable por precio y calidad (Licita solo estima la parte legal, [ADR-0013](../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md)).
5. **Tiempo para preparar la oferta** hasta el cierre.

Los criterios 2, 3 y la competencia por precio y calidad dependen de información que Licita no tiene: el producto **informa** la decisión, no la toma.

### 2.6 Nivel digital

Medio. Usa correo, WhatsApp, hojas de cálculo y la banca en línea; entra poco a SECOP II, normalmente para firmar o revisar el estado de la oferta (supuesto S-P-09). Lee en el celular, pero decide en el computador.

### 2.7 Qué le haría confiar en una IA

- Un **resultado separado y claro**: «habilitación estimada» por un lado y «puntaje legal parcial» por el otro, con la advertencia de que no incluye precio ni calidad ([ADR-0013](../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md); RF-042, RF-043).
- Que el sistema diga **«no determinable»** cuando no puede saberlo, en vez de adivinar un «cumple» ([ADR-0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md); RF-041).
- Una **exactitud medida y publicada**, con fecha y conjunto de datos, por modalidad (ADR-0025; RNF-001).
- El aviso explícito de que es una estimación y no asesoría jurídica (RNF-040).
- Que sus datos financieros **no salgan** con el nombre de la empresa (seudonimización al LLM, RNF-027).

### 2.8 Criterios de éxito medibles

Metas iniciales 🟡 PROVISIONAL (sin línea base; se calibran con entrevistas y con la demo):

| Criterio | Meta | Cómo se mide |
|---|---|---|
| Tiempo para decidir «vamos o no vamos» desde que el analista carga el pliego | ≤ 1 día hábil | Registro de fechas en un piloto (hoy no hay requisito que lo mida; hueco H-05) |
| Ofertas rechazadas por un habilitante financiero o de experiencia que Licita marcó *Cumple* | 0 | Seguimiento de los informes de evaluación en un piloto |
| Lectura propia por proceso | ≤ 10 minutos (resumen, habilitación, «qué te falta») | Prueba de usabilidad (relacionado con RNF-017) |

---

## 3. Persona A: analista de licitaciones de la pyme

### 3.1 Contexto

- **«Andrés», 28-38 años**, analista comercial o coordinador de licitaciones en una pyme de TI (pequeña o mediana). Es **la única persona**, o una de dos, dedicada a licitaciones (supuesto S-P-10).
- Formación administrativa, contable o de ingeniería. Conoce el Decreto 1082 «de oído» y por experiencia, no por formación jurídica (supuesto S-P-11).
- Coordina con el contador (indicadores del RUP), con el líder técnico (perfiles del personal, certificaciones) y, a veces, con un abogado externo.

### 3.2 Objetivos

1. Encontrar cada semana los procesos de TI donde la empresa tiene opción, **sin revisar cientos a mano**.
2. Saber rápido **qué exige el pliego** y **qué le falta a la empresa**, con la página exacta para justificarlo ante la gerente.
3. Preparar ofertas completas, sin omitir un formato o un documento que descalifique.
4. No perderse un hito: observaciones, manifestación de interés (3 días hábiles en menor cuantía), audiencias, cierre ([dominio.md §2.2](../negocio/dominio.md#22-modalidades)).

### 3.3 Tareas frecuentes

- Buscar procesos en SECOP II por palabras clave, entidad y código UNSPSC.
- Descargar pliego, estudios previos, anexo técnico, formatos y adendas, y leerlos. Los habilitantes y factores **están repartidos** entre varios documentos, a veces en Word o Excel ([dominio.md §8.1.1](../negocio/dominio.md#81-extracción-con-ia-pliegos-y-adendas)).
- Armar una **lista de verificación en hoja de cálculo**: indicador por indicador, contrato por contrato del RUP (supuesto S-P-12).
- Convertir valores: presupuesto en COP a SMMLV con el salario del año correcto; códigos de producto (8 dígitos) a clase (6 dígitos significativos) para comparar con la experiencia del RUP ([dominio.md §5.2 y §8.2.2-3](../negocio/dominio.md#82-cálculo-del-score-de-compatibilidad)).
- Presentar observaciones al proyecto de pliego cuando un requisito parece desproporcionado.
- Subsanar documentos tras el informe de evaluación, cuando la modalidad lo permite (no en mínima cuantía, [dominio.md §2.2](../negocio/dominio.md#22-modalidades)).

### 3.4 Frustraciones actuales

- **Pliegos largos y heterogéneos.** En TI no se encontró un documento tipo, así que cada entidad redacta a su manera ([dominio.md §1.2](../negocio/dominio.md#12-documentos-de-colombia-compra-eficiente-cce-aplicables), **⚠ por verificar**). Que un pliego de TI con anexos supere las 100 páginas es **supuesto S-P-13** (el mini conjunto dorado F5-T01 lo medirá; el SRS usa 150 páginas como referencia en RNF-005).
- **Volumen.** Del 1 de noviembre al 14 de diciembre de 2026 se publicaron ≈ 6.430 procesos abiertos con UNSPSC 43 u 81, de los cuales 333 son de las modalidades del MVP y ≈ 68 % de los abiertos de TI son de **régimen especial**, con manuales propios ([fuentes-secop.md §4](../datos/fuentes-secop.md#4-volumen-observado-2026-12-14); medición propia sobre los datos abiertos de Colombia Compra Eficiente). Separar lo relevante toma tiempo.
- **Indicadores con trampas.** El endeudamiento se compara con «≤» y los demás con «≥»; la cobertura de intereses puede ser **indeterminada** si no hay gastos de intereses y la regla la fija el pliego; ya no aplica el «mejor año fiscal» ([dominio.md §4.2](../negocio/dominio.md#42-requisitos-habilitantes)).
- **Experiencia difícil de cuadrar**: número máximo de contratos, valor mínimo como porcentaje del presupuesto en SMMLV y cobertura «en al menos N de los códigos» frente a «en todos» ([dominio.md §8.1.4](../negocio/dominio.md#81-extracción-con-ia-pliegos-y-adendas)).
- **Firmeza del RUP**: si la empresa renovó hace poco, el RUP puede no estar en firme al cierre ([dominio.md §8.2.5](../negocio/dominio.md#82-cálculo-del-score-de-compatibilidad)).
- **Adendas y cambios de cronograma** que obligan a revisar todo de nuevo.
- **Descargar documentos de SECOP II es manual**, documento por documento (el portal bloquea los clientes automáticos, [ADR-0029](../decisiones/adr/0029-pdf-carga-manual-asistida.md)).
- **Los asistentes de IA genéricos** responden con seguridad, pero sin perfil persistente ni reglas legales deterministas, y a veces inventan (supuesto S-C2 de [competencia-detallada.md](../negocio/anexos/competencia-detallada.md)).

### 3.5 Cómo decide si recomienda presentarse

Prepara una **recomendación** para la gerente: lista de habilitantes con «cumple / no cumple / falta documento», brechas cuantificadas («liquidez 1,2; mínimo 1,5»), puntaje legal que puede sumar, fechas clave y esfuerzo estimado de la oferta. Si encuentra un *No cumple* sustancial, lo descarta o propone un socio. La decisión final es de la gerente.

### 3.6 Nivel digital

Alto. Usa SECOP II a diario, hojas de cálculo avanzadas, almacenamiento en la nube, correo y WhatsApp. Ha probado alertas por correo y asistentes de IA (supuesto S-P-14). Prefiere teclado y pantallas densas en información.

### 3.7 Qué le haría confiar en una IA

- **Cita con fragmento literal, número de página y enlace al documento en SECOP** en cada elemento ([ADR-0020](../decisiones/adr/0020-citas-fragmento-enlace-secop.md); RF-026, RF-032).
- Saber que la cita **fue verificada** contra el texto de esa página, y ver marcadas las que no (RF-027).
- Ver **qué dato del perfil se usó** en cada veredicto («contrato 3, clase 811115, 450 SMMLV») (RF-039).
- Cálculos **deterministas y reproducibles** de indicadores y experiencia, sin LLM (RF-040, RNF-002).
- **«No determinable»** y **«Requiere documento»** distinguidos de *No cumple* (RF-041; [dominio.md §8.2.7](../negocio/dominio.md#82-cálculo-del-score-de-compatibilidad)).
- Avisos cuando el pliego y los metadatos de SECOP no coinciden (RF-031) o cuando un puntaje legal extraído viola los topes de la norma (RF-029).

### 3.8 Criterios de éxito medibles

Metas iniciales 🟡 PROVISIONAL:

| Criterio | Meta | Cómo se mide |
|---|---|---|
| Tiempo de «buscar → cargar → ver "qué te falta"» sin entrenamiento | ≤ 10 minutos | RNF-017 (prueba con 2 personas) |
| Tiempo del análisis de un pliego de 150 páginas | ≤ 5 minutos (p95) | RNF-005 |
| Habilitantes del pliego que Licita encuentra | ≥ 80 % | RNF-001 (runner de evals) |
| Veredictos que el analista confirma al revisar la cita | ≥ 90 % | Piloto: muestreo manual (no hay requisito que lo registre; hueco H-09) |
| Pasos para comprobar una cita | Abrir el enlace y buscar la página indicada, sin buscar el documento | Inspección de RF-032 |

---

## 4. Persona C: consultora de licitaciones

### 4.1 Contexto

- **«Mónica», 35-50 años**, consultora independiente o socia de una firma pequeña de asesoría en contratación pública que atiende a **varias pymes de TI** (de 3 a 10 clientes, **supuesto S-P-03**).
- Cobra por propuesta, por mes o con comisión de éxito. **No hay tarifas públicas de mercado**; la única referencia con cifra es un servicio de *outsourcing* de USD 1.250–2.500 al año más 0,5 %–3 % si gana ([competencia-detallada.md §(e)](../negocio/anexos/competencia-detallada.md), fuente `[8]`).
- Tiene formación jurídica o mucha experiencia en el Decreto 1082. Arma **consorcios y uniones temporales** entre clientes para completar requisitos (supuesto S-P-15).
- Ya existen planes comerciales para consultores en el mercado (Licitta: 5 empresas; Licitarus: grupos empresariales, [competencia-detallada.md §5.1](../negocio/anexos/competencia-detallada.md)).

### 4.2 Objetivos

1. **Filtrar rápido** qué procesos vale la pena trabajar y para cuál cliente.
2. Atender **más clientes** con la misma capacidad.
3. Entregar a cada cliente un diagnóstico **defendible**, con cita al pliego y a la norma.
4. Mantener **separados y confidenciales** los datos de cada cliente.

### 4.3 Tareas frecuentes

- Revisar oportunidades para el conjunto de sus clientes.
- Para un mismo proceso, comparar la habilitación de **varios clientes** y proponer quién se presenta, o si conviene un consorcio.
- Mantener el perfil RUP de cada cliente (indicadores tras la renovación de abril, nuevos contratos).
- Redactar observaciones al proyecto de pliego y subsanaciones.
- Preparar o revisar la oferta completa.

### 4.4 Frustraciones actuales

- **Repetir la misma lectura** del pliego para cada cliente que podría presentarse.
- **Hojas de cálculo por cliente** que se desactualizan cuando el cliente renueva el RUP o firma contratos.
- **Responsabilidad profesional**: un error suyo puede costarle el cliente (supuesto S-P-16).
- **Confidencialidad**: sus clientes pueden competir entre sí en el mismo proceso.
- Herramientas pensadas para una sola empresa.

### 4.5 Cómo decide qué recomienda

Cruza el proceso con el perfil de cada cliente y recomienda: presentarse solo, presentarse en consorcio, presentar observaciones para que la entidad ajuste un requisito, o no presentarse. También decide si acepta el encargo según el esfuerzo y la probabilidad de éxito.

### 4.6 Nivel digital

Alto en SECOP II y en hojas de cálculo; medio en herramientas SaaS. Exige exportar y compartir resultados con el cliente (supuesto S-P-17).

### 4.7 Qué le haría confiar en una IA

- Todo lo de la persona A, más:
- **Puntaje legal con referencia a la norma** (Ley 816 de 2003, Decreto 1860 de 2021, Decreto 287 de 2026, Ley 2195 de 2022 art. 58; RF-043).
- **Exactitud publicada por modalidad**, para saber dónde revisar con más cuidado (ADR-0025; RNF-001).
- **Aislamiento verificable** entre empresas cliente ([ADR-0031](../decisiones/adr/0031-aislamiento-por-empresa-cache-por-huella.md)).
- Avisos claros en **régimen especial**, donde no aplica necesariamente el Decreto 1082 (RF-014, RF-046).

### 4.8 Criterios de éxito medibles

Metas iniciales 🟡 PROVISIONAL (post-MVP: requieren varias empresas en la interfaz):

| Criterio | Meta | Cómo se mide |
|---|---|---|
| Tiempo para evaluar un proceso para N clientes | El costo del segundo cliente en adelante es solo editar o elegir el perfil: sin nueva extracción ni costo de LLM | ADR-0031 (caché por huella); RF-045 (recálculo sin extraer) |
| Procesos que puede evaluar por semana | El doble que hoy (supuesto S-P-18, sin línea base) | Piloto con consultoras |
| Fugas de datos entre clientes | 0 | Pruebas de integración de F3-T06 (ADR-0031, confirmación 1) |

---

## 5. Mapa de viaje del flujo principal

### 5.1 Cómo leer el mapa

- Las **etapas 1 a 7** son el flujo pedido. La etapa 0 (perfil) es un requisito previo y la etapa 8 (seguimiento) muestra lo que pasa después.
- **Emoción**: «hoy» describe el proceso manual; «con Licita» es la esperada (ambas **supuesto S-P-19**). Escala de −2 (muy negativa) a +2 (muy positiva).
- **Cobertura del MVP**: **Sí**, **Parcial** o **No**, con los requisitos del [SRS](SRS.md). El MVP es una **demo local** sin cuentas, con una **empresa de ejemplo editable** (SRS S-01, S-04): la persona la ajusta para que se parezca a la suya.
- Persona principal de cada etapa: **A** (analista), con las diferencias de **G** y **C** al final de la fila.

### 5.2 Etapas

| # | Etapa | Acciones | Emoción hoy → con Licita | Puntos de dolor | Oportunidades | Cobertura del MVP |
|---|---|---|---|---|---|---|
| 0 | **Configurar el perfil** (previo) | Copiar del certificado RUP: indicadores, clases UNSPSC, contratos de experiencia en SMMLV, fechas de renovación y firmeza; marcar atributos de factores legales (mipyme, mujeres, discapacidad, multas, origen nacional). | −1 → 0 | El certificado RUP es largo; digitar contratos es tedioso; dudas sobre la cobertura de intereses indeterminada. | Validación por campo y ayuda contextual; recálculo inmediato al guardar; más adelante, cargar el PDF del RUP con IA ([ADR-0015](../decisiones/adr/0015-perfil-rup-manual-luego-pdf.md), fase B). | **Sí** (CU-06: RF-034 a RF-038, RNF-036). Carga del RUP en PDF: **No** (tarea por crear). **C**: un perfil por cliente, **No** en la interfaz (ADR-0027). |
| 1 | **Descubrir el proceso** | Buscar por texto, UNSPSC, presupuesto, ubicación, modalidad, régimen y fechas; descartar lo que no es de TI o no es analizable. | −1 → +1 | Volumen alto (≈ 6.430 procesos de TI abiertos en 6 semanas, [fuentes-secop.md §4](../datos/fuentes-secop.md#4-volumen-observado-2026-12-14)); falsos positivos de código UNSPSC; enterarse tarde. | Filtros combinables; marca de régimen especial y de «posiblemente fuera del sector»; **alertas** por perfil; señal de **convocatoria limitada a mipymes** ([dominio.md §8.2.8](../negocio/dominio.md#82-cálculo-del-score-de-compatibilidad)); filtro automático por las clases del propio RUP. | **Parcial.** Búsqueda y filtros: **Sí** (CU-02: RF-008 a RF-011; CU-01: RF-001, RF-004 a RF-006). Alertas: **No** (F5-T10, F6-T05). Filtro «mis clases» y «limitado a mipymes»: **No** (huecos H-01, H-02). |
| 2 | **Revisar la ficha** | Ver entidad, objeto, presupuesto, cierre, UNSPSC, ubicación y la lista de documentos; abrir el proceso en SECOP. | 0 → +1 | La ficha de SECOP II es densa; documentos duplicados; no se sabe cuál es el pliego vigente. | Lista de documentos sin duplicados y con tipo inferido; aviso de régimen especial; aviso de modalidad fuera del análisis; cierre tomado del pliego si falta en los metadatos. | **Sí** (CU-03: RF-012 a RF-016). |
| 3 | **Descargar y cargar el pliego** | Abrir el documento en SECOP, descargarlo en el navegador y subirlo a Licita asociándolo al documento de la lista. | −1 → −1 | **Fricción inevitable**: SECOP bloquea la descarga automática ([ADR-0029](../decisiones/adr/0029-pdf-carga-manual-asistida.md)); PDF escaneados sin texto; habilitantes en otro documento (estudios previos). | Ayuda breve para descargar; detección de PDF escaneado; reutilizar el PDF si ya se cargó (huella); más adelante, aviso de documento nuevo con enlace directo (ADR-0029). | **Sí** (CU-04: RF-017 a RF-021, RF-051). OCR: **No** (F5-T13). Varios documentos por análisis: **No** (S-05; hueco H-04). |
| 4 | **Análisis** | Pedir el análisis y esperar; revisar requisitos, factores, cronograma y presupuesto, cada uno con cita. | −2 → +1 | Hoy: horas de lectura (supuesto S-P-02). Con IA: miedo a que invente; espera sin saber el estado. | Estado visible (en cola, en proceso, completado, fallido); cita verificada en cada elemento; avisos de incoherencia con topes legales y con los metadatos; **exactitud publicada** visible junto al análisis. | **Sí** (CU-05: RF-022 a RF-033; RNF-005, RNF-008, RNF-010). Exactitud visible en la interfaz: **No** (hueco H-08). |
| 5 | **Revisar habilitación, puntaje legal y «qué te falta»** | Ver la habilitación estimada; ver el puntaje legal parcial; recorrer la lista de brechas ordenada; abrir las citas; editar el perfil para simular («¿y si actualizamos el RUP?»). | −1 → +2 | Hoy: cálculos manuales de SMMLV y UNSPSC; errores con «≤» y «≥»; firmeza del RUP olvidada. | Veredictos deterministas con dato del perfil y cita; *No determinable* honesto; brechas cuantificadas; recálculo al editar; advertencia de firmeza del RUP; umbrales diferenciales mipyme. | **Sí** (CU-07: RF-039 a RF-048; RNF-002, RNF-040). Simular un consorcio: **No** (ADR-0014). |
| 6 | **Decidir presentarse o no** | El analista resume y comparte con la gerente; la gerente decide; se registra la decisión y el motivo. | −1 → +1 | La gerente no tiene tiempo de revisar el PDF; el resumen se arma a mano en un correo o un chat. | Resumen compartible (enlace o exportación) con habilitación, puntaje legal, brechas y citas; estado del proceso en la empresa («evaluando», «nos presentamos», «descartado») y motivo. | **No** (huecos H-05, H-06). La decisión ocurre fuera de Licita. |
| 7 | **Preparar la oferta** | Reunir documentos jurídicos, técnicos y formatos; pedir la garantía; calcular el precio; cargar la oferta en SECOP II antes del cierre. | −2 → −1 | Formatos en Word o Excel; documentos olvidados; carrera contra el cierre; adendas de último momento. | Lista de documentos a reunir a partir de los *Requiere documento*; recordatorios de hitos del cronograma extraído; aviso de adenda. Redactar la oferta no está en el alcance. | **Parcial.** La lista «qué te falta» incluye los *Requiere documento* (RF-044) y el cronograma se extrae (RF-025). Lista de preparación, recordatorios y adendas: **No** (huecos H-07, H-03; F4-T06). |
| 8 | **Seguimiento** (posterior) | Revisar adendas, el informe de evaluación y subsanar; conocer la adjudicación. | −1 → −1 | Revisar todo de nuevo con cada adenda; plazos cortos de subsanación. | Detección de adendas en los metadatos y recálculo tras cargar la adenda (ADR-0029); análisis del informe de evaluación. | **No** (F4-T06; hueco H-03). |

### 5.3 Curva emocional (resumen)

| Etapa | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Hoy | −1 | −1 | 0 | −1 | −2 | −1 | −1 | −2 | −1 |
| Con Licita (MVP) | 0 | +1 | +1 | −1 | +1 | +2 | +1* | −1 | −1 |

\* Solo si el resumen sale de Licita; en el MVP se comparte fuera del producto.

**Lectura.** El mayor alivio está en las etapas 4 y 5, que son el núcleo del MVP. La etapa 3 queda negativa por diseño (carga manual, ADR-0029) y conviene suavizarla con la ayuda de RF-021. Las etapas 6 a 8 son las siguientes oportunidades, pero ampliar el alcance es una decisión 🔴 que no se toma aquí (§9).

### 5.4 Diferencias por persona en el viaje

| Etapa | G — gerente | C — consultora |
|---|---|---|
| 0 Perfil | No lo diligencia: lo delega al analista o al contador. Le importa que sea confidencial (RNF-027). | Mantiene **un perfil por cliente**. En el MVP solo hay una empresa (ADR-0027). |
| 1 Descubrir | No busca; recibe propuestas del analista o, después, alertas. | Busca para todos sus clientes a la vez; las alertas por cliente le sirven más que a nadie. |
| 3 Cargar | No participa. | Carga **una vez** el pliego y lo quiere para varios clientes: la caché por huella evita pagar de nuevo la extracción (ADR-0031). |
| 5 Revisar | Mira habilitación y puntaje legal; abre una o dos citas para comprobar. | Compara el resultado entre clientes y piensa en consorcios (fuera del MVP, ADR-0014). |
| 6 Decidir | **Decide.** Necesita un resumen de una pantalla. | Recomienda al cliente; necesita exportar un informe defendible. |

---

## 6. Diferencias de la consultora y encaje con ADR-0027

### 6.1 Qué la hace distinta

| Dimensión | Pyme (G y A) | Consultora (C) |
|---|---|---|
| Empresas que gestiona | Una | Varias (supuesto S-P-03) |
| Volumen de análisis | Bajo o medio | Alto: el mismo pliego frente a varios perfiles |
| Datos de terceros | Los propios | Perfiles de sus clientes: la consultora es **responsable** y Licita **encargada** (DP-18, LEG-28 de [tratamiento-datos.md](../legal/tratamiento-datos.md), ⚖ por validar con abogado) |
| Confidencialidad | Frente a otras pymes | También **entre sus propios clientes**, que pueden competir entre sí |
| Proponentes plurales | Ocasional | Frecuente (supuesto S-P-15); fuera del MVP (ADR-0014) |
| Entregable | Decisión interna | Informe para el cliente |
| Disposición a pagar | Por validar | Ya hay planes de pago para consultores en el mercado ([competencia-detallada.md §5.1](../negocio/anexos/competencia-detallada.md)) |

### 6.2 Encaje con las decisiones vigentes

- **[ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md) (resuelta: modelo listo, interfaz de una empresa).** La relación cuenta → empresas → usuarios con rol es justo la de la consultora: una cuenta, una empresa por cliente, y eventualmente un asistente con otro rol. En el MVP la interfaz maneja **una** empresa (RNF-035), así que la consultora solo puede probar el flujo con un cliente a la vez. El plan comercial para consultores se define en **F7-T01**.
- **[ADR-0031](../decisiones/adr/0031-aislamiento-por-empresa-cache-por-huella.md) (resuelta: híbrido).** Las cargas y los análisis cuelgan de cada empresa, y la caché de extracción es global por huella. Para la consultora esto significa que **el segundo cliente no paga** una nueva extracción del mismo PDF y que la compatibilidad se calcula siempre con el perfil propio de cada uno. Queda por definir en la interfaz si ella sube el PDF una vez para varios clientes o una vez por cliente (hueco H-10).
- **[ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md) (límites de 10 análisis por empresa y 100 por día).** Los límites por empresa encajan con varias empresas; el límite diario total puede quedarse corto para una consultora con muchos clientes. Ajustarlo es parte de los planes y límites (F7-T01, F7-T04), no de este documento.
- **[ADR-0014](../decisiones/adr/0014-proponentes-plurales-fuera-del-mvp.md) (proponentes plurales fuera del MVP).** Es la carencia que más afecta a la consultora; la simulación básica está prevista en F1-T09.
- **LEG-28 y DP-18.** Antes de ofrecer un plan para consultores se necesita la cláusula de encargo en los términos (F7-T05) y la respuesta del abogado a la pregunta 16 de [tratamiento-datos.md §9](../legal/tratamiento-datos.md).

### 6.3 Necesidades de la consultora para el plan post-MVP (insumo para F7-T01 y F1-T09)

1. Cambiar de empresa activa en la interfaz.
2. Evaluar **un proceso frente a varias empresas** de la cuenta y comparar resultados en una tabla.
3. Exportar el resultado por cliente, con citas.
4. Roles: consultora (todas las empresas) y usuario del cliente (solo la suya).
5. Alertas por empresa cliente.

Ninguna tiene requisito en el SRS del MVP (huecos H-10 a H-12).

---

## 7. Trazabilidad persona → necesidad → requisito

Personas: **G** gerente, **A** analista, **C** consultora. Cobertura: **Sí**, **Parcial**, **No** (en el MVP).

| ID | Necesidad | Personas | Requisitos y casos de uso | Cobertura | Nota |
|---|---|---|---|---|---|
| N-01 | Encontrar procesos de TI abiertos sin revisar SECOP a mano | A, C | CU-01, CU-02: RF-001 a RF-011, RF-049 | Sí | Ingesta bajo demanda por el operador; la programada es F4-T06 |
| N-02 | Descartar rápido lo que no aplica (otro sector, modalidad no analizable, régimen especial) | A, C | RF-004, RF-005, RF-006, RF-014, RF-015 | Sí | |
| N-03 | Ver los datos clave del proceso y sus documentos sin duplicados | A, C | CU-03: RF-012, RF-013, RF-016 | Sí | |
| N-04 | Llevar el pliego a Licita con poca fricción y sin violar las reglas de SECOP | A, C | CU-04: RF-017 a RF-021, RF-051; R-04 | Sí | Fricción reconocida en ADR-0029 |
| N-05 | Saber qué exige el pliego: habilitantes, factores, fechas y presupuesto | A, C | CU-05: RF-023, RF-024, RF-025 | Sí | Un PDF por análisis (S-05) |
| N-06 | Poder comprobar cada afirmación en el pliego (página y fragmento) | A, C, G | RF-026, RF-027, RF-032; ADR-0020 | Sí | |
| N-07 | Que la IA no invente: decir «no determinable» cuando no sabe | G, A, C | RF-027, RF-028, RF-041; RNF-025 | Sí | |
| N-08 | Saber si la empresa queda habilitada, separado del puntaje | G, A, C | CU-07: RF-039, RF-040, RF-042; RNF-002 | Sí | |
| N-09 | Saber cuántos puntos legales suma la empresa y por qué norma | G, C | RF-043, RF-029 | Sí | Parcial por diseño: sin precio ni calidad (ADR-0013) |
| N-10 | Saber qué le falta, cuantificado y en orden de impacto | G, A, C | RF-044 | Sí | |
| N-11 | Registrar el perfil RUP una vez y reutilizarlo | A, C | CU-06: RF-034 a RF-038; RNF-036 | Sí | Captura manual (ADR-0015) |
| N-12 | Simular cambios del perfil sin pagar un nuevo análisis | A, C | RF-045; RNF-010 | Sí | |
| N-13 | Alertas sobre RUP no en firme y umbrales mipyme | A, G | RF-047, RF-048 | Sí (Should) | Ver H-13 sobre mínima cuantía |
| N-14 | Confianza en la exactitud: cifras medidas y publicadas | G, C | RNF-001; ADR-0025 | Parcial | Se mide, pero la interfaz no la muestra (H-08) |
| N-15 | Que los datos de la empresa no se filtren ni lleguen al LLM con su nombre | G, C | RNF-027, RNF-042; ADR-0031 | Sí | Aislamiento entre empresas en F3-T06 |
| N-16 | Saber que es una estimación y no asesoría jurídica | G | RNF-040 | Sí | |
| N-17 | Interfaz en español de Colombia, accesible y rápida de aprender | G, A, C | RNF-014, RNF-015, RNF-016, RNF-017 | Sí | |
| N-18 | Recibir alertas de procesos compatibles | A, C | — (F5-T10, F6-T05) | No | Post-MVP |
| N-19 | Enterarse de las adendas y recalcular | A, C, G | — (F4-T06; ADR-0029) | No | Post-MVP; RF-031 solo compara con metadatos |
| N-20 | Analizar juntos pliego, estudios previos y anexos | A, C | — (S-05; F1-T09) | No | |
| N-21 | Compartir o exportar el resultado para decidir | G, C | — | No | H-05 |
| N-22 | Registrar el estado y la decisión por proceso | G, A | — | No | H-06 |
| N-23 | Preparar la oferta: lista de documentos y recordatorios de hitos | A | RF-025, RF-044 (parcial) | Parcial | H-07 |
| N-24 | Gestionar varias empresas y comparar un proceso entre ellas | C | RNF-035 (una empresa); ADR-0027 | No | F7-T01; H-10 |
| N-25 | Simular un consorcio o unión temporal | C, G | RF-030 (solo informativo); ADR-0014 | No | F1-T09 |
| N-26 | Cargar el certificado RUP en PDF | A, C | — (ADR-0015 fase B) | No | Tarea por crear |
| N-27 | Reportar un error de la IA | A, C | — | No | H-09 |

### 7.1 Huecos: necesidades sin requisito

Son insumo para las historias (F1-T07) y el SRS completo (F1-T09). **No amplían el MVP**: cualquier inclusión en el alcance es una decisión 🔴 de Santiago.

- **H-01** Filtrar la búsqueda por las **clases UNSPSC del propio perfil** («procesos de mis códigos»), y ordenar por cercanía al perfil. Personas A y C. Hoy RF-009 obliga a escribir el código a mano.
- **H-02** Mostrar y filtrar **convocatorias limitadas a mipymes** ([dominio.md §8.2.8](../negocio/dominio.md#82-cálculo-del-score-de-compatibilidad)). Persona A. Falta verificar si el dato está en los datos abiertos (⚠ por verificar en F4-T02).
- **H-03** **Adendas**: aviso de documento nuevo con enlace a SECOP, análisis de la adenda y recálculo de la compatibilidad. Personas A, C y G. Tarea F4-T06; sin RF en el SRS corto.
- **H-04** **Análisis consolidado** de varios documentos del proceso (pliego, estudios previos, anexo técnico). Personas A y C. S-05 lo deja para F1-T09.
- **H-05** **Resumen compartible** para la decisión (enlace interno o exportación) con habilitación, puntaje legal, brechas y citas. Personas G y C. Debe respetar ADR-0020 (solo fragmentos y enlace, nunca el PDF).
- **H-06** **Estado del proceso en la empresa** («evaluando», «nos presentamos», «descartado») con motivo y fecha. Personas G y A. Permitiría medir el criterio de éxito de G (§2.8).
- **H-07** **Lista de preparación de la oferta** derivada de los *Requiere documento* y **recordatorios** de hitos del cronograma extraído (observaciones, manifestación de interés, cierre). Persona A. Los recordatorios dependen de las alertas por correo (F5-T10).
- **H-08** **Mostrar la exactitud medida** del análisis en la interfaz (por tipo de elemento y modalidad, con fecha y conjunto), como pide el posicionamiento de [ADR-0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md). Personas G y C. Hoy solo está en el runner (RNF-001) y en el README.
- **H-09** **Reportar un error** en un elemento extraído o un veredicto («esta cita no dice eso»), para medir la confianza en el piloto y alimentar las evals. Personas A y C. Si el reporte guarda texto libre del usuario, revisar el tratamiento de datos.
- **H-10** **Varias empresas en la interfaz**: cambiar de empresa, evaluar un proceso frente a varias y decidir si un PDF cargado sirve para todas las empresas de la cuenta. Persona C. ADR-0027 y F7-T01.
- **H-11** **Roles** consultora / usuario del cliente y **alertas por empresa cliente**. Persona C. F3-T06, F5-T10, F7-T01.
- **H-12** **Exportar un informe por cliente** con citas. Persona C. Mismo límite de ADR-0020 que H-05.
- **H-13** **Mínima cuantía sin RUP**: en mínima cuantía no se exige RUP (Ley 1150, art. 6; [dominio.md §5.1](../negocio/dominio.md#51-registro-único-de-proponentes-rup)). El SRS no dice cómo se comportan RF-047 (firmeza del RUP) y la verificación de experiencia «vía RUP» en esa modalidad. Persona A. Conviene un criterio de aceptación explícito en F1-T09 (por confirmar con el ingeniero de IA y el pliego real).
- **H-14** **Medir el tiempo de decisión** (criterio de éxito de G) y la **tasa de veredictos confirmados** (criterio de A): no hay instrumentación ni requisito. Personas G y A. Depende de H-06 y H-09.

---

## 8. Supuestos por validar con entrevistas

Todos son **supuestos, por validar con entrevistas** (recomendado: 3 a 5 gerentes o analistas de pymes de TI y 2 o 3 consultoras). Las entrevistas tienen una decisión previa sobre datos personales (§9, DP-1).

| ID | Supuesto | Pregunta para la entrevista |
|---|---|---|
| S-P-01 | La gerente dedica minutos, no horas, a cada proceso y decide con el resumen del analista. | ¿Cómo decide hoy si se presentan? ¿Qué mira usted personalmente? |
| S-P-02 | Revisar un pliego de TI a mano toma horas. | ¿Cuánto tardó en revisar el último pliego, de principio a fin? |
| S-P-03 | Una consultora atiende de 3 a 10 pymes y dedica muchas horas semanales a revisar procesos. | ¿Cuántos clientes atiende? ¿Cuántos procesos revisa por semana? |
| S-P-04 | Una pyme de TI típica que licita tiene de 15 a 40 personas. | ¿Cuántas personas trabajan en la empresa y cuántas en licitaciones? |
| S-P-05 | El Estado es un cliente importante, pero no el único. | ¿Qué parte de sus ventas viene de contratos públicos? |
| S-P-06 | Se presentan sobre todo a menor cuantía y concurso de méritos. | ¿A qué modalidades se presentaron el último año? |
| S-P-07 | Descubrir tarde un habilitante no cumplido es frecuente y costoso. | ¿Les han rechazado o inhabilitado una oferta? ¿Por qué? |
| S-P-08 | La gerente desconfía de un «cumple» sin respaldo. | ¿Qué necesitaría ver para creerle a una herramienta? |
| S-P-09 | La gerente entra poco a SECOP II. | ¿Quién usa SECOP II en la empresa y para qué? |
| S-P-10 | La pyme tiene una o dos personas dedicadas a licitaciones. | ¿Quién prepara las ofertas? ¿Es su única tarea? |
| S-P-11 | El analista no tiene formación jurídica. | ¿Cómo resuelve las dudas sobre la norma? |
| S-P-12 | El analista usa una hoja de cálculo como lista de verificación. | ¿Puede mostrarnos (sin datos reales) cómo organiza la revisión? |
| S-P-13 | Un pliego de TI con anexos suele superar las 100 páginas. | Se mide con el mini conjunto dorado (F5-T01), no con entrevistas. |
| S-P-14 | El analista ya probó alertas o asistentes de IA. | ¿Qué herramientas ha probado? ¿Qué le gustó y qué no? |
| S-P-15 | Las consultoras arman consorcios con frecuencia. | ¿Qué parte de sus ofertas son en consorcio o unión temporal? |
| S-P-16 | El error de la consultora le cuesta el cliente. | ¿Qué pasa cuando una recomendación sale mal? |
| S-P-17 | La consultora necesita exportar y compartir resultados. | ¿Cómo entrega hoy el diagnóstico a sus clientes? |
| S-P-18 | Con Licita una consultora podría evaluar el doble de procesos. | Se mide en un piloto, no en la entrevista. |
| S-P-19 | Las emociones del mapa de viaje (§5.3). | ¿Cuál es la parte más frustrante del proceso? ¿Y la más satisfactoria? |

---

## 9. Decisiones detectadas

Ninguna se toma en este documento. Por instrucción de la tarea, este archivo es el único que se modifica: las entradas quedan aquí para que el orquestador las registre con `/registrar-decision` (🔴) o en la tabla «Provisionales» de [PENDIENTES.md](../decisiones/PENDIENTES.md) (🟡).

### 9.1 🔴 Bloqueantes (no tomadas)

| ID provisional | Decisión | Por qué es 🔴 | Opciones (resumen) | Qué bloquea |
|---|---|---|---|---|
| **DP-1** | **Cómo se hacen las entrevistas de validación** de las personas (§8) | Trata datos personales de forma nueva (nombre, cargo, empresa y opiniones de los entrevistados; Ley 1581 de 2012) | A) Notas sin grabación, anonimizadas al escribirlas, con consentimiento verbal y sin guardar contactos en el repo. Pro: mínimo tratamiento. Contra: menos detalle. B) Encuesta anónima en línea. Pro: más respuestas. Contra: requiere una herramienta externa (posible nuevo encargado) y da respuestas superficiales. C) Grabación con autorización escrita. Pro: máximo detalle. Contra: exige aviso, autorización y política de retención. Recomendación: A. | La validación de S-P-01 a S-P-19 y la versión 1.1 de este documento |
| — | Incluir en el alcance cualquiera de los huecos H-01 a H-14 | Alcance del MVP o del producto | Se decide en F1-T09 (MoSCoW) y F7-T01. No se propone una opción aquí. | F1-T07, F1-T09 |
| — | Alertas por WhatsApp (las ofrecen competidores, [competencia-detallada.md](../negocio/anexos/competencia-detallada.md)) | Nuevo proveedor, posible costo y número de celular como dato personal | Solo si se plantea; ADR-0022 cubre únicamente el correo. | F5-T10 |
| — | Plan y precio para consultoras | Precios | Ya asignado a F7-T01 por [ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md) y [ADR-0007](../decisiones/adr/0007-precios-freemium-cop.md); no requiere una nueva decisión ahora. | F7-T01 |

El segmento objetivo no genera una decisión nueva: [ADR-0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md) ya fijó el nicho de pymes de TI y dejó a las consultoras como posible giro (opción C) si F1-T11 lo justifica.

### 9.2 🟡 Provisionales (tomadas, reversibles)

| Decisión | Default elegido | Dónde | Revisar cuando |
|---|---|---|---|
| Persona principal para el diseño de la interfaz del MVP | Analista (A), porque es quien ejecuta CU-02 a CU-07; la gerente consume el resultado | §1 de este documento | Tras las entrevistas (DP-1) |
| Metas de los criterios de éxito de las personas | Las de §2.8, §3.8 y §4.8 (sin línea base) | §2.8, §3.8, §4.8 | Tras las entrevistas y el piloto |

---

## 10. Fuentes

Documentos del proyecto (consultados el 2026-12-19):

- [CLAUDE.md](../../CLAUDE.md), glosario §2 y regla de decisiones §3.
- [dominio.md](../negocio/dominio.md): modalidades y plazos (§2), habilitantes y factores (§4), RUP y UNSPSC (§5), implicaciones (§8). Sus fuentes normativas están en su §9: Ley 80 de 1993, Ley 1150 de 2007, Decreto 1082 de 2015, Ley 816 de 2003, Ley 2069 de 2020, Decreto 1860 de 2021, Ley 2195 de 2022, Decreto 287 de 2026, conceptos C-751 y C-1058 de 2026 de Colombia Compra Eficiente.
- [competencia.md](../negocio/competencia.md) y [anexos/competencia-detallada.md](../negocio/anexos/competencia-detallada.md): planes para consultores, referencia de honorarios (fuente `[8]`), supuestos S-C2 y S-C4.
- [fuentes-secop.md §4](../datos/fuentes-secop.md#4-volumen-observado-2026-12-14): volumen de procesos de TI abiertos, medición propia del 2026-12-14 sobre el conjunto «SECOP II - Procesos de Contratación» de datos.gov.co (Colombia Compra Eficiente, CC BY-SA 4.0).
- [tratamiento-datos.md](../legal/tratamiento-datos.md): DP-18, LEG-06, LEG-25, LEG-28.
- [SRS.md](SRS.md): RF-001 a RF-052, RNF-001 a RNF-042, CU-01 a CU-07, supuestos S-01 a S-07.
- ADR: [0006](../decisiones/adr/0006-alcance-mvp-sector-tecnologia.md), [0007](../decisiones/adr/0007-precios-freemium-cop.md), [0012](../decisiones/adr/0012-modalidades-mvp.md), [0013](../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md), [0014](../decisiones/adr/0014-proponentes-plurales-fuera-del-mvp.md), [0015](../decisiones/adr/0015-perfil-rup-manual-luego-pdf.md), [0020](../decisiones/adr/0020-citas-fragmento-enlace-secop.md), [0022](../decisiones/adr/0022-correo-transaccional-resend.md), [0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md), [0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md), [0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md), [0029](../decisiones/adr/0029-pdf-carga-manual-asistida.md), [0031](../decisiones/adr/0031-aislamiento-por-empresa-cache-por-huella.md).

No se usaron fuentes externas nuevas. No se citan cifras de DANE ni de Confecámaras: el tamaño de las empresas y del mercado queda como supuesto hasta tener una fuente o las entrevistas.
