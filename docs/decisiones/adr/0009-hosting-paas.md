---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-008
---

# Hosting en PaaS (Railway/Render) con Postgres gestionado y almacenamiento S3-compatible

## Contexto y planteamiento del problema

El presupuesto inicial es bajo, opera una sola persona y las cargas son: API, workers de ingesta/IA con colas, Postgres con pgvector y almacenamiento de PDFs. También interesa mostrar infraestructura como código y CI/CD.

## Factores de decisión

* Costo inicial y tiempo de operación.
* Facilidad para migrar más adelante.
* Valor para el CV.
* Ley 1581: ubicación de los datos.

## Opciones consideradas

* A — AWS
* B — GCP
* C — PaaS: Railway o Render + Postgres gestionado (Neon/Supabase) + S3-compatible
* D — Vercel + Fly.io

## Resultado de la decisión

Opción elegida: "**C — PaaS (Railway/Render) + Postgres gestionado + almacenamiento S3-compatible, en contenedores e IaC para migrar a AWS después**".

### Consecuencias

* Buena, porque es barato y rápido para el MVP.
* Buena, porque los contenedores y la IaC hacen razonable migrar a AWS.
* Mala, porque da menos control y puede encarecerse al escalar.
* 🟡 Provisionales derivadas: la elección concreta entre Railway y Render, y entre Neon y Supabase para Postgres (debe soportar pgvector, según [ADR-0004](0004-postgresql-pgvector.md)), se toma en F3-T07 con el criterio de menor costo.
* No se crean cuentas ni recursos de pago sin acción de Santiago.
* Ley 1581: documentar la región de los datos en `docs/legal/tratamiento-datos.md`.

### Confirmación

F3-T07: la app corre desde imágenes de contenedor reproducibles y la configuración del entorno está versionada.

## Pros y contras de las opciones

### A — AWS

* Buena, porque es el estándar y vale mucho en el CV.
* Mala, porque tiene un costo y una curva mayores.

### B — GCP

* Buena, porque Cloud Run escala a cero.
* Mala, porque tiene menos demanda local.

### C — PaaS

* Buena, porque es barato y simple.
* Mala, porque da menos control.

### D — Vercel + Fly

* Buena, porque ofrece una gran DX.
* Mala, porque obliga a manejar dos proveedores.

## Más información

[D-008 en PENDIENTES.md](../PENDIENTES.md#d-008--nube--hosting).
