---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-001
---

# Backend en Node.js + TypeScript con Fastify, con puertos y adaptadores

## Contexto y planteamiento del problema

El backend expone la API, ejecuta la ingesta de SECOP II, orquesta el motor de IA (parsing de PDF, embeddings, llamadas al LLM, scoring) y la facturación. ¿Qué lenguaje y framework usamos, sabiendo que es una decisión costosa de revertir?

## Factores de decisión

* Objetivo de Santiago de fortalecer Node/TypeScript.
* Madurez del ecosistema de IA, PDF, OCR y evals.
* Un solo lenguaje con el frontend y tipos compartidos.
* Velocidad de desarrollo para un MVP hecho por una persona.

## Opciones consideradas

* A — Node.js + TypeScript (Fastify o NestJS) para todo
* B — Python + FastAPI para todo
* C — Híbrido: API en Node/TS + worker de documentos/IA en Python

## Resultado de la decisión

Opción elegida: "**A con Fastify** (Node.js + TypeScript), con puertos y adaptadores para poder mover el procesamiento de PDF a un worker Python si las evals lo exigen", porque cumple el objetivo de aprendizaje, unifica el lenguaje con el frontend y deja abierta la evolución hacia la opción C sin reescribir.

### Consecuencias

* Buena, porque los tipos y esquemas (zod/JSON Schema) se comparten entre API, motor de IA y frontend.
* Buena, porque Fastify trabaja de forma nativa con JSON Schema, que encaja con el contrato OpenAPI 3.1.
* Mala, porque el parsing de PDF y el OCR en Node son menos maduros. Mitigación: el parser va detrás de un puerto `DocumentParser`, y las evals de F5 deciden si hace falta un adaptador en Python.
* Neutral: el ecosistema de evals en TS es más pequeño, así que el runner de evals (F5-T08) puede ser propio.

### Confirmación

Revisión de arquitectura en F2-T11 y F3-T01: el dominio no importa librerías de infraestructura, y el parsing de PDF y el LLM se acceden solo por interfaces.

## Pros y contras de las opciones

### A — Node.js + TypeScript

* Buena, porque cumple el objetivo de aprendizaje y usa un solo lenguaje.
* Mala, porque el PDF/OCR es menos maduro.

### B — Python + FastAPI

* Buena, porque tiene el mejor ecosistema de IA, PDF y evals.
* Mala, porque no cumple el objetivo de Node/TS y obliga a usar dos lenguajes con el frontend.

### C — Híbrido

* Buena, porque aprovecha lo mejor de cada ecosistema.
* Mala, porque añade complejidad operativa (dos runtimes y una cola) para un MVP de una persona.

## Más información

[D-001 en PENDIENTES.md](../PENDIENTES.md#d-001--stack-backend).
