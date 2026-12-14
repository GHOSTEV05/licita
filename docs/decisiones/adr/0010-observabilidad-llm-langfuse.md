---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-009
---

# Observabilidad de LLM con Langfuse detrás de una interfaz propia compatible con OpenTelemetry

## Contexto y planteamiento del problema

Hay que trazar cada llamada al LLM (prompt, versión, modelo, tokens, costo, latencia), enlazarla con el pliego y el tenant, y registrar resultados de evals, sin enviar información sensible a terceros sin control.

## Factores de decisión

* Trazas, costos y evals en un solo lugar.
* Control de datos (Ley 1581).
* Evitar el lock-in.

## Opciones consideradas

* A — Langfuse
* B — LangSmith
* C — Helicone
* D — OpenTelemetry propio

## Resultado de la decisión

Opción elegida: "**A — Langfuse, instrumentado detrás de una interfaz propia que también emita OpenTelemetry**".

### Consecuencias

* Buena, porque es open source y autoalojable, e incluye gestión de prompts y evals.
* Buena, porque la interfaz propia permite cambiar de backend.
* Mala, porque autoalojarlo es otro servicio que operar. Usar la nube (plan gratuito) o autoalojar es 🟡 y se decide en F8-T02 según costo y datos.
* Control: las trazas no deben incluir datos personales del perfil sin anonimizar.

### Confirmación

F8-T02: cada llamada de `LlmClient` genera una traza con tenant, pliego, versión de prompt, tokens y costo; hay una prueba que verifica la redacción de datos personales.

## Pros y contras de las opciones

### A — Langfuse

* Buena, porque es abierto y completo.
* Mala, porque autoalojarlo requiere operación.

### B — LangSmith

* Buena, porque es muy completo en evals.
* Mala, porque es propietario y está ligado a LangChain.

### C — Helicone

* Buena, porque es simple.
* Mala, porque el proxy queda en el camino crítico.

### D — OTel propio

* Buena, porque no tiene dependencias.
* Mala, porque hay que construir los paneles.

## Más información

[D-009 en PENDIENTES.md](../PENDIENTES.md#d-009--observabilidad-de-llm).
