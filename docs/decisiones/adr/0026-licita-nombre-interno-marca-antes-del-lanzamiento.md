---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-025
---

# «Licita» como nombre interno; la marca comercial se elige antes del lanzamiento

## Contexto y planteamiento del problema

Existen **«Licitta»** (licitta.co, competidor directo con IA) y **«El País Licita»** (producto del diario El País con la Cámara de Comercio de Cali), además de nombres cercanos como Licitarus e iaLicitaciones. Usar «Licita» como marca comercial puede confundir a los clientes y chocar con derechos marcarios. ¿Se mantiene el nombre, se cambia ya o se aplaza la elección?

## Factores de decisión

* Riesgo de confusión y de oposición marcaria.
* Costo de renombrar después del lanzamiento.
* No frenar el MVP.

## Opciones consideradas

* A — Mantener «Licita» tras buscar antecedentes en la SIC
* B — Cambiar de nombre ya
* C — «Licita» como nombre interno; la marca comercial se decide antes de las páginas legales y del lanzamiento

## Resultado de la decisión

Opción elegida: "**C — Nombre interno ahora, marca comercial después**", respondida por Santiago el 2026-12-18. El código, el repositorio y la documentación siguen llamándose Licita. La marca comercial se elige con el posicionamiento ya definido ([ADR-0025](0025-posicionamiento-calidad-verificable.md)), con una búsqueda de antecedentes en la SIC (consulta gratuita) y verificando el dominio.

### Consecuencias

* Buena, porque no frena el trabajo y el nombre se elige cuando el posicionamiento está claro.
* Mala, porque habrá un renombrado visible: landing, correos, documentos legales y la identidad visual 🟡 de `apps/web`.
* Comprar el dominio y registrar la marca son acciones con costo de Santiago (CLAUDE.md §3): Claude no las ejecuta.
* F7-T05 (páginas legales) y F8-T03 (producción) quedan desbloqueadas en el plan, pero **ninguna se publica con el nombre «Licita»**: primero hay que elegir la marca comercial. Esa elección es una nueva decisión 🔴, que se registra cuando Santiago tenga candidatos de nombre.
* La interfaz y la identidad visual deben tomar el nombre de la marca de un solo lugar, para que el renombrado sea un cambio de configuración.

### Confirmación

Antes de F7-T05 existe una decisión registrada con la marca comercial elegida, la búsqueda en la SIC y el dominio verificado.

## Pros y contras de las opciones

### A — Mantener «Licita»

* Buena, porque no requiere cambios.
* Mala, porque la confusión con Licitta y El País Licita es casi segura, y cambiar el nombre después del lanzamiento es caro.

### B — Cambiar ya

* Buena, porque evita invertir en una marca débil.
* Mala, porque obliga a renombrar ahora, antes de definir el posicionamiento.

### C — Nombre interno

* Buena, porque cuesta poco ahora y no frena el MVP.
* Mala, porque implica un renombrado visible antes del lanzamiento.

## Más información

[D-025 en PENDIENTES.md](../PENDIENTES.md#d-025--marca-comercial-colisión-con-el-nombre-licita).
