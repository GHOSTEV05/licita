---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-015
---

# La ingesta cubre SECOP II completo, con el régimen especial marcado

## Contexto y planteamiento del problema

Las entidades de régimen especial (empresas de servicios públicos, universidades públicas, ESE…) contratan con manuales propios y no con el Estatuto General (Ley 80). Muchas publican en SECOP II y compran tecnología. SECOP I es la plataforma anterior, en retirada.

## Factores de decisión

* Volumen de oportunidades de TI.
* Confiabilidad del score cuando las reglas no son las del Decreto 1082.
* Costo de soportar otro esquema de datos.

## Opciones consideradas

* A — Solo SECOP II, régimen general
* B — SECOP II completo, con el régimen especial marcado
* C — B + SECOP I

## Resultado de la decisión

Opción elegida: "**B — SECOP II completo, con el régimen especial marcado y aviso en el score**".

### Consecuencias

* Buena, porque hay más oportunidades para búsqueda y alertas a bajo costo.
* Mala, porque el score debe tratar reglas atípicas. Mitigación: el proceso lleva un atributo `regimen` (general/especial), y el score muestra un aviso y se apoya solo en lo que el pliego cita, sin asumir reglas del Decreto 1082.
* SECOP I queda fuera. Si se requiere análisis histórico, será una decisión aparte.
* F4-T01 debe identificar en los datos abiertos el campo que distingue el régimen de contratación.

### Confirmación

F4-T04 persiste el régimen y tiene una prueba con un proceso de régimen especial; F5-T07 tiene una prueba que verifica el aviso.

## Pros y contras de las opciones

### A

* Buena, porque las reglas son homogéneas.
* Mala, porque pierde oportunidades.

### B

* Buena, porque tiene volumen y es transparente para el usuario.
* Mala, porque el score es más cuidadoso.

### C

* Buena, porque incluye el histórico.
* Mala, porque implica otro esquema y poco valor actual.

## Más información

[D-015 en PENDIENTES.md](../PENDIENTES.md#d-015--cobertura-de-la-ingesta-régimen-especial-y-secop-i).
