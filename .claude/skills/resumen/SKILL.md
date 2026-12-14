---
name: resumen
description: Resume para Santiago el estado de Licita - qué se hizo recientemente, en qué fase va el plan, qué tareas están bloqueadas y por qué decisión, y qué decisiones 🔴 esperan su respuesta. Úsala cuando Santiago pregunte por el estado, el progreso o qué falta.
---

# Resumen del proyecto

## Fuentes
- `git log --oneline -20` y `git branch` (ramas sin fusionar).
- `docs/PLAN.md`: tareas `[x]`, `[~]`, `[ ]` y `[BLOQUEADA por …]` por fase.
- `docs/decisiones/PENDIENTES.md`: pendientes (y si alguna ya tiene respuesta sin aplicar), provisionales 🟡.
- `docs/decisiones/adr/`: ADR más recientes.
- `docs/seguridad/`: último informe de auditoría y hallazgos abiertos.

## Formato de la respuesta (en el chat, no en un archivo)

```
## Estado de Licita — AAAA-MM-DD

**Fase actual:** <n. nombre> · Progreso global: X/Y tareas (Z %)

### ✅ Hecho recientemente
- <tarea / commit> (máx. 6)

### 🚧 En curso
- <tarea [~] y rama>

### ⛔ Bloqueado
| Decisión | Tema | Tareas bloqueadas |
|---|---|---|

### 🔴 Decisiones que esperan tu respuesta (ordenadas por cuántas tareas desbloquean)
1. **D-NNN — Título** · Recomendación: <opción> · Desbloquea N tareas

### 🟡 Provisionales que conviene revisar
### 🔐 Seguridad: hallazgos abiertos Críticos/Altos
### ▶️ Siguiente paso sugerido
```

## Reglas
- Sé breve: lo que Santiago necesita para decidir y desbloquear.
- Si alguna decisión tiene respuesta pero no se aplicó, dilo y sugiere `/aplicar-decisiones`.
- No modifiques archivos.
