---
name: siguiente-tarea
description: Toma la siguiente tarea no bloqueada de docs/PLAN.md, crea su rama, la implementa con pruebas, verifica test/lint/build, actualiza la documentación, hace commit con Conventional Commits y marca la tarea como hecha. Si aparece una decisión 🔴, la registra y salta a la siguiente tarea. Úsala para avanzar el proyecto de forma autónoma.
argument-hint: "[ID de tarea opcional, p. ej. F2-T03]"
---

# Siguiente tarea

Tarea solicitada (opcional): $ARGUMENTS

## 1. Elegir
- Lee `CLAUDE.md`, `docs/PLAN.md`, `docs/decisiones/PENDIENTES.md` y los ADR.
- Si se pasó un ID, usa esa tarea (si está bloqueada, dilo y termina). Si no, toma la **primera** tarea `- [ ]` sin `[BLOQUEADA …]`, en orden de fase, cuyas dependencias (`dep:`) estén hechas.
- Si no queda ninguna tarea desbloqueada, ejecuta el flujo de `/resumen` y termina.

## 2. Preparar
- `git status` debe estar limpio; si no, detente e informa.
- `git fetch origin` y parte de `origin/main` (si la tarea depende de una rama aún no fusionada, parte de esa rama y dilo en el informe) y crea la rama `<tipo>/<id-tarea>-<tema-corto>` (p. ej. `docs/f1-t01-lean-canvas`, `feat/f4-t02-cliente-secop`).
- Marca la tarea como en curso: `- [~]`.

## 3. Ejecutar
- Delega en el subagente adecuado según `CLAUDE.md §6` (analista-negocio, arquitecto, ingeniero-ia, qa, documentador) o hazlo tú.
- Antes de cada elección, clasifícala: 🔴 → ejecuta el flujo de `/registrar-decision`, marca esta tarea `[BLOQUEADA por D-NNN]`, deshaz/stashea lo que dependa de ella, vuelve a `main` y **reinicia en el paso 1**; 🟡 → default marcado `🟡 PROVISIONAL` y anotado en PENDIENTES.md; 🟢 → decide y anota en el commit.
- Código: con pruebas (unitarias como mínimo; integración si toca E/S). Documentos: según el estándar indicado en CLAUDE.md §4.

## 4. Verificar
- Ejecuta los scripts existentes de test, lint, typecheck y build. Todo debe pasar. Si algo falla y no lo puedes arreglar en un intento razonable, informa y deja la tarea `- [~]` con nota.
- Comprueba los criterios de aceptación de la tarea en PLAN.md uno por uno.
- Si la tarea toca seguridad (auth, datos, IA, pagos), ejecuta el flujo de `/auditoria` sobre la rama.

## 5. Cerrar
- Actualiza documentación afectada (delegando en `documentador` si son varios archivos) y diagramas si cambió el diseño.
- Marca la tarea `- [x]` en PLAN.md con la fecha.
- Commit(s) Conventional Commits en español: `feat(ingesta): …`, `docs(requisitos): …`, incluyendo en el cuerpo las decisiones 🟢 tomadas.
- **Solo si** todas las verificaciones pasaron: `git push -u origin <rama>` y da a Santiago el enlace del pull request que imprime GitHub. **No fusiones a `main`** (lo hace Santiago en GitHub). Nunca push forzado.
- Informa en ≤6 líneas: tarea, rama, archivos clave, verificación, decisiones registradas, siguiente tarea sugerida.
