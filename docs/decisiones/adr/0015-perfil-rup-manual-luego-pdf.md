---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-014
---

# Perfil RUP por captura manual en el MVP y carga del PDF con IA después

## Contexto y planteamiento del problema

El score necesita indicadores financieros y organizacionales, la clasificación UNSPSC y la experiencia en SMMLV, que están en el certificado RUP. Ese certificado también contiene datos personales (representante legal, socios) regulados por la Ley 1581.

## Factores de decisión

* Fricción del onboarding.
* Minimización de datos personales y cumplimiento de la Ley 1581.
* Costo.
* Valor de demostración de IA.

## Opciones consideradas

* A — Captura manual
* B — Carga del PDF del RUP con extracción por IA
* C — Integración con RUES u otro proveedor

## Resultado de la decisión

Opción elegida: "**A → B — Captura manual en el MVP; carga del PDF del RUP con IA después de que F1-T10 defina autorización y minimización**".

### Consecuencias

* Buena, porque el MVP trata un mínimo de datos personales y no tiene costo extra.
* Mala, porque el onboarding tiene más fricción. Mitigación: formularios con validación y ayuda contextual (F6-T02).
* La fase B requiere aviso, autorización, minimización (descartar datos de socios y representantes que no se necesitan) y redacción antes de enviar al LLM, según `docs/legal/tratamiento-datos.md`. Pasar a B es una tarea nueva del plan y no requiere otro ADR, salvo que cambien las condiciones legales.
* C (RUES) se reevalúa con clientes que paguen; sería una nueva decisión 🔴 por costo.

### Confirmación

F6-T02 implementa la captura manual sin campos de datos personales de socios.

## Pros y contras de las opciones

### A

* Buena, porque cuesta cero y trata pocos datos personales.
* Mala, porque da más fricción.

### B

* Buena, porque el onboarding es rápido y sirve de demo de IA.
* Mala, porque trata datos personales y los transfiere al LLM.

### C

* Buena, porque usa datos oficiales.
* Mala, porque tiene un costo y una API sin verificar.

## Más información

[D-014 en PENDIENTES.md](../PENDIENTES.md#d-014--cómo-se-obtiene-el-perfil-rup-de-la-empresa).
