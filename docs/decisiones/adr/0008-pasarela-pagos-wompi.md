---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-007
---

# Pasarela de pagos Wompi con tarjeta tokenizada (condicionada a verificación)

## Contexto y planteamiento del problema

Hay que cobrar suscripciones en COP con medios locales (tarjeta, PSE, Nequi/Bancolombia) y webhooks firmados. El requisito clave es el cobro recurrente.

## Factores de decisión

* Medios de pago locales.
* Cobro recurrente.
* Calidad de la API y de la documentación.
* Requisitos de afiliación.

## Opciones consideradas

* A — Wompi
* B — ePayco
* C — Mercado Pago
* D — PayU Latam

## Resultado de la decisión

Opción elegida: "**A — Wompi con tarjeta tokenizada detrás de `PaymentGateway`, condicionado a verificar cobro recurrente y afiliación; si falla, ePayco**".

### Consecuencias

* Buena, porque ofrece PSE, Nequi y Bancolombia con una API moderna.
* Mala, porque la lógica de suscripción (ciclos, reintentos, cancelaciones) se implementa del lado propio.
* Condición: antes de F7-T02 hay que verificar en la documentación oficial vigente el cobro recurrente y la afiliación (persona natural o jurídica). Si no se cumple, se pasa a ePayco (B) sin un nuevo ADR, actualizando este con la nota.
* No se crea ninguna cuenta ni se acepta ningún contrato sin acción de Santiago.

### Confirmación

Pruebas de contrato de `PaymentGateway` y verificación de la firma de webhooks en F7-T02.

## Pros y contras de las opciones

### A — Wompi

* Buena, porque tiene medios locales y buena API.
* Mala, porque la suscripción es propia.

### B — ePayco

* Buena, porque tiene suscripciones nativas.
* Mala, porque su API es menos moderna.

### C — Mercado Pago

* Buena, porque tiene suscripciones nativas.
* Mala, porque ofrece menos medios locales.

### D — PayU

* Buena, porque tiene trayectoria.
* Mala, porque la integración es más pesada.

## Más información

[D-007 en PENDIENTES.md](../PENDIENTES.md#d-007--pasarela-de-pagos-colombiana).
