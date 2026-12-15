---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-021
---

# Repositorio público con el conjunto dorado real en almacenamiento privado

## Contexto y planteamiento del problema

El repositorio es parte del portafolio, pero F4-T01 guarda respuestas reales de SECOP como fixtures y F5-T01 anota pliegos reales, que pueden contener datos personales (cédulas, género, cuentas bancarias en el dataset de contratos).

## Factores de decisión

* Valor de portafolio.
* No redistribuir datos personales.
* Evals realistas.

## Opciones consideradas

* A — Repositorio privado
* B — Público con todo redactado o sintético
* C — Público, con el conjunto dorado real fuera del repo

## Resultado de la decisión

Opción elegida: "**C — Repositorio público; el conjunto dorado con pliegos reales queda en almacenamiento privado y los fixtures del repo van redactados**".

### Consecuencias

* Buena, porque el portafolio es visible y las evals usan pliegos reales.
* Mala, porque terceros no pueden reproducir las evals completas. Mitigación: se publican métricas, la guía de anotación y algunos ejemplos redactados.
* Obligatorio:
  * Los fixtures (F4-T01) eliminan campos personales (cédulas, nombres de personas naturales, cuentas bancarias, género) antes de guardarse.
  * `.gitignore` excluye la carpeta local del conjunto dorado.
  * Hay un escaneo de secretos y datos personales en CI (F3-T03).
* 🟡 La ubicación del almacenamiento privado del conjunto dorado se decide en F5-T01 (por defecto, una carpeta local fuera del repo con copia en el almacenamiento S3-compatible de [ADR-0009](0009-hosting-paas.md)).
* Antes del primer `git push` se revisó el historial: contiene solo documentación y configuración, sin datos personales ni secretos.

### Confirmación

Prueba o script que verifica que los fixtures no contienen patrones de cédula, cuenta bancaria ni correo; revisión en `/auditoria`.

## Pros y contras de las opciones

### A — Privado

* Buena, porque no tiene riesgo.
* Mala, porque no sirve como portafolio.

### B — Todo redactado

* Buena, porque es reproducible.
* Mala, porque pierde realismo y exige más trabajo.

### C — Público + evals privadas

* Buena, porque equilibra portafolio y riesgo.
* Mala, porque las evals no son reproducibles por terceros.

## Más información

[D-021 en PENDIENTES.md](../PENDIENTES.md#d-021--visibilidad-del-repositorio-y-datos-reales-en-fixtures-y-evals).
