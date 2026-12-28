# Lean Canvas

> **Tarea:** F1-T03 · **Estado:** borrador v1 (2026-12-28) · **Autor:** analista de negocio (Claude) · **Revisión:** pendiente de Santiago
>
> Modelo de negocio en una página, desde el problema. Versión con socios, actividades y recursos: [business-model-canvas.md](business-model-canvas.md) (F1-T04), que usa los mismos supuestos. **Todo lo marcado `S-N-xx` es un supuesto por validar** (tabla en §3). Los precios son **opciones**, no una propuesta: el modelo está fijado por [ADR-0007](../decisiones/adr/0007-precios-freemium-cop.md) ([D-006](../decisiones/PENDIENTES.md#d-006--modelo-de-precios)) y las cifras se deciden en F7-T01 (🔴).

## 1. Canvas

| Bloque | Contenido |
|---|---|
| **1. Problema** | 1) Leer un pliego de TI con anexos y adendas toma horas (S-N-01). 2) La pyme descubre tarde que no cumple un habilitante y pierde la oferta o el trabajo invertido (S-N-02). 3) Las herramientas con IA del mercado no muestran qué tan exactas son, y un «cumple» sin respaldo no genera confianza (S-N-03, S-N-04).<br>**Alternativas actuales:** búsqueda manual en SECOP II, asesor de licitaciones, alertas (Leadcitaciones), analizadores con IA (Licitta, Licitarus, iaLicitaciones) y asistentes genéricos ([competencia.md](competencia.md)). |
| **2. Segmentos** | **Pymes de TI** (UNSPSC 43 y 81) que licitan en SECOP II en las modalidades del MVP: licitación pública, menor cuantía, concurso de méritos y mínima cuantía ([ADR-0006](../decisiones/adr/0006-alcance-mvp-sector-tecnologia.md), [ADR-0012](../decisiones/adr/0012-modalidades-mvp.md)). Usuarios: gerente (decide) y analista de licitaciones (opera) ([personas.md](../requisitos/personas.md)). Segmento secundario: **consultoras** que atienden a varias pymes (S-N-06; [ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md)).<br>**Primeros adoptantes:** pymes de TI de 15 a 40 personas con una o dos personas dedicadas a licitaciones (S-N-05). |
| **3. Propuesta de valor única** | **«Sabe en minutos si su empresa queda habilitada y cuántos puntos legales suma, con cita al pliego y a la norma, y con la exactitud del análisis medida y publicada.»** Posicionamiento por calidad verificable ([ADR-0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md)): exactitud publicada, puntaje legal separado de la habilitación ([ADR-0013](../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md)), «no determinable» en vez de adivinar y nicho TI.<br>**Concepto de alto nivel:** «un analista de licitaciones de TI que muestra sus fuentes y su tasa de aciertos». |
| **4. Solución** | 1) Búsqueda de procesos de SECOP II filtrada al sector TI (CU-01, CU-02). 2) Análisis del pliego con IA: habilitantes, experiencia y factores, cada uno con cita verificada (CU-04, CU-05; HU-036). 3) Compatibilidad con el perfil RUP: habilitación, puntaje legal parcial con la norma y lista ordenada de «qué te falta» (CU-07; HU-044, HU-047 a HU-049). 4) Exactitud medida visible (HU-043). 5) Alertas por correo (HU-020). Fuentes: [SRS.md](../requisitos/SRS.md), [historias.md](../requisitos/historias.md). |
| **5. Canales** | Freemium como canal de entrada (S-N-09). Contenido técnico y portafolio: repositorio público, caso de estudio y artículo (F9-T01, F9-T04; [ADR-0021](../decisiones/adr/0021-repo-publico-evals-privadas.md)) (S-N-07). Consultoras que recomiendan la herramienta a sus clientes (S-N-06). Posibles alianzas con gremios de TI (CCIT, Fedesoft) o cámaras de comercio, como el modelo de El País con la CCC ([anexo §4.5](anexos/competencia-detallada.md#45-frente-a-gremios-y-cámaras-f)); cualquier alianza es una decisión comercial pendiente (S-N-07). |
| **6. Flujo de ingresos** | Suscripción mensual en COP con plan gratuito y **cupo de análisis por plan** ([ADR-0007](../decisiones/adr/0007-precios-freemium-cop.md)); puede evolucionar a suscripción + créditos. Plan para consultoras con varias empresas en F7-T01 ([ADR-0027](../decisiones/adr/0027-modelo-multiempresa-interfaz-de-una.md)). **Cifras: opciones en §2, sin decidir.** Conversión de gratis a pago: sin datos (S-N-10). Cobro con Wompi ([ADR-0008](../decisiones/adr/0008-pasarela-pagos-wompi.md)), solo después de constituir la SAS ([ADR-0024](../decisiones/adr/0024-persona-natural-en-beta-sas-antes-de-cobrar.md)). |
| **7. Estructura de costos** | **Variable:** tokens del LLM por análisis, estimados entre ≈ USD 0,01 (Haiku) y ≈ USD 0,23 (Sonnet) por pliego, con tope de ≈ USD 30/mes en el MVP ([ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md)); el costo real se mide en F5-T09 (S-N-08). Comisión de la pasarela por cobro. **Fijo:** hosting PaaS y Postgres ([ADR-0009](../decisiones/adr/0009-hosting-paas.md)), observabilidad ([ADR-0018](../decisiones/adr/0018-langfuse-nube-redaccion-estricta.md)), correo ([ADR-0022](../decisiones/adr/0022-correo-transaccional-resend.md)), almacenamiento de PDF ([D-035](../decisiones/PENDIENTES.md#d-035--proveedor-del-almacenamiento-s3-compatible-de-los-pdf)), facturación DIAN ([ADR-0011](../decisiones/adr/0011-facturacion-electronica-dian.md)). **Puntuales:** SAS y contador, revisión legal ([ADR-0023](../decisiones/adr/0023-revision-legal-con-conocidos.md)), marca y dominio ([ADR-0026](../decisiones/adr/0026-licita-nombre-interno-marca-antes-del-lanzamiento.md)). Mayor costo hoy: el tiempo de Santiago. |
| **8. Métricas clave** | **Calidad:** exactitud de campos y de citas en el conjunto dorado (F5-T08, F5-T12), publicada con fecha. **Activación:** empresas con perfil completo y primer análisis. **Uso:** análisis por empresa activa al mes. **Negocio:** conversión de gratis a pago, retención mensual, costo por análisis frente a ingreso por análisis. Metas: sin definir hasta tener línea base (piloto y F5-T09). |
| **9. Ventaja injusta** | **Débil, y se dice así** ([anexo §6, R9](anexos/competencia-detallada.md#6-riesgos-competitivos-y-barreras-de-entrada)): conjunto dorado privado de pliegos de TI anotados y evals reproducibles ([ADR-0021](../decisiones/adr/0021-repo-publico-evals-privadas.md)); credibilidad técnica pública del autor (portafolio); conocimiento del dominio documentado ([dominio.md](dominio.md)). Las funciones se copian fácil (R3); la defensa está en sostener y publicar la calidad. |

## 2. Opciones de precio (referencia para F7-T01)

> **No es una decisión.** El modelo ya está decidido ([ADR-0007](../decisiones/adr/0007-precios-freemium-cop.md), [D-006](../decisiones/PENDIENTES.md#d-006--modelo-de-precios)). Las cifras son 🔴 y las decide Santiago en F7-T01, con el costo medido en F5-T09. Las referencias de mercado salen del [anexo §5](anexos/competencia-detallada.md#5-referencias-de-precio-para-d-006--adr-0007) (consultado el 2026-12-14).

| Opción | Plan pago de entrada (mensual) | Referencia de mercado | A favor | En contra |
|---|---|---|---|---|
| **P1 — Por debajo del líder de entrada** | Menos de COP 99.000 | Licitta Empresa: COP 99.000 + IVA por 20 análisis; Leadcitaciones PRO: COP 25.000 (solo alertas) | Baja fricción para la pyme que no conoce la marca | Entra en la guerra de precios (R2); margen estrecho si el costo por pliego sube; no comunica «calidad» |
| **P2 — A la par del nivel de entrada** | COP 99.000 a 160.000, con cupo comparable (≈ 20 análisis) | Licitta Empresa; El País Licita Pro (COP 160.000 antes de IVA) | Precio conocido por el comprador; compite por calidad y no por precio | Hay que demostrar la diferencia (F1-T11) para que el cliente cambie |
| **P3 — Prima por calidad verificable** | Entre COP 160.000 y 750.000 | Por debajo de Licitarus Esencial (COP 750.000 con IVA) | Coherente con ADR-0025; mejor margen | La disposición a pagar por exactitud no está probada (S-N-03); mercado más pequeño |

Para cualquier opción: el plan gratuito necesita un cupo sostenible (ADR-0007) y el plan para consultoras tiene como referencia COP 490.000 + IVA por 5 empresas (Licitta). El IVA se presenta de formas distintas en el mercado ([anexo §5.2](anexos/competencia-detallada.md#52-patrones-observados-útiles-para-el-diseño-de-planes-en-f7-t01)).

## 3. Supuestos

Todos son **supuestos por validar**. Los IDs `S-N-xx` son de negocio y se comparten con el [Business Model Canvas](business-model-canvas.md); se relacionan con los de personas (`S-P-xx`), competencia (`S-C1` a `S-C7`) y el SRS (`S-01` a `S-08`).

| ID | Supuesto | Relacionado con | Cómo se valida |
|---|---|---|---|
| S-N-01 | Revisar a mano un pliego de TI con anexos toma horas. | S-P-02, S-C1 | Entrevistas ([D-032](../decisiones/PENDIENTES.md#d-032--cómo-se-hacen-las-entrevistas-de-validación-de-las-personas)) |
| S-N-02 | Descubrir tarde un habilitante no cumplido es frecuente y costoso. | S-P-07 | Entrevistas (D-032) |
| S-N-03 | Las pymes pagan por exactitud medida y publicada más que por un analizador sin métricas. | ADR-0025, S-P-08 | Entrevistas (D-032) y prueba comparativa F1-T11 |
| S-N-04 | Ningún competidor publica métricas de exactitud de su extracción. | S-C3 | F1-T11 y revisión periódica de la competencia |
| S-N-05 | El primer adoptante es una pyme de TI de 15 a 40 personas con una o dos personas en licitaciones. | S-P-04, S-P-10 | Entrevistas (D-032); datos de proveedores de SECOP II (F4) |
| S-N-06 | Las consultoras pagan más y traen varias pymes cada una (3 a 10). | S-P-03, ADR-0025 (opción C), ADR-0027 | Entrevistas (D-032) |
| S-N-07 | El contenido técnico, el repositorio público y los gremios de TI atraen usuarios a bajo costo. | ADR-0021, anexo R7 | Visitas y registros tras publicar F9-T01 y F9-T04 |
| S-N-08 | El costo variable por análisis es una fracción pequeña del ingreso por análisis. | ADR-0028 | Medición en F5-T09 |
| S-N-09 | El freemium en COP reduce la fricción de adopción. | ADR-0007, anexo §5.2 | Registros y conversión tras el lanzamiento |
| S-N-10 | Una parte suficiente de usuarios gratuitos pasa a pago para cubrir los costos fijos. | — | Sin datos hasta cobrar; se mide en F7-T04 |
| S-N-11 | El segmento es lo bastante grande: el volumen es de ≈ 6.400 procesos de TI abiertos en 6 semanas, ≈ 330 en las modalidades del MVP. El número de pymes de TI que licitan está por medir. | [SRS S-07](../requisitos/SRS.md#25-supuestos-y-dependencias) | Contar proveedores adjudicados en UNSPSC 43/81 con datos de SECOP II (F4) |
| S-N-12 | Los usuarios aceptan «no determinable» y el aviso de que Licita no es asesoría jurídica como respuesta honesta. | S-P-08, anexo R10 | Entrevistas (D-032) y piloto |

## 4. Notas

- La marca comercial no es «Licita» ([ADR-0026](../decisiones/adr/0026-licita-nombre-interno-marca-antes-del-lanzamiento.md)); la propuesta de valor no depende del nombre.
- Si F1-T11 muestra que los competidores ya son muy precisos, se reconsidera el posicionamiento (opciones C o D de ADR-0025) y este canvas cambia de segmento o de propuesta.
- Fuera del canvas por ahora: WhatsApp, consorcios ([ADR-0014](../decisiones/adr/0014-proponentes-plurales-fuera-del-mvp.md)) y preparación de ofertas.

## 5. Fuentes internas

[competencia.md](competencia.md) · [anexos/competencia-detallada.md](anexos/competencia-detallada.md) · [dominio.md](dominio.md) · [SRS.md](../requisitos/SRS.md) · [historias.md](../requisitos/historias.md) · [personas.md](../requisitos/personas.md) · [PENDIENTES.md](../decisiones/PENDIENTES.md)
