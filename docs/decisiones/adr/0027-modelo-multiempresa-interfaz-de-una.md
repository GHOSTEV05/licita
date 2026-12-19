---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, arquitecto
informed: ""
decision-id: D-026
---

# El modelo de datos admite varias empresas por cuenta; la interfaz del MVP maneja una sola

## Contexto y planteamiento del problema

Los consultores de licitaciones gestionan varias empresas cliente. Licitta (COP 490.000 + IVA por 5 empresas) y Licitarus ya tienen planes para ellos. Que una cuenta tenga varias empresas cambia el modelo de datos (F2-T03), el aislamiento entre clientes y los planes (F7-T01). ¿Se prepara desde ahora o se deja para después?

## Factores de decisión

* Costo de migrar los datos si se añade después.
* Alcance del MVP.
* Compatibilidad con el posicionamiento ([ADR-0025](0025-posicionamiento-calidad-verificable.md)) y con un posible giro hacia consultores.

## Opciones consideradas

* A — Una empresa por cuenta en todo el MVP
* B — Modelo con varias empresas por cuenta desde F2-T03; la interfaz del MVP gestiona una sola
* C — Plan completo para consultores en el MVP

## Resultado de la decisión

Opción elegida: "**B — Modelo listo, interfaz de una empresa**", respondida por Santiago el 2026-12-18. La relación es: **cuenta → empresas → usuarios con rol**. Cada dato de una empresa (perfil, cargas, análisis) cuelga de `company_id`. La interfaz del MVP trabaja con una sola empresa, y el plan para consultores se define en F7-T01.

### Consecuencias

* Buena, porque cuesta poco en el diseño y evita una migración costosa.
* Buena, porque deja la puerta abierta a un plan para consultores sin rediseñar.
* Mala, porque el aislamiento es algo más complejo: cuenta → empresas.
* El perfil de la demo ya usa un identificador de empresa (`SAMPLE_COMPANY_ID`), y el aislamiento de pliegos y análisis por empresa lo fija [ADR-0031](0031-aislamiento-por-empresa-cache-por-huella.md).
* Se desbloquean F2-T03 (diagramas UML, con la clase Cuenta–Empresa–Usuario) y F7-T01 (planes y límites).

### Confirmación

* El diagrama de clases de F2-T03 y las migraciones de F3-T06 tienen `accounts`, `companies` (con `account_id`) y `memberships` (usuario, empresa y rol).
* Una prueba de integración comprueba que un usuario no ve los datos de una empresa a la que no pertenece.

## Pros y contras de las opciones

### A — Una empresa por cuenta

* Buena, porque es el modelo más simple.
* Mala, porque deja fuera a los consultores y la migración posterior es costosa.

### B — Modelo preparado

* Buena, porque es barato ahora y no necesita migraciones después.
* Mala, porque agrega algo de complejidad al aislamiento.

### C — Plan para consultores en el MVP

* Buena, porque sirve a un segmento que paga más.
* Mala, porque amplía el alcance del MVP.

## Más información

[D-026 en PENDIENTES.md](../PENDIENTES.md#d-026--cuentas-con-varias-empresas-consultores).
