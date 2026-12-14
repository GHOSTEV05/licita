---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-005
---

# Alcance del MVP: búsqueda + análisis de pliego + score con citas, sector piloto tecnología/software

## Contexto y planteamiento del problema

Hay que equilibrar el tiempo de una persona, el valor para el portafolio (la IA sobre pliegos es lo que diferencia a Licita) y la capacidad de cobrar pronto.

## Factores de decisión

* Valor diferencial y de portafolio.
* Riesgo de no terminar.
* Facilidad para construir evals en un dominio acotado.

## Opciones consideradas

* A — Búsqueda + alertas, sin IA sobre pliegos
* B — Búsqueda + análisis de pliego + score con citas, en un sector piloto
* C — Completo: todos los sectores, alertas y suscripciones

## Resultado de la decisión

Opción elegida: "**B — Búsqueda + análisis de pliego + score con citas, sector piloto tecnología/software; alertas simples por correo; pagos en fase 7**", porque muestra la propuesta de valor completa en un dominio acotado y facilita las evals.

### Consecuencias

* Buena, porque el conjunto dorado (F5-T01) se arma con pliegos de tecnología/software, y Santiago conoce el dominio.
* Buena, porque la priorización MoSCoW del SRS (F1-T09) ya puede hacerse.
* Mala, porque se tarda más en lanzar que con A y el mercado inicial es más pequeño.
* Pendiente: el filtro del sector se define en UNSPSC (p. ej. segmentos 43 y 81) en F4-T01/F4-T02 y se documenta allí.

### Confirmación

El SRS marca como «Must» solo los requisitos del alcance B, y las fuentes de ingesta filtran el sector piloto.

## Pros y contras de las opciones

### A

* Buena, porque se lanza rápido.
* Mala, porque diferencia poco.

### B

* Buena, porque ofrece valor completo y evals viables.
* Mala, porque tarda más en lanzarse.

### C

* Buena, porque deja un producto listo para cobrar.
* Mala, porque tiene un alto riesgo de no terminarse.

## Más información

[D-005 en PENDIENTES.md](../PENDIENTES.md#d-005--alcance-del-mvp).
