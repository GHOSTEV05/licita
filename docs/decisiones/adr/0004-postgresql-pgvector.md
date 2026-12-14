---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-003
---

# PostgreSQL + pgvector como base de datos y vector store

## Contexto y planteamiento del problema

Licita guarda datos relacionales (empresas, usuarios, procesos, requisitos, suscripciones), embeddings de fragmentos de pliegos para RAG y necesita búsqueda de texto en español, con aislamiento por tenant. El volumen inicial es moderado.

## Factores de decisión

* Simplicidad operativa para una persona.
* Aislamiento multi-tenant.
* Búsqueda de texto completo en español.
* Habilidad transferible y disponibilidad en los proveedores de hosting.

## Opciones consideradas

* A — PostgreSQL + pgvector
* B — PostgreSQL + Qdrant
* C — Supabase (Postgres gestionado + pgvector + auth + storage)

## Resultado de la decisión

Opción elegida: "**A — PostgreSQL + pgvector**", porque usa una sola base con transacciones entre datos y vectores, búsqueda de texto en español, Row Level Security para multi-tenant y es la opción más transferible. El alojamiento lo fija [ADR-0009](0009-hosting-paas.md).

### Consecuencias

* Buena, porque hay un solo sistema que operar, respaldar y migrar.
* Buena, porque RLS refuerza el aislamiento entre tenants (ASVS L2, STRIDE).
* Mala, porque el rendimiento vectorial es menor que el de un motor dedicado a gran escala. No importa en el MVP, y migrar los vectores después es factible si el acceso pasa por la interfaz `EmbeddingStore`.

### Confirmación

Las pruebas de integración de F3-T04 levantan Postgres con la extensión pgvector; hay pruebas de RLS que verifican que un tenant no lee datos de otro.

## Pros y contras de las opciones

### A — PostgreSQL + pgvector

* Buena, porque es simple, ofrece RLS y búsqueda en español.
* Mala, porque escala menos en lo vectorial.

### B — PostgreSQL + Qdrant

* Buena, porque ofrece filtros potentes y búsqueda híbrida.
* Mala, porque obliga a sincronizar y operar dos sistemas.

### C — Supabase

* Buena, porque permite arrancar muy rápido.
* Mala, porque acopla el proyecto a la plataforma.

## Más información

[D-003 en PENDIENTES.md](../PENDIENTES.md#d-003--base-de-datos-y-vector-store).
