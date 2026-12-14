---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-012
---

# El score estima habilitantes y factores de ponderación con reglas legales

## Contexto y planteamiento del problema

Los habilitantes deciden si la oferta se evalúa; los factores de ponderación dan el puntaje. Algunos factores tienen reglas legales deterministas y otros (calidad, precio) dependen de la oferta concreta ([dominio.md §4](../../negocio/dominio.md#4-requisitos-habilitantes-frente-a-factores-de-ponderación)).

## Factores de decisión

* Valor para el usuario: «¿puedo presentarme?» y «¿tengo opción?».
* Explicabilidad y citas al pliego y a la norma.
* Facilidad de evaluar.

## Opciones consideradas

* A — Solo habilitantes
* B — Habilitantes + factores con reglas legales
* C — B + estimación de calidad y precio

## Resultado de la decisión

Opción elegida: "**B — Habilitantes + factores con reglas legales (industria nacional, mipyme, mujeres, discapacidad, multas)**", porque aumenta el valor sin perder el carácter determinista ni las citas.

### Consecuencias

* Buena, porque el score responde si la empresa queda habilitada y cuántos puntos legales puede sumar, con cita al pliego y a la norma (Ley 816/2003, Ley 2069/2020 y Decreto 1860/2021, Decreto 287/2026, Ley 2195/2022 art. 58).
* Mala, porque el perfil de empresa debe capturar más atributos (condición de mipyme, emprendimiento de mujeres, personal con discapacidad, multas en el último año, origen nacional de los bienes y servicios).
* Mala, porque algunos atributos (discapacidad, mujer cabeza de familia, población étnica) son **datos sensibles** si identifican a personas (Ley 1581, arts. 5 y 6). Mitigación ([LEG-07](../../legal/tratamiento-datos.md)): capturarlos solo como indicadores booleanos a nivel de empresa, con su soporte documental y sin identificar personas. Debe validarlo el abogado (pregunta 19 de la §9).
* Calidad y precio quedan fuera del MVP. La UI debe decir explícitamente que el puntaje mostrado es parcial.

### Confirmación

F5-T07 separa en el resultado «habilitación» y «puntaje legal estimado»; las evals miden ambos por separado.

## Pros y contras de las opciones

### A

* Buena, porque es simple.
* Mala, porque aporta menos valor.

### B

* Buena, porque aporta valor y sigue siendo determinista.
* Mala, porque requiere un perfil más completo.

### C

* Buena, porque da una visión completa.
* Mala, porque es especulativa y difícil de evaluar.

## Más información

[D-012 en PENDIENTES.md](../PENDIENTES.md#d-012--alcance-del-score-habilitación-o-también-puntaje).
