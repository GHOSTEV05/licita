---
name: auditoria
description: Lanza el subagente auditor-seguridad (solo lectura) sobre los cambios recientes (diff de la rama o últimos commits) para revisarlos contra STRIDE, OWASP ASVS L2, OWASP Top 10, OWASP LLM Top 10 y Ley 1581, y guarda el informe en docs/seguridad/. Úsala antes de fusionar cambios que toquen autenticación, datos, IA, pagos o infraestructura, o cuando se pida una auditoría.
argument-hint: "[rango git o ruta opcional, p. ej. main..HEAD o src/ingesta]"
---

# Auditoría de seguridad

Alcance pedido: $ARGUMENTS

## Pasos

1. Determina el alcance:
   - Si se pasó un rango o ruta, úsalo.
   - Si no: en una rama distinta de `main` → `main...HEAD`; en `main` → últimos commits desde la última auditoría (busca la fecha del último `docs/seguridad/auditoria-*.md`) o, si no hay, los últimos 10 commits.
2. Obtén la lista de archivos y el diff (`git diff --stat`, `git diff <rango>`). Si el diff es enorme, agrupa por módulo.
3. Lanza el subagente **`auditor-seguridad`** con: el rango, la lista de archivos, el contexto del producto (una línea), y la instrucción de leer `docs/seguridad/` existente (modelo de amenazas, ASVS) para no repetir hallazgos ya aceptados.
4. Guarda el informe tal cual en `docs/seguridad/auditoria-AAAA-MM-DD.md` (si existe, sufijo `-2`, `-3`…), con cabecera: fecha, alcance (rango y commits), auditor, estándares aplicados.
5. Si hay hallazgos **Críticos o Altos**: agrégalos como tareas nuevas en `docs/PLAN.md` (fase actual) con ID y enlace al informe. No los corrijas dentro de esta skill.
6. Commit: `docs(seguridad): informe de auditoría AAAA-MM-DD`. Sube la rama con `git push -u origin <rama>`; Santiago fusiona el pull request.
7. Informa: riesgo global, número de hallazgos por severidad, tareas creadas, ruta del informe.
