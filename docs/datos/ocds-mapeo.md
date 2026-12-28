# Mapeo mínimo de SECOP II al modelo de Licita (F4-T02)

Este documento dice cómo cada campo de los conjuntos de datos abiertos de SECOP II se convierte en el modelo de Licita (tablas `processes` y `process_documents`, `apps/api/src/infra/db/schema.ts`). También da la ruta equivalente en el [Open Contracting Data Standard (OCDS) 1.1](https://standard.open-contracting.org/latest/es/schema/reference/). El mapeo OCDS completo (planning, award, contract, implementation) es post-MVP.

Las fuentes, el volumen y los riesgos de calidad están en [fuentes-secop.md](fuentes-secop.md). Los procesos son **datos públicos compartidos** entre todas las cuentas, así que este mapeo no depende de cómo se modelen cuentas y empresas (D-026).

## 1. Reglas generales

| Regla | Detalle |
|---|---|
| Vacíos | «No Definido», «No definido», «No Adjudicado», «No Aplica» y la cadena vacía → `null`. |
| Fechas | SODA las entrega sin zona (`2026-11-09T00:00:00.000`). Se interpretan en hora de Colombia (UTC−5) y se guardan como `timestamptz`. ⚠ Supuesto documentado en fuentes-secop §3. |
| Dinero | `precio_base` llega como texto → `numeric(18,2)` en pesos. Si no es un número finito ≥ 0, `null`. |
| UNSPSC | Se quita el prefijo `V1.` y se exigen 8 dígitos (`parseUnspscCode`, `packages/domain/src/unspsc.ts`). Si no cumple, `null`. |
| Datos personales | `nombre_del_adjudicador`, `nombre_del_proveedor`, `nit_del_proveedor_adjudicado` y `codigoproveedor` **no se leen** (lista blanca de columnas en `PROCESS_COLUMNS`; LEG-19). `raw` guarda solo las columnas de la lista blanca. |
| Clave | `id_del_portafolio` es único: la ingesta hace *upsert* por esa clave (idempotencia, F4-T04). Si SODA trae varias filas del mismo portafolio, gana la de `fecha_de_ultima_publicaci` más reciente. |

## 2. Procesos: conjunto `p6dx-8zbt` → tabla `processes`

| Campo SODA | Columna | Transformación | OCDS 1.1 |
|---|---|---|---|
| `id_del_portafolio` | `portfolio_id` | Texto tal cual (`CO1.BDOS.n`). | `ocid` (sufijo) / `tender.id` |
| `id_del_proceso` | `secop_process_id` | Texto tal cual (`CO1.REQ.n`). | `tender.identifiers` (extensión) |
| `referencia_del_proceso` | `reference` | Vacíos → `null`. | `tender.title` (complemento) |
| `entidad` | `entity_name` | Texto, espacios recortados. | `buyer.name` |
| `nit_entidad` | `entity_nit` | Solo dígitos. | `buyer.identifier.id` (esquema `CO-NIT`) |
| `departamento_entidad`, `ciudad_entidad` | `department`, `city` | Vacíos → `null`. | `parties[buyer].address.region` / `.locality` |
| `nombre_del_procedimiento` | `title` | Texto. | `tender.title` |
| `descripci_n_del_procedimiento` | `description` | Texto. | `tender.description` |
| `modalidad_de_contratacion` | `modality` | Valor original. | `tender.procurementMethodDetails` |
| `modalidad_de_contratacion` | `is_special_regime` | `true` si contiene «régimen especial» (ADR-0016: se marca, no se excluye). | — |
| `modalidad_de_contratacion` | `is_analyzable` | `true` para licitación pública, selección abreviada de menor cuantía (con o sin manifestación de interés), concurso de méritos (abierto o con precalificación) y mínima cuantía (ADR-0012). | `tender.procurementMethod` (`open`/`selective`) |
| `codigo_principal_de_categoria` | `unspsc_main` | 8 dígitos sin `V1.`. | `tender.items[0].classification` (esquema `UNSPSC`) |
| `categorias_adicionales` | `unspsc_additional` | Lista separada por comas; cada código normalizado; «No definido» → lista vacía. | `tender.items[n].classification` |
| (derivado) | `is_it_sector` | 🟡 Segmento 43 completo, o familias 8111 y 8116 del segmento 81, en el código principal o en los adicionales. La revisión del objeto por palabras clave queda como señal aparte (ver [evals/mini/seleccion.md](../../evals/mini/seleccion.md)). | — |
| (derivado) | `possibly_out_of_sector` | RF-006: ni `nombre_del_procedimiento` ni `descripci_n_del_procedimiento` contienen una palabra clave de TI (🟡 lista en `packages/domain/src/sector-keywords.ts`, sin tildes ni mayúsculas). Se marca, no se descarta. | — |
| `precio_base` | `base_price_cop` | Número en COP. | `tender.value.amount` + `currency = COP` |
| `fase` | `phase` | Texto. | `tender.status` (aprox.) |
| `estado_del_procedimiento` | `status` | Texto. | `tender.status` |
| `estado_de_apertura_del_proceso` | `opening_status` | Texto («Abierto», «Cerrado»). | — |
| `fecha_de_publicacion_del` | `published_at` | Fecha en hora de Colombia. | `tender.tenderPeriod.startDate` (aprox.) |
| `fecha_de_ultima_publicaci` | `last_published_at` | Fecha en hora de Colombia; detecta cambios. | `date` del release |
| `fecha_de_recepcion_de` | `closing_at` | Fecha en hora de Colombia; cierre de ofertas. | `tender.tenderPeriod.endDate` |
| `urlproceso.url` | `secop_url` | Se toma `.url` del objeto; solo `https://community.secop.gov.co/`. | `tender.documents` / `links` |
| (fila completa de la lista blanca) | `raw` | JSON sin campos personales. | — |

## 3. Documentos: conjuntos `dmgg-8hin` (2026) y anteriores → tabla `process_documents`

| Campo SODA | Columna | Transformación | OCDS 1.1 |
|---|---|---|---|
| `proceso` | `process_id` | Se busca el proceso por `portfolio_id`; sin proceso, el documento se ignora. | relación con `tender` |
| `id_documento` | `secop_document_id` | Texto; único (los duplicados por año se ignoran). | `tender.documents[].id` |
| `nombre_archivo` | `file_name` | Texto. | `tender.documents[].title` |
| `extensi_n` | `extension` | Minúsculas, sin punto. | `tender.documents[].format` |
| `tamanno_archivo` | `size_bytes` | Entero en bytes. | — |
| `fecha_carga` | `uploaded_at` | Fecha en hora de Colombia. | `tender.documents[].datePublished` |
| `url_descarga_documento.url` | `download_url` | Se toma `.url`; solo para el enlace «Abrir en SECOP» (RF-051: el backend no lo descarga). | `tender.documents[].url` |
| `nombre_archivo` (derivado) | `kind` | Reglas sobre el nombre, sin tildes y en minúsculas, en este orden: «adenda» → `adenda`; «proyecto» y «pliego» → `proyecto_pliego`; «pliego» o «condiciones» o «invitacion» → `pliego_definitivo`; «estudio previo» → `estudio_previo`; «aviso» → `aviso`; si no, `otro`. | `tender.documents[].documentType` (`tenderNotice`, `biddingDocuments`, `clarifications`…) |

## 4. Pliego cargado por la persona (F4-T05)

El PDF no se descarga de SECOP (WAF; fuentes-secop §5). La persona lo carga y Licita guarda la huella SHA-256 y la asociación con un `process_documents` de la lista (o con el proceso, si el documento no aparece). La cita apunta al `download_url` de ese documento (ADR-0020). En OCDS, el análisis de Licita no tiene equivalente: es información derivada, no publicada por la entidad.
