---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-002
---

# Frontend en Next.js (React + TypeScript), usado solo como frontend

## Contexto y planteamiento del problema

La UI necesita onboarding del perfil de empresa, búsqueda con filtros, un detalle con requisitos y citas navegables al PDF, páginas públicas indexables (landing y precios) y cumplir WCAG 2.2 AA. ¿Con qué framework la construimos?

## Factores de decisión

* SEO de las páginas públicas para captar clientes.
* Demanda laboral y valor para el portafolio.
* Ecosistema de componentes accesibles y visores de PDF.
* Separación clara con el backend de [ADR-0002](0002-backend-node-typescript-fastify.md).

## Opciones consideradas

* A — Next.js (React + TS)
* B — React + Vite (SPA) + landing estática aparte
* C — SvelteKit

## Resultado de la decisión

Opción elegida: "**A — Next.js (React + TS), usado solo como frontend**", porque resuelve la landing (SSR/SSG) y la app en un solo proyecto y es lo más valioso para el portafolio. La lógica de negocio vive en el backend.

### Consecuencias

* Buena, porque comparte TypeScript con el backend.
* Buena, porque permite páginas públicas indexables.
* Mala, porque el App Router y los server components añaden complejidad, y existe la tentación de mover lógica de negocio al frontend. Mitigación: el frontend solo consume la API OpenAPI; nada de acceso directo a la base de datos.

### Confirmación

Revisión en F6: ningún módulo del frontend importa el cliente de base de datos ni SDK de LLM; todas las llamadas pasan por la API.

## Pros y contras de las opciones

### A — Next.js

* Buena, porque ofrece SSR/SSG, alta demanda y un gran ecosistema.
* Mala, porque es complejo y puede mezclarse con el backend.

### B — React + Vite

* Buena, porque es simple.
* Mala, porque tiene SEO limitado y obliga a mantener dos proyectos.

### C — SvelteKit

* Buena, porque es productivo y ligero.
* Mala, porque tiene menos demanda y un ecosistema más pequeño.

## Más información

[D-002 en PENDIENTES.md](../PENDIENTES.md#d-002--stack-frontend).
