---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-016
---

# Persona natural durante la beta privada y SAS antes de cobrar

## Contexto y planteamiento del problema

La política de tratamiento de datos, el aviso de privacidad, los términos, el posible registro en el RNBD y la facturación ante la DIAN deben nombrar a un **responsable**. ¿Debe serlo Santiago como persona natural o una sociedad (SAS)? La respuesta cambia la responsabilidad personal, los impuestos y la afiliación a Wompi ([ADR-0008](0008-pasarela-pagos-wompi.md), [ADR-0011](0011-facturacion-electronica-dian.md)).

## Factores de decisión

* Costo fijo mientras no haya ingresos.
* Responsabilidad personal frente a clientes que pagan.
* Imagen frente a clientes empresa.
* Trabajo de actualizar los documentos legales si la figura cambia.

## Opciones consideradas

* A — Persona natural (Santiago)
* B — SAS antes del lanzamiento
* C — Persona natural en la beta privada y SAS antes de cobrar

## Resultado de la decisión

Opción elegida: "**C — Persona natural en la beta, SAS antes de cobrar**", respondida por Santiago el 2026-12-18. Mientras no se cobre, el riesgo es bajo y no hay costos de constitución ni de contador. La SAS se constituye cuando haya ingresos que la justifiquen.

### Consecuencias

* Buena, porque no hay costo fijo durante la beta privada.
* Buena, porque la responsabilidad queda limitada antes del primer cobro.
* Mala, porque hay que migrar los documentos legales una vez. Hay que cambiar el responsable en la política, el aviso, los términos, los contratos de transmisión y la afiliación a Wompi. Mitigación: los documentos de F7-T05 nombran al responsable en un solo lugar (una variable o un encabezado), para cambiarlo sin reescribirlos.
* Pendiente: confirmar con el contador las preguntas de [ADR-0011](0011-facturacion-electronica-dian.md), es decir, el régimen tributario de la persona natural y el momento de constituir la SAS. Si el contador recomienda otra cosa, es una nueva decisión 🔴.
* F7-T05 (páginas legales) nombra a Santiago como responsable durante la beta. F7-T03 (facturación) se hace ya con la SAS.

### Confirmación

Antes del primer cobro (F7-T02), existe la SAS y las páginas legales y la afiliación a Wompi están a su nombre. La revisión legal (F7-T06) lo comprueba.

## Pros y contras de las opciones

### A — Persona natural

* Buena, porque no tiene costo y es rápida.
* Mala, porque la responsabilidad personal es ilimitada y da menos imagen frente a clientes empresa.

### B — SAS desde el lanzamiento

* Buena, porque limita la responsabilidad y facilita los contratos B2B.
* Mala, porque tiene costo de constitución y de contador antes de tener ingresos.

### C — Persona natural en la beta, SAS antes de cobrar

* Buena, porque no tiene costo mientras no hay ingresos y protege cuando hay clientes que pagan.
* Mala, porque obliga a migrar los documentos legales una vez.

## Más información

* [D-016 en PENDIENTES.md](../PENDIENTES.md#d-016--figura-jurídica-del-responsable-del-tratamiento-y-titular-del-negocio).
* [tratamiento-datos.md §10](../../legal/tratamiento-datos.md#10-decisiones-detectadas), DD-L1.
