---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-023
---

# Revisión legal con conocidos con experiencia en consultorios jurídicos

## Contexto y planteamiento del problema

[tratamiento-datos.md](../../legal/tratamiento-datos.md) tiene 21 obligaciones marcadas «⚖ revisar con abogado» y 21 preguntas (§9). Sin esa revisión no se publican la política, el aviso ni los términos, ni se lanza con usuarios reales.

## Factores de decisión

* Costo.
* Acceso real de Santiago a profesionales.
* Especialización en protección de datos y tecnología.

## Opciones consideradas

* A — Abogado independiente por horas
* B — Consultorio jurídico universitario
* C — Plantillas comerciales + revisión puntual
* D — Conocidos de Santiago (egresados con experiencia en consultorios jurídicos)

## Resultado de la decisión

Opción elegida: "**D — Revisión con conocidos**". Palabras de Santiago: «Solo tengo acceso a conocidos con experiencia en consultorios jurídicos y algunos egresados».

### Consecuencias

* Buena, porque tiene costo nulo o bajo y es accesible ya.
* Mala, porque los revisores pueden no estar especializados en protección de datos, transmisión internacional o licencias de datos abiertos. Mitigaciones:
  * Pedir que la revisión la haga, o la firme, al menos un **abogado titulado** (egresado con tarjeta profesional), no solo un estudiante.
  * Entregar el documento con las preguntas de la §9, priorizando las de mayor riesgo:
    * transmisión internacional al LLM y a Langfuse (preguntas sobre LEG-16 y LEG-17);
    * datos sensibles (pregunta 19);
    * redistribución de PDF y CC BY-SA (pregunta 21);
    * figura jurídica ([D-016](../PENDIENTES.md#d-016--figura-jurídica-del-responsable-del-tratamiento-y-titular-del-negocio)).
  * Registrar en el documento legal quién revisó, cuándo y qué respondió cada pregunta.
  * Si queda una pregunta sin respuesta segura, buscar una consulta puntual especializada antes de cobrar (sería una nueva decisión 🔴 por costo).
  * Fuentes gratuitas de apoyo: guías de la SIC sobre protección de datos y transferencias internacionales.
* La revisión se ejecuta en F7-T06.

### Confirmación

Antes de F8-T03, cada obligación ⚖ de `tratamiento-datos.md` tiene anotado el revisor, la fecha y la respuesta, o está escalada.

## Pros y contras de las opciones

### A — Abogado por horas

* Buena, porque es experto.
* Mala, porque tiene un costo.

### B — Consultorio universitario

* Buena, porque es gratuito.
* Mala, porque es lento y su calidad varía.

### C — Plantillas

* Buena, porque es barato.
* Mala, porque no cubre la IA ni SECOP.

### D — Conocidos

* Buena, porque es accesible y de bajo costo.
* Mala, porque la especialización es incierta.

## Más información

[D-023 en PENDIENTES.md](../PENDIENTES.md#d-023--contratación-de-la-revisión-legal).
