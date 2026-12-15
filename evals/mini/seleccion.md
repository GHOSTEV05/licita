# Mini conjunto dorado: selección de procesos (F5-T01)

Cinco procesos reales de TI publicados en SECOP II entre agosto y diciembre de 2026. Se eligieron el 15 de diciembre de 2026 con la API de datos abiertos (conjuntos `p6dx-8zbt` y `dmgg-8hin`), con estos criterios:

- **Estratificados por modalidad** ([ADR-0012](../../docs/decisiones/adr/0012-modalidades-mvp.md)): 1 licitación pública, 2 de selección abreviada de menor cuantía, 1 concurso de méritos y 1 de mínima cuantía. Se repite menor cuantía porque es la modalidad más frecuente para una pyme de TI fuera de la mínima cuantía.
- **TI de verdad.** El código UNSPSC principal está en las familias 4321, 4322 o 4323 (equipos, redes y software) o en las 8111 y 8116 (servicios informáticos y entrega de servicios de TI), y el objeto se revisó a mano. El segmento 81 completo trae ingeniería civil, interventoría y ambiental, y algunos códigos de TI se usan para procesos que no lo son. Ver «Hallazgo para la ingesta» al final.
- **Pliego definitivo publicado**, en estado de evaluación, selección o adjudicación. Así el documento ya no cambia y las adendas están cargadas.
- **Cuantías al alcance de una pyme**, salvo la licitación principal, que se conserva porque su pliego ya se revisó en F4-T01.

Cada proceso tiene un respaldo de la misma modalidad por si el PDF principal no se puede descargar o resulta escaneado (el MVP no tiene OCR; F5-T13).

## Selección

| # | Modalidad | Proceso (portafolio) | Entidad | Objeto (resumen) | Presupuesto (COP) | UNSPSC principal |
|---|---|---|---|---|---|---|
| 1 | Licitación pública | [CO1.BDOS.11136224](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11201179) | Departamento de Santander | Servicio de gestión de seguridad de la información (SOC) | 6.867.359.166 | 81111800 |
| 2 | Menor cuantía | [CO1.BDOS.11203196](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11251959) | CENAC Aviación | Conexión a internet satelital | 305.348.148 | 81112100 |
| 3 | Menor cuantía | [CO1.BDOS.11199051](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11319509) | Central Administrativa y Contable Especializada Inteligencia | Mantenimiento y soporte de infraestructura tecnológica, por lotes | 577.130.200 | 81112220 |
| 4 | Concurso de méritos | [CO1.BDOS.10633128](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.10670834) | Corpocesar | Diseño, construcción y puesta en producción de software | 420.000.000 | 81111507 |
| 5 | Mínima cuantía | [CO1.BDOS.11238196](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11288303) | Municipio de Pereira | Plataforma tecnológica para la gestión de servicios | 54.256.395 | 43231500 |

### Documentos que se descargan

Hay que descargarlos **desde el navegador**: SECOP responde 403 a los programas (firewall con desafío JavaScript; [fuentes-secop.md §5](../../docs/datos/fuentes-secop.md)). El enlace de cada documento es `https://community.secop.gov.co/Public/Archive/RetrieveFile/Index?DocumentId=<id>&InCommunity=False&InPaymentGateway=False&DocUniqueIdentifier=`. Si no descarga, se abre la página del proceso y se busca el archivo por nombre en la sección de documentos.

| # | Documento | Id del documento | Archivo |
|---|---|---|---|
| 1 | Pliego definitivo | 902852898 | PLIEGOS DEFINITIVOS SOC 2026 GOB DE SANTANDER.pdf |
| 2 | Pliego definitivo | 900699380 | PLIEGO DE CONDICIONES DEFINITIVO PROC 242-2026.pdf |
| 2 | Adenda | 905803589 | Adenda_SAMC-242_proyecto.pdf |
| 3 | Pliego definitivo | 899289049 | 1. PLIEGO CONDICIONES DEFINITIVO - MTTO Y SOPORTE INFRAESTRUCTURA.pdf |
| 4 | Pliego definitivo | 855843569 | 6-Pliego de Condiciones Definitivos.pdf |
| 4 | Adenda | 858069803 | 8-Adenda No. 001.pdf |
| 5 | Invitación pública | 898381587 | 03_Invitacion_Publica_final.pdf |
| 5 | Adenda | 899836979 | ADENDA_1_SMTIC-MC-263-2026.pdf |

Antes de anotar hay que revisar en la página del proceso si hay **más adendas** que las de esta tabla. La lista sale de los datos abiertos, que llegan con unos 5 días de retraso.

## Respaldos

| Para | Proceso | Entidad | Objeto (resumen) | Documento principal (id) |
|---|---|---|---|---|
| 1 | [CO1.BDOS.10810248](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.10979829) | Fondo Rotatorio de la Registraduría | Mantenimiento de equipos tecnológicos (904 M) | Condiciones adicionales al pliego (865267812); es probable que el pliego esté en el formulario electrónico de SECOP y no en PDF |
| 2 y 3 | [CO1.BDOS.11200134](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11324405) | Fuerza Aeroespacial Colombiana | Plataforma de gestión de parches y vulnerabilidades | Anexo al pliego de condiciones (903594690) |
| 4 | [CO1.BDOS.10687673](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.10923117) | Dirección General Marítima | Consultoría de mantenimiento de SAP | Pliego definitivo (859747519) |
| 5 | [CO1.BDOS.11266637](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11311745) | Contraloría Departamental de Casanare | Licenciamiento de antivirus | Invitación pública (901824689) |

## Hallazgo para la ingesta

Filtrar por los segmentos 43 y 81 completos ([ADR-0006](../../docs/decisiones/adr/0006-alcance-mvp-sector-tecnologia.md), `IT_SEGMENTS` en `packages/domain/src/unspsc.ts`) trae muchos procesos que no son de TI. Entre las mínimas cuantías más grandes de agosto a noviembre de 2026 con segmento 81 aparecieron aprovechamiento de residuos, operación logística, mantenimiento de neveras e interventoría de alcantarillado: familias 8110 (ingeniería civil), 8114 y 8115. Hay que afinar el filtro: el segmento 43 completo, que es todo TIC, y del segmento 81 **solo las familias** 8111 (servicios informáticos: software, soporte, internet) y 8116 (entrega de servicios de TI y telecomunicaciones). El resto del 81 es ingeniería (8110), economía (8112), estadística (8113), manufactura (8114) y ciencias de la tierra (8115). Además, conviene sumar una revisión del objeto por palabras clave, porque incluso en esas familias aparecen procesos de formación o de mobiliario. Se anotó en F4-T02, que define el filtro del sector.
