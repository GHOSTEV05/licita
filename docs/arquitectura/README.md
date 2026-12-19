# Arquitectura de Licita

La descripción completa de la arquitectura (secciones 1 a 5 de arc42, ISO/IEC/IEEE 42010) está en [arc42.md](arc42.md).

> Estado: **MVP 10-ene**. Las secciones 1 a 5 de arc42 están en [arc42.md](arc42.md) (F2-T01); las secciones 6 a 12 son la tarea F2-T11. Este índice reúne los diagramas.

## Vistas C4

| Nivel | Diagrama | Fuente |
|---|---|---|
| 1 — Contexto | ![Contexto](diagramas/c4-contexto.svg) | [c4-contexto.puml](diagramas/c4-contexto.puml) |
| 2 — Contenedores | ![Contenedores](diagramas/c4-contenedores.svg) | [c4-contenedores.puml](diagramas/c4-contenedores.puml) |
| 3 — Componentes de la API | ![Componentes de la API](diagramas/c4-componentes-api.svg) | [c4-componentes-api.puml](diagramas/c4-componentes-api.puml) |

## Vistas UML 2.5.1 (F2-T03)

| Vista | Diagrama | Fuente |
|---|---|---|
| Casos de uso | ![Casos de uso](diagramas/uml-casos-de-uso.svg) | [uml-casos-de-uso.puml](diagramas/uml-casos-de-uso.puml) |
| Clases del dominio | ![Clases del dominio](diagramas/uml-clases-dominio.svg) | [uml-clases-dominio.puml](diagramas/uml-clases-dominio.puml) |
| Secuencia del análisis del pliego | ![Secuencia del análisis](diagramas/uml-secuencia-analisis.svg) | [uml-secuencia-analisis.puml](diagramas/uml-secuencia-analisis.puml) |
| Estados del análisis | ![Estados del análisis](diagramas/uml-estados-analisis.svg) | [uml-estados-analisis.puml](diagramas/uml-estados-analisis.puml) |
| Estados del proceso en Licita | ![Estados del proceso](diagramas/uml-estados-proceso.svg) | [uml-estados-analisis.puml](diagramas/uml-estados-analisis.puml) (segundo bloque) |

Qué muestra cada uno, de qué código sale y las diferencias encontradas con la documentación (UML-01 a UML-11): [uml-notas.md](diagramas/uml-notas.md).

Los SVG se generan desde los `.puml` con la imagen oficial de PlantUML (sin enviar nada a servicios externos):

```bash
cd docs/arquitectura/diagramas
docker run --rm -v "$PWD:/data" plantuml/plantuml -tsvg -failfast2 /data/*.puml
```

En Git Bash para Windows: `MSYS_NO_PATHCONV=1` y `$(pwd -W)` en lugar de `$PWD`.

## Decisiones reflejadas en los diagramas

| Elemento | Decisión |
|---|---|
| API en Node.js + TypeScript + Fastify con puertos y adaptadores | [ADR-0002](../decisiones/adr/0002-backend-node-typescript-fastify.md) |
| Next.js solo como frontend | [ADR-0003](../decisiones/adr/0003-frontend-nextjs.md) |
| PostgreSQL + pgvector (pgvector sin uso en el MVP: no hay embeddings) | [ADR-0004](../decisiones/adr/0004-postgresql-pgvector.md) |
| `LlmClient` con Claude como principal; `FakeLlmClient` en pruebas | [ADR-0005](../decisiones/adr/0005-llm-multiproveedor-claude-principal.md), D-027 |
| Almacén S3-compatible en la nube; disco local en la demo | [ADR-0009](../decisiones/adr/0009-hosting-paas.md), 🟡 provisional (ver abajo) |
| Langfuse con redacción estricta, opcional en el MVP | [ADR-0010](../decisiones/adr/0010-observabilidad-llm-langfuse.md), [ADR-0018](../decisiones/adr/0018-langfuse-nube-redaccion-estricta.md) |
| Citas con fragmento y enlace a SECOP; sin redistribuir el PDF | [ADR-0020](../decisiones/adr/0020-citas-fragmento-enlace-secop.md) |
| Sin descarga automática del PDF: el usuario lo sube | [fuentes-secop.md §5](../datos/fuentes-secop.md#5-documentos-y-pdf-del-pliego), D-028 |

**Notas de modelado:**
- El **motor de IA** es un módulo dentro del proceso de la API. Se dibuja como contenedor aparte porque ADR-0002 prevé moverlo a un worker (incluso en Python) si las evals lo exigen, y porque concentra los riesgos de costo y de prompt injection que analiza el STRIDE (F2-T05).
- La **ingesta** comparte el código de la API, pero se ejecuta como un comando aparte. En el MVP se lanza a mano; la ejecución programada y la detección de adendas son F4-T06.
- El **inicio de sesión** no aparece porque está fuera del MVP (F6-T07): la demo usa una empresa de ejemplo.
