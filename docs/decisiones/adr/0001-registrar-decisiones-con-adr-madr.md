---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: n/a (indicación directa de Santiago al configurar el proyecto)
---

# Registrar decisiones con clasificación 🔴/🟡/🟢 y ADR en formato MADR

## Contexto y planteamiento del problema

Licita se desarrolla con mucho trabajo autónomo de Claude. Hace falta que Claude avance sin tomar decisiones costosas de revertir o con impacto legal/económico, y que toda decisión quede trazable para el portafolio.

## Factores de decisión

* Santiago conserva el control de las decisiones importantes.
* El trabajo autónomo no se detiene mientras una decisión espera respuesta.
* Trazabilidad auditable (ISO/IEC/IEEE 42010 pide registrar las decisiones de arquitectura).

## Opciones consideradas

* Clasificación 🔴/🟡/🟢 + cola `PENDIENTES.md` + ADR en MADR
* Preguntar en el chat cada decisión
* Solo ADR, sin cola de pendientes

## Resultado de la decisión

Opción elegida: "Clasificación 🔴/🟡/🟢 + cola `PENDIENTES.md` + ADR en MADR", porque Santiago la definió así al configurar el proyecto. Permite que Claude registre las bloqueantes, siga con tareas no bloqueadas y convierta en ADR lo que Santiago responda.

### Consecuencias

* Buena, porque el progreso no se detiene y ninguna decisión 🔴 se toma sin Santiago.
* Buena, porque el historial de ADR sirve como material de portafolio.
* Mala, porque requiere disciplina para mantener `PLAN.md` y `PENDIENTES.md` coherentes (mitigado por las skills `/registrar-decision` y `/aplicar-decisiones`).

### Confirmación

`/resumen` muestra las decisiones pendientes y las tareas bloqueadas; ninguna tarea marcada `[BLOQUEADA]` debe tener código fusionado que presuponga la decisión.

## Más información

* Regla completa: [CLAUDE.md §3](../../../CLAUDE.md)
* Formato MADR: https://adr.github.io/madr/
