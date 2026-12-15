---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-019
---

# Los plazos de retención y el uso secundario se fijan después de la revisión legal

## Contexto y planteamiento del problema

La política de tratamiento debe declarar plazos de conservación y finalidades. [tratamiento-datos.md §3](../../legal/tratamiento-datos.md#3-inventario-de-datos-personales) propone plazos por tipo de dato; falta decidir si se fijan ya y si los datos de clientes se reutilizan.

## Factores de decisión

* Riesgo legal.
* No retrasar el desarrollo.
* Confianza de los clientes.

## Opciones consideradas

* A — Plazos mínimos propuestos y ningún uso secundario
* B — Plazos propuestos + uso agregado y anonimizado con autorización
* C — Esperar al abogado antes de fijar plazos

## Resultado de la decisión

Opción elegida: "**C — Esperar al abogado antes de fijar plazos de retención y uso secundario**".

### Consecuencias

* Buena, porque los plazos que se publiquen estarán validados.
* Mala, porque la política de tratamiento no se puede publicar como definitiva hasta la revisión legal (F7-T06).
* Para no bloquear el desarrollo:
  * Los plazos de la §3 se usan como **valores de configuración provisionales**, no publicados.
  * Mientras tanto no hay uso secundario de datos de clientes.
  * Las evals usan pliegos públicos y perfiles sintéticos.
  * F7-T05 redacta la política con los plazos marcados «⚖ por validar», y F7-T06 los cierra.
* F8-T03 (producción) ya depende de F7-T06, así que no se lanza con plazos sin validar.

### Confirmación

Antes de F8-T03, la política publicada no contiene ninguna marca «⚖ por validar».

## Pros y contras de las opciones

### A

* Buena, porque tiene riesgo mínimo y se puede fijar ya.
* Mala, porque los plazos no están validados.

### B

* Buena, porque aprovecha datos reales.
* Mala, porque exige una autorización extra.

### C

* Buena, porque los plazos quedan validados.
* Mala, porque depende de la revisión legal.

## Más información

[D-019 en PENDIENTES.md](../PENDIENTES.md#d-019--retención-y-uso-secundario-de-datos-de-clientes).
