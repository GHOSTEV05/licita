---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-028
---

# Los PDF de los pliegos se obtienen por carga manual asistida

## Contexto y planteamiento del problema

El conjunto de datos abiertos «SECOP II - Archivos Descarga» lista los documentos de cada proceso, con una URL de descarga en `community.secop.gov.co`. Pero esa URL responde **403** a un cliente automático, porque la protege un firewall con un desafío JavaScript antibots ([fuentes-secop.md §5](../../datos/fuentes-secop.md#5-documentos-y-pdf-del-pliego)). Evadir ese control está descartado por riesgo legal y reputacional. ¿Cómo llegan los PDF a Licita después del MVP?

## Factores de decisión

* Legalidad sin dudas.
* Fricción para el usuario.
* Costo de desarrollo.

## Opciones consideradas (combinables)

* A — Carga manual permanente, asistida
* B — Derecho de petición a Colombia Compra Eficiente
* C — Extensión de navegador o «descarga asistida»

## Resultado de la decisión

Opción elegida: "**A — Carga manual asistida**", respondida por Santiago el 2026-12-18. Funciona así:

* Licita detecta en los metadatos los documentos nuevos (pliego, adenda).
* Avisa al usuario y le muestra el enlace directo a SECOP.
* El usuario descarga el PDF en su navegador y lo sube a Licita.

Santiago no eligió B ni C por ahora.

### Consecuencias

* Buena, porque es legal sin dudas, ya funciona en el MVP (F4-T05 y la ficha de F6-T04) y no depende de terceros.
* Mala, porque hay fricción en cada proceso: las alertas no pueden traer el análisis hecho, a diferencia de los competidores que lo entregan sin que el usuario haga nada.
* El derecho de petición (B) sigue disponible sin costo si la fricción pesa en las ventas. Claude lo redacta y Santiago lo firma y lo envía. Requiere una nueva decisión, porque la solicitud es pública y firmada.
* Se desbloquea F4-T06 (ingesta incremental y detección de adendas). La detección usa los metadatos, y el análisis de la adenda espera a que el usuario la suba.

### Confirmación

* F4-T06 genera un aviso «hay un documento nuevo» con el enlace a SECOP cuando aparece una adenda en los metadatos.
* Una revisión de código comprueba que ningún componente descarga automáticamente de `community.secop.gov.co`.

## Pros y contras de las opciones

### A — Carga manual asistida

* Buena, porque es legal, ya está construida y no tiene costo.
* Mala, porque implica fricción en cada proceso.

### B — Derecho de petición

* Buena, porque es la vía oficial y, si la conceden, resuelve el problema de raíz.
* Mala, porque el plazo y el resultado son inciertos, y la solicitud es pública.

### C — Extensión de navegador

* Buena, porque tiene menos fricción y la acción la hace una persona.
* Mala, porque son semanas de desarrollo y requiere revisión legal de los términos del portal.

## Más información

* [D-028 en PENDIENTES.md](../PENDIENTES.md#d-028--cómo-obtener-los-pdf-de-los-pliegos-después-del-mvp).
* [ADR-0020](0020-citas-fragmento-enlace-secop.md).
