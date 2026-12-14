---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-013
---

# Proponentes plurales fuera del MVP, con el modelo de datos preparado

## Contexto y planteamiento del problema

Muchas pymes se presentan en consorcio o unión temporal. Las reglas de suma de experiencia e indicadores las fija cada pliego ([dominio.md §5](../../negocio/dominio.md#5-rup-unspsc-y-proponentes-plurales)). ¿Las soporta el MVP?

## Factores de decisión

* Validar primero el score individual.
* Riesgo de errores en reglas que varían por pliego.
* No cerrar la puerta a la simulación de consorcios.

## Opciones consideradas

* A — Fuera del MVP (solo proponente individual)
* B — Simulación básica con integrantes y porcentajes
* C — Soporte completo

## Resultado de la decisión

Opción elegida: "**A — Fuera del MVP (solo proponente individual), con el modelo de datos preparado para integrantes con participación**".

### Consecuencias

* Buena, porque el score se valida con menos variables.
* Buena, porque el modelo (F2-T03) define `Proponente` con uno o varios `Integrante` y `% de participación`; en el MVP siempre hay un solo integrante al 100 %.
* Mala, porque un usuario que piensa asociarse debe hacer el cálculo a mano. La UI indica que la simulación de consorcios llegará después.
* La extracción (F5-T06) puede registrar la regla de proponentes plurales del pliego como dato informativo, sin calcularla.

### Confirmación

La revisión de F2-T03 confirma que el modelo admite varios integrantes, y F5-T07 tiene una prueba con un solo integrante.

## Pros y contras de las opciones

### A

* Buena, porque es simple.
* Mala, porque no cubre un caso frecuente.

### B

* Buena, porque tiene una propuesta de valor fuerte.
* Mala, porque exige más extracción y más pruebas.

### C

* Buena, porque ofrece máximo valor.
* Mala, porque tiene un alto riesgo.

## Más información

[D-013 en PENDIENTES.md](../PENDIENTES.md#d-013--proponentes-plurales-consorcio--unión-temporal).
