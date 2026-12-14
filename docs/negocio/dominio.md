# Dominio: contratación pública colombiana

> **Tarea:** F1-T01 · **Estado:** borrador v1 (2026-12-14) · **Autor:** analista de negocio (Claude) · **Revisión:** pendiente de Santiago
>
> Este documento describe el dominio en el que opera Licita: el marco normativo, las modalidades de selección, el ciclo de vida de un proceso en SECOP II, los requisitos habilitantes y los factores de ponderación, el RUP y el clasificador UNSPSC. Además propone el modelo conceptual del dominio y un glosario ampliado. **No es asesoría jurídica.** Las referencias normativas indican artículos concretos y remiten a la sección [Fuentes](#9-fuentes) con la notación `[n]`. Lo que no se pudo verificar en una fuente se marca con **⚠ por verificar**.
>
> Contexto de alcance: [ADR-0006](../decisiones/adr/0006-alcance-mvp-sector-tecnologia.md). El MVP cubre búsqueda, análisis del pliego y score con citas, con tecnología/software como sector piloto.

---

## Índice

1. [Marco normativo](#1-marco-normativo)
2. [Modalidades de selección](#2-modalidades-de-selección)
3. [Ciclo de vida de un proceso en SECOP II y correspondencia con OCDS](#3-ciclo-de-vida-de-un-proceso-en-secop-ii-y-correspondencia-con-ocds)
4. [Requisitos habilitantes frente a factores de ponderación](#4-requisitos-habilitantes-frente-a-factores-de-ponderación)
5. [RUP, UNSPSC y proponentes plurales](#5-rup-unspsc-y-proponentes-plurales)
6. [Modelo conceptual del dominio](#6-modelo-conceptual-del-dominio)
7. [Glosario ampliado](#7-glosario-ampliado)
8. [Implicaciones para Licita](#8-implicaciones-para-licita)
9. [Fuentes](#9-fuentes)
10. [Observaciones sobre CLAUDE.md](#10-observaciones-sobre-claudemd)
11. [Decisiones detectadas](#11-decisiones-detectadas)

---

## 1. Marco normativo

### 1.1 Normas principales

| Norma | Qué regula (relevante para Licita) | Artículos clave |
|---|---|---|
| **Ley 80 de 1993**, Estatuto General de Contratación de la Administración Pública | Define las entidades estatales (art. 2) y quién puede contratar (art. 6, mod. Ley 2160 de 2021). Regula consorcios y uniones temporales (art. 7) y el procedimiento de licitación (art. 30): audiencia de riesgos y aclaraciones (num. 4, mod. Decreto 019 de 2012, art. 220), adendas y prórroga del plazo (num. 5, mod. Ley 1474 de 2011, art. 89), traslado del informe de evaluación por 5 días hábiles (num. 8) y adjudicación en audiencia pública (num. 10). Fija el perfeccionamiento del contrato (art. 41). | arts. 2, 6, 7, 8, 30, 41 `[1]` |
| **Ley 1150 de 2007**, eficiencia y transparencia | Fija las **modalidades de selección** (art. 2) y los umbrales de menor cuantía por presupuesto de la entidad (art. 2 num. 2 lit. b). Establece la **selección objetiva** (art. 5): los requisitos habilitantes **no otorgan puntaje** (num. 1); en bienes de características técnicas uniformes el único factor es el **menor precio** (num. 3); en consultoría **nunca** se evalúa el precio (num. 4). Regula la **subsanabilidad** hasta el traslado del informe de evaluación (art. 5 par. 1, mod. Ley 1882 de 2018, art. 5), el **RUP** (art. 6, mod. Decreto 019 de 2012, art. 221), la publicación de proyectos de pliego (art. 8) y el régimen especial (art. 13, mod. Ley 2195 de 2022, art. 53). | arts. 2, 5, 6, 8, 13 `[2]` |
| **Decreto 1082 de 2015**, Decreto Único Reglamentario del sector Planeación (Libro 2, Parte 2, Título 1: contratación) | Reglamenta el RUP: inscripción y renovación a más tardar el quinto día hábil de abril (art. 2.2.1.1.1.5.1), información a inscribir con experiencia en el **tercer nivel** del clasificador (art. 2.2.1.1.1.5.2) e **indicadores financieros y organizacionales** (art. 2.2.1.1.1.5.3). También regula la determinación de habilitantes (art. 2.2.1.1.1.6.2), la capacidad residual en obra (art. 2.2.1.1.1.6.4), la publicación del proyecto de pliego (art. 2.2.1.1.2.1.4), las **adendas** (art. 2.2.1.1.2.2.1), el comité evaluador (art. 2.2.1.1.2.2.3), la subasta inversa (art. 2.2.1.2.1.2.2), la menor cuantía (art. 2.2.1.2.1.2.20), el concurso de méritos (arts. 2.2.1.2.1.3.x), la contratación directa (arts. 2.2.1.2.1.4.x) y la mínima cuantía (arts. 2.2.1.2.1.5.x). | ver columna izquierda `[3]` |
| **Ley 1882 de 2018**, «ley de infraestructura» | Introduce los **documentos tipo (pliegos tipo)** (art. 4; base posteriormente modificada por la Ley 2022 de 2020, art. 1, que asigna su adopción a Colombia Compra Eficiente) y la oferta en dos sobres en obra pública: el sobre económico se abre en la audiencia de adjudicación (art. 1, que adiciona parágrafos al art. 30 de la Ley 80). Amplía la **subsanabilidad** hasta el traslado del informe de evaluación (art. 5) y dispone que no se requiere CDP para publicar el proyecto de pliego (art. 6). | arts. 1, 4, 5, 6 `[4]` `[2]` |
| **Ley 2069 de 2020**, ley de emprendimiento | Modifica la **mínima cuantía** (art. 30, que modifica el art. 2 num. 5 de la Ley 1150). Establece criterios diferenciales para **mipymes** (art. 31) y para **emprendimientos y empresas de mujeres** (art. 32), las **convocatorias limitadas a mipymes** (art. 34) y los nuevos **factores de desempate** (art. 35). Está reglamentada por el Decreto 1860 de 2021. | arts. 30-35 `[5]` `[6]` |
| **Decreto 1860 de 2021** | Reglamenta la Ley 2069 dentro del Decreto 1082. Regula las convocatorias limitadas a mipymes cuando el proceso vale menos de US$125.000 y al menos 2 mipymes con un año de existencia lo solicitan (art. 2.2.1.2.4.2.2), que pueden limitarse por territorio (art. 2.2.1.2.4.2.3). Fija un puntaje adicional de hasta **0,25 %** para emprendimientos y empresas de mujeres (art. 2.2.1.2.4.2.15) y otro de hasta **0,25 %** para mipymes (art. 2.2.1.2.4.2.18), 12 **factores de desempate** sucesivos (art. 2.2.1.2.4.2.17) y **habilitantes diferenciales** para mipymes (art. 2.2.1.2.4.2.18). | `[6]` |
| **Ley 2195 de 2022**, ley de transparencia y lucha contra la corrupción | Obliga a las entidades de régimen especial a publicar en **SECOP II** y les aplica el régimen de inhabilidades (art. 53, que modifica el art. 13 de la Ley 1150). Permite **acuerdos marco para bienes y servicios no uniformes** (art. 54) y extiende los documentos tipo a la contratación con entidades de régimen especial (art. 56). Ordena **restar 2 % del puntaje** al proponente con multas o cláusulas penales en el último año, regla que aplica también a consorcios y uniones temporales (art. 58). Crea el régimen sancionatorio de personas jurídicas con inhabilidad para contratar (arts. 2, 4 y 21) y el principio de debida diligencia sobre el **beneficiario final** (art. 12). | `[7]` |
| **Ley 816 de 2003**, apoyo a la industria nacional | Exige asignar entre **10 % y 20 %** del puntaje para estimular los bienes y servicios nacionales (art. 2). | art. 2 `[8]` |
| **Decreto 287 de 2026**, personas con discapacidad | Sustituye los arts. 2.2.1.2.4.2.6 a 2.2.1.2.4.2.8 del Decreto 1082, que antes desarrollaba el Decreto 392 de 2018. Crea un sistema de preferencias con un **puntaje adicional máximo de 2 %**, no acumulable, en licitación pública y concurso de méritos (art. 2.2.1.2.4.2.7.4), y **habilitantes diferenciales** en licitación, selección abreviada y concurso (art. 2.2.1.2.4.2.7.3). | `[9]` |
| **Ley 1474 de 2011**, Estatuto Anticorrupción | Prohíbe expedir adendas en los 3 días hábiles anteriores al cierre de una licitación (art. 89, que modifica el art. 30 num. 5 de la Ley 80). Su art. 94 había subrogado la mínima cuantía, hoy regulada por la Ley 2069, art. 30. | `[1]` `[2]` |
| **Ley 1581 de 2012** *(solo referencia)* | Protección de datos personales. Aplica a Licita al tratar datos de usuarios, representantes legales y personas naturales proponentes, no al análisis del pliego en sí. Se desarrolla en `docs/legal/tratamiento-datos.md`. | `[21]` |

### 1.2 Documentos de Colombia Compra Eficiente (CCE) aplicables

| Documento | Uso en Licita |
|---|---|
| **Documentos tipo** | Son pliegos estandarizados de **uso obligatorio** para las entidades del régimen general en los sectores y modalidades que cubren (Decreto 1082, art. 2.2.1.2.6.1.4) `[16]`. Los vigentes cubren sobre todo **obra pública**: infraestructura de transporte (v4, desde el 3-feb-2025), agua potable y saneamiento básico, e infraestructura social (v2, Resolución 539 de 2025, desde el 16-feb-2026) `[16]`. **⚠ por verificar:** no se encontró un documento tipo específico para adquisición de software o servicios de TI. Si no existe, los pliegos del sector piloto son de formato libre y su estructura varía según la entidad. |
| **Manual para determinar y verificar los requisitos habilitantes** (CCE-EICP-MA-04, v3, 29-sep-2023) | Es la referencia para interpretar indicadores, la experiencia y los proponentes plurales (sección VII) `[15]`. |
| **Guía de codificación de bienes y servicios (UNSPSC)** (V3 2026) | Indica cómo se codifican los procesos y la experiencia. Según CCE, la versión implementada es la **UNSPSC UNv260801** traducida al español (**⚠ por verificar** en la guía oficial) `[19]`. |
| **Manual de mínima cuantía** y **manuales por modalidad** | Describen procedimientos y cronogramas típicos `[3]`. |
| **Conceptos de la Relatoría de CCE** | Son interpretaciones oficiales no vinculantes. Ejemplos: C-1058 de 2026 sobre indicadores, C-751 de 2026 sobre el fin del «mejor año fiscal» y C-728 de 2026 sobre los niveles UNSPSC `[12]` `[13]` `[14]`. |
| **Datos abiertos del SECOP en estándar OCDS** | Es la fuente de ingesta. Se describe en F4-T01 `[17]`. |

### 1.3 Régimen general frente a régimen especial

- **Régimen general (Estatuto General de Contratación):** entidades de la Ley 80, art. 2. Aplican las modalidades de la Ley 1150 y el Decreto 1082 `[1]` `[2]`.
- **Régimen especial:** entidades exceptuadas, como empresas de servicios públicos, algunas empresas industriales y comerciales del Estado, universidades públicas y Ecopetrol (lista ilustrativa, **⚠ por verificar** caso a caso). Contratan con **manuales propios**, pero desde la Ley 2195, art. 53, deben aplicar los principios de la función administrativa y el régimen de inhabilidades, y **publicar en SECOP II** `[7]`. Sus procesos **no siguen necesariamente** las modalidades y plazos de la sección 2, así que Licita los encontrará en SECOP II con reglas distintas.

---

## 2. Modalidades de selección

### 2.1 Umbrales de cuantía

Los umbrales **dependen del presupuesto anual de cada entidad** expresado en SMMLV. No hay un valor único nacional, y cada entidad publica sus cuantías al inicio del año.

**Menor cuantía** (Ley 1150, art. 2 num. 2 lit. b) `[2]`:

| Presupuesto anual de la entidad | Menor cuantía hasta |
|---|---|
| ≥ 1.200.000 SMMLV | 1.000 SMMLV |
| ≥ 850.000 y < 1.200.000 SMMLV | 850 SMMLV |
| ≥ 400.000 y < 850.000 SMMLV | 650 SMMLV |
| ≥ 120.000 y < 400.000 SMMLV | 450 SMMLV |
| < 120.000 SMMLV | 280 SMMLV |

**Mínima cuantía:** hasta el **10 % de la menor cuantía** de la entidad, cualquiera que sea el objeto (Ley 1150, art. 2 num. 5, mod. Ley 2069, art. 30) `[2]`. Por ejemplo, en una entidad con menor cuantía de 280 SMMLV la mínima cuantía llega a 28 SMMLV.

**Licitación pública:** es la **regla general**. Aplica cuando el valor supera la menor cuantía y no procede otra modalidad (Ley 1150, art. 2 num. 1) `[2]`.

> El valor del SMMLV cambia cada año por decreto. Licita debe tener una **tabla histórica de SMMLV** para convertir cuantías y experiencia (ver §8).

### 2.2 Modalidades

| Modalidad | Cuándo aplica | Evaluación | Cronograma típico (mínimos legales) | ¿RUP exigido? |
|---|---|---|---|---|
| **Licitación pública** | Regla general para cuantías superiores a la menor cuantía `[2]` | Calidad y precio, con puntaje por factores (Ley 1150, art. 5 num. 2) | Proyecto de pliego publicado **10 días hábiles** para observaciones (Decreto 1082, art. 2.2.1.1.2.1.4) → acto de apertura y pliego definitivo → audiencia de riesgos y aclaraciones **dentro de los 3 días hábiles** siguientes al inicio del plazo de ofertas (Ley 80, art. 30 num. 4) → adendas **hasta 3 días hábiles antes del cierre** (Ley 80, art. 30 num. 5; Decreto 1082, art. 2.2.1.1.2.2.1) → cierre → informe de evaluación en traslado **5 días hábiles** (Ley 80, art. 30 num. 8) → **adjudicación en audiencia** pública (num. 10). En obra pública, oferta en dos sobres (Ley 1882, art. 1). Duración total habitual de 2 a 3 meses (**supuesto**, sin fuente). | Sí `[1]` `[2]` `[3]` |
| **Selección abreviada: menor cuantía** | Contratos hasta la menor cuantía de la entidad (art. 2 num. 2 lit. b) | Calidad y precio | Proyecto de pliego por **5 días hábiles** (art. 2.2.1.1.2.1.4) → apertura → **manifestación de interés en 3 días hábiles**; si hay más de 10 interesados, **sorteo** de máximo 10 (art. 2.2.1.2.1.2.20) → ofertas → informe de evaluación publicado **3 días hábiles** → adjudicación. Adendas hasta el día hábil anterior al cierre (art. 2.2.1.1.2.2.1). Duración habitual de 1 a 1,5 meses (**supuesto**). | Sí `[3]` |
| **Selección abreviada: subasta inversa** | Bienes y servicios de **características técnicas uniformes y de común utilización** (art. 2 num. 2 lit. a) | **Solo precio** (Ley 1150, art. 5 num. 3). Pujas electrónicas con margen mínimo de mejora y al menos **2 oferentes habilitados** (art. 2.2.1.2.1.2.2) | Proyecto de pliego por 5 días hábiles → ofertas y habilitantes → subasta → adjudicación | Sí `[2]` `[3]` |
| **Selección abreviada: acuerdo marco de precios (AMP)** | Compras de bienes y servicios uniformes por catálogo en la **Tienda Virtual del Estado Colombiano (TVEC)**. Desde la Ley 2195, art. 54, también bienes y servicios **no uniformes** `[7]` | CCE selecciona a los proveedores del acuerdo marco mediante licitación. Después, cada entidad emite **órdenes de compra** entre esos proveedores | Las órdenes de compra no tienen el ciclo de pliego descrito aquí | Sí, para entrar al AMP |
| **Selección abreviada: otras causales** | Servicios de salud, licitación declarada desierta, enajenación de bienes, productos agropecuarios, defensa y seguridad, entre otras (art. 2 num. 2) `[2]` | Según la causal | Según la causal | Según la causal |
| **Concurso de méritos** | **Consultoría** (Ley 80, art. 32 num. 2) y proyectos de arquitectura (art. 2.2.1.2.1.3.1) | Factores **técnicos** y de calidad. **Nunca el precio** (Ley 1150, art. 5 num. 4). Se negocia con el primero en orden de elegibilidad (art. 2.2.1.2.1.3.2) | Proyecto de pliego por 5 días hábiles → precalificación opcional, con comentarios a su informe en 2 días hábiles (arts. 2.2.1.2.1.3.3 a 2.2.1.2.1.3.7) → ofertas → informe en traslado **3 días hábiles** → negociación → adjudicación | Sí `[2]` `[3]` |
| **Mínima cuantía** | Contratos hasta el 10 % de la menor cuantía `[2]` | **Menor precio** entre las ofertas que cumplan. Solo se verifican los habilitantes de la oferta de menor precio. No hay comité plural (art. 2.2.1.1.2.2.3) | **Invitación** publicada mínimo **1 día hábil**, con plazo de oferta mínimo **1 día hábil** (Ley 1150, art. 2 num. 5) → evaluación → **comunicación de aceptación**, que junto con la oferta constituye el contrato. Duración habitual de 1 a 2 semanas (**supuesto**). | **No** (Ley 1150, art. 6) `[2]` |
| **Contratación directa** | Causales taxativas (Ley 1150, art. 2 num. 4): urgencia manifiesta, empréstitos, contratos interadministrativos, defensa con reserva, **actividades científicas y tecnológicas**, inexistencia de pluralidad de oferentes, **prestación de servicios profesionales y de apoyo a la gestión**, arrendamiento o adquisición de inmuebles, entre otras `[2]` `[3]` | No hay competencia. Se expide un acto de justificación (art. 2.2.1.2.1.4.1) | No hay ofertas abiertas | **No** (art. 6) |

**Otras reglas transversales:**

- **Convocatoria limitada a mipymes:** si el proceso vale menos de US$125.000 y lo solicitan al menos 2 mipymes, la entidad puede limitar la participación a mipymes, incluso por domicilio (Decreto 1082, arts. 2.2.1.2.4.2.2 y 2.2.1.2.4.2.3, mod. Decreto 1860 de 2021) `[6]`. La tasa de conversión la fija MinCIT cada dos años.
- **Subsanabilidad:** la entidad no puede rechazar una oferta por la ausencia de requisitos que no sirven para compararla. El proponente puede subsanarlos hasta el **traslado del informe de evaluación**, salvo en mínima cuantía y subasta, y **sin acreditar hechos posteriores al cierre** (Ley 1150, art. 5 par. 1, mod. Ley 1882, art. 5) `[2]`.

### 2.3 Relevancia para el MVP (propuesta, sin decisión)

> El ADR-0006 fija el alcance funcional (búsqueda + análisis + score) y el sector piloto, pero **no fija qué modalidades se analizan**. Esta tabla es una **propuesta del analista**. La decisión se registra como detectada en §11 (DD-1).

| Modalidad | Relevancia propuesta | Motivo |
|---|---|---|
| Licitación pública | **Alta** | Pliegos completos con habilitantes, indicadores y factores. Es el caso que mejor muestra el valor de la IA y aplica a contratos grandes de software. |
| Selección abreviada de menor cuantía | **Alta** | Es probablemente la modalidad más frecuente para pymes de TI (**supuesto**, verificable en F4-T01 con datos de SECOP). Tiene la misma estructura de pliego. |
| Concurso de méritos | **Media** | Aplica a consultorías de TI, interventorías de sistemas y estudios. Sin precio y con factores técnicos, encaja bien con el score. |
| Mínima cuantía | **Media** | Hay mucho volumen y la barrera de entrada es baja: no exige RUP y gana el menor precio. Hay menos que analizar, pero sirve para la búsqueda y las alertas. |
| Subasta inversa | **Baja-media** | Aplica a hardware y licencias uniformes. Los habilitantes se analizan, pero la competencia es solo por precio. |
| Acuerdo marco / TVEC | **Baja** | La pyme solo participa cuando CCE licita el acuerdo marco. Las órdenes de compra no son oportunidades abiertas. |
| Contratación directa | **Baja** | No hay convocatoria abierta. Solo sirve como inteligencia de mercado: quién contrata qué y a qué precio. |

---

## 3. Ciclo de vida de un proceso en SECOP II y correspondencia con OCDS

### 3.1 Etapas

| # | Etapa del proceso (SECOP II) | Documentos y eventos típicos | Etapa / sección OCDS `[18]` |
|---|---|---|---|
| 1 | **Planeación** | Plan Anual de Adquisiciones (PAA), con códigos UNSPSC cuando se conocen (Decreto 1082, art. 2.2.1.1.1.4.1) `[14]`. Estudios y documentos previos, análisis del sector, CDP. | `planning` (presupuesto, justificación, documentos de planeación) |
| 2 | **Publicación del proyecto de pliego** | Aviso de convocatoria, proyecto de pliego, estudios previos y anexos. No requiere CDP (Ley 1150, art. 8 par., adicionado por Ley 1882, art. 6) `[2]`. | `tender` con `status = planned` (**⚠ por verificar** cómo lo mapea CCE) |
| 3 | **Observaciones al proyecto** | Observaciones de los interesados y respuestas de la entidad, que debe publicar las razones de aceptación o rechazo (Ley 1150, art. 8) `[2]`. Plazo de 10 o 5 días hábiles según la modalidad. | `tender.enquiries` (**⚠ por verificar**) |
| 4 | **Acto de apertura y pliego definitivo** | Resolución de apertura y pliego definitivo, que incorpora los cambios aceptados al proyecto. | `tender` con `status = active`, `tender.documents`, `tender.tenderPeriod` |
| 5 | **Aclaraciones, audiencias y adendas** | Audiencia de riesgos y aclaraciones (licitación). **Adendas** que modifican el pliego definitivo, incluido el cronograma (Decreto 1082, art. 2.2.1.1.2.2.1) `[3]`. | `tender.amendments` y nuevas `releases` del mismo `ocid` |
| 6 | **Presentación de ofertas y cierre** | En menor cuantía, manifestación de interés y sorteo previos. Ofertas en SECOP II y apertura de ofertas. | `tender.tenderers`, `bids` (extensión) |
| 7 | **Evaluación** | Informe de evaluación, traslado, observaciones, **subsanación** y respuestas. | `tender` / `awards` (pendiente) (**⚠ por verificar**) |
| 8 | **Adjudicación o declaratoria de desierto** | Acto de adjudicación (audiencia en licitación) o declaratoria de desierto. | `awards` (`status`, `suppliers`, `value`) / `tender.status = unsuccessful` |
| 9 | **Contrato** | Firma, garantías, registro presupuestal y perfeccionamiento (Ley 80, art. 41) `[1]`. | `contracts` |
| 10 | **Ejecución y liquidación** | Pagos, modificaciones contractuales, prórrogas, adiciones, terminación y liquidación. | `contracts.implementation`, `contracts.amendments` |

En el estándar OCDS, el `ocid` es el identificador único que une todas las publicaciones (*releases*) de un mismo proceso `[18]`. CCE publica los datos de SECOP en OCDS y CSV y ofrece una API JSON, con actualización diaria de los registros en el portal de datos abiertos `[17]`. El detalle se documenta en `docs/datos/fuentes-secop.md` (F4-T01) y `docs/datos/ocds-mapeo.md` (F4-T02).

**⚠ por verificar:** los nombres exactos de los estados del proceso en SECOP II (por ejemplo «Borrador», «Publicado», «Presentación de oferta», «Evaluación», «Adjudicado», «Desierto», «Cancelado», «Celebrado») y su correspondencia con `tender.status` y `awards.status` se verifican en F4-T01 con respuestas reales de la API.

### 3.2 Diagrama de estados simplificado (conceptual)

```plantuml
@startuml
title Ciclo de vida conceptual de un proceso de contratación (modalidades competitivas)
hide empty description
[*] --> EnPlaneacion
EnPlaneacion --> ProyectoPublicado : publicar proyecto de pliego
ProyectoPublicado --> ProyectoPublicado : observación / respuesta
ProyectoPublicado --> Abierto : acto de apertura + pliego definitivo
ProyectoPublicado --> Cancelado : no se abre
Abierto --> Abierto : adenda
Abierto --> EnEvaluacion : cierre (vence plazo de ofertas)
EnEvaluacion --> EnEvaluacion : subsanación / traslado del informe
EnEvaluacion --> Adjudicado : acto de adjudicación
EnEvaluacion --> Desierto : declaratoria de desierto
Abierto --> Cancelado : revocatoria
Adjudicado --> Contratado : perfeccionamiento
Contratado --> EnEjecucion
EnEjecucion --> Liquidado
Desierto --> [*]
Cancelado --> [*]
Liquidado --> [*]
note right of Abierto
  Ventana de oportunidad para Licita:
  el score debe recalcularse con cada adenda.
end note
@enduml
```

En mínima cuantía no hay proyecto de pliego, sino una **invitación pública** con plazos mínimos de 1 día hábil. En contratación directa no hay etapas competitivas.

---

## 4. Requisitos habilitantes frente a factores de ponderación

### 4.1 Diferencia esencial

- Los **requisitos habilitantes** verifican la idoneidad del proponente: capacidad jurídica, experiencia, capacidad financiera y capacidad de organización. **No otorgan puntaje.** Se cumplen o no se cumplen (Ley 1150, art. 5 num. 1) `[2]`. La entidad los fija de forma **adecuada y proporcional** al riesgo, el valor del contrato y el análisis del sector, y no debe «limitarse a la aplicación mecánica de fórmulas financieras» (Decreto 1082, art. 2.2.1.1.1.6.2) `[3]` `[12]`.
- Los **factores de ponderación** (o de evaluación o calificación) determinan la oferta más favorable mediante puntaje o una relación costo-beneficio (Ley 1150, art. 5 num. 2) `[2]`. Solo se califican las ofertas habilitadas.

### 4.2 Requisitos habilitantes

| Tipo | Contenido típico | Cómo se verifica | Base |
|---|---|---|---|
| **Jurídicos** (capacidad jurídica) | Existencia y representación legal, objeto social compatible, duración de la persona jurídica no inferior al plazo del contrato más un año (Ley 80, art. 6), facultades del representante, documento de conformación de consorcio o unión temporal, ausencia de **inhabilidades e incompatibilidades** (Ley 80, art. 8; Ley 2195), paz y salvo de seguridad social y parafiscales, garantía de seriedad de la oferta, compromiso anticorrupción. | Certificado de existencia y representación, certificado RUP, consultas de antecedentes (Procuraduría, Contraloría, Policía) y formatos del pliego. | `[1]` `[2]` `[7]` |
| **Financieros** (capacidad financiera) | **Índice de liquidez** = activo corriente / pasivo corriente (se exige un mínimo, ≥). **Índice de endeudamiento** = pasivo total / activo total (se exige un máximo, ≤). **Razón de cobertura de intereses** = utilidad operacional / gastos de intereses (se exige un mínimo, ≥). | **Certificado RUP**, que registra los indicadores calculados por la Cámara de Comercio (Decreto 1082, art. 2.2.1.1.1.5.3). Si los gastos de intereses son cero, el resultado es **indeterminado** y la regla la fija el pliego: normalmente «cumple» (C-1058 de 2026). | `[3]` `[12]` |
| **Organizacionales** (capacidad de organización) | **Rentabilidad del patrimonio (ROE)** = utilidad operacional / patrimonio (≥). **Rentabilidad del activo (ROA)** = utilidad operacional / activo total (≥). | Certificado RUP (art. 2.2.1.1.1.5.3 num. 4). | `[3]` `[12]` |
| **Técnicos** (capacidad técnica) | Los define el pliego según el objeto. No vienen del RUP. Ejemplos: personal mínimo con perfiles y certificaciones (arquitecto de software, PMP, ITIL), certificaciones de calidad o seguridad (ISO 9001, ISO/IEC 27001), carta del fabricante o distribuidor autorizado, cumplimiento del anexo técnico. | Documentos aportados con la oferta (hojas de vida, certificados, formatos). | `[3]` (**⚠** la lista de ejemplos es ilustrativa) |
| **Experiencia** | Contratos ejecutados que el pliego exige: número máximo de contratos, valor mínimo (como % del presupuesto oficial expresado en SMMLV) y códigos UNSPSC exigidos (por ejemplo, «en al menos N de los siguientes códigos»). A veces se exige además experiencia específica por objeto. | **Certificado RUP**: contratos con su clasificación UNSPSC en tercer nivel y su valor en SMMLV (art. 2.2.1.1.1.5.3 num. 1). Si se exige experiencia específica no registrada en el RUP, se acredita con certificaciones de contratos aportadas con la oferta. | `[3]` `[14]` |
| **Capacidad residual** (K de contratación) | Solo en **obra pública**. Compara la capacidad del proponente con el presupuesto oficial menos el anticipo (art. 2.2.1.1.1.6.4). | Formato del pliego y RUP. | `[3]`. No es relevante para el sector piloto. |

**Año fiscal de los indicadores:** el régimen transitorio que permitía usar el **«mejor año fiscal» de los últimos tres** en el RUP (Decretos 399 y 579 de 2021 y 1041 de 2022) terminó en **2023**. Hoy se reportan los estados financieros **del último año fiscal** (concepto C-751 de 2026) `[13]` `[22]`.

**Habilitantes diferenciales:**

- Para **mipymes**, la entidad puede flexibilizar con base en el análisis del sector el tiempo de experiencia, el número de contratos, los índices financieros y organizacionales y el valor de la garantía de seriedad. Si el proponente es plural, solo aplica cuando una mipyme tiene al menos el 10 % de participación. No aplica en las convocatorias limitadas (Decreto 1082, art. 2.2.1.2.4.2.18, mod. Decreto 1860 de 2021) `[6]`.
- Para **empresas de personas con discapacidad** aplica en licitación, selección abreviada y concurso (art. 2.2.1.2.4.2.7.3, mod. Decreto 287 de 2026) `[9]`.

### 4.3 Factores de ponderación

| Factor | Regla | Base |
|---|---|---|
| **Precio** | Factor obligatorio en licitación y selección abreviada de menor cuantía. Es el **único** factor en subasta inversa y en mínima cuantía (menor precio). **Prohibido** en concurso de méritos. Las fórmulas, como media aritmética o geométrica o menor valor, las fija el pliego (en los documentos tipo se elige por sorteo, **⚠ por verificar** si aplica fuera de obra). | Ley 1150, art. 5 nums. 2-4 `[2]` |
| **Calidad / factor técnico** | Ofrecimientos adicionales al mínimo: experiencia adicional del equipo, soporte, tiempos de respuesta, metodología (en concurso) y otros. | Ley 1150, art. 5 num. 2 `[2]` |
| **Apoyo a la industria nacional** | Entre **10 % y 20 %** del puntaje para bienes y servicios nacionales (o con trato nacional según acuerdos comerciales). | Ley 816 de 2003, art. 2 `[8]` |
| **Emprendimientos y empresas de mujeres** | Puntaje adicional de **hasta 0,25 %**. No aplica cuando el menor precio es el único factor. | Decreto 1082, art. 2.2.1.2.4.2.15 (Decreto 1860 de 2021) `[6]` |
| **Mipymes** | Puntaje adicional de **hasta 0,25 %**, solo para entidades del régimen general. Excluye subasta inversa y mínima cuantía. | art. 2.2.1.2.4.2.18 (Decreto 1860 de 2021) `[6]` |
| **Personas con discapacidad** | Puntaje adicional de **hasta 2 %**, único y no acumulable, en licitación pública y concurso de méritos. Se obtiene como empresa o emprendimiento de personas con discapacidad o por tener una planta con trabajadores con discapacidad según una tabla. | art. 2.2.1.2.4.2.7.4 (Decreto 287 de 2026) `[9]` |
| **Reducción por incumplimientos** | Se **restan 2 %** del puntaje al proponente, incluidos consorcios y uniones temporales, con multas o cláusulas penales impuestas en el último año. | Ley 2195, art. 58 `[7]` |
| **Factores de desempate** | 12 criterios **sucesivos y excluyentes**: bienes o servicios nacionales, mujer cabeza de familia, ≥10 % de la nómina con discapacidad, adultos mayores, ≥10 % de población étnica, personas en reincorporación, proponente plural con esas condiciones, mipyme, proponente plural de micro o pequeñas empresas, proveeduría ≥25 % a mipymes, sociedades BIC mipyme y, por último, sorteo. | Ley 2069, art. 35; Decreto 1082, art. 2.2.1.2.4.2.17 `[5]` `[6]` |

---

## 5. RUP, UNSPSC y proponentes plurales

### 5.1 Registro Único de Proponentes (RUP)

- **Quién lo lleva:** la Cámara de Comercio del domicilio del proponente (Ley 1150, art. 6) `[2]`.
- **Qué certifica:** **experiencia, capacidad jurídica, capacidad financiera, capacidad de organización y clasificación** del inscrito. El certificado es **plena prueba** de lo que consta en él y fue verificado por la Cámara (art. 6) `[2]`. La Cámara hace una **verificación documental** de la información aportada (Decreto 1082, art. 2.2.1.1.1.5.3) `[3]`.
- **Contenido:** bienes, obras y servicios para los que el proponente está inscrito según el clasificador, experiencia (contratos con códigos UNSPSC y valor en SMMLV), indicadores financieros y organizacionales, y sanciones, multas e inhabilidades reportadas por las entidades (art. 2.2.1.1.1.5.6) `[3]` `[14]`.
- **Vigencia:** el proponente renueva la información **a más tardar el quinto día hábil de abril** de cada año. Si no la renueva, el registro cesa (art. 2.2.1.1.1.5.1) `[3]`. La inscripción, renovación o actualización **queda en firme** 10 días hábiles después de su publicación si no se presenta recurso de reposición (Ley 1150, art. 6) `[2]`. Los pliegos suelen exigir que el RUP esté **vigente y en firme al cierre** (**⚠ por verificar** como regla general; depende del pliego).
- **Excepciones (no se exige RUP):** contratación directa, servicios de salud, **mínima cuantía**, enajenación de bienes del Estado, productos de bolsas agropecuarias, actividades comerciales de empresas industriales y comerciales del Estado y sociedades de economía mixta, y concesiones. En esos casos la entidad verifica los requisitos directamente (Ley 1150, art. 6) `[2]`.

### 5.2 Clasificador UNSPSC

- **Estructura:** cuatro niveles de 2 dígitos cada uno, para un código de 8 dígitos: **segmento** (XX000000) → **familia** (XXXX0000) → **clase** (XXXXXX00) → **producto** (XXXXXXXX) `[19]` `[20]`.
- **Nivel exigido según el uso:**
  - **RUP y experiencia: tercer nivel (clase).** El proponente identifica sus bienes y servicios en el tercer nivel, y los certificados de experiencia usan ese mismo nivel (Decreto 1082, arts. 2.2.1.1.1.5.2 y 2.2.1.1.1.5.3 num. 1) `[3]` `[14]`.
  - **Pliego y objeto del proceso: cuarto nivel (producto) «de ser posible»**; si no es posible, tercer nivel (art. 2.2.1.1.2.1.3) `[14]`.
  - **PAA:** identificación con el clasificador, sin nivel fijo (art. 2.2.1.1.1.4.1) `[14]`.
  - En consecuencia, para comparar la experiencia con el proceso hay que **truncar** los códigos de producto del proceso a su clase (6 dígitos significativos). Ver §8.
- **Versión:** Colombia usa una traducción al español de UNSPSC que CCE actualiza periódicamente (versión UNv260801, según CCE; **⚠ por verificar**) `[19]`.

**Segmentos y familias relevantes para el sector piloto (tecnología/software):**

| Código | Nivel | Nombre (español) | Verificación |
|---|---|---|---|
| **43000000** | Segmento | Difusión de Tecnologías de Información y Telecomunicaciones (en inglés, *Information Technology Broadcasting and Telecommunications*) | Código y nombre en inglés verificados `[20]`. **⚠ por verificar** la traducción oficial de CCE. |
| 43190000 | Familia | Dispositivos de comunicaciones y accesorios | **⚠ por verificar** |
| 43200000 | Familia | Componentes para tecnología de la información, difusión o telecomunicaciones | **⚠ por verificar** |
| 43210000 | Familia | Equipo informático y accesorios | **⚠ por verificar** |
| 43220000 | Familia | Equipos o plataformas y accesorios de redes multimedia o de voz y datos | **⚠ por verificar** |
| **43230000** | Familia | **Software** | Verificado `[20]` |
| **81000000** | Segmento | **Servicios basados en ingeniería, investigación y tecnología** (*Engineering and Research and Technology Based Services*) | Verificado (nombre en inglés `[20]`; nombre en español según fichas técnicas de entidades) |
| **81110000** | Familia | **Servicios informáticos** | Verificado en fichas técnicas de procesos colombianos (**⚠** confirmar en el clasificador oficial) |
| 81111500 | Clase | Ingeniería de software o hardware | **⚠ por verificar** (nombre hallado sin el código explícito) |
| 81111800 | Clase | Servicios de sistemas y administración de componentes de sistemas | Hallado en un estudio del sector universitario. **⚠ por verificar** |
| 81112000 | Clase | Servicios de datos | **⚠ por verificar** |
| 81112200 | Clase | Mantenimiento y soporte de software | **⚠ por verificar** |
| 81160000 | Familia | Entrega de servicios de tecnología de información | **⚠ por verificar** |
| 81161700 | Clase | Servicios de telecomunicaciones | **⚠ por verificar** |

> La definición del **filtro del sector piloto** (qué segmentos, familias y clases entran) ya está asignada a F4-T01 y F4-T02 por el [ADR-0006](../decisiones/adr/0006-alcance-mvp-sector-tecnologia.md). Esta tabla es insumo para esas tareas, no la decisión. Probablemente también son relevantes el segmento 80 (servicios de gestión y consultoría, p. ej. consultoría TI) y la familia 43230000 dentro de los AMP de software (**supuesto**).

### 5.3 Consorcios y uniones temporales (proponentes plurales)

- **Definición** (Ley 80, art. 7) `[1]`:
  - En un **consorcio** todos los integrantes responden **solidariamente** por la propuesta y el contrato.
  - En una **unión temporal** también responden solidariamente, pero las **sanciones** por incumplimiento se imponen según la participación de cada integrante en la ejecución.
  - En ambos casos se indica el porcentaje de participación y se designa un representante.
- **Indicadores financieros y organizacionales:** la entidad debe definir **en el pliego** la metodología para calcularlos a partir de la información de cada integrante. El Manual de CCE propone varias alternativas, como la **ponderación de los componentes** de los indicadores según el porcentaje de participación (por ejemplo, Σ activo corriente ponderado / Σ pasivo corriente ponderado) o la sumatoria simple de componentes. La sección VII del Manual v3 de 2023 las detalla `[15]`. Las fórmulas exactas por alternativa quedan **⚠ por verificar** en el texto del Manual.
- **Experiencia:** en general se **suma** la experiencia acreditada de los integrantes. Muchos pliegos añaden reglas como un porcentaje mínimo de la experiencia aportado por el integrante con mayor participación, o la experiencia de un consorcio anterior acreditada en proporción a la participación en ese consorcio. Estas reglas **varían por pliego** (**⚠ por verificar** si hay una regla general en el Manual).
- **RUP:** cada integrante debe tener su propio RUP. El consorcio o la unión temporal no se inscribe como tal (**⚠ por verificar** formalmente; es la práctica habitual).
- **Mipymes:** los beneficios diferenciales aplican a proponentes plurales con reglas de participación mínima (§4.2) `[6]`.

---

## 6. Modelo conceptual del dominio

Este modelo es independiente de la tecnología. Describe conceptos del negocio, no tablas ni clases de código. El modelo lógico y físico se hará en F2-T03.

### 6.1 Entidades y atributos clave

| Entidad | Descripción | Atributos clave | Relaciones |
|---|---|---|---|
| **Entidad estatal** | Organismo que contrata. | NIT, nombre, nivel (nacional/territorial), orden, departamento y municipio, régimen (general/especial), presupuesto anual (SMMLV), cuantías vigentes (menor/mínima) | Publica 0..* procesos |
| **Proceso de contratación** | Procedimiento de selección publicado en SECOP II. | Identificador SECOP, `ocid`, referencia interna, objeto, modalidad, estado, presupuesto oficial (COP y SMMLV), fecha de publicación, fecha de cierre, cronograma (hitos), lugar de ejecución, plazo de ejecución, códigos UNSPSC, ¿limitado a mipymes?, ¿usa documento tipo? | Pertenece a 1 entidad; tiene 0..* lotes; tiene 1..* documentos; tiene 1..* requisitos y 0..* factores (vía pliego vigente) |
| **Lote** | Subdivisión del proceso con presupuesto y, a veces, requisitos propios. | Número, descripción, presupuesto, códigos UNSPSC | Pertenece a 1 proceso; puede tener sus propios requisitos y factores |
| **Hito del cronograma** | Fecha relevante del proceso. | Tipo (publicación, observaciones, apertura, audiencia, cierre, informe, adjudicación), fecha y hora, origen (pliego o adenda que lo fijó) | Pertenece a 1 proceso |
| **Documento del proceso** | Archivo publicado: estudios previos, proyecto de pliego, pliego definitivo, anexo técnico, invitación (mínima cuantía), formatos, adenda, informe de evaluación, acto de adjudicación. | Tipo, título, versión, fecha de publicación, número de páginas, huella (hash), URL de origen, idioma | Pertenece a 1 proceso; contiene 0..* secciones citables |
| **Pliego de condiciones** | Especialización de documento que fija las reglas. | Fase (proyecto/definitivo), versión vigente | Define requisitos y factores; es modificado por 0..* adendas |
| **Adenda** | Especialización de documento que modifica el pliego definitivo. | Número, fecha, cambios (requisito, factor, cronograma, presupuesto) | Modifica 1 pliego; puede crear, modificar o eliminar requisitos, factores e hitos |
| **Requisito habilitante** | Condición mínima de cumple / no cumple. | Tipo (jurídico, financiero, organizacional, técnico, experiencia), descripción, regla verificable (p. ej. «liquidez ≥ 1,5»), indicador asociado, umbral y comparador, códigos UNSPSC exigidos, valor mínimo (SMMLV o % del presupuesto oficial), número máximo de contratos, ¿subsanable?, ¿diferencial mipyme? | Definido por 1 pliego (o por la adenda que lo cambió); respaldado por 1..* citas |
| **Factor de ponderación** | Criterio que otorga puntaje. | Tipo (precio, calidad/técnico, industria nacional, mujeres, mipyme, discapacidad, otro), puntaje máximo, regla o fórmula, ¿adicional? | Definido por 1 pliego o adenda; respaldado por 1..* citas |
| **Proponente / Empresa** | Persona natural o jurídica que oferta. En Licita, el cliente que configura su perfil. | NIT, razón social, tamaño empresarial (micro/pequeña/mediana/grande), ¿empresa de mujeres?, ¿empresa de personas con discapacidad?, domicilio | Tiene 0..1 perfil RUP vigente; puede integrar 0..* proponentes plurales |
| **Proponente plural** | Consorcio o unión temporal. | Tipo (consorcio/UT), integrantes, porcentaje de participación por integrante | Agrupa 2..* proponentes |
| **Perfil RUP** | Información certificada por la Cámara de Comercio en una fecha. | Número de inscripción, Cámara, fecha de renovación, fecha de firmeza, año fiscal de los estados financieros, estado (vigente, en firme, cesado) | Pertenece a 1 proponente; tiene 1..* indicadores, 0..* experiencias, 1..* códigos UNSPSC inscritos |
| **Experiencia acreditada** | Contrato ejecutado y registrado. | Contratante, objeto, fecha de terminación, valor en SMMLV, porcentaje de participación (si fue en consorcio), número consecutivo en el RUP | Pertenece a 1 perfil RUP; clasificada en 1..* códigos UNSPSC (clase) |
| **Código UNSPSC** | Nodo del clasificador. | Código de 8 dígitos, nivel (segmento, familia, clase, producto), nombre en español, versión del clasificador | Jerarquía padre-hijo; usado por procesos, experiencias, perfiles RUP y requisitos |
| **Indicador financiero / organizacional** | Valor de un indicador para un año fiscal. | Tipo (liquidez, endeudamiento, cobertura de intereses, rentabilidad del patrimonio, rentabilidad del activo, capital de trabajo, otro), valor, ¿indeterminado?, año fiscal | Pertenece a 1 perfil RUP |
| **Evaluación de compatibilidad** | Resultado del score de Licita para un par proponente-proceso en un momento dado. | Fecha, versión del pliego evaluada (última adenda considerada), score global, estado (cumple, no cumple, incierto por requisito), versión del modelo o prompt, vigencia (invalidada por una nueva adenda) | Evalúa 1 proponente frente a 1 proceso (o lote); se compone de 1..* resultados por requisito y 0..* estimaciones por factor |
| **Resultado por requisito** | Veredicto explicado sobre un requisito o factor. | Veredicto (cumple, no cumple, no determinable, requiere documento), explicación, evidencia del perfil usada, brecha (p. ej. «faltan 120 SMMLV») | Pertenece a 1 evaluación; se refiere a 1 requisito o factor; respaldado por 1..* citas |
| **Cita** | Referencia verificable al documento fuente. | Documento, versión, página, sección o numeral, fragmento textual, ubicación en la página (opcional) | Apunta a 1 documento; respalda requisitos, factores y resultados |

### 6.2 Diagrama de clases conceptual

```plantuml
@startuml
title Modelo conceptual del dominio — Licita (sin tecnología)
hide circle
hide methods
skinparam classAttributeIconSize 0

enum Modalidad {
  LicitacionPublica
  SeleccionAbreviadaMenorCuantia
  SubastaInversa
  AcuerdoMarco
  ConcursoMeritos
  MinimaCuantia
  ContratacionDirecta
  RegimenEspecial
}

enum TipoRequisito {
  Juridico
  Financiero
  Organizacional
  Tecnico
  Experiencia
}

enum TipoFactor {
  Precio
  CalidadTecnico
  IndustriaNacional
  EmprendimientoMujeres
  Mipyme
  Discapacidad
  Otro
}

enum Veredicto {
  Cumple
  NoCumple
  NoDeterminable
  RequiereDocumento
}

class "Entidad estatal" as EntidadEstatal {
  nit
  nombre
  nivel
  regimen
  presupuestoAnualSMMLV
  menorCuantiaSMMLV
}

class "Proceso de contratación" as Proceso {
  idSecop
  ocid
  objeto
  modalidad : Modalidad
  estado
  presupuestoOficial
  fechaCierre
  limitadoMipyme
}

class Lote {
  numero
  descripcion
  presupuesto
}

class "Hito del cronograma" as Hito {
  tipo
  fechaHora
}

abstract class "Documento del proceso" as Documento {
  tipo
  titulo
  version
  fechaPublicacion
  paginas
  huella
}

class "Pliego de condiciones" as Pliego {
  fase (proyecto / definitivo)
}

class Adenda {
  numero
  fecha
}

class "Requisito habilitante" as Requisito {
  tipo : TipoRequisito
  descripcion
  regla
  umbral
  comparador
  valorMinimoSMMLV
  maxContratos
  subsanable
}

class "Factor de ponderación" as Factor {
  tipo : TipoFactor
  puntajeMaximo
  regla
  adicional
}

class "Proponente / Empresa" as Proponente {
  nit
  razonSocial
  tamanoEmpresarial
  empresaDeMujeres
  empresaPcD
}

class "Proponente plural" as ProponentePlural {
  tipo (consorcio / UT)
}

class Participacion {
  porcentaje
}

class "Perfil RUP" as PerfilRUP {
  numeroInscripcion
  camaraComercio
  fechaRenovacion
  fechaFirmeza
  anioFiscal
  estado
}

class "Experiencia acreditada" as Experiencia {
  contratante
  objeto
  fechaTerminacion
  valorSMMLV
  porcentajeParticipacion
}

class "Código UNSPSC" as UNSPSC {
  codigo
  nivel
  nombre
  versionClasificador
}

class "Indicador financiero" as Indicador {
  tipo
  valor
  indeterminado
  anioFiscal
}

class "Evaluación de compatibilidad" as Evaluacion {
  fecha
  versionPliegoEvaluada
  score
  vigente
}

class "Resultado por requisito" as Resultado {
  veredicto : Veredicto
  explicacion
  brecha
}

class Cita {
  pagina
  seccion
  fragmento
}

EntidadEstatal "1" -- "0..*" Proceso : publica >
Proceso "1" *-- "0..*" Lote
Proceso "1" *-- "0..*" Hito
Proceso "1" *-- "1..*" Documento
Documento <|-- Pliego
Documento <|-- Adenda
Adenda "0..*" --> "1" Pliego : modifica >
Pliego "1" -- "1..*" Requisito : define >
Pliego "1" -- "0..*" Factor : define >
Adenda "0..1" -- "0..*" Requisito : crea / cambia >
Adenda "0..1" -- "0..*" Hito : reprograma >
Lote "0..1" -- "0..*" Requisito : aplica a <
Proceso "0..*" -- "1..*" UNSPSC : clasificado en >
Requisito "0..*" -- "0..*" UNSPSC : exige >
UNSPSC "0..1" -- "0..*" UNSPSC : padre de >

Proponente "1" -- "0..1" PerfilRUP : tiene vigente >
ProponentePlural "1" *-- "2..*" Participacion
Participacion "0..*" --> "1" Proponente
PerfilRUP "1" *-- "1..*" Indicador
PerfilRUP "1" *-- "0..*" Experiencia
PerfilRUP "0..*" -- "1..*" UNSPSC : inscrito en >
Experiencia "0..*" -- "1..*" UNSPSC : clasificada en (clase) >

Evaluacion "0..*" --> "1" Proceso : evalúa >
Evaluacion "0..*" --> "0..1" Lote
Evaluacion "0..*" --> "1" Proponente : para >
Evaluacion "0..*" --> "0..1" ProponentePlural : o para >
Evaluacion "1" *-- "1..*" Resultado
Resultado "0..*" --> "0..1" Requisito
Resultado "0..*" --> "0..1" Factor
Cita "0..*" --> "1" Documento : apunta a >
Requisito "1" -- "1..*" Cita : respaldado por >
Factor "1" -- "1..*" Cita : respaldado por >
Resultado "1" -- "1..*" Cita : respaldado por >

note bottom of Evaluacion
  Se invalida cuando se publica una adenda
  posterior a versionPliegoEvaluada o cuando
  cambia el Perfil RUP del proponente.
end note
@enduml
```

### 6.3 Reglas del dominio (invariantes)

1. Un requisito habilitante **nunca** otorga puntaje, y un factor de ponderación **nunca** habilita o deshabilita (Ley 1150, art. 5) `[2]`.
2. Toda evaluación de compatibilidad está asociada a una **versión concreta** del pliego (pliego definitivo + adendas 1..n).
3. Todo requisito, factor y resultado tiene **al menos una cita** al documento fuente (política de Licita, CLAUDE.md §5).
4. La experiencia se compara en el **tercer nivel UNSPSC (clase)** `[3]` `[14]`.
5. Los valores en COP se convierten a SMMLV con el SMMLV del año pertinente: el año de terminación del contrato para la experiencia y el año del proceso para el presupuesto. Ver §8 y **⚠ por verificar** la regla de conversión en el Manual `[15]`.
6. En concurso de méritos no existe factor «precio» (Ley 1150, art. 5 num. 4) `[2]`.
7. En mínima cuantía y contratación directa, el perfil RUP **no es exigible** (Ley 1150, art. 6) `[2]`.

---

## 7. Glosario ampliado

> Los términos marcados con **(CLAUDE.md)** reproducen la definición de CLAUDE.md §2, en algunos casos con una precisión añadida que no la contradice. Las imprecisiones se anotan en §10.

| Término | Definición | Fuente |
|---|---|---|
| **Acto de apertura** | Acto administrativo que abre formalmente el proceso y adopta el pliego definitivo. | `[3]` |
| **Acuerdo marco de precios (AMP)** | Contrato entre CCE y proveedores para que las entidades compren por catálogo en la TVEC mediante órdenes de compra. | `[2]` `[7]` |
| **Adenda (CLAUDE.md)** | Documento que modifica el pliego después de publicado (cronograma, requisitos…). Puede cambiar el resultado de compatibilidad. *Precisión:* modifica el **pliego definitivo**, antes del vencimiento del plazo de ofertas. Los cambios al proyecto de pliego se incorporan al definitivo, no se hacen por adenda. En licitación no puede expedirse en los 3 días hábiles anteriores al cierre. | `[1]` `[3]` |
| **ANCP-CCE** | Agencia Nacional de Contratación Pública, Colombia Compra Eficiente. Rector del sistema de compras públicas y administrador de SECOP y TVEC. | `[17]` |
| **Análisis del sector** | Estudio que hace la entidad del mercado del objeto. Sustenta los habilitantes y los indicadores exigidos. | `[3]` |
| **Beneficiario final** | Persona natural que en último término posee o controla a una persona jurídica. Es objeto de debida diligencia en la contratación estatal. | Ley 2195, art. 12 `[7]` |
| **Bienes de características técnicas uniformes** | Bienes y servicios con las mismas especificaciones independientemente de quién los fabrique o preste. Se compran por subasta inversa, AMP o bolsa. | `[2]` |
| **Capacidad financiera** | Aptitud del proponente para cumplir el contrato según su solidez financiera. Se mide con liquidez, endeudamiento y cobertura de intereses. | `[3]` |
| **Capacidad organizacional** | Aptitud del proponente para cumplir el contrato oportuna y cabalmente según su organización interna. Se mide con la rentabilidad del patrimonio y del activo. | `[3]` `[12]` |
| **Capacidad residual (K)** | Capacidad del proponente para asumir nuevos contratos de **obra** frente a los que ya tiene en ejecución. | `[3]` |
| **CDP (CLAUDE.md)** | Certificado de Disponibilidad Presupuestal de la entidad. *Precisión:* no es necesario para publicar el proyecto de pliego. | Ley 1150, art. 8 par. `[2]` |
| **Cierre** | Fecha y hora límite para presentar ofertas. | `[1]` |
| **Cita (Licita)** | Referencia verificable al documento, versión, página y sección que respalda un requisito, factor o veredicto. | Política interna |
| **Comité evaluador** | Grupo designado por la entidad que evalúa las ofertas ciñéndose al pliego. No es plural en mínima cuantía. | Decreto 1082, art. 2.2.1.1.2.2.3 `[3]` |
| **Compatibilidad (score) (CLAUDE.md)** | Métrica propia de Licita: grado de cumplimiento estimado de la empresa frente a los habilitantes y factores de un proceso, siempre con justificación y citas. | CLAUDE.md |
| **Concurso de méritos** | Modalidad para consultoría y proyectos de arquitectura. Califica factores técnicos y nunca el precio. | `[2]` `[3]` |
| **Consorcio** | Proponente plural cuyos integrantes responden solidariamente por la propuesta y el contrato. | Ley 80, art. 7 `[1]` |
| **Contratación directa** | Modalidad sin convocatoria competitiva para causales taxativas. | Ley 1150, art. 2 num. 4 `[2]` |
| **Convocatoria limitada a mipymes** | Proceso restringido a mipymes cuando vale menos de US$125.000 y lo solicitan al menos 2 mipymes. | `[6]` |
| **Cronograma** | Conjunto de hitos del proceso. Puede cambiar por adenda. | `[3]` |
| **Documentos del proceso** | Estudios previos, pliegos, adendas, informes, actos y demás documentos publicados. | `[3]` |
| **Documentos tipo (pliegos tipo)** | Pliegos estandarizados por CCE y obligatorios en los sectores que cubren. | Ley 1882, art. 4; Ley 2022 de 2020 `[4]` `[16]` |
| **Emprendimiento / empresa de mujeres** | Empresa que cumple los criterios de participación o dirección femenina del Decreto 1860 de 2021. Accede a un puntaje adicional y a desempate. | `[6]` |
| **Entidad estatal** | Organismo público sometido al estatuto de contratación (Ley 80, art. 2) o a un régimen especial. | `[1]` |
| **Estudios y documentos previos** | Justificación, objeto, presupuesto, análisis de riesgos y requisitos que soportan el proceso. Suelen contener habilitantes. | `[3]` |
| **Experiencia acreditada (CLAUDE.md)** | Contratos previos que el proponente demuestra (normalmente vía RUP), clasificados en códigos UNSPSC y expresados en SMMLV. *Precisión:* la clasificación es en el **tercer nivel (clase)**. | `[3]` `[14]` |
| **Factores de desempate** | Criterios sucesivos para decidir entre ofertas empatadas. | Ley 2069, art. 35 `[5]` `[6]` |
| **Factores de ponderación (CLAUDE.md)** | Criterios que sí otorgan puntaje (precio, calidad, apoyo a la industria nacional, emprendimientos de mujeres, mipyme, etc.). | `[2]` `[6]` `[8]` |
| **Firmeza del RUP** | Momento en que la inscripción, renovación o actualización queda en firme: 10 días hábiles después de su publicación si no hay recurso. | Ley 1150, art. 6 `[2]` |
| **Informe de evaluación** | Documento que publica la verificación de habilitantes y la calificación. Se da en traslado a los proponentes. | `[1]` `[3]` |
| **Lote** | Subdivisión de un proceso que se adjudica por separado. | `[3]` |
| **Manifestación de interés** | Paso previo en menor cuantía. Si hay más de 10 interesados, puede hacerse un sorteo. | `[3]` |
| **Menor cuantía** | Tope de cuantía según el presupuesto de la entidad (280 a 1.000 SMMLV). | `[2]` |
| **Mínima cuantía** | Hasta el 10 % de la menor cuantía. Procedimiento simplificado por invitación y menor precio. | `[2]` |
| **Mipyme** | Micro, pequeña o mediana empresa según el criterio de ingresos por actividades ordinarias y sector (Ley 590 de 2000, mod. Ley 905 de 2004; Decreto 957 de 2019; **⚠ por verificar**). | — |
| **OCDS (CLAUDE.md)** | Open Contracting Data Standard: estándar abierto para publicar datos de contratación (planning, tender, award, contract, implementation). | `[18]` |
| **ocid** | Identificador único de un proceso en OCDS que une todas sus publicaciones. | `[18]` |
| **PAA** | Plan Anual de Adquisiciones de la entidad. Sirve como señal temprana de oportunidades. | `[3]` |
| **Pliego de condiciones (CLAUDE.md)** | Documento (proyecto y definitivo) que fija objeto, requisitos, criterios de evaluación, cronograma y reglas del proceso. Es la fuente principal que analiza la IA. *Precisión:* en mínima cuantía el equivalente es la **invitación pública**. | `[2]` `[3]` |
| **Presupuesto oficial** | Valor estimado del contrato. Es la base para la modalidad y para exigir experiencia como porcentaje. | `[3]` |
| **Proceso de contratación (CLAUDE.md)** | Procedimiento por el que una entidad estatal selecciona contratista (licitación pública, selección abreviada, concurso de méritos, mínima cuantía, contratación directa). | `[2]` |
| **Proponente / oferente (CLAUDE.md)** | Persona natural o jurídica (o consorcio o unión temporal) que presenta oferta. | `[1]` |
| **Proponente plural** | Consorcio, unión temporal o promesa de sociedad futura. | `[1]` `[15]` |
| **Proyecto de pliego** | Versión preliminar del pliego, publicada para observaciones (10 o 5 días hábiles). | `[3]` |
| **Régimen especial** | Entidades exceptuadas del estatuto general que contratan por manual propio, con publicación en SECOP II. | Ley 2195, art. 53 `[7]` |
| **Requisitos habilitantes (CLAUDE.md)** | Condiciones mínimas que el proponente debe cumplir para que su oferta sea evaluada: jurídicos, financieros (liquidez, endeudamiento, cobertura de intereses), organizacionales (rentabilidad del patrimonio y del activo), técnicos y de experiencia. No otorgan puntaje: habilitan o no. | `[2]` `[3]` |
| **RUB** | Registro Único de Beneficiarios Finales (DIAN). | `[7]` |
| **RUES** | Registro Único Empresarial y Social, que integra los registros de las Cámaras de Comercio, incluido el RUP (**⚠ por verificar** la consulta pública del RUP vía RUES). | — |
| **RUP (CLAUDE.md)** | Registro Único de Proponentes, llevado por las Cámaras de Comercio. Certifica experiencia, capacidad financiera y organizacional, y clasificación UNSPSC. *Precisión:* también certifica la capacidad jurídica, y es plena prueba de lo verificado. | Ley 1150, art. 6 `[2]` |
| **SECOP I / SECOP II** | Sistema Electrónico de Contratación Pública. SECOP I es solo de publicidad (heredado). **SECOP II (CLAUDE.md)** es el sistema de Colombia Compra Eficiente donde se publican **y gestionan** los procesos en línea. | `[17]` |
| **Selección abreviada** | Modalidad simplificada para causales específicas (menor cuantía, bienes uniformes, etc.). | Ley 1150, art. 2 num. 2 `[2]` |
| **Selección objetiva** | Principio que obliga a escoger la oferta más favorable sin motivaciones subjetivas. | Ley 1150, art. 5 `[2]` |
| **SMMLV (CLAUDE.md)** | Salario mínimo mensual legal vigente. Es la unidad usada para cuantías y experiencia. | — |
| **Subasta inversa** | Selección abreviada por pujas de precio descendente para bienes uniformes. | `[3]` |
| **Subsanabilidad** | Posibilidad de aportar requisitos no comparativos hasta el traslado del informe de evaluación. | Ley 1150, art. 5 par. 1 `[2]` |
| **Traslado del informe** | Plazo en que los proponentes conocen y observan el informe de evaluación. | Ley 80, art. 30 num. 8 `[1]` |
| **TVEC** | Tienda Virtual del Estado Colombiano, donde se ejecutan los AMP. | `[17]` |
| **Unión temporal** | Proponente plural con responsabilidad solidaria, pero con sanciones según la participación de cada integrante. | Ley 80, art. 7 `[1]` |
| **UNSPSC (CLAUDE.md)** | Clasificador de bienes y servicios de Naciones Unidas (segmento, familia, clase, producto) usado para clasificar procesos y experiencia. | `[19]` `[20]` |
| **Urgencia manifiesta** | Causal de contratación directa por situaciones excepcionales. | Ley 1150, art. 2 num. 4 `[2]` |

---

## 8. Implicaciones para Licita

### 8.1 Extracción con IA (pliegos y adendas)

1. **El pliego no es un solo PDF.** Los habilitantes y factores se reparten entre el pliego, los **estudios previos**, el **anexo técnico**, los **formatos** (a menudo en Word o Excel) y los cuestionarios estructurados de SECOP II. La extracción debe procesar el **conjunto de documentos del proceso** y registrar de dónde sale cada dato (cita con documento, versión y página).
2. **Versionado obligatorio.** El orden es proyecto de pliego → pliego definitivo → adendas 1..n. La extracción debe:
   - distinguir el **proyecto** del **definitivo**, porque los requisitos pueden cambiar tras las observaciones;
   - aplicar las adendas **en orden**, con el efecto de crear, modificar o eliminar requisitos, factores e hitos;
   - **invalidar y recalcular** el score cuando aparece una adenda (encaja con F4-T06, detección de adendas).
3. **Reglas cuantitativas estructuradas.** Los indicadores deben extraerse como `{indicador, comparador, umbral}`, porque el endeudamiento es «≤» y los demás son «≥». También hay que extraer la **regla para el denominador cero** en la cobertura de intereses `[12]` y el **año fiscal** exigido `[13]`.
4. **Experiencia.** Hay que extraer:
   - los **códigos UNSPSC exigidos** y el nivel en que se expresan (el pliego puede listar productos de 8 dígitos o clases);
   - la regla de cobertura («en al menos N de los códigos» frente a «en todos»);
   - el **número máximo de contratos**;
   - el **valor mínimo** en SMMLV o como % del presupuesto oficial;
   - las reglas para **proponentes plurales**;
   - si existen **experiencia específica** adicional a la del RUP y condiciones de **antigüedad** de los contratos.
5. **Modalidad y documento.** En mínima cuantía se analiza la **invitación**, no un pliego. En concurso de méritos **no** se extrae el factor precio. En subasta inversa el único factor es el precio. La modalidad condiciona el esquema de extracción.
6. **Factores con reglas legales conocidas.** La industria nacional (10-20 %), los puntajes adicionales para mujeres y mipymes (0,25 % cada uno), el de discapacidad (hasta 2 %) y la reducción del 2 % por multas tienen topes legales `[6]` `[7]` `[8]` `[9]`. Sirven como **validaciones de coherencia** de la extracción: si el modelo extrae un 5 % para mipymes, es una alerta.
7. **Documentos tipo.** Si el proceso usa un documento tipo, la estructura es predecible y se pueden aplicar plantillas de extracción. En el sector piloto probablemente no existan (**⚠ por verificar**), por lo que habrá pliegos heterogéneos y el conjunto dorado (F5-T01) debe cubrir esa variedad.
8. **Seguridad.** Los PDF son entrada no confiable porque pueden contener texto que intente instruir al modelo (*prompt injection*). Esto se trata en `docs/seguridad/owasp-llm-top10.md`.

### 8.2 Cálculo del score de compatibilidad

1. **Habilitantes primero y como compuerta.** Si un habilitante sustancial no se cumple, la empresa no puede competir por puntaje. El score debe separar «¿estoy habilitado?» de «¿qué puntaje podría obtener?» (Ley 1150, art. 5) `[2]`.
2. **Comparación de experiencia por clase UNSPSC.** Hay que truncar los códigos del proceso o del requisito a 6 dígitos (clase) y compararlos con las clases de cada contrato del RUP `[3]` `[14]`. Luego se aplican las reglas de número de contratos y valor en SMMLV, ponderado por el porcentaje de participación si el contrato fue en consorcio.
3. **Conversión COP ↔ SMMLV.** Se necesita una **tabla histórica del SMMLV** por año. El presupuesto oficial se convierte con el SMMLV del año del proceso. La experiencia del RUP ya viene en SMMLV (**⚠ por verificar** con qué año la convierte la Cámara).
4. **Indicadores del último año fiscal.** Se usan los del RUP vigente: el «mejor año» ya no aplica `[13]`. Si la empresa renueva en abril, los indicadores cambian y el score debe recalcularse.
5. **Vigencia y firmeza del RUP.** Hay que advertir si el RUP no estará **en firme** a la fecha de cierre, por ejemplo cuando se renovó hace menos de 10 días hábiles `[2]`.
6. **Diferenciales mipyme y discapacidad.** Si la empresa es mipyme y el pliego trae umbrales diferenciales, el score debe usarlos `[6]` `[9]`.
7. **Subsanable frente a sustancial.** Un documento faltante (por ejemplo, un formato) no equivale a «no cumple». El veredicto «requiere documento» es distinto de «no cumple» `[2]`.
8. **Convocatorias limitadas a mipymes.** Para una pyme son una ventaja competitiva directa y una señal valiosa para las alertas `[6]`.
9. **Reducción por multas.** Si el RUP de la empresa registra multas o cláusulas penales del último año, el puntaje estimado se reduce un 2 % `[7]`.
10. **Requisitos no automatizables.** Inhabilidades, antecedentes y certificaciones técnicas específicas a veces no pueden verificarse con el perfil. Su veredicto debe ser «no determinable» con explicación, nunca un «cumple» supuesto.
11. **Explicabilidad.** Cada veredicto requiere cita al pliego (CLAUDE.md §5) y referencia al dato del perfil usado (p. ej. «contrato #3 del RUP, clase 811115, 450 SMMLV»).

### 8.3 Búsqueda y alertas

- **Filtros naturales:** modalidad, cuantía (en COP y SMMLV), UNSPSC (con jerarquía), entidad, ubicación, estado y fechas de cierre. Los umbrales dependen de cada entidad, así que conviene filtrar por **valor** y no inferir la modalidad del valor.
- **Fuentes de oportunidad temprana:** el **PAA** (planeación) y el **proyecto de pliego** permiten alertar antes de la apertura.
- **Régimen especial:** sus procesos aparecen en SECOP II con reglas propias, y las modalidades y plazos de §2 pueden no aplicar.

### 8.4 Datos personales (referencia)

El perfil de la empresa incluye datos de personas naturales: representante legal, personal propuesto y, si el proponente es persona natural, el propio proponente. Su tratamiento se rige por la Ley 1581 de 2012 `[21]` y se documenta en `docs/legal/tratamiento-datos.md`.

---

## 9. Fuentes

> Fecha de consulta: 2026-12-14. Los portales oficiales de la Secretaría del Senado y de Función Pública **no respondieron o fallaron el certificado TLS** durante la consulta. Por eso los textos normativos se verificaron en compilaciones oficiales de otras entidades públicas (Régimen Legal de Bogotá, Normograma de la Cancillería) y en la Relatoría de CCE. Se incluyen los enlaces del Senado y de Función Pública como referencia oficial, pero **deben revalidarse** (**⚠ por verificar**).

1. Ley 80 de 1993. Régimen Legal de Bogotá: https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=304 · Secretaría del Senado (oficial, no accesible en la consulta): http://www.secretariasenado.gov.co/senado/basedoc/ley_0080_1993.html
2. Ley 1150 de 2007 (texto con modificaciones). Régimen Legal de Bogotá: https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=25678 · Secretaría del Senado: http://www.secretariasenado.gov.co/senado/basedoc/ley_1150_2007.html
3. Decreto 1082 de 2015 (Libro 2, Parte 2, Título 1). Normograma de la Cancillería: https://cancilleria.gov.co/sites/default/files/Normograma/docs/decreto_1082_2015_pr001.htm · https://cancilleria.gov.co/sites/default/files/Normograma/docs/decreto_1082_2015_pr002.htm · https://cancilleria.gov.co/sites/default/files/Normograma/docs/decreto_1082_2015_pr003.htm
4. Ley 1882 de 2018. Normograma de la Cancillería: https://cancilleria.gov.co/sites/default/files/Normograma/docs/ley_1882_2018.htm · Función Pública: https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=84899 · CCE: https://colombiacompra.gov.co/wp-content/uploads/2024/08/ley_1882_de_2018.pdf
5. Ley 2069 de 2020. Secretaría del Senado: http://www.secretariasenado.gov.co/senado/basedoc/ley_2069_2020.html (**⚠** no consultada directamente; sus artículos se verificaron a través del Decreto 1860 de 2021 y de la Ley 1150 compilada) · CCE, preguntas frecuentes de la ley de emprendimiento: https://www.colombiacompra.gov.co/wp-content/uploads/2024/10/preguntas_frecuentes_-_ley_de_emprendimiento.pdf
6. Decreto 1860 de 2021. Normograma de la Cancillería: https://cancilleria.gov.co/sites/default/files/Normograma/docs/decreto_1860_2021.htm · Función Pública: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=175187
7. Ley 2195 de 2022. Normograma de la Cancillería: https://cancilleria.gov.co/sites/default/files/Normograma/docs/ley_2195_2022.htm
8. Ley 816 de 2003. Función Pública: https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=8788 · CCE: https://relatoria.colombiacompra.gov.co/normativa/ley-816-de-2003/
9. Decreto 287 de 2026 (personas con discapacidad). Normograma de la Cancillería: https://cancilleria.gov.co/normograma/compilacion/docs/decreto_0287_2026.htm · CCE, Circular Externa 003 de 2026: https://www.colombiacompra.gov.co/wp-content/uploads/2026/05/CIRCULAR-EXTERNA-003-DE-2026-DISCAPACIDAD.pdf · CCE, ABC del Decreto 287 de 2026: https://www.colombiacompra.gov.co/wp-content/uploads/2026/03/ABC_Decreto_0287_2026_Accesibilidad.pdf
10. Ley 1474 de 2011 (verificada por sus notas de modificación en las fuentes 1 y 2). Secretaría del Senado: http://www.secretariasenado.gov.co/senado/basedoc/ley_1474_2011.html (**⚠** no consultada directamente)
11. Ley 2022 de 2020 (documentos tipo). Secretaría del Senado: http://www.secretariasenado.gov.co/senado/basedoc/ley_2022_2020.html (**⚠** no consultada directamente; su efecto se verificó por notas de modificación en la fuente 4)
12. CCE, Relatoría, Concepto C-1058 de 2026 (indicadores financieros y organizacionales): https://relatoria.colombiacompra.gov.co/conceptos/c-1058-de-2026/
13. CCE, Relatoría, Concepto C-751 de 2026 (fin del «mejor año fiscal»): https://relatoria.colombiacompra.gov.co/conceptos/c-751-de-2026/
14. CCE, Relatoría, Concepto C-728 de 2026 (niveles del Clasificador de Bienes y Servicios): https://relatoria.colombiacompra.gov.co/conceptos/c-728-de-2026/
15. CCE, Manual para determinar y verificar los requisitos habilitantes (CCE-EICP-MA-04, v3, 29-09-2023): https://colombiacompra.gov.co/wp-content/uploads/2024/08/cce-eicp-ma-04._manual_requisitos_habilitantes_v3_29-09-2023.pdf
16. CCE, Documentos tipo: https://www.colombiacompra.gov.co/normativa-y-relatoria/documentos-tipo/conoce-mas-de-documentos-tipo · Documentos tipo de infraestructura social v2: https://www.colombiacompra.gov.co/?p=29540 · Infraestructura de transporte: https://www.colombiacompra.gov.co/?p=29383
17. CCE, Estándar OCDS y datos abiertos: https://operaciones.colombiacompra.gov.co/transparencia/estandar-ocds · Manual de datos abiertos: https://preproduccion.colombiacompra.gov.co/sites/cce_public/files/cce_documentos/cce_manual_datos_abiertos.pdf
18. Open Contracting Partnership, Guía OCDS (español): https://standard.open-contracting.org/latest/es/primer/how/
19. CCE, Guía de codificación de bienes y servicios UNSPSC V3 2026: https://www.colombiacompra.gov.co/wp-content/uploads/2025/05/Guia-de-Codificacion-ByS-V3-2026-Final.pdf (**⚠** el PDF no pudo leerse en texto durante la consulta)
20. O*NET, UNSPSC Reference (códigos y nombres en inglés): https://www.onetcenter.org/dictionary/30.0/text/unspsc_reference.html
21. Ley 1581 de 2012. Secretaría del Senado: http://www.secretariasenado.gov.co/senado/basedoc/ley_1581_2012.html (referencia, no consultada en esta tarea)
22. Decreto 579 de 2021 (régimen transitorio del RUP). CCE, Relatoría: https://relatoria.colombiacompra.gov.co/normativa/decreto-579-de-2021/

---

## 10. Observaciones sobre CLAUDE.md

Ninguna contradice CLAUDE.md. Son precisiones que Santiago puede decidir incorporar al glosario de CLAUDE.md. Este documento **no** lo edita.

1. **Pliego de condiciones:** en **mínima cuantía** no hay pliego, sino **invitación pública**, y en contratación directa no hay pliego. Sugerencia: «Pliego de condiciones (o invitación, en mínima cuantía)».
2. **Adenda:** «modifica el pliego después de publicado» puede leerse como si también modificara el *proyecto* de pliego. Técnicamente, la adenda modifica el **pliego definitivo**; los cambios al proyecto se recogen en el definitivo (Decreto 1082, art. 2.2.1.1.2.2.1) `[3]`.
3. **Experiencia acreditada:** conviene precisar que se clasifica en el **tercer nivel UNSPSC (clase)** `[3]`. Es la regla clave para el score.
4. **RUP:** según la Ley 1150, art. 6, también certifica la **capacidad jurídica** `[2]`. Además, **no se exige** en mínima cuantía ni en contratación directa, lo que afecta el modelo de perfil.
5. **Requisitos habilitantes:** la ley enumera capacidad jurídica, experiencia, capacidad financiera y capacidad de organización (Ley 1150, art. 5 num. 1). Los **técnicos** los añade el pliego según el objeto. No es un error, pero conviene saber que no tienen fórmula legal ni vienen del RUP.
6. **Proceso de contratación:** la lista de modalidades omite que las entidades de **régimen especial** contratan con manuales propios, aunque publiquen en SECOP II (Ley 2195, art. 53) `[7]`.
7. **SECOP II:** convive con **SECOP I** (publicidad heredada) y la **TVEC**. Los datos abiertos de CCE publican los tres registros `[17]`.

---

## 11. Decisiones detectadas

Estas decisiones aparecieron durante el análisis. **No se resuelven ni se registran aquí.** Se listan para que el orquestador las registre con `/registrar-decision` si corresponde. Ninguna figura hoy en `docs/decisiones/PENDIENTES.md` (todas las D-001 a D-010 están resueltas).

| ID provisional | Nivel | Decisión | Opciones (resumen) | Qué afecta |
|---|---|---|---|---|
| **DD-1** | 🔴 (alcance del MVP) | **Qué modalidades cubre el análisis de pliego y el score en el MVP.** | A) Solo licitación pública y selección abreviada de menor cuantía: pliegos completos y conjunto dorado más homogéneo. B) A + concurso de méritos + mínima cuantía: más volumen y más variedad de documentos. C) Todas las competitivas, con subasta inversa solo para habilitantes. La propuesta del analista en §2.3 es solo un insumo. | F1-T09 (MoSCoW), F5-T01 (conjunto dorado), F4-T07 (filtros) |
| **DD-2** | 🔴 (alcance del MVP) | **¿El score del MVP estima también el puntaje (factores) o solo la habilitación?** | A) Solo habilitantes: más simple y verificable. B) Habilitantes + factores con reglas legales (industria nacional, mujeres, mipyme, discapacidad). C) B + estimación de calidad y precio. | F1-T08/T09, F5 (diseño del score y evals) |
| **DD-3** | 🔴 (alcance del MVP) | **Soporte de proponentes plurales (consorcio o unión temporal) en el perfil y el score.** | A) Fuera del MVP, solo proponente individual. B) Simulación básica con integrantes y porcentajes usando la metodología del pliego. C) Completo, con reglas de experiencia por pliego. | Modelo de datos (F2-T03), score |
| **DD-4** | 🔴 (datos personales y posible costo) | **Cómo se obtiene el perfil RUP de la empresa.** | A) Captura manual por el usuario. B) Carga del certificado RUP en PDF con extracción por IA (trata datos personales de representantes y requiere aviso y autorización según la Ley 1581). C) Integración con RUES o un proveedor de datos, posiblemente con costo y condiciones de uso. | Tratamiento de datos (`docs/legal/`), F5, costo |
| **DD-5** | 🔴 (alcance del MVP) | **Cobertura de entidades de régimen especial y de SECOP I en la ingesta.** | A) Solo SECOP II y régimen general. B) SECOP II completo, incluido el régimen especial, marcado como tal. C) B + SECOP I. | F4-T01 a F4-T07 |
| — | (ya asignada) | Filtro UNSPSC del sector piloto. | El ADR-0006 la asigna a F4-T01 y F4-T02. La tabla de §5.2 sirve de insumo. No requiere una nueva decisión. | F4-T01/T02 |
