---
name: registrar-decision
description: Registra una decisión 🔴 BLOQUEANTE en docs/decisiones/PENDIENTES.md con el formato oficial (ID D-NNN, contexto, 2-4 opciones con pros/contras, recomendación, qué bloquea y campo vacío para Santiago) y marca las tareas afectadas como bloqueadas en docs/PLAN.md. Úsala siempre que surja una decisión de stack, proveedor, datos, nube, pagos, precios, alcance, marca o cualquier cosa costosa de revertir o con impacto legal/económico.
argument-hint: "<tema de la decisión>"
---

# Registrar decisión 🔴

Tema: $ARGUMENTS

## Pasos

1. Lee `docs/decisiones/PENDIENTES.md`. Si ya existe una entrada (pendiente o resuelta) sobre el mismo tema, **no la dupliques**: referencia su ID, añade el nuevo contexto a esa entrada si aporta algo y termina.
2. Calcula el siguiente ID: el mayor `D-NNN` del archivo (pendientes y resueltas) + 1, con 3 dígitos.
3. Investiga lo necesario (código, docs, web si hace falta) para que las opciones sean reales y actuales. Incluye siempre las opciones que Santiago haya mencionado.
4. Inserta la entrada al final de la sección `## Pendientes`, con **exactamente** esta plantilla:

```markdown
### D-NNN — <Título corto>

- **Estado:** ⏳ Pendiente
- **Fecha:** AAAA-MM-DD
- **Categoría:** <stack | datos | IA | infraestructura | negocio | legal | pagos | marca>
- **Bloquea:** <IDs de tareas de PLAN.md, p. ej. F3-T01, F4-T02>

**Contexto**
<Por qué hay que decidir esto ahora, restricciones conocidas (presupuesto, aprendizaje de Santiago, Colombia, Ley 1581), y qué pasa si no se decide.>

**Opciones**

| # | Opción | Pros | Contras | Costo / reversibilidad |
|---|---|---|---|---|
| A | … | … | … | … |
| B | … | … | … | … |

**Recomendación de Claude:** <Opción X>, porque <razones concretas>. <Riesgos y cómo mitigarlos.>

**Decisión de Santiago:**
<!-- Escribe aquí la opción elegida (p. ej. "A") y cualquier matiz. Luego ejecuta /aplicar-decisiones. -->
```

5. En `docs/PLAN.md`, agrega ` [BLOQUEADA por D-NNN]` al final de cada tarea afectada (si ya tiene otro bloqueo, combínalos: `[BLOQUEADA por D-001, D-NNN]`).
6. Actualiza la tabla de resumen al inicio de `PENDIENTES.md`.
7. Informa en una línea: ID creado, título, tareas bloqueadas. Luego sigue con la siguiente tarea no bloqueada si estabas en medio de `/siguiente-tarea`.

## Reglas
- 2 a 4 opciones, nunca una sola. Pros y contras honestos.
- No implementes nada que presuponga una opción.
- No dejes texto en el campo «Decisión de Santiago» (solo el comentario HTML).
