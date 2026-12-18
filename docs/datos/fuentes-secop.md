# Fuentes de datos de SECOP II

> **Tarea:** F4-T01 · **Fecha de la investigación:** 2026-12-14 · **Estado:** versión para el MVP
> Todas las cifras salen de consultas reales a la API de datos abiertos hechas ese día. Las respuestas de ejemplo están en [`fixtures/secop/`](../../fixtures/secop/), redactadas según [ADR-0021](../decisiones/adr/0021-repo-publico-evals-privadas.md).

## 1. Conclusiones

1. **Los metadatos de los procesos se obtienen legalmente y sin costo** de la API SODA de datos.gov.co. El conjunto principal es «SECOP II - Procesos de Contratación» (`p6dx-8zbt`). Se actualiza a diario, tiene licencia CC BY-SA 4.0 y respondió en menos de 1 s sin token.
2. **La lista de documentos de cada proceso también está en datos abiertos** («SECOP II - Archivos Descarga», `dmgg-8hin` para 2026). Incluye el proyecto de pliego, el pliego definitivo y los estudios previos, con su URL de descarga.
3. **El PDF no se puede descargar en automático.** La URL de descarga (`community.secop.gov.co/Public/Archive/RetrieveFile/...`) responde **403** a un cliente automático porque la protege un firewall de Azure con un desafío JavaScript antibots. **No se evade:** sería saltar un control técnico (ver §5).
4. **Consecuencia para el MVP:** se confirma el respaldo aprobado. Licita muestra la lista de documentos del proceso con sus enlaces; el usuario descarga el pliego en su navegador y lo sube (F4-T05). La estrategia posterior al MVP queda en **[D-028](../decisiones/PENDIENTES.md#d-028--cómo-obtener-los-pdf-de-los-pliegos-después-del-mvp)**.
5. **El régimen especial se distingue por el campo `modalidad_de_contratacion`**, con los valores «Contratación régimen especial» y «Contratación régimen especial (con ofertas)» (ADR-0016).
6. **La fecha de cierre** (`fecha_de_recepcion_de`) viene llena en el 100 % de los procesos abiertos de las modalidades del MVP. En régimen especial y en contratación directa casi nunca viene; para esos procesos la fecha se extrae del pliego.

## 2. Fuentes evaluadas

| Fuente | ID / URL | Qué trae | Licencia | Actualización | Uso en el MVP |
|---|---|---|---|---|---|
| SECOP II - Procesos de Contratación | `p6dx-8zbt` | Un registro por proceso: entidad, modalidad, UNSPSC, precio base, fechas, fase, estado y URL del proceso | CC BY-SA 4.0 | Diaria | **Sí: fuente principal** (F4-T03, F4-T04) |
| SECOP II - Archivos Descarga Historico 2026 | `dmgg-8hin` (≈ 134 millones de filas) | Un registro por documento: proceso, nombre, tamaño, extensión, fecha de carga y URL de descarga | CC BY-SA 4.0 | Diaria | **Sí: lista de documentos y enlaces** (F4-T05) |
| Archivos Descarga de años anteriores | `h4m3-b4e2` (2025), `nbae-kzan` (2024), `3skv-9na7` (2023), `kgcd-kt7i` (2022), `f8va-cf4m` (hasta 2021) | Igual que el anterior, por año de carga | CC BY-SA 4.0 | Diaria | Solo si un proceso abierto tiene documentos cargados en un año anterior |
| SECOP II - Contratos Electrónicos | `jbjy-vk9h` | Contratos firmados | CC BY-SA 4.0 | Diaria | No (post-MVP: experiencia, competidores). Contiene datos personales (ADR-0021) |
| Proponentes por Proceso SECOP II | `hgi6-6wh3` | Quién se presentó a cada proceso | CC BY-SA 4.0 | Diaria | No (post-MVP: análisis de competencia) |
| SECOP Integrado | `rpmr-utcd` | SECOP I + II unificados | CC BY-SA 4.0 | Diaria | No (ADR-0016: solo SECOP II) |
| API OCDS de Colombia Compra Eficiente | `apiocds.colombiacompra.gov.co` | Publicación en estándar OCDS | ⚠ por verificar | ⚠ | No. **No respondió** (404 en el puerto 443; el puerto 8443 no conectó). Se reintenta en F4-T02 para el mapeo OCDS |
| Portal `community.secop.gov.co` (raspado) | — | Páginas del proceso y PDF | Términos propios | — | **Descartado**: protegido por firewall antibots y los términos limitan la explotación comercial ([tratamiento-datos.md §6](../legal/tratamiento-datos.md)) |

Búsqueda en el catálogo: `https://api.us.socrata.com/api/catalog/v1?domains=www.datos.gov.co&q=SECOP II`.

## 3. Campos del conjunto de procesos que usa el MVP

El mapeo campo por campo al modelo de Licita y a OCDS está en [ocds-mapeo.md](ocds-mapeo.md). Aquí van los campos clave y sus particularidades:

| Campo | Uso | Particularidad observada |
|---|---|---|
| `id_del_portafolio` | **Clave para unir con los documentos** (`proceso` en `dmgg-8hin`) | Formato `CO1.BDOS.<n>` |
| `id_del_proceso` | Identificador del proceso | Formato `CO1.REQ.<n>`. Un portafolio puede tener varios |
| `urlproceso.url` | Enlace «Ver en SECOP» (ADR-0020) | Objeto `{ "url": … }`, no texto |
| `entidad`, `nit_entidad`, `departamento_entidad`, `ciudad_entidad` | Entidad y ubicación | — |
| `nombre_del_procedimiento`, `descripci_n_del_procedimiento` | Título y búsqueda por texto | Los nombres de campo vienen truncados (`descripci_n…`) |
| `modalidad_de_contratacion` | Filtro de modalidad y marca de régimen especial | 18 valores distintos (ver `fixtures/secop/modalidades-conteo.json`) |
| `codigo_principal_de_categoria` | UNSPSC principal; filtro del sector TI | Prefijo `V1.` y 8 dígitos (`V1.43233200`). **Clasificación ruidosa**: hay procesos de lavado de llantas con código 43 |
| `categorias_adicionales` | Otras clases UNSPSC | Casi siempre «No definido» |
| `precio_base` | Presupuesto oficial | Llega como texto; convertir a número (COP) |
| `fecha_de_publicacion_del`, `fecha_de_ultima_publicaci` | Orden y detección de cambios | Sin zona horaria; ⚠ se asume hora de Colombia (UTC−5) |
| `fecha_de_recepcion_de` | **Fecha de cierre** (recepción de ofertas) | 100 % llena en las modalidades del MVP; casi vacía en régimen especial y contratación directa |
| `fase`, `estado_del_procedimiento`, `estado_de_apertura_del_proceso`, `estado_resumen` | Filtro de procesos abiertos | `estado_de_apertura_del_proceso = 'Abierto'` es el filtro más simple |
| `nombre_del_adjudicador`, `nombre_del_proveedor`, `nit_del_proveedor_adjudicado`, `codigoproveedor` | **No se usan en el MVP** | Pueden ser datos personales (persona natural o servidor público): se redactan en los fixtures |

Valores centinela: «No Definido», «No definido», «No Adjudicado» y «No Aplica» significan vacío y se normalizan a `null`.

## 4. Volumen observado (2026-12-14)

| Medida | Valor |
|---|---|
| Procesos en el conjunto (todas las fechas) | ≈ 9,1 millones |
| Procesos abiertos publicados desde el 1 de noviembre de 2026 | 142.252 |
| … de ellos, del sector TI (UNSPSC 43 u 81) | ≈ 6.430 |
| … de ellos, de las modalidades del MVP (ADR-0012) | 333 (licitación 12, menor cuantía 116, concurso de méritos 114, mínima cuantía 91) |
| … de ellos, en régimen especial (marcados, ADR-0016) | 4.401 |
| Documentos de un proceso de licitación de TI (ejemplo) | 22, con duplicados (mismo nombre y tamaño con distinto `id_documento`) |

Lectura: el régimen especial domina el sector TI (≈ 68 % de los abiertos), así que marcarlo bien es importante. En las modalidades del MVP hay **≈ 330 procesos de TI abiertos publicados en las últimas 6 semanas**: suficiente para la demo. Las licitaciones de obra pública («Licitación pública Obra Publica», 8) no se cuentan.

## 5. Documentos y PDF del pliego

**Cómo se obtiene la lista.** Se consulta `dmgg-8hin` (y los históricos si hace falta) con `proceso = <id_del_portafolio>`. Respondió en 0,8 s. El nombre del archivo permite reconocer el tipo con reglas simples: «PLIEGO…DEFINITIVO», «PROYECTO DE PLIEGO», «ADENDA», «ESTUDIO PREVIO», «AVISO». Los duplicados se quitan por nombre y tamaño.

**Prueba de descarga.** El 2026-12-14 se pidió el «PLIEGOS DEFINITIVOS» de un proceso de licitación de TI (`DocumentId=902852898`) con un cliente HTTP:

- Respuesta: `HTTP 403`, `Content-Type: text/html`, página de **Azure WAF** con `challengeType: "jsc"` (desafío JavaScript que exige un navegador).
- No se intentó resolver el desafío ni usar un navegador automatizado. Hacerlo sería evadir un control técnico del portal, con riesgo legal (términos de uso del portal; acceso abusivo a un sistema informático, art. 269A del Código Penal ⚖ a revisar con abogado), riesgo de bloqueo y daño reputacional.
- ⚠ **Por verificar (Santiago, 2 minutos):** abrir el enlace en un navegador normal y confirmar que el PDF descarga sin iniciar sesión. Así el flujo de carga manual del MVP es viable.

**Diseño para el MVP (F4-T05):**
1. La ficha del proceso muestra la lista de documentos con su tipo, fecha y enlace «Abrir en SECOP».
2. El usuario descarga el pliego en su navegador y lo sube a Licita; Licita lo asocia al proceso y calcula la huella SHA-256 (también es la clave de la caché de análisis, D-027).
3. Las citas muestran el fragmento, la página y el enlace al documento original en SECOP (ADR-0020).

**Licencia de los documentos.** La licencia CC BY-SA 4.0 cubre los registros del conjunto; **no está claro que cubra el contenido de los PDF** ([tratamiento-datos.md §6](../legal/tratamiento-datos.md), LEG-24, DD-L5). El MVP solo guarda el PDF que sube el usuario y muestra fragmentos citados con enlace al original.

## 6. Límites, paginación y acceso

| Aspecto | Hallazgo |
|---|---|
| Autenticación | No hace falta para leer. Las respuestas llegaron sin token de aplicación |
| Límite de tasa | Sin token, Socrata limita por IP sin publicar la cifra exacta; con un **token de aplicación gratuito** el límite sube (⚠ verificar cifras en la documentación de Socrata). Las respuestas no traen cabeceras de límite. Para el MVP basta sin token, con reintentos y espera exponencial ante 429 (F4-T03) |
| Paginación | `$limit` + `$offset` con un `$order` estable (p. ej. `$order=id_del_proceso`). Páginas de 1.000 a 5.000 filas |
| Consultas | SoQL: `$select`, `$where` (con `starts_with`, `in`), `$group`, `$order`. Consultas de conteo sobre `dmgg-8hin` sin filtro superan los 30 s: filtrar siempre por `proceso` |
| Frecuencia | Diaria (metadatos del catálogo; `Last-Modified` del 2026-12-14 15:29 GMT). La ingesta incremental filtra por `fecha_de_ultima_publicaci` |
| Región del servicio | `aws-us-east-1` (cabecera `X-Socrata-Region`) |

Para el token de aplicación hay que crear una cuenta gratuita en datos.gov.co. Es una acción de Santiago, opcional y solo si F4-T03 recibe errores 429.

## 7. Calidad de los datos: riesgos para el MVP

| Riesgo | Efecto | Mitigación |
|---|---|---|
| UNSPSC principal mal asignado (ruido en el segmento 43) | Procesos que no son de TI en el filtro | Filtro por UNSPSC + palabras clave del objeto; marcar como «posiblemente fuera del sector» |
| Documentos duplicados | Listas largas y confusas | Quitar duplicados por nombre y tamaño |
| Fechas sin zona horaria | Error de horas en el cierre | Interpretar en `America/Bogota` (⚠ verificar con un proceso conocido) |
| **Retraso del conjunto de datos** (medido el 2026-12-14 con el cliente de F4-T03: la última `fecha_de_ultima_publicaci` era del 2026-12-09 y la última publicación del 2026-12-10, aunque el catálogo dice «actualización diaria») | Un proceso nuevo aparece en Licita unos 4 o 5 días después de publicarse; los de cierre corto (mínima cuantía) pueden llegar casi cerrados | Mostrar la fecha de los datos en la UI; filtrar por cierre futuro; ingesta con ventana amplia (RF-001); medir el retraso de nuevo en F4-T06 |
| Fecha de cierre vacía fuera de las modalidades del MVP | No se puede mostrar el cierre | Extraerla del cronograma del pliego (F5-T06) |
| Campos numéricos como texto y centinelas «No Definido» | Errores de tipo | Normalización con esquema validado (F4-T04) |

## 8. Fixtures

| Archivo | Contenido | Redacción |
|---|---|---|
| [`fixtures/secop/procesos-ti-abiertos.json`](../../fixtures/secop/procesos-ti-abiertos.json) | 6 procesos de TI abiertos de modalidades del MVP y del régimen especial | Adjudicador, proveedor, NIT y código del proveedor → `[REDACTADO]` |
| [`fixtures/secop/documentos-de-un-proceso.json`](../../fixtures/secop/documentos-de-un-proceso.json) | Los 22 documentos del proceso `CO1.BDOS.11136224` (licitación de seguridad de la información) | Sin datos personales: son documentos de la entidad |
| [`fixtures/secop/modalidades-conteo.json`](../../fixtures/secop/modalidades-conteo.json) | Conteo de procesos por modalidad | Sin datos personales |

Verificación (ADR-0021): `node scripts/verificar-fixtures.mjs` revisa correos, cédulas, cuentas bancarias, celulares y campos sensibles sin redactar. En F3-T03 se agrega al CI.

## 9. Fuentes

- [1] Catálogo de datos abiertos de Colombia, conjunto `p6dx-8zbt`: https://www.datos.gov.co/d/p6dx-8zbt — metadatos y API consultados el 2026-12-14.
- [2] Conjunto `dmgg-8hin`: https://www.datos.gov.co/d/dmgg-8hin — consultado el 2026-12-14.
- [3] API de descubrimiento de Socrata: https://api.us.socrata.com/api/catalog/v1
- [4] Documentación SODA/SoQL de Socrata: https://dev.socrata.com/docs/queries/ (⚠ límites de tasa por verificar).
- [5] Licencia CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/deed.es
- [6] Análisis legal de Licita: [docs/legal/tratamiento-datos.md](../legal/tratamiento-datos.md), §6 y LEG-24.
