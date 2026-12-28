---
name: aplicar-decisiones
description: Aplica las decisiones que Santiago ya respondió en docs/decisiones/PENDIENTES.md - crea un ADR formato MADR por cada una en docs/decisiones/adr/, mueve la entrada a Resueltas, desbloquea las tareas en docs/PLAN.md, hace commit y continúa con la siguiente tarea. Úsala cuando Santiago diga que respondió decisiones.
---

# Aplicar decisiones de Santiago

## Pasos

1. Lee `docs/decisiones/PENDIENTES.md` y localiza las entradas de `## Pendientes` cuyo campo **«Decisión de Santiago:»** tenga texto fuera del comentario HTML.
2. Si ninguna tiene respuesta, dilo en una línea y muestra las pendientes (ID + título). Termina.
3. Para cada respuesta:
   - **Si es ambigua** (no identifica una opción, contradice otra decisión, o pide algo fuera de las opciones sin suficiente detalle): **no la apliques**; anota tu pregunta concreta y sigue con las demás.
   - Crea una rama `docs/adr-d-NNN` (o una sola rama `docs/adr-decisiones-AAAA-MM-DD` si son varias).
   - Calcula el siguiente número de ADR (`NNNN` = mayor existente en `docs/decisiones/adr/` + 1).
   - Crea `docs/decisiones/adr/NNNN-<titulo-kebab>.md` a partir de `0000-plantilla-madr.md`: estado `aceptado`, fecha de hoy, «decisores: Santiago», contexto y opciones tomadas de la entrada, resultado = la opción elegida con su justificación (las palabras de Santiago + la argumentación), consecuencias positivas/negativas, y «Más información» con enlace a `D-NNN`.
   - Mueve la entrada completa de `## Pendientes` a `## Resueltas`, cambia su estado a `✅ Resuelta → [ADR-NNNN](adr/NNNN-...md)`.
   - En `docs/PLAN.md`, quita `D-NNN` de cada `[BLOQUEADA por …]`; si la lista queda vacía, elimina la marca completa.
   - Si la decisión vuelve obsoleta alguna decisión 🟡 provisional, anótalo.
4. Actualiza la tabla de resumen de `PENDIENTES.md` y el índice `docs/decisiones/adr/README.md`.
5. Commit: `docs(decisiones): registrar ADR-NNNN <título>` (uno por ADR o uno agrupado). Sube la rama con `git push -u origin <rama>` e indica a Santiago el enlace para abrir el pull request. No fusiones a `main`.
6. Informa: decisiones aplicadas → ADR, tareas desbloqueadas, preguntas pendientes por ambigüedad.
7. Continúa ejecutando el flujo de `/siguiente-tarea`.

## Reglas
- Nunca cambies lo que Santiago escribió; si quieres matizar, hazlo en la sección de consecuencias del ADR.
- Nunca marques como resuelta una decisión sin respuesta.
