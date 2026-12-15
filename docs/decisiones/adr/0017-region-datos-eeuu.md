---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-017
---

# Los datos se alojan en una región de EE. UU.

## Contexto y planteamiento del problema

El [ADR-0009](0009-hosting-paas.md) eligió PaaS + Postgres gestionado, pero no la región. Alojar datos personales fuera de Colombia es una transmisión internacional (Decreto 1377, arts. 24-25) y la SIC publica una lista de países con nivel adecuado de protección ([tratamiento-datos.md §4.3](../../legal/tratamiento-datos.md#43-transmisión-frente-a-transferencia-internacional)).

## Factores de decisión

* Cumplimiento de la Ley 1581.
* Oferta y precio de los PaaS.
* Coherencia con la jurisdicción del proveedor del LLM.
* Latencia.

## Opciones consideradas

* A — EE. UU.
* B — Unión Europea
* C — Sudamérica

## Resultado de la decisión

Opción elegida: "**A — EE. UU.**", porque concentra la oferta de los PaaS, coincide con la jurisdicción del LLM ([ADR-0005](0005-llm-multiproveedor-claude-principal.md)) y figura en la lista de la SIC (⚠ vigencia por verificar).

### Consecuencias

* Buena, porque hay más proveedores y mejor precio.
* Mala, porque la latencia desde Colombia es algo mayor (irrelevante para el análisis asíncrono de pliegos).
* Obligatorio: contrato de transmisión o DPA con cada encargado (LEG-16), y la región declarada en la política de tratamiento (F7-T05).
* La elección 🟡 entre Railway/Render y Neon/Supabase (ADR-0009) se hace en F3-T07 con el requisito de región EE. UU.

### Confirmación

En F3-T07 la configuración del entorno declara la región, y el inventario de encargados (F8-T06) la registra.

## Pros y contras de las opciones

### A — EE. UU.

* Buena, porque tiene más oferta y la misma jurisdicción del LLM.
* Mala, porque tiene más latencia que Sudamérica.

### B — UE

* Buena, porque aplica el RGPD.
* Mala, porque tiene más latencia y no aporta ventaja legal en Colombia.

### C — Sudamérica

* Buena, porque tiene baja latencia.
* Mala, porque la oferta es menor y su estado en la lista de la SIC es incierto.

## Más información

[D-017 en PENDIENTES.md](../PENDIENTES.md#d-017--región-de-alojamiento-de-los-datos).
