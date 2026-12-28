---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, ingeniero-ia
informed: ""
decision-id: D-027
---

# Presupuesto de la API de Claude: tope prepagado, modelo por entorno, caché y límites diarios

## Contexto y planteamiento del problema

El motor de IA de Licita llama a la API de Claude ([ADR-0005](0005-llm-multiproveedor-claude-principal.md)). **Esa API se paga aparte del plan Claude Pro**: hace falta una cuenta en la Claude Console con créditos. ¿Cuánto se gasta, con qué modelos y con qué controles, antes de la primera ejecución real?

Las cifras siguientes son una estimación de diciembre de 2026, que se medirá con pliegos reales en F5-T09.

| Concepto | Estimación |
|---|---|
| Entrada de un pliego de 100 páginas | ≈ 73.000 tokens |
| Salida | ≈ 8.000 tokens |
| Costo por pliego con Haiku 5.5 | ≈ USD 0,01 |
| Costo por pliego con Sonnet 5.5 | ≈ USD 0,23 |
| Costo por pliego con Opus 5.5 | ≈ USD 0,45 |
| Gasto del MVP | ≈ USD 30 al mes |

## Factores de decisión

* Que sea imposible gastar de más por error.
* Que la calidad de la demo se decida con datos.
* Ahorro en las ejecuciones que repiten pliegos (evals y demo).

## Opciones consideradas (combinables)

* A — Presupuesto y tope de gasto con créditos prepagados, sin recarga automática
* B — Modelo por entorno
* C — Caché de análisis por huella
* D — Límites de uso por empresa y por día

## Resultado de la decisión

Opción elegida: "**A + B + C + D**", respondida por Santiago el 2026-12-18. En la primera respuesta marcó solo D; al preguntarle, confirmó el paquete completo.

* **A.** Presupuesto de unos USD 30 al mes, con unos USD 40 en créditos prepagados **sin recarga automática**, que funcionan como tope duro. Si el tipo de cuenta lo permite, también un límite de gasto o alertas en la consola.
* **B.** Haiku 5.5 en desarrollo; Sonnet 5.5 con esfuerzo `medium` para las evals y la demo. Opus 5.5 solo si el mini conjunto dorado muestra una mejora medida.
* **C.** Caché de análisis por huella SHA-256 del PDF + versión del prompt + modelo. Solo se reanaliza con una adenda, una nueva versión del pliego o un cambio de prompt o de modelo.
* **D.** Límites configurables: 10 pliegos por empresa y por día, y 100 en total por día. Al superarlos, el análisis se rechaza con un mensaje claro.

### Consecuencias

* Buena, porque el gasto máximo queda acotado por los créditos.
* Buena, porque el desarrollo cuesta casi nada y la demo repite pliegos sin pagar dos veces.
* Mala, porque si se agotan los créditos la demo se detiene hasta recargar.
* Mala, porque Haiku puede comportarse distinto que Sonnet. Mitigación: validar con Sonnet antes de la demo.
* **Acción de Santiago:**
  * verificar los precios vigentes en la página oficial de Anthropic;
  * crear la cuenta en la Claude Console;
  * comprar los créditos;
  * configurar la clave como variable de entorno local, nunca en el repositorio.
* Claude no compra ni crea cuentas (CLAUDE.md §3).
* Se desbloquean F5-T08 (runner de evals) y F9-T03 (video). Las ejecuciones reales empiezan cuando haya créditos y los 5 pliegos de F5-T01.
* El modelo, el esfuerzo y los límites ya se leen de la configuración (F5-T04), y la caché por huella existe en memoria (F5-T06). Falta lo siguiente:
  * hacer persistente la caché;
  * aplicar los límites diarios de D: es parte de F5-T09, que además compara esta estimación con el costo medido.

### Confirmación

* F5-T09 registra en `docs/ia/costos.md` el costo real por pliego (`usage`) frente a esta estimación.
* Una prueba comprueba que el análisis número 11 de una empresa en el mismo día se rechaza.
* Una segunda carga del mismo PDF no llama al LLM.

## Pros y contras de las opciones

### A — Tope prepagado

* Buena, porque hace imposible gastar de más.
* Mala, porque la demo se detiene si se agotan los créditos.

### B — Modelo por entorno

* Buena, porque el desarrollo sale casi gratis y la calidad de la demo se decide con datos.
* Mala, porque hay que validar con Sonnet antes de la demo.

### C — Caché por huella

* Buena, porque ahorra mucho en las evals y en la demo.
* Mala, porque hay que invalidarla bien cuando cambian el prompt o el modelo.

### D — Límites diarios

* Buena, porque evita picos de gasto por error o abuso.
* Mala, porque puede frenar una demo intensa (el límite se sube en la configuración).

## Más información

* [D-027 en PENDIENTES.md](../PENDIENTES.md#d-027--presupuesto-y-uso-de-la-api-de-claude-dentro-de-la-aplicación).
* [ADR-0005](0005-llm-multiproveedor-claude-principal.md).
