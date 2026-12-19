---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-029
---

# La demo y las capturas usan procesos reales con los nombres de personas difuminados

## Contexto y planteamiento del problema

El video y las capturas son públicos y forman parte del portafolio. Si muestran pliegos reales, los fragmentos citados pueden incluir **nombres de funcionarios, supervisores o contratistas** (personas naturales). Republicarlos en otro contexto y con otra finalidad es un tratamiento según la Ley 1581 ([tratamiento-datos.md](../../legal/tratamiento-datos.md), LEG-19 y LEG-23). [ADR-0021](0021-repo-publico-evals-privadas.md) cubre el repositorio y las evals, pero no el material de difusión. ¿Qué datos se muestran en la demo?

## Factores de decisión

* Credibilidad del portafolio («¿funciona con pliegos reales?»).
* Minimización de datos personales.
* Imagen de las entidades que aparecen.

## Opciones consideradas

* A — Procesos reales sin redactar
* B — Procesos reales con los nombres de personas naturales difuminados
* C — Procesos y pliegos sintéticos

## Resultado de la decisión

Opción elegida: "**B — Procesos reales con nombres difuminados**", respondida por Santiago el 2026-12-18. Se ven las entidades y los datos del proceso; los nombres de personas naturales se difuminan en cada fotograma y cada captura.

### Consecuencias

* Buena, porque conserva la credibilidad de mostrar SECOP real y minimiza los datos personales.
* Mala, porque hay que revisar cada fotograma y cada captura, y existe el riesgo de que se escape un nombre.
* Estas son las mitigaciones, que se aplican en F9-T02 y F9-T03:
  1. Elegir para la demo procesos cuyos fragmentos citados no muestren nombres.
  2. Usar la empresa sintética del MVP, que no tiene datos personales.
  3. Seguir una lista de verificación antes de publicar: revisar el video completo y cada captura.
* Para no exponer a una entidad con un mal resultado, se eligen procesos donde el resultado sea ilustrativo y no ofensivo.

### Confirmación

* F9-T03 incluye la lista de verificación firmada por Santiago antes de publicar el video.
* Las capturas de F9-T02 pasan la misma revisión.

## Pros y contras de las opciones

### A — Reales sin redactar

* Buena, porque es lo más creíble y no requiere trabajo extra.
* Mala, porque republica nombres de personas, y un video publicado es difícil de retirar.

### B — Reales con nombres difuminados

* Buena, porque es creíble y minimiza los datos personales.
* Mala, porque requiere edición y revisión.

### C — Sintéticos

* Buena, porque no tiene riesgo de datos personales.
* Mala, porque es menos creíble.

## Más información

[D-029 en PENDIENTES.md](../PENDIENTES.md#d-029--datos-reales-en-el-video-de-la-demo-y-en-las-capturas-del-readme).
