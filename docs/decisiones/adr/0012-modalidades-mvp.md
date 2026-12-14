---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-011
---

# Modalidades del MVP: licitación, menor cuantía, concurso de méritos y mínima cuantía

## Contexto y planteamiento del problema

El [ADR-0006](0006-alcance-mvp-sector-tecnologia.md) fijó el alcance del MVP en el sector tecnología/software, pero no qué modalidades de selección cubren el análisis de pliego y el score. Cada modalidad tiene documentos y reglas distintos ([dominio.md §2](../../negocio/dominio.md#2-modalidades-de-selección)).

## Factores de decisión

* Dónde compiten las pymes de TI.
* Viabilidad del conjunto dorado de evals.
* Volumen de oportunidades para las alertas.

## Opciones consideradas

* A — Licitación pública + selección abreviada de menor cuantía
* B — A + concurso de méritos + mínima cuantía
* C — Todas las competitivas, con subasta inversa solo para habilitantes

## Resultado de la decisión

Opción elegida: "**B — Licitación pública, selección abreviada de menor cuantía, concurso de méritos y mínima cuantía**", porque cubre la mayoría de los procesos a los que se presenta una pyme de TI.

### Consecuencias

* Buena, porque hay más volumen para alertas y más valor para el usuario.
* Mala, porque los documentos son más variados. Mitigación: el conjunto dorado (F5-T01) se estratifica por modalidad y las métricas se reportan por modalidad. Si el tiempo aprieta, se pueden priorizar licitación y menor cuantía en la primera iteración de evals sin cambiar esta decisión.
* La subasta inversa y la contratación directa quedan fuera del análisis, pero pueden aparecer en la búsqueda.

### Confirmación

F5-T01 documenta la distribución por modalidad del conjunto dorado y F4-T07 ofrece el filtro por estas modalidades.

## Pros y contras de las opciones

### A

* Buena, porque los pliegos son homogéneos.
* Mala, porque excluye la mínima cuantía.

### B

* Buena, porque cubre bien el mercado objetivo.
* Mala, porque las evals son más grandes.

### C

* Buena, porque ofrece cobertura máxima.
* Mala, porque es lo más costoso y la subasta aporta poco al score.

## Más información

[D-011 en PENDIENTES.md](../PENDIENTES.md#d-011--modalidades-que-cubre-el-mvp).
