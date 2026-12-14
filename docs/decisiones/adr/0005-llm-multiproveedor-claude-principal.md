---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-004
---

# LLM multi-proveedor con capa de abstracción y Claude como proveedor principal

## Contexto y planteamiento del problema

El motor de IA extrae requisitos de pliegos largos en español jurídico, razona el score de compatibilidad con citas y necesita embeddings. Importan la calidad en español, el contexto largo, las salidas estructuradas, el caché de prompts, el costo por pliego y la Ley 1581 (transferencia internacional de datos).

## Factores de decisión

* Calidad medible con un conjunto dorado de evals.
* Costo por pliego.
* Evitar el lock-in.
* Ley 1581: el perfil de la empresa puede contener datos personales.
* Posible conflicto de interés: quien recomendó es Claude.

## Opciones consideradas

* A — Anthropic Claude (API directa)
* B — OpenAI
* C — Google Gemini
* D — Multi-proveedor con capa de abstracción

## Resultado de la decisión

Opción elegida: "**D — Multi-proveedor con capa de abstracción (`LlmClient`), Claude como principal; el proveedor de embeddings lo deciden las evals**", porque permite medir con datos, cambiar de modelo sin reescribir y contar una historia de portafolio basada en evals.

### Consecuencias

* Buena, porque cambiar de modelo o proveedor es un cambio de adaptador más un rerun de evals.
* Buena, porque mitiga el conflicto de interés: la elección se valida con métricas.
* Mala, porque hay algo más de código y pruebas (adaptadores, pruebas de contrato).
* Pendiente 🟡: el proveedor de embeddings queda como provisional hasta las evals de F5.
* Ley 1581: antes de enviar datos del perfil de empresa al proveedor hay que documentar la transferencia internacional en `docs/legal/tratamiento-datos.md` (F1-T10).

### Confirmación

F5-T04 define `LlmClient` y `EmbeddingStore`; el dominio no importa ningún SDK de proveedor. F5-T08 compara modelos con el conjunto dorado antes de fijar el modelo de producción.

## Pros y contras de las opciones

### A — Claude

* Buena, porque es fuerte en documentos largos, citas y caché de prompts.
* Mala, porque los embeddings vienen de otro proveedor.

### B — OpenAI

* Buena, porque tiene un ecosistema amplio y embeddings propios.
* Mala, porque depende de un solo proveedor.

### C — Gemini

* Buena, porque ofrece contexto muy largo y buen precio.
* Mala, porque la API varía entre versiones.

### D — Multi-proveedor

* Buena, porque es reversible y se decide con evals.
* Mala, porque requiere más código.

## Más información

[D-004 en PENDIENTES.md](../PENDIENTES.md#d-004--proveedor-de-llm).
