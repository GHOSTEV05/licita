# Procesos de negocio en BPMN 2.0: «as-is» y «to-be»

> **Tarea:** F1-T06 · **Versión:** 1.0 (borrador, 2026-12-19) · **Norma:** BPMN 2.0.2 (OMG) · **Autor:** analista de negocio (Claude) · **Revisión:** pendiente de Santiago
>
> **Depende de:** [personas.md](../personas.md) (F1-T05) y [dominio.md](../../negocio/dominio.md) (F1-T01). **Alimenta a:** historias de usuario (F1-T07) y SRS completo (F1-T09).

| Archivo | Qué modela |
|---|---|
| [as-is.bpmn](as-is.bpmn) | Cómo una pyme de TI encuentra, evalúa y se presenta **hoy** a un proceso de SECOP II, sin Licita |
| [to-be.bpmn](to-be.bpmn) | El mismo proceso **con Licita**, con anotaciones de lo que queda **fuera del MVP** |

**Cómo abrirlos.** Arrastre el archivo a <https://demo.bpmn.io> o ábralo con Camunda Modeler. Los dos incluyen la sección `bpmndi:BPMNDiagram` con coordenadas de todas las formas y conexiones. Las etiquetas de eventos y compuertas no traen posición propia, así que el editor las ubica bajo cada elemento.

**Estado de la validación.** Los archivos se revisaron **a mano**: cada `sequenceFlow` y `messageFlow` apunta a elementos que existen, cada elemento tiene su forma o conexión en el diagrama, y cada compuerta que divide tiene su compuerta que une. **Falta abrirlos en bpmn.io** para confirmar que se dibujan bien. Esa comprobación la hace Santiago.

**Advertencia.** El modelo «as-is» describe una **hipótesis**: los pasos de la pyme salen de [personas.md](../personas.md) y son supuestos (S-P-01 a S-P-19) por validar con entrevistas, cuyo método está pendiente en **D-032**.

---

## 1. Alcance y convenciones

- **Modalidades.** Los modelos siguen la secuencia de **licitación pública, selección abreviada de menor cuantía y concurso de méritos**: proyecto de pliego, observaciones, pliego definitivo, adendas y cierre ([dominio.md §2.2](../../negocio/dominio.md#22-modalidades), [§3](../../negocio/dominio.md#3-ciclo-de-vida-de-un-proceso-en-secop-ii-y-correspondencia-con-ocds)). La **mínima cuantía**, cuarta modalidad del MVP ([ADR-0012](../../decisiones/adr/0012-modalidades-mvp.md)), no tiene proyecto de pliego: la compuerta de observaciones siempre sale por «No». Tampoco se exige RUP y no se puede subsanar. Una anotación de texto en el pool de la entidad lo indica.
- **Un proceso a la vez.** Cada instancia representa una oportunidad. La búsqueda periódica se modela con un evento de inicio temporizado.
- **Ids en inglés y nombres en español.** Prefijos: `e_` para la entidad, `l_` para Licita, `task_`, `gw_` (compuerta), `catch_` (evento intermedio de captura), `boundary_`, `start_`, `end_`, `flow_` (flujo de secuencia), `mf_` (flujo de mensaje), `ann_` (anotación).
- **Fuera del MVP.** Los elementos que el MVP no cubre siguen en el modelo, pero llevan una anotación de texto que empieza por «Fuera del MVP» y el nombre del flujo de mensaje lo repite entre paréntesis.
- **Simplificaciones** 🟡 PROVISIONAL (nivel de detalle; se revisa tras las entrevistas de D-032):
  - no se modelan la audiencia de riesgos y aclaraciones, la manifestación de interés ni el sorteo de menor cuantía;
  - las adendas se modelan como un ciclo antes de recibir ofertas, aunque en la realidad ocurren mientras el plazo está abierto;
  - la subsanación se resume en una sola tarea, sin el traslado del informe;
  - el seguimiento posterior (adjudicación, contrato) termina en «Oferta en evaluación».

---

## 2. Participantes y carriles

| Pool | Carril | Rol | En as-is | En to-be |
|---|---|---|---|---|
| **SECOP II y entidad estatal** | — | La entidad publica y gestiona el proceso en SECOP II, y sus datos abiertos alimentan a Licita | Sí | Sí, igual |
| **Pyme de TI (proponente)** | **Analista de licitaciones** | Busca, lee, verifica y prepara la oferta. Es la persona A de personas.md | Sí | Sí |
| | **Gerente** | Decide si se presenta, aprueba el precio y firma. Es la persona G | Sí | Sí |
| **Licita** | — | Ingesta, análisis del pliego, compatibilidad y avisos | No | Sí |

La consultora (persona C) no se modela aparte: hace el mismo recorrido que la analista para cada empresa cliente. El MVP maneja una sola empresa ([ADR-0027](../../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md); personas.md §6).

---

## 3. Pool de la entidad (común a los dos modelos)

| Id | Tipo | Nombre | Base |
|---|---|---|---|
| `e_start` | Evento de inicio | Necesidad de contratación aprobada | Planeación y estudios previos ([dominio.md §3.1](../../negocio/dominio.md#31-etapas)) |
| `e_task_publish_draft` | Tarea de envío | Publicar aviso, proyecto de pliego y estudios previos | Decreto 1082, art. 2.2.1.1.2.1.4 |
| `e_timer_observations` | Evento intermedio de temporizador | Vence el plazo de observaciones | 10 días hábiles en licitación y 5 en menor cuantía y concurso |
| `e_task_answer_observations` | Tarea | Responder las observaciones | Ley 1150, art. 8 |
| `e_task_publish_final` | Tarea de envío | Expedir el acto de apertura y publicar el pliego definitivo | dominio.md §3.1, etapa 4 |
| `e_gw_addendum_merge` / `e_gw_addendum` | Compuertas exclusivas (unión y división) | ¿Hay que modificar el pliego? | Ciclo: puede haber varias adendas |
| `e_task_publish_addendum` | Tarea de envío | Publicar una adenda | Ley 80, art. 30 num. 5; Decreto 1082, art. 2.2.1.1.2.2.1 |
| `e_task_receive_offers` | Tarea | Recibir ofertas en SECOP II | — |
| `e_timer_closing` | Evento intermedio de temporizador | Cierre: vence el plazo de ofertas | Fecha y hora del cronograma |
| `e_task_evaluate` | Tarea | Verificar habilitantes, evaluar y publicar el informe | Ley 80, art. 30 num. 8; Ley 1150, art. 5 |
| `e_task_award` | Tarea | Adjudicar o declarar desierto | dominio.md §3.1, etapa 8 |
| `e_end` | Evento de fin | Proceso adjudicado o desierto | — |

---

## 4. Modelo «as-is» (hoy, sin Licita)

### 4.1 Recorrido

1. **Inicio temporizado** `start_weekly_review`: la analista revisa periódicamente SECOP II (la frecuencia es un supuesto).
2. `task_search_secop`: busca por palabras clave y UNSPSC. Recibe el mensaje `mf_process_published` de la entidad.
3. **Compuerta** `gw_relevant` (¿Hay un proceso de TI relevante?): si no hay, termina en `end_no_opportunity`.
4. `gw_documents_merge` (unión) → `task_download_documents` (tarea manual, documento por documento) → `task_read_documents` → `task_check_spreadsheet`: lectura completa y verificación en hoja de cálculo. La anotación `ann_manual_reading` resume el dolor.
5. **Compuerta** `gw_observations` (¿Es proyecto de pliego y hay requisitos que observar?):
   - **Sí** → `task_send_observations` (mensaje `mf_observations` a la entidad) → **evento de mensaje** `catch_final_pliego`, que espera el pliego definitivo (`mf_final_pliego`) → vuelve a `gw_documents_merge` para releer el definitivo.
   - **No** → `task_prepare_summary`.
6. Carril de la gerente: `task_decide` → **compuerta** `gw_go` (¿Se presenta?). **No** → `end_discarded`; **Sí** → `task_prepare_offer`.
7. `task_prepare_offer` tiene un **evento de borde de mensaje sin interrupción** `boundary_addendum` (Adenda publicada, `mf_addendum`). Lanza `task_review_addendum`, que rehace la verificación, sin detener la preparación de la oferta, y termina en `end_addendum_reviewed`.
8. `task_approve_sign` (gerente) → `task_submit_offer` (mensaje `mf_offer`) → **evento de mensaje** `catch_evaluation_report` (`mf_evaluation_report`) → `task_review_report` (subsanación, `mf_cure`) → `end_offer_in_evaluation`.

### 4.2 Compuertas

| Id | Tipo | Pregunta | Salidas | Se une en |
|---|---|---|---|---|
| `gw_relevant` | Exclusiva | ¿Hay un proceso de TI relevante? | Sí, No | No se une: «No» termina en un evento de fin |
| `gw_documents_merge` | Exclusiva (unión) | — | — | Une la entrada inicial con el regreso tras el pliego definitivo |
| `gw_observations` | Exclusiva | ¿Es proyecto de pliego y hay requisitos que observar? | Sí (ciclo), No | El ciclo vuelve a `gw_documents_merge` |
| `gw_go` | Exclusiva | ¿Se presenta? | Sí, No | No se une: «No» termina en `end_discarded` |

### 4.3 Puntos de dolor visibles en el modelo

| Elemento | Dolor (personas.md) |
|---|---|
| `task_search_secop` | Volumen alto y falsos positivos (personas.md §3.4; [fuentes-secop.md §4](../../datos/fuentes-secop.md#4-volumen-observado-2026-12-14)) |
| `task_download_documents`, `task_read_documents` | Documentos repartidos y lectura completa (S-P-02, S-P-13) |
| `task_check_spreadsheet` | SMMLV, UNSPSC a clase, «≤» frente a «≥», cobertura de intereses indeterminada (S-P-12) |
| Ciclo de observaciones | Releer todo con el pliego definitivo |
| `boundary_addendum` | Adendas de último momento y repetir la verificación |
| `task_decide` | La gerente decide con un resumen que no puede comprobar (S-P-01) |

---

## 5. Modelo «to-be» (con Licita)

### 5.1 Pool de la pyme

| # | Elemento | Tipo | Qué cambia frente al as-is |
|---|---|---|---|
| 1 | `start_weekly_review` | Inicio temporizado | Igual. Con alertas (fuera del MVP), la búsqueda la dispararía `mf_alert` |
| 2 | `task_update_profile` | Tarea de usuario | **Nueva.** El perfil RUP se mantiene en Licita (`mf_profile`); al guardarlo se recalcula la compatibilidad sin volver a extraer |
| 3 | `task_search_licita` | Tarea de usuario | Búsqueda y filtros de TI en Licita (`mf_search`) en lugar de SECOP II |
| 4 | `gw_relevant` → `end_no_opportunity` | Compuerta y fin | Igual |
| 5 | `gw_card_merge` → `task_review_card` | Unión y tarea | **Nueva.** Ficha con metadatos, lista de documentos sin duplicados y enlaces a SECOP |
| 6 | `gw_analyzable` | Compuerta exclusiva | **Nueva.** «No» (subasta inversa, contratación directa, otras) lleva a la revisión manual |
| 7 | `task_download_pliego` | Tarea manual | **Se mantiene manual por diseño** ([ADR-0029](../../decisiones/adr/0029-pdf-carga-manual-asistida.md)): descarga en el navegador (`mf_download`); anotación `ann_manual_upload` |
| 8 | `task_upload_pliego` | Tarea de envío | **Nueva.** Envía el PDF a Licita (`mf_upload`) |
| 9 | `gw_wait_result` | **Compuerta basada en eventos** | **Nueva.** El análisis es asíncrono: espera `catch_analysis_completed` o `catch_analysis_failed`, lo que llegue primero |
| 10 | `task_review_result` | Tarea de usuario | **Nueva.** Habilitación, puntaje legal parcial y «qué te falta», cada uno con cita |
| 11 | `gw_undetermined` | Compuerta exclusiva | **Nueva.** ¿Hay veredictos «no determinable» o «requiere documento»? |
| 12 | `gw_manual_merge` → `task_manual_review` | Unión y tarea | Recibe tres casos: modalidad no analizable, carga rechazada o análisis fallido, y veredictos no determinables. En el último caso solo se revisan esos requisitos, con la cita como punto de partida |
| 13 | `gw_eval_merge` | Exclusiva (unión) | Une el camino automático y el manual |
| 14 | `gw_observations` → `task_send_observations` → `catch_final_pliego` | Igual que en el as-is | El ciclo vuelve a la ficha (`gw_card_merge`): el pliego definitivo se carga y se analiza de nuevo, y su huella distinta cuenta para los límites de uso (RNF-008) |
| 15 | `task_prepare_summary` | Tarea de usuario | El resumen se arma con las citas de Licita, pero **fuera de Licita** (hueco H-05) |
| 16 | `task_decide` → `gw_go` | Tarea y compuerta (gerente) | **La decisión sigue siendo humana** (anotación `ann_human_decision`; RNF-040) |
| 17 | `task_prepare_offer` + `boundary_addendum` → `task_review_addendum` | Tarea con evento de borde sin interrupción | La adenda llega por SECOP II (`mf_addendum`, en el MVP) o por aviso de Licita (`mf_addendum_notice`, fuera del MVP). La analista la carga y revisa el nuevo resultado |
| 18 | `task_approve_sign` → `task_submit_offer` → `catch_evaluation_report` → `task_review_report` → `end_offer_in_evaluation` | Igual que en el as-is | Preparar y presentar la oferta sigue fuera de Licita |

### 5.2 Pool de Licita

Tiene tres flujos con su propio evento de inicio:

**a) Ingesta** (`l_start_ingest` → `l_task_fetch` → `l_task_normalize` → `l_task_alert` → `l_end_ingest`). La inicia el operador bajo demanda. `l_task_fetch` recibe los metadatos y la lista de documentos de los datos abiertos (`mf_metadata`). `l_task_alert` y la ingesta programada están **fuera del MVP** (anotación `ann_out_of_mvp_alerts`).

**b) Análisis del pliego** (inicia con el mensaje `l_start_pdf_received`):

| Id | Tipo | Nombre | Requisitos |
|---|---|---|---|
| `l_task_validate` | Tarea de servicio | Validar el PDF, calcular la huella y extraer el texto por página | RF-018, RF-019, RF-020 |
| `l_gw_valid` | Exclusiva | ¿PDF válido y con texto? «No» va a `l_gw_failure_merge` | RF-018, RF-020 |
| `l_gw_cache` | Exclusiva | ¿Hay un análisis en caché? «Sí» salta la extracción hasta `l_gw_cache_merge` | RF-019, RNF-010; [ADR-0031](../../decisiones/adr/0031-aislamiento-por-empresa-cache-por-huella.md) |
| `l_gw_limit` | Exclusiva | ¿Dentro de los límites de uso? «No» va a `l_gw_failure_merge` sin llamar al LLM | RNF-008; [ADR-0028](../../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md) |
| `l_task_extract` | Tarea de servicio | Extraer requisitos, factores y cronograma con el LLM | RF-023 a RF-025, RF-050 |
| `l_boundary_llm_error` | Evento de borde de error (con interrupción) | Salida inválida o tiempo agotado (error `error_llm_output`), tras el reintento | RF-028, RNF-019 |
| `l_task_verify` | Tarea de servicio | Validar el esquema y verificar cada cita | RF-026, RF-027, RF-028 |
| `l_gw_cache_merge` | Exclusiva (unión) | Une el camino con caché y el de extracción nueva | — |
| `l_task_compute` | **Tarea de reglas de negocio** | Calcular habilitación, puntaje legal y «qué te falta» con reglas, sin LLM | RF-039 a RF-048 |
| `l_end_completed` | Fin de mensaje | Análisis completado → `mf_completed` | RF-022, RF-032 |
| `l_gw_failure_merge` | Exclusiva (unión) | Une los tres caminos de fallo | — |
| `l_end_not_available` | Fin de mensaje | Carga rechazada o análisis fallido → `mf_not_available`, con el motivo | RF-022, RNF-016 |

La anotación `ann_async` recuerda que el estado es visible (en cola, en proceso, completado, fallido), que se reintenta una vez y que una cita no verificada deja su requisito en «no determinable».

**c) Aviso de adendas** (`l_start_addendum` → `l_task_notify_addendum` → `l_end_addendum`), **fuera del MVP** (anotación `ann_out_of_mvp_addendum`). Lo dispara la adenda en los metadatos (`mf_addendum_metadata`) y avisa con el enlace a SECOP (`mf_addendum_notice`). Es el diseño de ADR-0029 y F4-T06: Licita detecta y avisa, y la persona descarga y carga el documento. Nota del 2026-12-19: F4-T06 ya está implementada en la rama `feat/f4-t06-adendas`; cuando se fusione, este flujo y la ingesta programada dejan de estar fuera del MVP y hay que quitar sus anotaciones.

### 5.3 Compuertas del to-be y cómo se cierran

| División | Tipo | Salidas | Se une en |
|---|---|---|---|
| `gw_relevant` | Exclusiva | Sí, No | «No» termina en `end_no_opportunity` |
| `gw_analyzable` | Exclusiva | Sí, No | «No» se une en `gw_manual_merge`, y luego todo en `gw_eval_merge` |
| `gw_wait_result` | Basada en eventos | Análisis completado, Carga rechazada o análisis fallido | Fallido → `gw_manual_merge`; completado → `gw_undetermined` |
| `gw_undetermined` | Exclusiva | Sí, No | Sí → `gw_manual_merge`; No → `gw_eval_merge` |
| `gw_observations` | Exclusiva | Sí (ciclo), No | El ciclo vuelve a `gw_card_merge` |
| `gw_go` | Exclusiva | Sí, No | «No» termina en `end_discarded` |
| `l_gw_valid` | Exclusiva | Sí, No | «No» → `l_gw_failure_merge` |
| `l_gw_cache` | Exclusiva | Sí, No | «Sí» → `l_gw_cache_merge` |
| `l_gw_limit` | Exclusiva | Sí, No | «No» → `l_gw_failure_merge` |
| `e_gw_addendum` | Exclusiva | Sí (ciclo), No | El ciclo vuelve a `e_gw_addendum_merge` |

### 5.4 Flujos de mensaje del to-be

| Id | De → a | Contenido | MVP |
|---|---|---|---|
| `mf_metadata` | Entidad → `l_task_fetch` | Metadatos y lista de documentos (datos abiertos) | Sí (RF-001, RF-013, RF-049) |
| `mf_profile` | `task_update_profile` → Licita | Perfil guardado | Sí (RF-034 a RF-036, RF-045) |
| `mf_search` | `task_search_licita` → Licita | Búsqueda y filtros | Sí (RF-008 a RF-011) |
| `mf_alert` | `l_task_alert` → `task_search_licita` | Alerta | **No** (F5-T10, F6-T05) |
| `mf_download` | `task_download_pliego` → entidad | Descarga del PDF en el navegador | Sí (RF-021, RF-051) |
| `mf_upload` | `task_upload_pliego` → `l_start_pdf_received` | PDF del pliego | Sí (RF-017) |
| `mf_completed` | `l_end_completed` → `catch_analysis_completed` | Resultado con citas | Sí (RF-032, RF-039 a RF-044) |
| `mf_not_available` | `l_end_not_available` → `catch_analysis_failed` | Motivo del rechazo o del fallo | Sí (RF-018, RF-020, RF-022, RNF-008) |
| `mf_observations`, `mf_final_pliego`, `mf_offer`, `mf_evaluation_report`, `mf_cure` | Pyme ↔ entidad | Igual que en el as-is | Fuera de Licita |
| `mf_addendum` | Entidad → `boundary_addendum` | Adenda vista en SECOP II | Sí (fuera de Licita) |
| `mf_addendum_metadata` | Entidad → `l_start_addendum` | Adenda en los metadatos | **No** (F4-T06) |
| `mf_addendum_notice` | `l_task_notify_addendum` → `boundary_addendum` | Aviso con enlace | **No** (F4-T06, ADR-0029) |

---

## 6. Qué cubre el MVP y qué no

| Parte del to-be | MVP | Referencia |
|---|---|---|
| Ingesta bajo demanda, filtro de TI, normalización, régimen y modalidad | Sí | CU-01; RF-001 a RF-007 |
| Ingesta programada | No | F4-T06 |
| Alertas | No | F5-T10, F6-T05 |
| Búsqueda, ficha y lista de documentos | Sí | CU-02, CU-03; RF-008 a RF-016 |
| Descarga y carga manual del PDF | Sí, manual por diseño | CU-04; RF-017 a RF-021; ADR-0029 |
| Análisis asíncrono, caché, límites, fallo y citas verificadas | Sí | CU-05; RF-022 a RF-033; RNF-008, RNF-010, RNF-019 |
| Perfil, compatibilidad, «no determinable» y «qué te falta» | Sí | CU-06, CU-07; RF-034 a RF-048 |
| Análisis de varios documentos juntos (pliego, estudios previos, anexos) | No: un PDF por análisis | SRS S-05; hueco H-04 |
| Detección y aviso de adendas | No; en el MVP la analista vuelve a cargar el PDF | F4-T06; hueco H-03 |
| Resumen compartible y registro de la decisión | No | Huecos H-05, H-06 |
| Preparar y presentar la oferta | Fuera del alcance del producto | personas.md §5.2, etapa 7 |

---

## 7. Diferencias entre el as-is y el to-be

| Aspecto | As-is | To-be |
|---|---|---|
| Participantes | Pyme y entidad | Se suma **Licita** como tercer pool |
| Descubrimiento | Búsqueda manual en SECOP II | Búsqueda con filtros de TI y, después del MVP, alertas |
| Obtención del pliego | Descarga manual de todos los documentos | Sigue manual (ADR-0029), pero solo del documento que se analiza, guiada por la lista de documentos |
| Lectura y verificación | Lectura completa y hoja de cálculo | Extracción con citas y cálculo determinista; la persona revisa solo lo «no determinable» |
| Fallos | No hay un sistema que falle; el riesgo es el error humano | Fallo explícito (`l_end_not_available`) con camino manual de respaldo |
| Asincronía | No aplica | Compuerta basada en eventos `gw_wait_result` |
| Adendas | Se descubren en SECOP II | Igual en el MVP; aviso automático después del MVP |
| Decisión | Humana, con un resumen no comprobable | Humana, con citas comprobables |
| Oferta y subsanación | Manual | Igual (fuera del producto) |

---

## 8. Trazabilidad a las etapas del mapa de viaje, los casos de uso y los requisitos

Etapas de [personas.md §5.2](../personas.md#52-etapas).

| Etapa del mapa de viaje | Elementos as-is | Elementos to-be | CU | RF / RNF |
|---|---|---|---|---|
| 0 Configurar el perfil | — (vive en una hoja de cálculo) | `task_update_profile`, `mf_profile` | CU-06 | RF-034 a RF-038, RF-045, RNF-036 |
| 1 Descubrir el proceso | `start_weekly_review`, `task_search_secop`, `gw_relevant` | `start_weekly_review`, `task_search_licita`, `gw_relevant`, flujo de ingesta de Licita, `mf_metadata`, `mf_search`, `mf_alert` (fuera del MVP) | CU-01, CU-02 | RF-001 a RF-011, RF-049 |
| 2 Revisar la ficha | — | `gw_card_merge`, `task_review_card`, `gw_analyzable` | CU-03 | RF-012 a RF-016 |
| 3 Descargar y cargar el pliego | `task_download_documents` | `task_download_pliego`, `task_upload_pliego`, `mf_download`, `mf_upload`, `l_task_validate`, `l_gw_valid` | CU-04 | RF-017 a RF-021, RF-051 |
| 4 Análisis | `task_read_documents` | `gw_wait_result`, `l_gw_cache`, `l_gw_limit`, `l_task_extract`, `l_boundary_llm_error`, `l_task_verify`, `l_end_not_available`, `catch_analysis_failed` | CU-05 | RF-022 a RF-033, RF-050; RNF-005, RNF-008, RNF-010, RNF-019, RNF-025 |
| 5 Revisar habilitación, puntaje legal y «qué te falta» | `task_check_spreadsheet` | `l_task_compute`, `l_end_completed`, `catch_analysis_completed`, `task_review_result`, `gw_undetermined`, `task_manual_review` | CU-07 | RF-039 a RF-048; RNF-002, RNF-040 |
| (observaciones al proyecto de pliego) | `gw_observations`, `task_send_observations`, `catch_final_pliego` | Iguales | — | Sin requisito; volver a analizar el definitivo usa CU-04 y CU-05 |
| 6 Decidir presentarse o no | `task_prepare_summary`, `task_decide`, `gw_go` | Iguales, con citas | — | RNF-040; sin requisito para el resumen ni el registro (huecos H-05, H-06) |
| 7 Preparar la oferta | `task_prepare_offer`, `task_approve_sign`, `task_submit_offer` | Iguales | — | RF-025 y RF-044 dan insumos (hueco H-07) |
| 8 Seguimiento | `boundary_addendum`, `task_review_addendum`, `catch_evaluation_report`, `task_review_report` | Iguales, más el flujo de aviso de adendas (fuera del MVP) | CU-04, CU-05 (volver a cargar) | Sin requisito para adendas (hueco H-03; F4-T06) |

---

## 9. Decisiones detectadas

- **🔴 Ninguna nueva.** Lo que falta para cerrar los huecos (H-03 a H-07) ya está registrado como decisión de alcance para F1-T09 y F7-T01 en [personas.md §9](../personas.md#9-decisiones-detectadas). Validar el as-is depende de **D-032** (método de las entrevistas).
- **🟡 Nivel de detalle de los modelos** (simplificaciones de la §1): se omiten la audiencia de riesgos, la manifestación de interés y el sorteo; las adendas se modelan como un ciclo antes de las ofertas; la subsanación queda en una tarea. Se revisa tras las entrevistas. Para la tabla «Provisionales» de PENDIENTES.md.
- **🟢 Decisiones menores de diagramación:** orden de los pools (entidad arriba, pyme en medio y Licita abajo), un único mensaje para «carga rechazada o análisis fallido», ids en inglés con prefijos.
