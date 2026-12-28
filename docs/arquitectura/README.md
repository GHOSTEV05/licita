# Arquitectura de Licita

La descripción completa de la arquitectura (las 12 secciones de arc42, con el marco de ISO/IEC/IEEE 42010) está en [arc42.md](arc42.md).

> Estado: **MVP 10-ene**. Secciones 1 a 5 (F2-T01), 10 (F2-T04) y 6 a 9, 11 y 12 (F2-T11, 2026-12-28). Este índice reúne los diagramas.

| Sección de arc42 | Contenido |
|---|---|
| [§1 a §4](arc42.md#1-introducción-y-metas) | Metas, restricciones, contexto y estrategia |
| [§5](arc42.md#5-vista-de-bloques-de-construcción) | Bloques de construcción (C4 niveles 2 y 3) |
| [§6](arc42.md#6-vista-de-ejecución) | Vista de ejecución: arranque, búsqueda y ficha, carga y análisis (en proceso y por la cola), ingesta, recuperación |
| [§7](arc42.md#7-vista-de-despliegue) | Vista de despliegue: demo local con Docker Compose y destino en PaaS (objetivo, no implementado) |
| [§8](arc42.md#8-conceptos-transversales) | Conceptos transversales |
| [§9](arc42.md#9-decisiones-de-arquitectura) | Decisiones de arquitectura (índice de los ADR) |
| [§10](arc42.md#10-requisitos-de-calidad) | Escenarios de calidad ISO/IEC 25010 |
| [§11](arc42.md#11-riesgos-y-deuda-técnica) | Riesgos y deuda técnica |
| [§12](arc42.md#12-glosario) | Glosario técnico |

## Vistas C4

| Nivel | Diagrama | Fuente |
|---|---|---|
| 1 — Contexto | ![Contexto](diagramas/c4-contexto.svg) | [c4-contexto.puml](diagramas/c4-contexto.puml) |
| 2 — Contenedores (con el trabajador de la cola) | ![Contenedores](diagramas/c4-contenedores.svg) | [c4-contenedores.puml](diagramas/c4-contenedores.puml) |
| 3 — Componentes de la API | ![Componentes de la API](diagramas/c4-componentes-api.svg) | [c4-componentes-api.puml](diagramas/c4-componentes-api.puml) |
| 3 — Componentes del trabajador de la cola | ![Componentes del trabajador](diagramas/c4-componentes-trabajador.svg) | [c4-componentes-trabajador.puml](diagramas/c4-componentes-trabajador.puml) |
| 3 — Componentes de la aplicación web | ![Componentes de la web](diagramas/c4-componentes-web.svg) | [c4-componentes-web.puml](diagramas/c4-componentes-web.puml) |

## Vistas de ejecución y despliegue (F2-T11)

| Vista | Diagrama | Fuente |
|---|---|---|
| Secuencia del análisis por la cola (ADR-0032) | ![Secuencia de la cola](diagramas/uml-secuencia-cola.svg) | [uml-secuencia-cola.puml](diagramas/uml-secuencia-cola.puml) |
| Despliegue de la demo local | ![Despliegue local](diagramas/uml-despliegue-local.svg) | [uml-despliegue.puml](diagramas/uml-despliegue.puml) (primer bloque) |
| Despliegue objetivo en PaaS (no implementado) | ![Despliegue en PaaS](diagramas/uml-despliegue-paas.svg) | [uml-despliegue.puml](diagramas/uml-despliegue.puml) (segundo bloque) |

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

Sin Docker, sirve el `.jar` oficial de PlantUML 1.2026.10 con Java y Graphviz (`java -jar plantuml.jar -tsvg -failfast2 *.puml`). Así se generaron los SVG de F2-T11 (2026-12-28); el trazado puede variar un poco con la versión de Graphviz.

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
| Sin descarga automática del PDF: el usuario lo sube | [fuentes-secop.md §5](../datos/fuentes-secop.md#5-documentos-y-pdf-del-pliego), [ADR-0029](../decisiones/adr/0029-pdf-carga-manual-asistida.md) |
| Cola del análisis en PostgreSQL con trabajador separado (graphile-worker 🟡) | [ADR-0032](../decisiones/adr/0032-cola-postgresql-con-trabajador.md) |
| Despliegue en PaaS, región EE. UU. (objetivo, no implementado) | [ADR-0009](../decisiones/adr/0009-hosting-paas.md), [ADR-0017](../decisiones/adr/0017-region-datos-eeuu.md) |

**Notas de modelado:**
- El **motor de IA** es un módulo que corre dentro de la API (`ANALYSIS_EXECUTION=in-process`) o dentro del trabajador (`queue`, ADR-0032). Se dibuja como contenedor aparte porque concentra los riesgos de costo y de prompt injection que analiza el STRIDE (F2-T05).
- La **ingesta** comparte el código de la API. Se lanza a mano (`npm run ingest`) o la programa el trabajador cada 6 h (🟡); detecta adendas de los procesos seguidos (F4-T06).
- El **trabajador** es el mismo paquete `@licita/api` con otro punto de entrada (`cli/worker.ts`).
- El **inicio de sesión** no aparece porque está fuera del MVP (F6-T07): la demo usa una empresa de ejemplo.
