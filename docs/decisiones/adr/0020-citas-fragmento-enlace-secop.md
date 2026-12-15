---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-020
---

# Las citas muestran el fragmento con su página y enlazan al PDF original en SECOP

## Contexto y planteamiento del problema

El detalle del proceso (F6-T04) muestra citas al pliego. Servir copias de los PDF desde Licita redistribuye documentos públicos que pueden contener datos personales, y el alcance de CC BY-SA 4.0 sobre datos derivados no está claro ([tratamiento-datos.md §6](../../legal/tratamiento-datos.md#6-datos-abiertos-de-secop-reutilización-comercial-y-datos-personales)).

## Factores de decisión

* Exposición legal.
* Verificabilidad de las citas.
* Experiencia de usuario.

## Opciones consideradas

* A — Fragmento citado + enlace al PDF original en SECOP
* B — Servir el PDF desde Licita con atribución
* C — B + publicar datos derivados bajo CC BY-SA

## Resultado de la decisión

Opción elegida: "**A — Mostrar fragmentos citados con página y enlazar al PDF original en SECOP; pasar a B solo si el abogado lo aprueba**".

### Consecuencias

* Buena, porque la redistribución es mínima y el usuario verifica la cita en la fuente oficial.
* Mala, porque no hay salto directo a la página dentro de Licita, y la experiencia depende de la disponibilidad de SECOP y de la estabilidad de sus enlaces.
* Los PDF se siguen descargando y guardando internamente (F4-T05) solo para el análisis; no se exponen a los usuarios.
* La pregunta 21 de la §9 del documento legal decide si se pasa a B.

### Confirmación

En F6-T04 ningún endpoint público devuelve el binario del PDF, y cada cita incluye fragmento, página y URL de SECOP.

## Pros y contras de las opciones

### A

* Buena, porque tiene bajo riesgo y la cita es verificable.
* Mala, porque la experiencia es menos fluida.

### B

* Buena, porque ofrece mejor experiencia.
* Mala, porque redistribuye documentos.

### C

* Buena, porque es abierta.
* Mala, porque obliga a licenciar lo derivado.

## Más información

[D-020 en PENDIENTES.md](../PENDIENTES.md#d-020--redistribución-de-documentos-y-datos-de-secop).
