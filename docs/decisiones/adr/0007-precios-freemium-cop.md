---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-006
---

# Modelo de precios freemium con niveles mensuales en COP

## Contexto y planteamiento del problema

El costo variable principal es el análisis de pliegos con LLM. Las pymes colombianas son sensibles al precio y valoran precios en COP. Aquí se decide el **modelo**, no las cifras.

## Factores de decisión

* Baja fricción de adopción.
* Ingreso recurrente predecible.
* Control del costo de tokens.

## Opciones consideradas

* A — Freemium + niveles mensuales en COP
* B — Pago por pliego analizado (créditos)
* C — Suscripción + créditos adicionales

## Resultado de la decisión

Opción elegida: "**A — Freemium + niveles mensuales en COP con cupo de análisis por plan; cifras después de F1-T02 y F5-T09**", porque facilita la adopción y da ingreso recurrente, y puede evolucionar a C.

### Consecuencias

* Buena, porque es un modelo simple de entender.
* Mala, porque hay que limitar el costo del plan gratuito. Por eso hacen falta cupos por plan (F7-T04) y presupuesto de tokens por tenant (F5-T09).
* Las cifras concretas siguen siendo 🔴: se propondrán con datos de competencia y costo medido.

### Confirmación

F7-T01 define planes y cupos coherentes con este modelo; F7-T04 aplica los límites.

## Pros y contras de las opciones

### A

* Buena, porque tiene baja fricción.
* Mala, porque el plan gratuito tiene un costo.

### B

* Buena, porque el ingreso va alineado con el costo.
* Mala, porque el ingreso es irregular.

### C

* Buena, porque cubre el uso intensivo.
* Mala, porque es complejo.

## Más información

[D-006 en PENDIENTES.md](../PENDIENTES.md#d-006--modelo-de-precios).
