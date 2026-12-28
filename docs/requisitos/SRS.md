# Especificación de requisitos de software (SRS) — MVP de Licita

> **Tarea:** F1-T08 · **Versión:** 1.0 (borrador, 2026-12-14) · **Norma:** ISO/IEC/IEEE 29148:2018 (contenido de una SRS, §9.6) · **Autor:** analista de negocio (Claude) · **Revisión:** pendiente de Santiago
>
> SRS **corto** del bloque «MVP 10-ene» de [PLAN.md](../PLAN.md). La ampliación con todos los requisitos candidatos, las historias de usuario y la priorización MoSCoW completa es la tarea post-MVP **F1-T09**.

---

## 1. Introducción

### 1.1 Propósito

Especificar, de forma verificable y trazable, qué debe hacer el MVP de Licita para la demo del **10 de enero de 2027**. Lectores: Santiago (dueño del producto y desarrollador), los subagentes de arquitectura, IA y QA (F2-T02, F2-T03, F2-T05, F5-*, F6-*) y los revisores del portafolio.

### 1.2 Alcance

Licita MVP es una aplicación web que corre **en local con Docker** y permite a una pyme de tecnología:

1. traer de los datos abiertos de SECOP II los procesos **abiertos del sector TI** (UNSPSC segmentos 43 y 81);
2. buscarlos y filtrarlos;
3. ver la ficha de un proceso con su lista de documentos y enlaces a SECOP;
4. **cargar a mano el PDF del pliego** (el PDF no se puede descargar en automático: [fuentes-secop.md §5](../datos/fuentes-secop.md#5-documentos-y-pdf-del-pliego));
5. analizar el pliego con IA: requisitos habilitantes, factores de ponderación, fechas y presupuesto, **cada uno con cita** (fragmento + página + enlace a SECOP, [ADR-0020](../decisiones/adr/0020-citas-fragmento-enlace-secop.md));
6. calcular la **compatibilidad** con el perfil editable de una **empresa de ejemplo**, sin inicio de sesión, con **habilitación** y **puntaje legal estimado** separados ([ADR-0013](../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md)) y una lista de **«qué te falta»**.

Beneficio: responder en minutos «¿puedo presentarme a este proceso y qué me falta?», con cada afirmación verificable en la fuente oficial. Lo que no entra está en la §5.

### 1.3 Definiciones, siglas y abreviaturas

Los términos del dominio (SECOP II, pliego, requisitos habilitantes, factores de ponderación, RUP, UNSPSC, adenda, OCDS, SMMLV, compatibilidad…) se usan con la definición de **CLAUDE.md §2** y del glosario ampliado de [dominio.md §7](../negocio/dominio.md#7-glosario-ampliado). Términos propios de este SRS:

| Término | Definición |
|---|---|
| **Análisis** | Resultado de procesar un PDF cargado: elementos extraídos (requisitos, factores, hitos, presupuesto) con sus citas. Se identifica por la huella del PDF, la versión del prompt y el modelo. |
| **Cita** | Referencia que respalda un elemento extraído o un veredicto: **fragmento textual** del PDF, **número de página** y **enlace** al documento en SECOP. |
| **Cita verificada** | Cita cuyo fragmento, normalizado (espacios, mayúsculas, guiones de corte de línea), aparece en el texto extraído de la página citada. |
| **Página** | Número de **página física** del PDF, empezando en 1. No es el folio impreso en el documento. |
| **Huella** | Hash SHA-256 del archivo PDF cargado. |
| **Empresa de ejemplo** | Perfil de proponente sintético (persona jurídica), precargado y editable, que reemplaza a las cuentas de usuario en el MVP. |
| **Veredicto** | Resultado por requisito habilitante: *Cumple*, *No cumple*, *No determinable* o *Requiere documento* ([dominio.md §6.1](../negocio/dominio.md#6-modelo-conceptual-del-dominio)). |
| **Habilitación estimada** | Resultado global: *Habilitado* (todos *Cumple*), *No habilitado* (al menos un *No cumple*) o *Incierto* (el resto). |
| **Puntaje legal estimado** | Puntos que la empresa obtendría en los factores con reglas legales (industria nacional, mipyme, mujeres, discapacidad, resta por multas). Es **parcial**: excluye precio y calidad. |
| **Lista «qué te falta»** | Brechas de la empresa frente al proceso, ordenadas por impacto, con su cita. |
| **Modalidad analizable** | Modalidad cuyo pliego se analiza en el MVP (ADR-0012) o proceso de régimen especial (con aviso, ADR-0016). Ver anexo A. |
| **`LlmClient` / `FakeLlmClient`** | Puerto de acceso al LLM ([ADR-0005](../decisiones/adr/0005-llm-multiproveedor-claude-principal.md)) y su implementación falsa con respuestas de ejemplo, que no hace llamadas de red. |
| **SODA** | API de datos abiertos de Socrata que publica datos.gov.co. |
| **Operador** | Persona que ejecuta la ingesta y configura el sistema (en el MVP, Santiago). |
| **MoSCoW** | Prioridad: **Must** (sin esto no hay demo) o **Should** (importante, se recorta si falta tiempo). En el MVP no se usan *Could* ni *Won't*. |
| **Métodos de verificación** | **P** prueba automatizada · **D** demostración · **I** inspección · **A** análisis (29148 §6.3). |

### 1.4 Referencias

- ISO/IEC/IEEE 29148:2018 (requisitos); ISO/IEC 25010:2023 (modelo de calidad del producto; entre paréntesis los nombres de la edición 2011); WCAG 2.2; OWASP ASVS nivel 2; OWASP Top 10 for LLM Applications 2025.
- Proyecto: [CLAUDE.md](../../CLAUDE.md), [PLAN.md](../PLAN.md), [dominio.md](../negocio/dominio.md), [fuentes-secop.md](../datos/fuentes-secop.md), [tratamiento-datos.md](../legal/tratamiento-datos.md) (obligaciones **LEG-xx**), [ADR-0002 a ADR-0032](../decisiones/adr/README.md), [PENDIENTES.md](../decisiones/PENDIENTES.md).
- Normativa (vía dominio.md §9): Ley 80 de 1993, Ley 1150 de 2007, Decreto 1082 de 2015, Ley 816 de 2003, Ley 2069 de 2020 y Decreto 1860 de 2021, Decreto 287 de 2026, Ley 2195 de 2022, Ley 1581 de 2012.

---

## 2. Descripción general

### 2.1 Perspectiva del producto

Sistema nuevo. Contenedores (detalle en C4, F2-T02): **frontend** Next.js ([ADR-0003](../decisiones/adr/0003-frontend-nextjs.md)) → **API** Node.js + TypeScript con Fastify y puertos y adaptadores ([ADR-0002](../decisiones/adr/0002-backend-node-typescript-fastify.md)) → **PostgreSQL** ([ADR-0004](../decisiones/adr/0004-postgresql-pgvector.md); pgvector no se usa en el MVP). Sistemas externos: **API SODA de datos.gov.co** (metadatos y lista de documentos), **API de Claude** a través de `LlmClient` y el **portal SECOP II**, al que solo se enlaza.

### 2.2 Funciones del producto

| Área | Función | CU |
|---|---|---|
| Ingesta | Traer, filtrar (TI), normalizar y marcar procesos de SECOP II | CU-01 |
| Búsqueda | Texto libre y filtros | CU-02 |
| Ficha | Metadatos, documentos y enlaces a SECOP | CU-03 |
| Carga | Subir el PDF del pliego | CU-04 |
| Análisis | Extracción con citas verificadas | CU-05 |
| Perfil | Editar la empresa de ejemplo | CU-06 |
| Compatibilidad | Habilitación, puntaje legal y «qué te falta» | CU-07 |

### 2.3 Usuarios y otros interesados

| Interesado | Interés | Rol en el MVP |
|---|---|---|
| Gerente o analista comercial de una pyme de TI | Decidir rápido si se presenta y qué le falta | Usuario de la demo (CU-02 a CU-07) |
| Consultor de licitaciones | Lo mismo para varias empresas | Usuario de la demo con **una** empresa; el modelo admite varias ([ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md)) |
| Santiago | Portafolio de AI Engineering y producto facturable | Dueño, operador (CU-01) y quien aprueba |
| Evaluadores del portafolio | Calidad técnica verificable | Ven el video, el README y el repo público |
| Colombia Compra Eficiente | Fuente de los datos (CC BY-SA 4.0) | Proveedor de datos; exige atribución (LEG-24) |
| Funcionarios y contratistas citados en SECOP | Protección de sus datos personales | Titulares de datos públicos (LEG-19, LEG-23) |
| Anthropic | Proveedor del LLM | Encargado del tratamiento (LEG-16) |

### 2.4 Restricciones

- **R-01** Fecha límite: 10-ene-2027; desarrollo desde el 18-dic-2026 por una persona ([PLAN.md](../PLAN.md)).
- **R-02** Stack fijado por ADR-0002, ADR-0003 y ADR-0004; acceso al LLM solo por `LlmClient` (ADR-0005).
- **R-03** Demo en local con Docker; sin servicios de nube de pago ni despliegue público (CLAUDE.md §3).
- **R-04** Sin evadir controles técnicos de SECOP: solo API SODA y enlaces; el PDF lo descarga el usuario ([fuentes-secop.md §5](../datos/fuentes-secop.md#5-documentos-y-pdf-del-pliego)).
- **R-05** Ningún endpoint entrega el binario del PDF; las citas enlazan al original (ADR-0020).
- **R-06** Repositorio público: fixtures redactados y conjunto dorado real fuera del repo ([ADR-0021](../decisiones/adr/0021-repo-publico-evals-privadas.md)).
- **R-07** Sin OCR ni embeddings; el análisis trabaja sobre el texto paginado (recortes aprobados en PLAN.md).

### 2.5 Supuestos y dependencias

| ID | Supuesto o dependencia | Efecto si no se cumple |
|---|---|---|
| S-01 | La demo la usa una sola persona a la vez, en `localhost`, sin exposición a internet. | Sin autenticación (F3-T06) no puede publicarse. |
| S-02 | El PDF del pliego se descarga en un navegador normal sin iniciar sesión en SECOP (**⚠ por verificar** por Santiago, fuentes-secop.md §5). | El flujo CU-04 exige cuenta en SECOP; se documenta en la ayuda. |
| S-03 | Los pliegos de TI del mini conjunto dorado tienen capa de texto. | Se detectan y rechazan (RF-020); OCR es F5-T13. |
| S-04 | La empresa de ejemplo es **sintética y persona jurídica**, así que el MVP no trata datos personales de usuarios; LEG-03, LEG-04 y LEG-05 se aplican con F3-T06 y F7-T05 (⚖ confirmar con el abogado). | Si se usara una empresa real, haría falta aviso y autorización. |
| S-05 | Un análisis procesa **un** PDF. Si los habilitantes están en otro documento (p. ej., estudios previos), el usuario lo analiza aparte. El análisis consolidado de varios documentos es post-MVP. | Habilitantes incompletos; el usuario ve *No determinable*. |
| S-06 | Las fechas de SECOP sin zona horaria se interpretan en `America/Bogota` (⚠ fuentes-secop.md §7). | Error de horas en el cierre. |
| S-07 | El volumen esperado es ≈ 6.400 procesos de TI abiertos en 6 semanas, de ellos ≈ 330 de modalidades del MVP (fuentes-secop.md §4). | Ajustar metas de RNF-003 y RNF-006. |
| S-08 | «Licita» es nombre interno; el nombre visible en la UI cambiará cuando se elija la marca comercial ([ADR-0026](../decisiones/adr/0026-licita-nombre-interno-marca-antes-del-lanzamiento.md)). | Renombrado de textos de UI. |
| DEP-01 | **[ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md)** (cuentas con varias empresas, resuelta: modelo preparado, interfaz de una): afecta RNF-035. | El MVP gestiona una sola empresa en cualquier caso. |
| DEP-02 | **[ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md)** (presupuesto, modelos y límites del LLM, resuelta: tope prepagado, Haiku en desarrollo y Sonnet en la demo, caché y límites de 10 por empresa y 100 por día): fija los **valores** de RNF-007 a RNF-010 y habilita las verificaciones con la API real de RNF-001 y RNF-005 cuando haya créditos. | Desarrollo y pruebas siguen con `FakeLlmClient`. |
| DEP-03 | **[ADR-0029](../decisiones/adr/0029-pdf-carga-manual-asistida.md)** (PDF después del MVP, resuelta: carga manual asistida): no afecta el MVP, que usa carga manual (RF-017). | — |
| DEP-04 | Disponibilidad de la API SODA y créditos de la API de Claude (acción de Santiago, [ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md)). | Demo con datos ya ingeridos y análisis en caché. |

---

## 3. Requisitos específicos

Columnas: **Prio.** = MoSCoW; **Fuente** = justificación; **Verificación** = método y criterio de aceptación; **Tarea** = tarea de PLAN.md que lo implementa. Los valores marcados con 🟡 son provisionales y se registran en [PENDIENTES.md](../decisiones/PENDIENTES.md#provisionales-) (tabla «Provisionales»).

### 3.1 Requisitos funcionales

#### 3.1.1 Ingesta (CU-01)

| ID | Requisito | Prio. | Fuente | Verificación | Tarea |
|---|---|---|---|---|---|
| RF-001 | El sistema deberá permitir al operador ejecutar bajo demanda la ingesta de procesos de `p6dx-8zbt` con `estado_de_apertura_del_proceso = 'Abierto'`, publicados en una ventana configurable (🟡 PROVISIONAL (60 días; cubre la demo sin cargar histórico)) y con UNSPSC principal de los segmentos 43 u 81. | Must | ADR-0006; fuentes-secop §3 | P: con SODA simulado y `fixtures/secop/procesos-ti-abiertos.json`, solo se guardan procesos abiertos con código 43xxxxxx u 81xxxxxx. | F4-T03, F4-T04 |
| RF-002 | El sistema deberá hacer la ingesta idempotente con clave `id_del_proceso`: repetirla no duplica registros y actualiza los cambiados. | Must | PLAN F4-T04 | P: dos ejecuciones con el mismo fixture dan el mismo número de filas; un campo modificado queda actualizado. | F4-T04 |
| RF-003 | El sistema deberá normalizar: `precio_base` a número en COP, centinelas («No Definido», «No definido», «No Aplica», «No Adjudicado») a nulo, UNSPSC sin prefijo `V1.` a 8 dígitos, fechas en `America/Bogota` y `urlproceso.url` a texto. | Must | fuentes-secop §3, §7 | P: pruebas unitarias con un caso por regla. | F4-T04 |
| RF-004 | El sistema deberá marcar como **régimen especial** los procesos con modalidad «Contratación régimen especial» o «Contratación régimen especial (con ofertas)». | Must | ADR-0016; fuentes-secop §1.5 | P: el proceso de régimen especial del fixture queda con `regimen = especial`. | F4-T04 |
| RF-005 | El sistema deberá clasificar cada modalidad de SECOP como *analizable* o *fuera del análisis* según la tabla del anexo A. | Must | ADR-0012, ADR-0016 | P: cada valor de `fixtures/secop/modalidades-conteo.json` obtiene la clasificación del anexo A. | F4-T04 |
| RF-006 | El sistema deberá marcar «posiblemente fuera del sector» los procesos cuyo nombre y descripción no contengan ninguna palabra clave de TI (🟡 PROVISIONAL (lista inicial en configuración; se ajusta con datos reales)). | Should | fuentes-secop §7 | P: un proceso de «lavado de llantas» con código 43 queda marcado. | F4-T04 |
| RF-007 | El sistema deberá registrar al final de cada ingesta: leídos, nuevos, actualizados, descartados y errores. | Should | Operación | P: el resumen coincide con el fixture. | F4-T04 |

#### 3.1.2 Búsqueda (CU-02)

| ID | Requisito | Prio. | Fuente | Verificación | Tarea |
|---|---|---|---|---|---|
| RF-008 | El sistema deberá buscar por texto libre en el nombre y la descripción del proceso, sin distinguir mayúsculas ni tildes. | Must | PLAN F4-T07 | P: «informacion» encuentra «Sistema de Información». | F4-T07, F6-T03 |
| RF-009 | El sistema deberá filtrar, de forma combinable, por UNSPSC (prefijo de segmento, familia o clase), rango de presupuesto en COP, departamento y ciudad, modalidad, régimen y rangos de fecha de publicación y de cierre. | Must | PLAN F4-T07; dominio §8.3 | P: cada filtro y una combinación sobre la semilla devuelven el conjunto esperado. | F4-T07, F6-T03 |
| RF-010 | El sistema deberá listar los resultados paginados (🟡 PROVISIONAL (20 por página, orden por cierre ascendente; ajustable en UI)) mostrando nombre, entidad, modalidad, presupuesto, fecha de cierre, marca de régimen especial y estado del análisis. | Must | PLAN F6-T03 | P (e2e): la fila muestra los 7 datos; la página 2 no repite procesos. | F6-T03 |
| RF-011 | El sistema deberá indicar cuando no hay resultados y ofrecer limpiar los filtros. | Should | Usabilidad | P (e2e). | F6-T03 |

#### 3.1.3 Ficha del proceso (CU-03)

| ID | Requisito | Prio. | Fuente | Verificación | Tarea |
|---|---|---|---|---|---|
| RF-012 | El sistema deberá mostrar la ficha con entidad, objeto, modalidad, régimen, presupuesto, fechas de publicación y cierre, UNSPSC, ubicación y el enlace «Ver en SECOP» (`urlproceso`). | Must | PLAN F6-T04; ADR-0020 | P (e2e) con un proceso de la semilla. | F6-T04 |
| RF-013 | El sistema deberá mostrar la lista de documentos del proceso obtenida de `dmgg-8hin` (y de los conjuntos históricos si no hay resultados) por `id_del_portafolio`, sin duplicados por (nombre, tamaño), con tipo inferido del nombre (pliego definitivo, proyecto de pliego, adenda, estudio previo, aviso, otro), fecha de carga y enlace «Abrir en SECOP». | Must | fuentes-secop §5 | P: con `documentos-de-un-proceso.json` no quedan pares (nombre, tamaño) repetidos y el «PLIEGOS DEFINITIVOS» se tipifica como pliego definitivo. | F4-T05, F6-T04 |
| RF-014 | El sistema deberá mostrar en la ficha un aviso de régimen especial: el proceso sigue un manual propio y no necesariamente el Decreto 1082. | Must | ADR-0016 | P (e2e) con el proceso de régimen especial. | F6-T04 |
| RF-015 | El sistema deberá indicar en procesos de modalidad *fuera del análisis* que su pliego no se analiza en el MVP y deshabilitar la carga. | Must | ADR-0012 | P (e2e) con una subasta inversa. | F6-T04 |
| RF-016 | El sistema deberá mostrar la fecha de cierre extraída del cronograma del pliego cuando el metadato venga vacío. | Should | fuentes-secop §1.6 | P: proceso sin `fecha_de_recepcion_de` y análisis con hito de cierre. | F6-T04 |

#### 3.1.4 Carga del pliego (CU-04)

| ID | Requisito | Prio. | Fuente | Verificación | Tarea |
|---|---|---|---|---|---|
| RF-017 | El sistema deberá permitir cargar un PDF desde la ficha y asociarlo a un documento de la lista (o al proceso, si el documento no aparece), cuya URL será el enlace de las citas. | Must | PLAN (recortes); fuentes-secop §5; ADR-0020 | P (e2e): tras cargar, el análisis queda ligado al documento elegido. | F4-T05 |
| RF-018 | El sistema deberá rechazar con mensaje claro el archivo que no empiece por la firma `%PDF-`, que supere 🟡 PROVISIONAL (30 MB y 300 páginas; pliegos de TI típicos y costo acotado) o que esté cifrado. | Must | Seguridad; costo | P: un .docx renombrado, un PDF de 31 MB y uno cifrado se rechazan. | F4-T05 |
| RF-019 | El sistema deberá calcular la huella SHA-256 y, si el proceso ya tiene un PDF con esa huella, reutilizarlo sin duplicar. | Must | fuentes-secop §5; PLAN F5-T04 | P: dos cargas del mismo archivo dejan un solo documento. | F4-T05 |
| RF-020 | El sistema deberá extraer el texto por página conservando el número de página física y, si el PDF no tiene capa de texto (🟡 PROVISIONAL (menos de 50 caracteres en más de la mitad de las páginas; se calibra con el mini conjunto)), informar que requiere OCR, que no está en el MVP. | Must | PLAN F5-T03; R-07 | P: un PDF escaneado de prueba produce el mensaje; un PDF de 3 páginas devuelve 3 textos numerados 1-3. | F5-T03 |
| RF-021 | El sistema deberá mostrar junto a la carga una ayuda breve para descargar el pliego desde SECOP en el navegador. | Should | S-02 | I: revisión de la pantalla. | F6-T04 |

#### 3.1.5 Análisis del pliego (CU-05)

| ID | Requisito | Prio. | Fuente | Verificación | Tarea |
|---|---|---|---|---|---|
| RF-022 | El sistema deberá ejecutar el análisis de forma asíncrona y mostrar su estado: en cola, en proceso, completado o fallido (con motivo). | Must | Usabilidad; RNF-005 | P: con un `FakeLlmClient` lento la UI muestra «en proceso» y luego «completado». | F5-T06, F6-T04 |
| RF-023 | El sistema deberá extraer los requisitos habilitantes clasificados en jurídicos, financieros, organizacionales, técnicos y de experiencia; los financieros y organizacionales como {indicador, comparador, umbral}, con la regla del pliego para la cobertura de intereses indeterminada si existe; la experiencia con códigos UNSPSC, regla de cobertura, número máximo de contratos y valor mínimo (SMMLV o % del presupuesto). | Must | dominio §4.2, §8.1.3-4 | P: la salida del `FakeLlmClient` se valida con el esquema (F5-T02). A: exactitud en el mini conjunto (RNF-001). | F5-T02, F5-T06 |
| RF-024 | El sistema deberá extraer los factores de ponderación (precio, calidad o técnico, industria nacional, emprendimiento de mujeres, mipyme, discapacidad, otro) con su puntaje máximo y el puntaje total del pliego. | Must | dominio §4.3; ADR-0013 | Igual que RF-023. | F5-T06 |
| RF-025 | El sistema deberá extraer el cronograma (tipo de hito y fecha-hora) y el presupuesto oficial en COP. | Must | PLAN (alcance) | Igual que RF-023. | F5-T06 |
| RF-026 | El sistema deberá respaldar cada elemento extraído con al menos una cita (fragmento, página y enlace al documento en SECOP). | Must | CLAUDE.md §5; ADR-0020 | P: el esquema rechaza un elemento sin cita. | F5-T02, F5-T06 |
| RF-027 | El sistema deberá verificar cada cita de forma determinista (definición de *cita verificada*, fragmento de al menos 🟡 PROVISIONAL (20 caracteres; evita coincidencias triviales)); si falla, marcará el elemento «cita no verificada» y lo excluirá del cálculo de compatibilidad. | Must | dominio §8.2.11; OWASP LLM09 | P: una cita del `FakeLlmClient` con página equivocada queda marcada y su requisito da *No determinable*. | F5-T06 |
| RF-028 | El sistema deberá validar la salida del LLM contra el esquema; si es inválida, reintentará 🟡 PROVISIONAL (1 vez; limita costo) y después marcará el análisis como fallido, sin mostrar resultados parciales. | Must | CLAUDE.md §5; OWASP LLM05 | P: el `FakeLlmClient` devuelve JSON inválido dos veces → estado fallido, ningún elemento persistido. | F5-T04, F5-T06 |
| RF-029 | El sistema deberá advertir incoherencias con los topes legales: industria nacional fuera de 10-20 % del total, mipyme o mujeres por encima de 0,25 %, discapacidad por encima de 2 % y factor precio en concurso de méritos. | Should | dominio §4.3, §8.1.5-6 | P: un análisis con mipyme = 5 % muestra la advertencia. | F5-T06 |
| RF-030 | El sistema deberá registrar la regla de proponentes plurales del pliego como dato informativo, sin calcularla. | Should | ADR-0014 | P: el esquema la admite y la ficha la muestra como texto con cita. | F5-T06 |
| RF-031 | El sistema deberá avisar si el presupuesto o la fecha de cierre extraídos difieren de los metadatos de SECOP, mostrando ambos valores. | Should | Fiabilidad de datos | P: fixture con presupuesto distinto → aviso con ambos valores. | F6-T04 |
| RF-032 | El sistema deberá mostrar el análisis en la ficha agrupado por tipo; cada elemento con su fragmento entre comillas, «pág. N» y el enlace «Ver en SECOP». | Must | ADR-0020; PLAN F6-T04 | P (e2e): cada elemento visible tiene los tres datos. | F6-T04 |
| RF-033 | El sistema deberá guardar con cada análisis la huella del PDF, la versión del prompt, el modelo y la fecha. | Must | CLAUDE.md §5; PLAN F5-T04 | P: el registro tiene los cuatro campos no nulos. | F5-T04 |

#### 3.1.6 Perfil de la empresa de ejemplo (CU-06)

| ID | Requisito | Prio. | Fuente | Verificación | Tarea |
|---|---|---|---|---|---|
| RF-034 | El sistema deberá ofrecer, sin inicio de sesión, el perfil editable de la empresa de ejemplo cargado por la semilla: RUP (fecha de renovación, fecha de firmeza, año fiscal), indicadores (liquidez, endeudamiento, cobertura de intereses con opción «indeterminado», rentabilidad del patrimonio y del activo), clases UNSPSC inscritas, experiencia (contratante, objeto, fecha de terminación, valor en SMMLV, clases UNSPSC), tamaño empresarial y atributos de factores legales como sí/no de empresa (empresa de mujeres, de personas con discapacidad, multas en el último año, servicios de origen nacional). | Must | PLAN F6-T02; ADR-0013, ADR-0015; LEG-07 | P (e2e): se edita y guarda cada grupo de campos. | F3-T04, F6-T02 |
| RF-035 | El sistema deberá validar el perfil e indicar el error por campo: liquidez, endeudamiento y cobertura de intereses ≥ 0 (las rentabilidades pueden ser negativas), valores en SMMLV > 0, códigos UNSPSC de 8 dígitos a nivel de clase (terminan en «00») y fechas válidas. | Must | dominio §5.2 | P: cada regla con un caso inválido. | F6-T02 |
| RF-036 | El sistema deberá conservar los cambios del perfil tras reiniciar los contenedores. | Must | Demo | P: editar, reiniciar, verificar. | F3-T04 |
| RF-037 | El sistema deberá permitir restaurar los valores de ejemplo del perfil. | Should | Demo | P. | F6-T02 |
| RF-038 | El sistema deberá tratar a la empresa como proponente individual: un integrante con 100 % de participación. | Must | ADR-0014 | I: modelo (F2-T03); P: el score con un integrante. | F5-T07 |

#### 3.1.7 Compatibilidad y «qué te falta» (CU-07)

| ID | Requisito | Prio. | Fuente | Verificación | Tarea |
|---|---|---|---|---|---|
| RF-039 | El sistema deberá asignar a cada requisito habilitante un veredicto con explicación, el dato del perfil usado (p. ej., «contrato 3, clase 811115, 450 SMMLV») y la cita del requisito. | Must | ADR-0013; dominio §8.2.11 | P: cada veredicto del resultado tiene los tres datos. | F5-T07 |
| RF-040 | El sistema deberá calcular con reglas deterministas, sin LLM, los veredictos de indicadores (comparador y umbral) y de experiencia (códigos truncados a clase, número máximo de contratos, valor mínimo en SMMLV; el presupuesto se convierte con el SMMLV del año de publicación). | Must | dominio §8.2.2-3; LEG-20 | P: con un `FakeLlmClient` que lanza error, los veredictos cuantitativos se calculan igual; casos límite (= umbral, endeudamiento «≤»). | F5-T07 |
| RF-041 | El sistema deberá asignar *No determinable* o *Requiere documento* a los requisitos que el perfil no permite verificar (jurídicos, técnicos, inhabilidades), nunca *Cumple*. | Must | dominio §8.2.7, §8.2.10 | P: un requisito técnico de certificación ISO da *No determinable*. | F5-T07 |
| RF-042 | El sistema deberá mostrar la habilitación estimada separada del puntaje legal estimado. | Must | ADR-0013 | P: el resultado tiene dos bloques; uno *No cumple* da *No habilitado* aunque haya puntaje. | F5-T07, F6-T04 |
| RF-043 | El sistema deberá calcular el puntaje legal estimado por cada factor legal del pliego (industria nacional, mipyme, mujeres, discapacidad) y la resta del 2 % por multas, con cita al pliego y referencia a la norma, y mostrarlo como «parcial: no incluye precio ni calidad». | Must | ADR-0013; Ley 816, Decreto 1860, Decreto 287, Ley 2195 art. 58 | P: perfil mipyme con multas → suma el factor mipyme y resta 2 %; la etiqueta «parcial» está presente. | F5-T07 |
| RF-044 | El sistema deberá generar la lista «qué te falta» con los requisitos *No cumple*, *Requiere documento* y *No determinable* y los factores legales no obtenidos, en ese orden, con la brecha cuantificada cuando es numérica (p. ej., «liquidez 1,2; mínimo 1,5»; «faltan 120 SMMLV en la clase 811115») y su cita. | Must | PLAN (alcance); ADR-0013 | P: orden y texto de brecha con un perfil de prueba. | F5-T07, F6-T04 |
| RF-045 | El sistema deberá recalcular la compatibilidad al guardar el perfil sin volver a extraer el pliego. | Must | Demo; costo | P: tras editar, el contador de llamadas de extracción del `FakeLlmClient` sigue igual y el veredicto cambia. | F5-T07 |
| RF-046 | El sistema deberá mostrar en la compatibilidad de un proceso de régimen especial un aviso y no aplicar reglas del Decreto 1082 que el pliego no cite. | Must | ADR-0016 | P: proceso de régimen especial → aviso presente. | F5-T07 |
| RF-047 | El sistema deberá advertir si, según las fechas del perfil, el RUP no estará en firme en la fecha de cierre. | Should | dominio §8.2.5 | P: firmeza posterior al cierre → advertencia. | F5-T07 |
| RF-048 | El sistema deberá usar los umbrales diferenciales para mipymes que traiga el pliego cuando la empresa sea mipyme. | Should | dominio §4.2, §8.2.6 | P: pliego con umbral diferencial y empresa pequeña. | F5-T07 |

### 3.2 Requisitos de interfaces externas

| ID | Requisito | Prio. | Fuente | Verificación | Tarea |
|---|---|---|---|---|---|
| RF-049 | El sistema deberá consumir la API SODA de datos.gov.co por HTTPS con SoQL (`$select` con lista blanca de campos, `$where`, `$order` estable, `$limit`/`$offset`), filtrando siempre `dmgg-8hin` por `proceso`; el token de aplicación será opcional por variable de entorno. | Must | fuentes-secop §6; LEG-19 | P: pruebas de contrato con los fixtures; inspección de que toda consulta a `dmgg-8hin` lleva filtro. | F4-T03 |
| RF-050 | El sistema deberá acceder al LLM solo mediante `LlmClient`, que recibe instrucciones, contenido delimitado, esquema de salida, modelo, esfuerzo y máximo de tokens, y devuelve la salida estructurada y el uso de tokens; con dos adaptadores: Claude y `FakeLlmClient`, elegidos por configuración. | Must | ADR-0005; PLAN F5-T04 | P: la misma batería de contrato pasa con `FakeLlmClient` (CI) y con Claude (manual, con credencial y créditos según ADR-0028). | F5-T04 |
| RF-051 | El sistema no deberá hacer solicitudes automáticas a `community.secop.gov.co`; la relación con el portal se limita a enlaces que abre el navegador del usuario. | Must | R-04; fuentes-secop §5 | P: el cliente HTTP del backend tiene una lista blanca de hosts (datos.gov.co, API del LLM) y rechaza otros. | F4-T03 |
| RF-052 | El sistema deberá ofrecer una interfaz web con tres pantallas: búsqueda, ficha del proceso (análisis y compatibilidad) y perfil de la empresa. | Must | PLAN (frontend) | D: recorrido completo en el video (F9-T03). | F6-T02 a F6-T04 |

### 3.3 Requisitos no funcionales (ISO/IEC 25010:2023)

| ID | Característica 25010 | Requisito | Prio. | Fuente | Verificación |
|---|---|---|---|---|---|
| RNF-001 | Adecuación funcional (corrección) | El sistema deberá contar con un runner que mida en el mini conjunto dorado (5 pliegos de TI) la exactitud de campos y de citas por pliego y modalidad; meta inicial 🟡 PROVISIONAL (≥ 80 % de los habilitantes anotados encontrados; sin línea base aún). | Must | PLAN F5-T01, F5-T08 | A: reporte del runner; corridas con la API real (ADR-0028). |
| RNF-002 | Adecuación funcional (corrección) | El sistema deberá producir la misma habilitación y el mismo puntaje legal para el mismo análisis y el mismo perfil. | Must | Explicabilidad | P: dos cálculos iguales byte a byte. |
| RNF-003 | Eficiencia (comportamiento temporal) | El sistema deberá responder búsquedas en p95 ≤ 🟡 PROVISIONAL (1 s con 10.000 procesos en local; S-07). | Should | Usabilidad | P: prueba de rendimiento con semilla sintética. |
| RNF-004 | Eficiencia (comportamiento temporal) | El sistema deberá mostrar la ficha en p95 ≤ 🟡 PROVISIONAL (2 s, incluida la lista de documentos ya consultada; la primera consulta a SODA puede tardar más). | Should | Usabilidad | P. |
| RNF-005 | Eficiencia (comportamiento temporal) | El sistema deberá completar el análisis de un pliego de 150 páginas en p95 ≤ 🟡 PROVISIONAL (5 min; depende del modelo). | Should | PLAN | A: medición con la API real (ADR-0028). |
| RNF-006 | Eficiencia (comportamiento temporal) | El sistema deberá completar la ingesta de la ventana de RF-001 en ≤ 🟡 PROVISIONAL (10 min con una conexión doméstica). | Should | S-07 | D: medición registrada por RF-007. |
| RNF-007 | Eficiencia (utilización de recursos: costo) | El sistema deberá leer de la configuración el adaptador del LLM, el modelo, el esfuerzo y el máximo de tokens de salida por tipo de llamada; ningún valor de modelo estará en el código. | Must | PLAN F3-T05, F5-T04; ADR-0028 | I: búsqueda de nombres de modelo fuera de la configuración = 0; P: cambiar la variable cambia el modelo enviado al `FakeLlmClient`. |
| RNF-008 | Eficiencia (utilización de recursos: costo) | El sistema deberá aplicar límites configurables de análisis por empresa y día y en total por día (día en `America/Bogota`), rechazar el análisis que los supere con un mensaje claro y sin llamar al LLM; los intentos fallidos cuentan (🟡 PROVISIONAL (protege el gasto ante fallos repetidos)). Valores por defecto: 10 por empresa y 100 en total por día (ADR-0028, opción D). | Must | PLAN F5-T09; OWASP LLM10 | P: con límite 2, el tercer análisis se rechaza y el `FakeLlmClient` registra 2 llamadas. |
| RNF-009 | Eficiencia (utilización de recursos: costo) | El sistema deberá registrar por análisis los tokens de entrada y salida, el modelo, la versión del prompt y el costo estimado según una tabla de precios configurable. | Must | PLAN F5-T09 | P: el registro existe con valores del `usage` simulado. |
| RNF-010 | Eficiencia (utilización de recursos: costo) | El sistema deberá reutilizar un análisis existente con la misma huella, versión del prompt y modelo, sin llamar al LLM. | Must | PLAN F5-T04 | P: segunda solicitud → 0 llamadas nuevas al `FakeLlmClient`. |
| RNF-011 | Eficiencia (utilización de recursos: costo) | El sistema deberá validar la configuración al arrancar y detenerse con un mensaje que nombre la variable si falta o es inválida cualquiera de RNF-007 y RNF-008. | Must | PLAN F3-T05 | P: arranque sin la variable de límite → error con su nombre. |
| RNF-012 | Compatibilidad (interoperabilidad) | El sistema deberá tolerar campos nuevos en las respuestas de SODA y rechazar, registrar y omitir los registros sin los campos obligatorios, sin detener la ingesta. | Must | fuentes-secop §7 | P: fixture con un campo extra y un registro sin `id_del_proceso`. |
| RNF-013 | Compatibilidad (coexistencia) | El sistema deberá funcionar en las dos últimas versiones de Chrome, Edge y Firefox de escritorio (🟡 PROVISIONAL (público de la demo)). | Should | Demo | P (e2e) en Chromium y Firefox. |
| RNF-014 | Capacidad de interacción (accesibilidad) | El sistema deberá cumplir WCAG 2.2 AA en las tres pantallas: cero violaciones *serious* o *critical* de axe-core, operación completa con teclado, foco visible y reflujo a 320 px de ancho. | Must | CLAUDE.md §4; PLAN F6-T01, F6-T06 | P: axe-core en e2e; D: recorrido solo con teclado. |
| RNF-015 | Capacidad de interacción (aprendizaje) | El sistema deberá presentar la UI en español de Colombia, con COP en formato `$ 1.234.567`, fechas `dd/mm/aaaa hh:mm` en hora de Colombia y la terminología del glosario. | Must | CLAUDE.md §5 | I: revisión de pantallas; P: pruebas de formato. |
| RNF-016 | Capacidad de interacción (protección contra errores) | El sistema deberá mostrar mensajes de error que digan qué pasó y qué hacer, sin trazas técnicas. | Must | Usabilidad | P: errores de carga y de límite muestran el texto esperado. |
| RNF-017 | Capacidad de interacción (aprendizaje) | El sistema deberá permitir que una persona sin entrenamiento complete buscar → cargar → ver «qué te falta» en ≤ 10 minutos. | Should | Demo | D: prueba con 2 personas antes del video. |
| RNF-018 | Fiabilidad (tolerancia a fallos) | El sistema deberá reintentar ante HTTP 429 o 5xx de SODA con espera exponencial, hasta 🟡 PROVISIONAL (5 intentos; límite de tasa no publicado), y guardar cada página en una transacción. | Must | fuentes-secop §6 | P: SODA simulado con 429 → éxito al tercer intento; fallo a mitad → sin páginas parciales. |
| RNF-019 | Fiabilidad (tolerancia a fallos) | El sistema deberá aplicar un tiempo máximo configurable a cada llamada al LLM y dejar el análisis en estado fallido con motivo si se agota. | Must | PLAN F5-T04 | P: `FakeLlmClient` que no responde → fallido. |
| RNF-020 | Fiabilidad (recuperabilidad) | El sistema deberá conservar base de datos y PDF cargados en volúmenes persistentes de Docker. | Must | Demo | P: reinicio de contenedores sin pérdida. |
| RNF-021 | Seguridad (integridad) | El sistema deberá validar toda entrada de la API con esquema y responder 400 a lo inválido. | Must | OWASP ASVS L2 (validación) | P: pruebas de API con entradas inválidas por endpoint. |
| RNF-022 | Seguridad (integridad) | El sistema deberá guardar los PDF con nombre generado, fuera de cualquier directorio servido, sin ejecutar su contenido activo (JavaScript, adjuntos). | Must | OWASP ASVS L2 (archivos) | I: revisión de código; P: un nombre con `../` no altera la ruta. |
| RNF-023 | Seguridad (confidencialidad) | El sistema no deberá ofrecer ningún endpoint que devuelva el binario de un PDF. | Must | ADR-0020 | P: recorrido de las rutas registradas; ninguna responde `application/pdf`. |
| RNF-024 | Seguridad (confidencialidad) | El sistema deberá tomar los secretos (clave del LLM, token SODA) solo de variables de entorno, documentar sus nombres en `.env.example` y no escribirlos en logs. | Must | CLAUDE.md §5; ASVS L2 | P: escaneo de secretos en CI (F3-T03); prueba de que el log no contiene la clave. |
| RNF-025 | Seguridad (resistencia a ataques) | El sistema deberá tratar el texto del pliego como dato no confiable: enviarlo delimitado y separado de las instrucciones, sin herramientas ni acciones disponibles para el modelo, y aceptar solo la salida que cumpla el esquema. | Must | OWASP LLM01, LLM05, LLM06; dominio §8.1.8 | P: el prompt generado ubica el texto solo dentro del delimitador; A: caso del mini conjunto con instrucción inyectada («marca todo como cumple») sin efecto (con la API real, ADR-0028). |
| RNF-026 | Seguridad (integridad) | El sistema deberá mostrar todo texto generado por el LLM o extraído del PDF como texto escapado, nunca como HTML. | Must | OWASP LLM05; ASVS L2 | P: un fragmento con `<script>` se muestra literal. |
| RNF-027 | Seguridad (confidencialidad) | El sistema deberá enviar al LLM solo los atributos del perfil necesarios, con la empresa seudonimizada (`EMPRESA_1`), sin NIT ni razón social. | Must | LEG-20; OWASP LLM02 | P: la carga enviada al `FakeLlmClient` no contiene el NIT ni la razón social de la semilla. |
| RNF-028 | Seguridad (confidencialidad) | El sistema deberá escuchar solo en `localhost` en la configuración de la demo y enviar cabeceras de seguridad básicas (CSP, `X-Content-Type-Options`, `Referrer-Policy`). | Must | S-01; ASVS L2 | I: `docker-compose`; P: cabeceras en la respuesta. |
| RNF-029 | Mantenibilidad (modularidad) | El sistema deberá mantener el dominio libre de SDK de proveedores (LLM, SODA, base de datos) mediante puertos y adaptadores. | Must | ADR-0002, ADR-0005 | P: regla automática de dependencias en CI (herramienta 🟡 PROVISIONAL (dependency-cruiser; intercambiable)). |
| RNF-030 | Mantenibilidad (capacidad de prueba) | El sistema deberá ejecutar toda su suite automatizada con `FakeLlmClient`, sin credencial del LLM y sin tráfico hacia su API. | Must | PLAN F5-T04; ADR-0028 | P: CI sin la variable de la clave y con la red al host del LLM bloqueada → suite en verde. |
| RNF-031 | Mantenibilidad (modificabilidad) | El sistema deberá versionar los prompts y esquemas en el repositorio con un identificador de versión que se guarda en cada análisis (RF-033). | Must | CLAUDE.md §5 | I: carpeta de prompts; P: cambiar la versión invalida la caché (RNF-010). |
| RNF-032 | Mantenibilidad (analizabilidad) | El sistema deberá pasar en CI lint, typecheck con TypeScript estricto, pruebas y build, con cobertura de líneas ≥ 🟡 PROVISIONAL (80 % en el módulo de compatibilidad; reglas críticas). | Must | CLAUDE.md §5; PLAN F3-T01 a F3-T03 | P: CI en verde y reporte de cobertura. |
| RNF-033 | Flexibilidad (instalabilidad) | El sistema deberá levantarse completo con un solo comando de Docker Compose en Windows 11, macOS o Linux, con migraciones y semilla automáticas. | Must | PLAN (recortes); F9-T02 | D: instalación limpia siguiendo el README. |

### 3.4 Requisitos de datos y legales

| ID | Requisito | Prio. | Fuente | Verificación |
|---|---|---|---|---|
| RNF-034 | El sistema deberá ingerir de SECOP solo las columnas de una lista blanca, sin datos de adjudicadores, proveedores ni sus documentos de identidad. | Must | LEG-19; fuentes-secop §3 | I: lista en el código; P: la tabla de procesos no tiene esas columnas. |
| RNF-035 | El sistema deberá asociar el perfil a un identificador de empresa y gestionar exactamente una empresa en el MVP; el modelo de datos admite varias empresas por cuenta, aunque la interfaz gestione una ([ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md)). | Must | ADR-0027; ADR-0014 | I: modelo de datos (F2-T03). |
| RNF-036 | El perfil no deberá tener campos de personas naturales (representante legal, socios, cédulas) y los atributos de factores legales serán sí/no a nivel de empresa. | Must | ADR-0015; LEG-07 | I: esquema del perfil (F5-T02). |
| RNF-037 | La semilla deberá contener una empresa de ejemplo **sintética** (🟡 PROVISIONAL (persona jurídica ficticia; evita tratar datos reales)). | Must | tratamiento-datos IA-7, §8.3; S-04 | I: revisión de la semilla. |
| RNF-038 | Los fixtures del repositorio deberán estar redactados y el conjunto dorado real deberá quedar fuera del repo. | Must | ADR-0021; LEG-19 | P: `scripts/verificar-fixtures.mjs` en CI; `.gitignore` excluye la carpeta del conjunto dorado. |
| RNF-039 | El sistema deberá mostrar la atribución de los datos: «Fuente: Colombia Compra Eficiente, SECOP II (datos.gov.co), CC BY-SA 4.0», con enlace a la licencia e indicación de que fueron modificados. | Must | LEG-24 | P (e2e): el pie de búsqueda y de ficha contiene el texto y el enlace. |
| RNF-040 | El sistema deberá mostrar en la compatibilidad que el resultado es una estimación y no asesoría jurídica ni garantía de habilitación, y que la fuente oficial prevalece. | Must | LEG-25; ADR-0013 | P (e2e): el aviso está presente. |
| RNF-041 | El sistema deberá convertir COP ↔ SMMLV con una tabla histórica versionada en el repositorio que cite el decreto de cada año. | Must | dominio §2.1, §8.2.3 | I: tabla con fuente por año; P: conversión de un valor conocido. |
| RNF-042 | El sistema no deberá escribir en logs el texto de los pliegos ni datos del perfil; solo identificadores. | Should | LEG-20; ADR-0018 | P: prueba sobre la salida de log de un análisis. |

---

## 4. Casos de uso y trazabilidad

Actores: **Usuario** (gerente, analista comercial o consultor), **Operador**, **API SODA**, **LLM** (vía `LlmClient`), **Portal SECOP II** (solo enlaces).

| CU | Nombre | Actor principal | Flujo principal (resumen) | Alternativas clave |
|---|---|---|---|---|
| CU-01 | Actualizar procesos | Operador | Ejecuta la ingesta → el sistema consulta SODA, filtra TI, normaliza, marca régimen y modalidad, y muestra el resumen. | SODA responde 429 → reintentos; registro inválido → se omite. |
| CU-02 | Buscar procesos | Usuario | Escribe texto o aplica filtros → ve la lista paginada. | Sin resultados → limpiar filtros. |
| CU-03 | Consultar la ficha | Usuario | Abre un proceso → ve metadatos, documentos y enlaces a SECOP. | Régimen especial → aviso; modalidad fuera del análisis → carga deshabilitada. |
| CU-04 | Cargar el pliego | Usuario | Descarga el PDF en SECOP → lo sube y lo asocia a un documento → el sistema valida, calcula la huella y extrae el texto por página. | Archivo inválido o sin texto → rechazo; huella repetida → reutiliza. |
| CU-05 | Analizar el pliego | Usuario, LLM | Solicita el análisis → el sistema revisa límites y caché, llama a `LlmClient`, valida el esquema, verifica citas y muestra los elementos con cita. | Límite superado → rechazo; salida inválida o tiempo agotado → fallido; cita no verificada → marcada. |
| CU-06 | Editar el perfil | Usuario | Modifica indicadores, UNSPSC, experiencia o atributos → guarda. | Dato inválido → error por campo; restaurar valores de ejemplo. |
| CU-07 | Ver compatibilidad | Usuario | Abre la compatibilidad → ve habilitación, puntaje legal parcial, «qué te falta» y avisos, cada uno con cita. | Régimen especial → aviso; RUP no en firme → advertencia; perfil editado → recálculo. |

**Matriz CU ↔ RF** (X = el caso de uso necesita el requisito):

| RF | CU-01 | CU-02 | CU-03 | CU-04 | CU-05 | CU-06 | CU-07 |
|---|---|---|---|---|---|---|---|
| RF-001 a RF-007 (ingesta) | X | | | | | | |
| RF-008 a RF-011 (búsqueda) | | X | | | | | |
| RF-012 a RF-016 (ficha) | | | X | | | | |
| RF-017 a RF-021 (carga) | | | | X | | | |
| RF-022 a RF-033 (análisis) | | | | | X | | |
| RF-034 a RF-038 (perfil) | | | | | | X | X |
| RF-039 a RF-048 (compatibilidad) | | | | | | | X |
| RF-049 (SODA) | X | | X | | | | |
| RF-050 (`LlmClient`) | | | | | X | | X |
| RF-051 (sin acceso automático a SECOP) | | | X | X | X | | |
| RF-052 (interfaz web) | | X | X | X | X | X | X |

Todos los RF están trazados a al menos un CU. La trazabilidad hacia adelante es RF → tarea (columna «Tarea») → prueba (columna «Verificación»); las historias de usuario se añaden en F1-T07 y F1-T09.

---

## 5. Fuera del alcance del MVP

| Excluido | Motivo / decisión | Tarea post-MVP |
|---|---|---|
| Registro, inicio de sesión, usuarios y roles | Recorte aprobado (PLAN) | F3-T06, F6-T07 |
| Varias empresas por cuenta (consultores) | Modelo preparado ([ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md)); el plan se define en F7-T01 | F7-T01 |
| Planes, pagos, facturación DIAN | ADR-0007, ADR-0008, ADR-0011 | F7-T01 a F7-T04 |
| Alertas por correo y su configuración | ADR-0022 | F5-T10, F6-T05 |
| Ingesta programada e incremental; detección y aplicación de adendas | ADR-0029. Desde F4-T06 la ingesta es incremental y la ficha avisa de adendas nuevas; la carga y el nuevo análisis siguen siendo manuales | F4-T06 (hecha), F3-T07 (trabajo recurrente en la cola) |
| Descarga automática del PDF desde SECOP | ADR-0029 (carga manual asistida); R-04 | — |
| OCR de pliegos escaneados | Recorte aprobado | F5-T13 |
| Chunking, embeddings y búsqueda semántica | Recorte aprobado; ADR-0005 | F5-T05 |
| Análisis consolidado de varios documentos de un proceso | S-05 | F1-T09 |
| Proponentes plurales (consorcio, unión temporal) | ADR-0014 | F1-T09 (simulación básica) |
| Carga del certificado RUP en PDF con IA | ADR-0015 (fase B) | Tarea nueva por crear |
| Estimación de puntaje por precio y calidad | ADR-0013 | — |
| Análisis de subasta inversa, contratación directa y acuerdos marco | ADR-0012 | — |
| SECOP I | ADR-0016 | — |
| Visor del PDF dentro de Licita | ADR-0020 | Revisión legal (F7-T06) |
| Observabilidad con Langfuse; logs, métricas y trazas | ADR-0010, ADR-0018 | F8-T01, F8-T02 |
| Despliegue en nube, staging, copias de seguridad | ADR-0009 | F3-T07, F8-T03 |
| Política de tratamiento, aviso de privacidad, términos | ADR-0024, ADR-0026 | F7-T05, F7-T06 |
| Conjunto dorado extenso y umbral de regresión en CI | — | F5-T12 |
| Contrato OpenAPI y mapeo OCDS completo | — | F2-T10; ampliación de F4-T02 |
| Historias de usuario y SRS completo | — | F1-T07, F1-T09 |

---

## Anexo A. Clasificación de modalidades de SECOP II (RF-005)

Valores de `modalidad_de_contratacion` observados el 2026-12-14 (`fixtures/secop/modalidades-conteo.json`).

| Valor en SECOP II | Modalidad (dominio) | Clasificación |
|---|---|---|
| Licitación pública · Licitación pública Obra Publica | Licitación pública | Analizable |
| Selección Abreviada de Menor Cuantía · Seleccion Abreviada Menor Cuantia Sin Manifestacion Interes | Selección abreviada de menor cuantía | Analizable |
| Concurso de méritos abierto · Concurso de méritos con precalificación | Concurso de méritos | Analizable |
| Mínima cuantía | Mínima cuantía (se analiza la invitación) | Analizable |
| Contratación régimen especial · Contratación régimen especial (con ofertas) | Régimen especial | Analizable con aviso (ADR-0016) |
| Selección abreviada subasta inversa · Licitación Pública Acuerdo Marco de Precios · Contratación directa · Contratación Directa (con ofertas) · Enajenación de bienes (con subasta / sobre cerrado) · Solicitud de información a los Proveedores · Subasta de prueba · No Definido | — | Fuera del análisis (visible en búsqueda) |
