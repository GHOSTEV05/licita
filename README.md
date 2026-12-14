# Licita

SaaS con IA que ayuda a pymes colombianas a encontrar procesos de contratación pública en **SECOP II**, analizar pliegos PDF, extraer requisitos habilitantes y de experiencia, calcular su compatibilidad con el perfil de la empresa (con explicación y citas) y recibir alertas de oportunidades.

## Estado

🚧 **Fase 0: configuración.** Todavía no hay código de producto. Las decisiones de stack, proveedor LLM, nube, precios y otras están pendientes en [docs/decisiones/PENDIENTES.md](docs/decisiones/PENDIENTES.md).

## Documentación

- [Plan por fases](docs/PLAN.md)
- [Decisiones pendientes](docs/decisiones/PENDIENTES.md) y [ADR](docs/decisiones/adr/)
- [Guía para Claude y estándares](CLAUDE.md)

## Trabajo con Claude Code

Abre esta carpeta como raíz en VS Code o en la terminal y usa:

| Comando | Qué hace |
|---|---|
| `/resumen` | Qué se hizo, qué está bloqueado y qué decisiones esperan |
| `/siguiente-tarea` | Implementa la siguiente tarea no bloqueada del plan |
| `/aplicar-decisiones` | Convierte tus respuestas en `PENDIENTES.md` en ADR y desbloquea tareas |
| `/registrar-decision` | Registra una nueva decisión 🔴 |
| `/diagrama-uml <tema>` | Genera o actualiza un diagrama PlantUML |
| `/auditoria` | Revisión de seguridad de los cambios recientes |

Para responder una decisión, edita su campo **«Decisión de Santiago:»** en `PENDIENTES.md` y ejecuta `/aplicar-decisiones`.
