# Competencia y alternativas — análisis detallado (anexo)

> Versión completa de F1-T02. El resumen de una página está en [../competencia.md](../competencia.md).

> **Tarea:** F1-T02 · **Estado:** borrador v1 (2026-12-14) · **Autor:** analista de negocio (Claude) · **Revisión:** pendiente de Santiago
>
> Este documento analiza las alternativas que tiene hoy una pyme colombiana para **encontrar y evaluar** procesos de contratación pública. Las fuentes se citan con la notación `[n]` (ver [§8 Fuentes](#8-fuentes)), todas consultadas el **2026-12-14**. Las funciones y precios de los competidores salen de **sus propias páginas comerciales**: son afirmaciones de marketing y no se probaron en el producto. Lo que no se pudo verificar se marca con **⚠ por verificar**, y lo que es inferencia del analista, con **supuesto**.
>
> Contexto: [ADR-0006](../../decisiones/adr/0006-alcance-mvp-sector-tecnologia.md) (MVP: búsqueda + análisis de pliego + score con citas, sector piloto TI), [ADR-0007](../../decisiones/adr/0007-precios-freemium-cop.md) (freemium + planes mensuales en COP; cifras pendientes), [ADR-0012](../../decisiones/adr/0012-modalidades-mvp.md) (licitación, menor cuantía, concurso de méritos y mínima cuantía) y [ADR-0013](../../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md) (score = habilitantes + factores con reglas legales).

---

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Categorías de alternativas](#2-categorías-de-alternativas)
3. [Tabla comparativa](#3-tabla-comparativa)
4. [Diferenciadores de Licita por categoría](#4-diferenciadores-de-licita-por-categoría)
5. [Referencias de precio para D-006 / ADR-0007](#5-referencias-de-precio-para-d-006--adr-0007)
6. [Riesgos competitivos y barreras de entrada](#6-riesgos-competitivos-y-barreras-de-entrada)
7. [Supuestos y puntos por verificar](#7-supuestos-y-puntos-por-verificar)
8. [Fuentes](#8-fuentes)
9. [Decisiones detectadas](#9-decisiones-detectadas)

---

## 1. Resumen ejecutivo

- **El mercado ya está ocupado por productos con IA, y no solo por servicios de alertas.** En diciembre de 2026 hay al menos **siete productos colombianos o con foco en Colombia** que declaran analizar pliegos de SECOP II con IA: Licitarus, Licitta, Yiki AI, Highteck Licitaciones, iaLicitaciones, Pura Licitación y El País Licita (Pro) `[1]`–`[9]`. Algunos ya prometen lo mismo que Licita: cruce con el RUP, veredicto requisito por requisito y **citas a la página del pliego** (Licitarus `[1]`, Licitta `[2]`, Yiki AI `[3]`).
- **En la gama baja, el precio es muy bajo.** Hay alertas con resumen y score de IA desde **COP 18.750–25.000/mes** (Leadcitaciones `[4]`) y análisis de pliego con citas desde **COP 99.000 + IVA/mes por 20 análisis** (Licitta `[2]`). En la gama alta, Licitarus llega a **COP 1.500.000/mes** `[1]` y Yiki AI a **USD 1.499/mes** `[3]`.
- **El hueco que puede ocupar Licita ya no es «IA sobre pliegos», sino uno más estrecho**:
  - un score **explicable y verificable** que separa «¿quedo habilitado?» de «¿cuántos puntos legales sumo?» (industria nacional, mipyme, mujeres, discapacidad, multas; ADR-0013), con cita al pliego **y a la norma**;
  - **especialización en TI** (UNSPSC 43/81);
  - **calidad medida y publicada**: evals por modalidad y repositorio público (ADR-0021).
- **Ningún competidor publica métricas de exactitud de su extracción** (supuesto: no se encontraron en sus páginas). Esa es la palanca de confianza más defendible.
- **Las fortalezas de la competencia son reales:** más fuentes (Licitarus dice cubrir 31), funciones de preparación de ofertas, inteligencia de competidores, alertas por WhatsApp, trayectoria (Licitaciones.info existe desde 2012 `[12]`) y canales de distribución (El País con la Cámara de Comercio de Cali `[9]`).

---

## 2. Categorías de alternativas

### (a) Búsqueda manual en SECOP II, datos.gov.co y la TVEC

| Aspecto | Detalle |
|---|---|
| Qué es | Hay tres vías oficiales. El buscador público de SECOP II no exige usuario y permite buscar por códigos UNSPSC `[18]`. El portal de datos abiertos publica los datos en OCDS, CSV y API JSON, con actualización diaria `[19]`. La Tienda Virtual del Estado Colombiano (TVEC) concentra las compras por acuerdo marco. |
| Costo monetario | **Cero.** |
| Costo real | El **tiempo** del gerente o del equipo comercial, que tiene que revisar listados a diario, descargar el pliego, los anexos y las adendas, leerlos y compararlos con su RUP a mano. No se encontró una fuente pública que mida cuántas horas toma (**supuesto**: varias horas por pliego en licitación pública). |
| Fortalezas | Es la fuente primaria y oficial, tiene cobertura total y no tiene intermediarios. |
| Debilidades | No dice si la empresa cumple. Hay que hacer seguimiento manual de las adendas. Según el analista, la búsqueda es poco ergonómica (**supuesto**). |
| Alertas nativas | La guía del SECOP II menciona «notificaciones» de la plataforma `[18]`. **⚠ por verificar** si un proveedor registrado recibe avisos de procesos nuevos por sus códigos UNSPSC y con qué alcance. No se encontró documentación vigente que lo confirme. |
| Evolución | En febrero de 2025 el Gobierno anunció la modernización o el reemplazo del SECOP («nuevo SECOP»), sin fecha ni funciones de alertas o IA anunciadas `[20]`. |

### (b) Buscadores y servicios de alertas de licitaciones en Colombia

| Servicio | Estado verificado | Nota |
|---|---|---|
| **Leadcitaciones.info** | Activo. Precios publicados `[4]`. | Cubre SECOP I y II con alertas por correo y WhatsApp, resumen y score de compatibilidad con IA. Es la **referencia de precio más bajo** del mercado. |
| **El País Licita** (diario El País, Cali, con tecnología de ibiDs.io, hoy GremIA) | Activo. Precios en un artículo del 29-jul-2026 `[9]`. | Alertas por UNSPSC, región, cuantía y palabras clave, resúmenes con IA. El plan Pro añade asistente conversacional sobre pliegos, histórico de adjudicaciones, PAA y multilaterales. Tiene tarifa preferencial para afiliados de la Cámara de Comercio de Cali. |
| **Licitaciones.info S.A.S.** (Manizales, constituida el 27-abr-2012 según EMIS) | **⚠ por verificar.** El sitio devolvió HTTP 403 durante la consulta `[12]`. | Una tesis de la ESAP lo cita como portal de licitaciones `[12]`. No se pudieron verificar sus funciones ni sus precios actuales. |
| **Suplos – «Licitaciones públicas»** | Anunciado en enero de 2024 `[16]`. **⚠ por verificar** si sigue vigente. | Es un módulo dentro de una plataforma de abastecimiento. No publica precio. |
| **solocontrata.me** | Nota de prensa de 2013 `[17]`. **⚠ por verificar** si sigue activo. | Alertas por perfil con suscripción anual. Es probablemente irrelevante hoy. |
| *LicitaYa*, *Licitapp*, *BigMarket*, *Mercado Público* (nombres sugeridos en la tarea) | **No encontrados** en las búsquedas. | No se incluyen para no inventar. |

### (c) Plataformas regionales e internacionales con cobertura de Colombia

| Servicio | Estado verificado | Nota |
|---|---|---|
| **TendersInfo** (Euclid Infotech) | Activo `[13]`. | Dice cubrir más de 500.000 licitaciones en más de 100 países, con una sección para Colombia. Ofrece prueba gratis y **no publica precio**. |
| **GlobalTenders** | Activo `[14]`. | Tiene páginas por país y sector, incluida «Colombia software services tenders». Ofrece alertas diarias por correo y Excel semanal, y **no publica precio**. |
| **DevelopmentAid** | Activo `[15]`. | Se centra en licitaciones de cooperación y de multilaterales (BID, Banco Mundial). Una nota sin fecha cita un plan All-in-One de **EUR 829/año** (promoción de EUR 599). **⚠ por verificar**: la página de membresía devolvió 403 y el precio podría no estar vigente. |
| **iaLicitaciones** | Activo `[7]`. | Tiene sitio para Colombia y para Perú, México, España y otros países. Se incluye en la categoría (d) porque su núcleo es la IA. |
| *BiddingAlert* (sugerido en la tarea) | **No verificado.** | No apareció en las búsquedas. |

En general, estas plataformas **agregan avisos** de muchos países y no analizan el pliego colombiano frente al RUP. Son relevantes solo para pymes que también buscan contratos con multilaterales.

### (d) Herramientas con IA para pliegos

**Con foco en Colombia y SECOP II (competencia directa):**

| Producto | Lo que declara | Fuente |
|---|---|---|
| **Licitarus** | Dice buscar en 31 fuentes (SECOP I/II, EPM, Fiduprevisora, Bolsa Mercantil, SAM.gov…). Analiza el pliego con IA, con **cita a la página y a la norma** («si no lo puede citar, no lo afirma»), cruza con el RUP, emite **GO / NO GO** y un puntaje de viabilidad, y avisa de adendas. Ofrece tablero por etapas, inteligencia de competidores, preparación de oferta y un servicio de preparación de la oferta por su equipo. | `[1]` |
| **Licitta** | Es un **conector para Claude**. Lee el pliego, los anexos, los estudios previos y las adendas, y responde «Cumple / No cumple» por requisito con **cita a la página verificada**. Da una guía para cerrar brechas, alertas de plazos, adendas y adjudicación, y acceso al PAA. Tiene un plan para consultores de hasta 5 empresas. El usuario paga Claude aparte. | `[2]` |
| **Yiki AI** | Cruza el RUP, la experiencia y los códigos UNSPSC con cada proceso de SECOP II y los ordena por afinidad. Analiza el pliego con checklist, habilitantes, cronograma y riesgos, con **cita a la fuente** y razonamiento visible. Ofrece inteligencia de competidores, aliados para consorcios y detección de inhabilidades, y agentes configurables sin código. | `[3]` |
| **Highteck Licitaciones** | Toma los datos de la API Socrata de datos abiertos y permite filtrar por familia UNSPSC. Analiza un ZIP de documentos con OCR y emite un score de afinidad de 0 a 100, semáforos y un dictamen **GO / Marginal / NO-GO**. Tiene tablero Kanban. La página **no describe citas**, solo una traza de archivos y del modelo usado. | `[5]` |
| **iaLicitaciones** | Cubre SECOP I y II, la TVEC y el PAA, con alertas por UNSPSC. Compara habilitantes con el perfil (incluido el K residual), analiza la **subsanabilidad** (Ley 1882), arma el perfil a partir del NIT, genera la propuesta técnica en Word y ofrece simuladores de precio y subasta. **No menciona citas.** | `[7]` |
| **Pura Licitación** | Su página principal está orientada a **entidades** (crear pliegos). Para pymes ofrece chat con IA sobre pliegos, resúmenes, borradores de propuesta («Autopilot») y alertas por WhatsApp, además de un servicio de *outsourcing* con **comisión de éxito**. | `[8]` |
| **El País Licita Pro** | Asistente conversacional con IA para consultar pliegos (ver categoría b). | `[9]` |
| **ColombiaTIC Contracts** | El título del sitio es «Encuentra Licitaciones SECOP II con Inteligencia Artificial». **⚠ por verificar**: la página no devolvió contenido. Un resumen de buscador indicó «más de 5M procesos indexados» y el uso de Claude en AWS Bedrock, pero no se pudo confirmar. | `[6]` |
| **SECOP IA** (NoticIA LLC) | Está orientado a **periodistas, veedores y cumplimiento**, no a proponentes. Ofrece búsqueda en lenguaje natural, perfiles de contratistas, señales de riesgo y chat sobre documentos. El acceso es por invitación. Es un competidor indirecto. | `[11]` |
| **GremIA (antes ibiDs.io)** | Alertas procesadas con ChatGPT, formularios y análisis de precios. La página se orienta a República Dominicana. Es el proveedor tecnológico de El País Licita `[9]`. Precio por cotización. | `[10]` |

**Internacionales sin cobertura colombiana específica.** En directorios de software aparecen herramientas europeas de análisis de licitaciones con IA, como Lucius AI y Tender Navigator. **⚠ por verificar**: los precios de Capterra son contradictorios entre fichas y no se consultaron en el sitio del fabricante `[23]`. No conocen el RUP, los códigos UNSPSC de Colombia ni la normativa local, así que solo sirven como referencia de precios internacionales.

**Asistentes de IA genéricos** (ChatGPT, Claude, Gemini). Una pyme puede subir el pliego y preguntar. Son la **alternativa de IA más barata y probable** (**supuesto**), pero no tienen perfil RUP persistente, ni alertas, ni reglas legales deterministas, ni control de alucinaciones. Licitta demuestra que alguien ya convirtió esa alternativa en producto mediante un conector `[2]`. **⚠ por verificar**: los precios no pudieron leerse en la página de precios de ChatGPT durante la consulta.

### (e) Consultores y asesores de licitaciones

| Aspecto | Hallazgo |
|---|---|
| Oferta | Hay abogados y consultores independientes, firmas de asesoría y *freelancers* (p. ej. ofertas en Workana que piden preparar ofertas en SECOP I y II con **pago por propuesta presentada, negociable** `[22]`). Licitarus `[1]` y Pura Licitación `[8]` venden además servicios de preparación de la oferta. |
| Honorarios públicos | **No se encontró una tarifa de mercado publicada** para consultores de licitaciones en Colombia. La única referencia con cifra es el servicio de Pura Licitación: **USD 1.250–2.500/año + 0,5 %–3 % de comisión de éxito** `[8]`. Licitarus cotiza su servicio caso a caso `[1]`. **⚠ por verificar** con cotizaciones reales (p. ej. 3 consultores del sector TI). |
| Fortalezas | Criterio jurídico, responsabilidad profesional, preparación completa de la oferta, observaciones al pliego y subsanaciones. La IA no sustituye esto. |
| Debilidades | Su costo por proceso suele ser alto para una mipyme que solo quiere filtrar oportunidades (**supuesto**) y su capacidad no escala. |
| Relación con Licita | Son **canal y cliente** posibles, además de competidores. Licitta ya tiene un plan «Consultores» de 5 empresas `[2]`. |

### (f) Gremios y cámaras

| Organización | Hallazgo |
|---|---|
| **Cámara de Comercio de Cali** | Ofrece El País Licita a sus afiliados con 30 días de prueba gratis y descuento de ~30 % `[9]`. Es un **canal de distribución ya usado por un competidor**. |
| **Cámara de Comercio de Bogotá** | Ofrece **cursos** («SECOP II y cómo contratar con el Estado», diplomado de contratación estatal) `[21]`. **No se encontró** un servicio de alertas. |
| **CCIT** (Cámara Colombiana de Informática y Telecomunicaciones) | Hace incidencia ante CCE (p. ej. sobre instrumentos de agregación de demanda de software) y figura en el listado de agremiaciones de MinTIC `[24]`. **No se encontró** un servicio de alertas de licitaciones para afiliados. **⚠ por verificar** en ccit.org.co. |
| **Fedesoft** | **No se encontró** información sobre alertas de contratación para afiliados. **⚠ por verificar**. |

Los gremios del sector TI aparecen como **posible canal** (Licita para afiliados, como El País con la CCC), no como competidores. No hay evidencia de que tengan un producto propio (**supuesto**).

---

## 3. Tabla comparativa

Convenciones: ✔ = la página lo declara · ✘ = la página no lo menciona · ? = no verificable. «Citas» significa que el resultado cita página o sección del documento fuente. Los precios son mensuales salvo que se indique otra cosa. Todos se consultaron el 2026-12-14.

| # | Alternativa | URL | Cat. | Cobertura | Búsqueda | Filtro UNSPSC | Alertas | Análisis de pliego | IA | Score / compatibilidad | Citas | Precio público | Público objetivo | Fuente |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | SECOP II + datos abiertos (CCE) | colombiacompra.gov.co · datos.gov.co | a | SECOP I, II, TVEC | ✔ | ✔ | ? ⚠ | ✘ | ✘ | ✘ | — | **Gratis** | Todos | `[18]` `[19]` |
| 2 | Leadcitaciones.info | leadcitaciones.info | b | SECOP I y II (datos.gov.co); excluye contratación directa | ✔ | ✘ (palabras clave) | ✔ correo y WhatsApp | Resumen | ✔ | ✔ | ✘ | **Gratis** (3 palabras clave, 5 alertas por semana) · **PRO COP 25.000** (COP 22.500 en trimestral; desde COP 18.750 en anual) | Pymes y consultoras | `[4]` |
| 3 | El País Licita | elpais.com.co/licita | b | SECOP; Pro añade multilaterales | ✔ | ✔ | ✔ | Resumen de requisitos; asistente (Pro) | ✔ | ✘ | ✘ | **Alertas COP 60.800** · **Pro COP 160.000** (antes de IVA, «desde», pago anual). Afiliados CCC: 42.560 / 112.000 | Empresas del Valle y del país | `[9]` |
| 4 | Licitta | licitta.co | d | SECOP II + archivos propios | ✔ | ✘ | ✔ plazos, adendas, adjudicación | ✔ requisito por requisito | ✔ (Claude del usuario) | ✔ Cumple / No cumple | ✔ página | **Gratis** (5 análisis por NIT, una sola vez) · **Empresa COP 99.000 + IVA** (20 análisis) · **Consultores COP 490.000 + IVA** (5 empresas, 90 análisis) | Empresas con RUP y consultores | `[2]` |
| 5 | Licitarus | licitarus.com | d | 31 fuentes, entre ellas SECOP I y II, EPM y SAM.gov | ✔ | ? (sugiere por los UNSPSC del RUP) | ✔ correo; adendas | ✔ | ✔ | ✔ GO/NO GO + viabilidad | ✔ página + norma | **Encontrar COP 250.000** · **Esencial COP 750.000** (10 análisis) · **Analizar COP 1.500.000** (ilimitado) · Ganar: a medida (IVA incluido; hasta −28 % en anual) | Empresas que licitan, nuevas o con experiencia, y proveedores | `[1]` |
| 6 | Yiki AI | yikiai.com | d | SECOP II + Procuraduría y Contraloría | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ afinidad | ✔ fuente | **Starter USD 99** · **Business USD 499** · **Prime USD 1.499** · Enterprise a medida (se cobra en COP a la TRM) | Desde novatos hasta equipos de alto volumen | `[3]` |
| 7 | iaLicitaciones | ialicitaciones.com/co | d | SECOP I y II, TVEC, PAA (+7 países) | ✔ | ✔ | ✔ | ✔ habilitantes, subsanabilidad | ✔ | ? | ✘ | **Starter USD 29** · **Pro USD 99** · **Business USD 299** (−20 % en anual) | Mipymes y personas naturales | `[7]` |
| 8 | Pura Licitación | puralicitacion.com | d / e | ? (Colombia) | ✔ | ? | ✔ correo y WhatsApp | Resumen y chat | ✔ | ✘ | ? | **Semilla USD 39** (5 pliegos) · **Profesional USD 119** (50 pliegos) · **Enterprise USD 399+** · Outsourcing **USD 1.250–2.500/año + 0,5–3 % de éxito** | Entidades y pymes | `[8]` |
| 9 | Highteck Licitaciones | highteck.com.co | d | SECOP II (API de datos abiertos) | ✔ | ✔ familia | ✔ correo | ✔ (ZIP + OCR) | ✔ | ✔ 0-100 + GO / Marginal / NO-GO | ✘ (solo traza) | **No publicado** («cuota mensual de análisis») | Proveedores, consultoras, TI, obra | `[5]` |
| 10 | Licitaciones.info | licitaciones.info | b | ? | ? | ? | ? | ? | ? | ? | ? | **No verificable** (403) | ? | `[12]` |
| 11 | TendersInfo | tendersinfo.com | c | Más de 100 países, incluida Colombia | ✔ | ✘ | ✔ | ✘ | ✘ | ✘ | ✘ | **No publicado** | Exportadores y empresas globales | `[13]` |
| 12 | GlobalTenders | globaltenders.com | c | Global y LATAM, incluida Colombia | ✔ | ✘ | ✔ diarias | ✘ | ✘ | ✘ | ✘ | **No publicado** | Empresas globales | `[14]` |
| 13 | DevelopmentAid | developmentaid.org | c | Cooperación y multilaterales | ✔ | ✘ | ✔ | ✘ | ? | ✘ | ✘ | EUR 829/año (**⚠** nota sin fecha) | Consultoras de desarrollo | `[15]` |
| 14 | Consultor o asesor | — | e | Lo que el cliente pida | Manual | — | — | ✔ humano | ✘ | Criterio experto | ✔ (profesional) | **No publicado**. Única referencia: Pura Licitación `[8]` | Pymes sin equipo propio | `[22]` `[8]` |

**Alternativas con precio público verificado: 7 comerciales** (Leadcitaciones, El País Licita, Licitta, Licitarus, Yiki AI, iaLicitaciones, Pura Licitación), más la alternativa oficial gratuita. DevelopmentAid tiene una cifra no confirmada.

---

## 4. Diferenciadores de Licita por categoría

> Los diferenciadores se basan en el alcance aprobado (ADR-0006, 0012, 0013, 0015, 0020, 0021). Están **por construir**: hoy no existen. Donde la competencia ya ofrece algo parecido, se dice.

### 4.1 Frente a la búsqueda manual en SECOP (a)

| Licita aporta | La alternativa es más fuerte en |
|---|---|
| Lee pliego, anexos y adendas y los compara con el perfil RUP. Recalcula el score con cada adenda. | **Costo cero** y fuente oficial. Muchas pymes ya están acostumbradas a revisar a mano. |
| Filtro del sector TI por jerarquía UNSPSC (truncado a clase, ver [dominio.md §8.2](dominio.md#82-cálculo-del-score-de-compatibilidad)). | Cobertura total de modalidades, incluidas la contratación directa y la subasta. |
| Alerta temprana desde el PAA y el proyecto de pliego (dominio §8.3). | El SECOP podría añadir alertas propias (ver §6). |

### 4.2 Frente a los servicios de alertas (b, c)

| Licita aporta | La competencia es más fuerte en |
|---|---|
| Un score con **compuerta de habilitantes**: dice si la empresa queda habilitada, no solo si el proceso «parece relevante». | **Precio**: Leadcitaciones desde COP 18.750/mes `[4]`. |
| Citas verificables al pliego (ADR-0020: fragmento + enlace a SECOP). | **Canales**: alianza de El País con la CCC `[9]`. |
| | **Volumen y trayectoria**: Licitaciones.info desde 2012 `[12]`; las internacionales cubren más de 100 países `[13]`. |
| | **WhatsApp** como canal de alertas `[4]` `[8]`. Licita solo envía alertas por correo (ADR-0006). |

### 4.3 Frente a las herramientas con IA para pliegos (d), la categoría crítica

| Diferenciador propuesto | ¿Lo tiene ya algún competidor? | Valoración honesta |
|---|---|---|
| Análisis de habilitantes con **citas a página y sección** | **Sí**: Licitarus (página + norma) `[1]`, Licitta (página verificada) `[2]`, Yiki AI (fuente) `[3]`. | **No es diferenciador por sí solo.** Es requisito mínimo para competir. |
| Cruce con el **perfil RUP** | **Sí**: Licitarus, Licitta, Yiki AI, iaLicitaciones (perfil desde el NIT) `[1]` `[2]` `[3]` `[7]`. | Tampoco es diferenciador. iaLicitaciones y Licitarus llenan el perfil con menos fricción que la captura manual de Licita (ADR-0015). |
| **Puntaje legal estimado** por separado (industria nacional, mipyme 0,25 %, mujeres 0,25 %, discapacidad 2 %, −2 % por multas; ADR-0013) con cita a la norma | **No encontrado** de forma explícita. Licitarus cita la norma, pero solo habla de «puntaje de viabilidad» `[1]`. | **Diferenciador probable**, pero **⚠ por verificar** probando los productos. Es fácil de copiar. |
| Veredictos de **cuatro estados** («requiere documento» distinto de «no cumple», «no determinable»), basados en la subsanabilidad | Parcial: Highteck marca «no especificado» `[5]`; iaLicitaciones analiza subsanabilidad `[7]`; Licitta marca lo no confirmado para revisión `[2]`. | Diferenciador **débil**. |
| **Calidad medida y publicada** (evals por modalidad, conjunto dorado, repo público; ADR-0021) | **No encontrado**: ningún competidor publica métricas de exactitud. | **Diferenciador más defendible** en confianza y en valor de portafolio. Solo vale si las métricas son buenas. |
| **Especialización en TI** (UNSPSC 43/81, perfiles técnicos típicos como PMP, ITIL o ISO 27001) | No: todos son generalistas. | Diferenciador de **nicho**: mejor precisión en el sector piloto, mercado más pequeño (ADR-0006). |
| Recalcular con cada **adenda** | **Sí**: Licitarus y Licitta avisan de adendas `[1]` `[2]`. | No es diferenciador. |

**Dónde la competencia es claramente más fuerte hoy:**

- **Cobertura:** Licitarus tiene 31 fuentes e iaLicitaciones incluye la TVEC y varios países. Licita solo cubre SECOP II (ADR-0016).
- **Alcance funcional:** preparación de ofertas, formularios, simuladores de precio, inteligencia de competidores, aliados para consorcios (Yiki AI) y tableros Kanban. Licita deja los consorcios fuera del MVP (ADR-0014) y no prepara ofertas.
- **Precio de entrada:** Licitta cuesta COP 99.000 + IVA por 20 análisis con citas `[2]`, es decir, ~COP 5.000 por análisis antes de IVA.
- **Tiempo en el mercado:** todos ya están operando y Licita está en fase de documentación.

### 4.4 Frente a consultores (e)

| Licita aporta | El consultor es más fuerte en |
|---|---|
| Un primer filtro rápido y barato. Decide **a qué procesos vale la pena dedicar al consultor**. | Criterio jurídico, responsabilidad profesional y preparación integral de la oferta. Licita **no es asesoría jurídica** (dominio.md, nota inicial). |
| Puede servir al propio consultor para atender a varias empresas (**supuesto**; ver DD-C3). | Relación de confianza y conocimiento de cada entidad. |

### 4.5 Frente a gremios y cámaras (f)

No compiten. Son un **canal posible** (modelo El País + CCC `[9]`).

---

## 5. Referencias de precio para D-006 / ADR-0007

> **Solo datos observados.** No son una propuesta de precio para Licita: las cifras son 🔴 y las decide Santiago en F7-T01. Los precios en USD se dejan en USD. La conversión a COP depende de la TRM del día (**supuesto**: no se fija una TRM en este documento).

### 5.1 Rango observado por segmento (mensual)

| Segmento | Rango observado | Ejemplos |
|---|---|---|
| **Gratis** | COP 0 | SECOP / datos abiertos `[18]` `[19]`. Plan gratis de Leadcitaciones `[4]`. Plan gratis de Licitta (5 análisis por NIT, una sola vez) `[2]`. Licitarus permite buscar sin límite y un primer análisis de prueba `[1]`. |
| **Solo alertas, con resumen de IA** | **COP 18.750 – 60.800** (antes de IVA en El País) | Leadcitaciones PRO `[4]`, El País Licita Alertas `[9]` |
| **Análisis de pliego, nivel de entrada** | **COP 99.000 + IVA – USD 99** (USD 29–39 en los productos multipaís) | Licitta Empresa `[2]`, iaLicitaciones Starter/Pro `[7]`, Pura Licitación Semilla `[8]`, Yiki AI Starter `[3]`, El País Licita Pro (COP 160.000 antes de IVA) `[9]` |
| **Análisis intensivo, empresa** | **COP 750.000 – 1.500.000** (IVA incluido) · **USD 119 – 499** | Licitarus Esencial/Analizar `[1]`, Pura Licitación Profesional `[8]`, iaLicitaciones Business `[7]`, Yiki AI Business `[3]` |
| **Consultores y multiempresa** | **COP 490.000 + IVA** (5 empresas) – **desde COP 2.250.000** (2 empresas) | Licitta Consultores `[2]`, Licitarus Grupos empresariales `[1]` |
| **Acompañado / a medida** | **USD 399+ – 1.499** · a medida | Pura Licitación Enterprise `[8]`, Yiki AI Prime/Enterprise `[3]`, Licitarus Ganar `[1]` |
| **Servicio con éxito** | **USD 1.250–2.500/año + 0,5 %–3 % del contrato ganado** | Pura Licitación Outsourcing 360° `[8]` |

### 5.2 Patrones observados (útiles para el diseño de planes en F7-T01)

1. **Cupos por análisis:** Licitta (20 o 90 por mes), Licitarus (10 por mes o ilimitado), Pura Licitación (5 o 50 pliegos) y Yiki AI (tokens que no se acumulan) `[1]` `[2]` `[3]` `[8]`. Coincide con el cupo por plan de ADR-0007.
2. **Costo implícito por análisis en el nivel de entrada:** Licitta ≈ COP 4.950 antes de IVA (99.000 / 20) `[2]`; Licitarus Esencial = COP 75.000 con IVA (750.000 / 10) `[1]`. Es una **dispersión de 15 veces**: el mercado no tiene un precio de referencia asentado (**supuesto**).
3. **Descuento por pago anual:** de −10 % a −28 % (Licitarus), −20 % (iaLicitaciones), «2 meses gratis» (Licitta), −25 % (Leadcitaciones) `[1]` `[2]` `[4]` `[7]`.
4. **Moneda:** los competidores locales cobran en COP (Licitarus, Licitta, Leadcitaciones, El País). Los multipaís cobran en USD (iaLicitaciones, Yiki AI, Pura Licitación). Es coherente con la hipótesis de ADR-0007 de que el COP reduce fricción.
5. **IVA:** se presenta de tres formas distintas: incluido (Licitarus), «+ IVA» (Licitta) y «antes de IVA» (El País). Hay que tenerlo en cuenta al comparar.
6. **Prueba gratuita:** de 7 días hábiles (Yiki AI), 7 o 14 días (iaLicitaciones), 30 días (El País para afiliados de la CCC), o freemium permanente con cupo (Licitta, Leadcitaciones).
7. **Plan para consultores multiempresa:** existe en Licitta y Licitarus. Es un segmento que ya se monetiza.

---

## 6. Riesgos competitivos y barreras de entrada

| # | Riesgo | Probabilidad (supuesto) | Impacto | Mitigación posible (sin decidir) |
|---|---|---|---|---|
| R1 | **El mercado ya está saturado de productos con IA**, al menos 7 `[1]`–`[9]`. La propuesta «IA + citas + RUP» ya no diferencia. | Ya ocurre | Alto | Diferenciarse por calidad medida y publicada, puntaje legal y nicho TI (§4.3). Replantear el posicionamiento (DD-C1). |
| R2 | **Guerra de precios en la gama baja**: Licitta a COP 99.000 con citas `[2]`; Leadcitaciones a COP 18.750 `[4]`. | Alta | Alto | Controlar el costo por pliego (F5-T09) antes de fijar cifras. El cupo gratuito debe ser sostenible (ADR-0007). |
| R3 | **Los competidores copian los diferenciadores** (puntaje legal, estados del veredicto). Son reglas públicas y fáciles de replicar. | Alta | Medio | La defensa está en la ejecución y las evals publicadas, no en la función. |
| R4 | **El modelo «conector para un asistente de IA»** (Licitta sobre Claude `[2]`) reduce el costo de los tokens para el proveedor y traslada el costo del LLM al usuario. | Media | Medio | Evaluar un canal MCP o conector como distribución (decisión de alcance; DD-C4). |
| R5 | **SECOP mejora su buscador o añade alertas o IA** dentro de la modernización anunciada en 2025 `[20]`. | Baja-media en el MVP; no hay fecha | Alto a largo plazo | Diferenciarse en el análisis frente al perfil propio, que una plataforma oficial difícilmente hará. Vigilar el «nuevo SECOP». |
| R6 | **Los datos abiertos son gratuitos para todos**: no hay ventaja de datos, cualquiera ingesta el SECOP en días `[19]`. | Cierta | Medio | La ventaja está en la extracción del pliego, las evals y el conjunto dorado privado (ADR-0021). |
| R7 | **Canales ya capturados**: la CCC con El País `[9]`; las cámaras y gremios TI podrían aliarse con otro competidor. | Media | Medio | Explorar alianzas gremiales TI (CCIT, Fedesoft), que es una decisión comercial. |
| R8 | **Riesgo de marca**: «Licita» es casi homófono de **«Licitta»** `[2]` y coincide con **«El País Licita»** `[9]`. Otros nombres del mercado son muy cercanos (Licitarus, Leadcitaciones, iaLicitaciones). | Ya ocurre | Alto (confusión y posible conflicto marcario) | No se decide aquí: es 🔴 (marca). Ver DD-C2. |
| R9 | **Las barreras de entrada son bajas para todos**: el costo de un MVP con LLM es pequeño, como muestra la cantidad de entrantes en 2025-2026. La base de clientes y la confianza son la barrera real, y Licita parte de cero. | Cierta | Alto para el objetivo de facturar | Nicho TI, credibilidad técnica (portafolio, evals), freemium. |
| R10 | **Responsabilidad por errores**: un «cumple» erróneo puede hacer perder una oferta. Los competidores lo mitigan con validación humana (Highteck `[5]`) o servicios acompañados (Licitarus, Yiki AI Prime). | Media | Alto | Veredicto «no determinable», avisos de que Licita no es asesoría jurídica y términos revisados (ADR-0023). |

**Barreras a favor de Licita (débiles):** conocimiento del dominio documentado (dominio.md), especialización en TI, evals reproducibles y marca personal técnica del autor (portafolio).

---

## 7. Supuestos y puntos por verificar

### 7.1 Supuestos

| ID | Supuesto |
|---|---|
| S-C1 | La búsqueda manual cuesta varias horas por pliego en licitación pública. No se encontró una fuente que lo mida. |
| S-C2 | Los asistentes de IA genéricos (ChatGPT, Claude) son la alternativa de IA más usada por las pymes. No hay datos de mercado. |
| S-C3 | Ningún competidor publica métricas de exactitud de su extracción. Se basa en no haberlas encontrado en sus páginas. |
| S-C4 | El costo de un consultor por proceso es alto para una mipyme. No hay tarifas públicas. |
| S-C5 | Los gremios TI no tienen producto propio de alertas. Se basa en no haberlo encontrado. |
| S-C6 | Las funciones listadas en §3 son las que **declaran** los proveedores, no las comprobadas. |
| S-C7 | La dispersión de precios por análisis (§5.2) indica que el mercado no tiene un precio de referencia asentado. |

### 7.2 ⚠ Por verificar

1. **Alertas nativas de SECOP II** para proveedores registrados por códigos UNSPSC: existencia, alcance y canal `[18]`.
2. **Licitaciones.info**: funciones, cobertura y precios actuales (el sitio devolvió 403) `[12]`.
3. **ColombiaTIC Contracts**: funciones, precios y la afirmación de que usa Claude en AWS Bedrock (la página no devolvió contenido) `[6]`.
4. **Highteck Licitaciones**: precio (no publicado; la página de precios no lo incluye) `[5]`.
5. **SECOP IA**, **GremIA/ibiDs**, **TendersInfo**, **GlobalTenders**: precios (no publicados) `[10]` `[11]` `[13]` `[14]`.
6. **DevelopmentAid**: vigencia del precio de EUR 829/año (nota sin fecha; membresía con 403) `[15]`.
7. **Suplos «Licitaciones públicas»** y **solocontrata.me**: si siguen vigentes `[16]` `[17]`.
8. **LicitaYa, Licitapp, BigMarket, Mercado Público, BiddingAlert**: no encontrados. Confirmar que no existen o buscarlos por URL exacta.
9. **CCIT y Fedesoft**: si ofrecen alertas o convenios con plataformas para afiliados `[24]`.
10. **Herramientas internacionales** (Lucius AI, Tender Navigator): precios contradictorios en Capterra; confirmarlos en el sitio del fabricante `[23]`.
11. **Precios de ChatGPT y Claude** para la comparación con asistentes genéricos: no legibles en la consulta.
12. **Honorarios de consultores de licitaciones**: pedir cotizaciones reales (p. ej. 3 consultores del sector TI).
13. **Calidad real de los competidores**: probar los planes gratuitos o de prueba de Licitta, Licitarus, Yiki AI e iaLicitaciones con 2-3 pliegos TI del conjunto dorado. Confirmar si citan bien y si estiman el puntaje legal. Esto valida o descarta los diferenciadores de §4.3.
14. **Si El País Licita y los demás publican sus tarifas con o sin IVA** de forma consistente: hay que normalizar antes de comparar.

---

## 8. Fuentes

> Todas se consultaron el **2026-12-14**. «Snippet» indica que el dato viene de un resumen de buscador y no de la página leída directamente.

1. Licitarus, página principal y planes: https://www.licitarus.com/
2. Licitta, página principal y planes: https://licitta.co/
3. Yiki AI, página principal y planes: https://yikiai.com/
4. Leadcitaciones.info, página principal, planes y preguntas frecuentes: https://www.leadcitaciones.info/
5. Highteck, «Software de Licitaciones SECOP II con IA»: https://highteck.com.co/software-licitaciones-secop-colombia/ · Precios (no incluye este producto): https://highteck.com.co/precios/
6. ColombiaTIC Contracts: https://contracts.colombiatic.com.co/ (solo el título fue legible; `/pricing` sin contenido; descripción solo por snippet, **⚠**)
7. iaLicitaciones Colombia, página principal y planes: https://ialicitaciones.com/co/
8. Pura Licitación: https://puralicitacion.com/gobierno · Precios: https://puralicitacion.com/pricing
9. El País (Cali), «El Estado colombiano abre sus puertas: cómo encontrar oportunidades de negocio con la plataforma El País Licita», 29-jul-2026: https://www.elpais.com.co/licita/el-estado-colombiano-abre-sus-puertas-como-encontrar-oportunidades-de-negocio-con-la-plataforma-el-pais-licita-2857.html
10. ibiDs.io (hoy GremIA): https://ibids.io/
11. SECOP IA (NoticIA LLC): https://www.secop-ia.com/
12. Licitaciones.info: https://www.licitaciones.info/ (HTTP 403) · EMIS, perfil de Licitaciones.info S.A.S. (snippet): https://www.emis.cn/php/company-profile/CO/LicitacionesInfo_SAS_en_13557755.html · ESAP, documento de repositorio que cita el portal (snippet): https://repositoriocdim.esap.edu.co/bitstreams/0e9d38cb-e998-41eb-be3b-ff3486ead37f/download
13. TendersInfo: https://www.tendersinfo.com/
14. GlobalTenders, suscripción Latinoamérica: https://www.globaltenders.com/la/latin-america-subscription-tenders · Colombia: https://www.globaltenders.com/colombia/
15. DevelopmentAid, «The All-in-One membership» (snippet; sin fecha): https://www.developmentaid.org/news-stream/post/208987/all-in-one-membership-at-developmentaid · Membresía para organizaciones (403): https://developmentaid.org/organizations/membership
16. La Nota Económica, «En el 2024 pymes podrán acceder a licitaciones públicas a través de herramienta» (Suplos), 5-ene-2024: https://lanotaeconomica.com.co/movidas-empresarial/en-el-2024-pymes-podran-acceder-a-licitaciones-publicas-a-traves-de-herramienta
17. Colombia.com, «Colombianos crean plataforma para reportar oportunidades de contratación» (solocontrata.me), 12-abr-2013: https://www.colombia.com/actualidad/economia/sdi/59995/colombianos-crean-plataforma-para-reportar-oportunidades-de-contratacion
18. CCE, Guía de búsqueda pública en SECOP II (v3, 15-mar-2019; snippet): https://colombiacompra.gov.co/wp-content/uploads/2024/09/20190315_bp_guia_busquedapublica_ciudadano_v3.pdf · MinTIC, Manual de consulta en el SECOP II (snippet): https://www.mintic.gov.co/portal/715/articles-55128_Manual_de_consulta_en_el_SECOP_II_MINTIC_FUTIC.pdf
19. CCE, Estándar OCDS y datos abiertos (citado en [dominio.md](../dominio.md) `[17]`): https://operaciones.colombiacompra.gov.co/transparencia/estandar-ocds
20. El Tiempo, «¿Desaparecerá el Secop? Gobierno nacional anuncia cambios y alista un nuevo sistema de compras públicas», 10-feb-2025: https://www.eltiempo.com/economia/finanzas-personales/desaparecera-el-secop-gobierno-nacional-anuncia-cambios-y-alista-un-nuevo-sistema-de-compras-publicas-3425508
21. Cámara de Comercio de Bogotá, curso «SECOP II y cómo contratar con el Estado»: https://www.ccb.org.co/formacion/cursos/secop-ii-y-como-contratar-con-el-estado
22. Workana, oferta «Experto en presentación de licitaciones públicas (Colombia)» (snippet): https://www.workana.com/job/experto-en-presentacion-de-licitaciones-publicas-colombia
23. Capterra, Lucius AI (snippet): https://www.capterra.com/p/10044827/Lucius-AI/ · Tender Navigator (snippet): https://www.capterra.com/p/10047785/Tender-Navigator/
24. MinTIC, Agremiaciones y asociaciones (incluye CCIT; snippet): https://www.mintic.gov.co/portal/715/w3-article-135688.html

---

## 9. Decisiones detectadas

Estas decisiones aparecieron durante el análisis. **Actualización 2026-12-14:** DD-C1 a DD-C3 se registraron como D-024 a D-026; DD-C4 se evalúa en F5-T09 y DD-C5 ya está cubierta por ADR-0006 para el MVP. Ninguna figura hoy en `docs/decisiones/PENDIENTES.md`. Las cifras de precio ya están encauzadas por D-006 / ADR-0007 (se fijan en F7-T01), así que no se duplican.

| ID provisional | Nivel | Decisión | Opciones (resumen) | Qué afecta |
|---|---|---|---|---|
| **DD-C1** → [D-024](../../decisiones/PENDIENTES.md) | 🔴 (segmento y alcance) | **Posicionamiento frente a un mercado con al menos 7 competidores con IA.** ¿Se mantiene la propuesta actual o se acentúa un diferenciador? | A) Mantener ADR-0006 y competir por calidad medida y nicho TI. B) Reforzar el «puntaje legal + evals publicadas» como mensaje central. C) Reenfocar el segmento hacia consultores de licitaciones TI (multiempresa). D) Priorizar el valor de portafolio y aceptar una facturación modesta. | Lean Canvas (F1-T03), BMC, SRS (MoSCoW), F7-T01 |
| **DD-C2** → [D-025](../../decisiones/PENDIENTES.md) | 🔴 (marca) | **Colisión del nombre «Licita»** con «Licitta» (licitta.co) y «El País Licita», y cercanía con Licitarus e iaLicitaciones. | A) Mantener «Licita» tras una búsqueda de antecedentes marcarios en la SIC. B) Cambiar de nombre antes del lanzamiento público. C) Mantener «Licita» como nombre interno o de proyecto y decidir la marca comercial antes de F7. | Marca, dominio, landing, repo público |
| **DD-C3** → [D-026](../../decisiones/PENDIENTES.md) | 🔴 (alcance y precios) | **¿Habrá un plan multiempresa para consultores?** Licitta y Licitarus ya lo tienen. | A) No en el MVP. B) Sí, como nivel de pago en F7. C) Diferirlo hasta validar la demanda con usuarios. | F7-T01, modelo de datos (tenant con varias empresas) |
| **DD-C4** → evaluar en F5-T09 | 🔴 (alcance y costo del LLM) | **¿Canal tipo conector o MCP para asistentes de IA** (modelo Licitta), que traslada el costo de tokens al usuario? | A) No. B) Como canal adicional después del MVP. C) Evaluarlo en la fase 5 junto con el costo por pliego (F5-T09). | Arquitectura, costo, precios |
| **DD-C5** → cubierta por ADR-0006 en el MVP (solo correo) | 🔴 (alcance) | **Alertas por WhatsApp**: varios competidores las ofrecen y el MVP solo envía alertas por correo (ADR-0006). | A) Solo correo en el MVP. B) WhatsApp en un plan de pago tras el MVP (tiene costo por mensaje y requiere un proveedor). | F5-T10, costos, proveedor |
