---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-018
---

# Langfuse en la nube con redacción estricta de las trazas

## Contexto y planteamiento del problema

El [ADR-0010](0010-observabilidad-llm-langfuse.md) eligió Langfuse y dejó como 🟡 si se usaba en la nube o autoalojado. El análisis legal lo reclasificó a 🔴, porque en la nube es un nuevo encargado con transmisión internacional.

## Factores de decisión

* Operación mínima para una persona.
* Control de datos personales (Ley 1581).
* Costo.

## Opciones consideradas

* A — Langfuse en la nube con redacción estricta
* B — Autoalojado
* C — Solo OpenTelemetry propio en el MVP

## Resultado de la decisión

Opción elegida: "**A — Langfuse en la nube con redacción estricta (solo IDs, sin datos personales en las trazas) y DPA**".

### Consecuencias

* Buena, porque no hay que operar infraestructura.
* Buena, porque la interfaz propia del ADR-0010 permite pasar a B sin reescribir si la revisión legal lo exige.
* Obligatorio: un redactor antes de enviar cada traza. El perfil de empresa solo viaja como ID; texto de pliegos públicos sí; nunca nombres, cédulas ni correos. Además, DPA firmado y región elegida coherente con [ADR-0017](0017-region-datos-eeuu.md) en lo posible.
* ⚠ Verificar los límites vigentes del plan gratuito antes de F8-T02.

### Confirmación

F8-T02 incluye una prueba unitaria que verifica que el redactor elimina correos, cédulas y nombres de las trazas.

## Pros y contras de las opciones

### A — Nube

* Buena, porque no requiere operación.
* Mala, porque añade un encargado y un DPA.

### B — Autoalojado

* Buena, porque los datos se quedan en casa.
* Mala, porque hay que operarlo y pagarlo.

### C — OTel propio

* Buena, porque no hay encargado nuevo.
* Mala, porque hay que construir los paneles.

## Más información

[D-018 en PENDIENTES.md](../PENDIENTES.md#d-018--langfuse-en-la-nube-o-autoalojado). Complementa el [ADR-0010](0010-observabilidad-llm-langfuse.md).
