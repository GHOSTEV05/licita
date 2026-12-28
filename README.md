# Licita

SaaS con IA que ayuda a pymes colombianas a encontrar procesos de contratación pública en **SECOP II**, analizar pliegos PDF, extraer requisitos habilitantes y de experiencia, calcular su compatibilidad con el perfil de la empresa (con explicación y citas) y recibir alertas de oportunidades.

## Estado

🚧 **MVP en construcción** (demo para el 10 de enero de 2027). El stack está decidido en los [ADR](docs/decisiones/adr/); las decisiones abiertas están en [docs/decisiones/PENDIENTES.md](docs/decisiones/PENDIENTES.md).

## Desarrollo

Requisitos: Node.js 26 (ver `.nvmrc`). Node ejecuta TypeScript directamente, sin paso de compilación.

```sh
npm install          # instala todos los paquetes del monorepo (npm workspaces)
npm run check        # formato, lint, typecheck y verificación de fixtures
npm run db:setup     # PostgreSQL + pgvector en Docker (127.0.0.1:55432), migraciones y empresa de ejemplo
npm run ingest -w @licita/api                          # ingesta incremental: continúa desde la última ejecución completa
npm run ingest -w @licita/api -- --since 2026-12-01   # o desde una fecha (procesos de TI de los datos abiertos de SECOP II)
npm run dev -w @licita/api   # API en http://127.0.0.1:3001 (GET /health)
npm run dev -w @licita/web   # Web en http://127.0.0.1:3000 (búsqueda en /, ficha en /procesos/<id>, perfil en /perfil, diseño en /diseno)
npm run build:web && npm run test:e2e   # compilación y pruebas de accesibilidad con Playwright y axe
```

Pruebas de integración con la base de datos (opcionales en local, siempre en el CI):

```sh
docker compose exec db createdb -U licita licita_test
TEST_DATABASE_URL=postgres://licita:licita@127.0.0.1:55432/licita_test npm test
```

Use `npm test` y no `npx vitest` directamente: en Windows, si la terminal abre la carpeta como `c:\…` (minúscula), Vitest 5 falla con «reading 'config'»; `scripts/run-vitest.mjs` lo evita.

Para revisar un pliego descargado: `npm run pdf:inspect -w @licita/api -- <archivo.pdf> [--json <salida.json>]` (páginas, secciones y si requiere OCR). Guarde la salida fuera del repositorio.

| Carpeta | Contenido |
|---|---|
| `apps/api` | API Fastify (ADR-0002) |
| `apps/web` | Aplicación web Next.js (ADR-0003) |
| `packages/domain` | Modelo de dominio sin dependencias de infraestructura |
| `fixtures/secop` | Respuestas reales de SECOP II, redactadas (ADR-0021) |
| `scripts` | Utilidades de mantenimiento |

`apps/web` contiene la aplicación web (Next.js 16, ADR-0003) con el sistema de diseño accesible, la búsqueda de procesos, la ficha del proceso (carga del pliego, análisis y compatibilidad con citas) y el perfil editable de la empresa de ejemplo. La web necesita la API en ejecución; las pruebas e2e levantan una API con el perfil en memoria y procesos y análisis ficticios, sin PostgreSQL.

## Demo con Docker

Solo hace falta Docker (con Compose v2; en Linux, Docker Engine 28 o superior, que no publica puertos de `127.0.0.1` a la red local). Levanta PostgreSQL, aplica las migraciones y la empresa de ejemplo, y arranca la API, el trabajador de la cola y la web, cada uno en su contenedor:

```sh
npm run demo:up      # = docker compose --profile demo up -d --build --wait  → web en http://127.0.0.1:3000
npm run demo:logs    # registros de la API, el trabajador y la web
docker compose --profile demo run --rm worker node src/cli/ingest.ts --since 2026-12-01   # cargar procesos de SECOP II
npm run demo:down    # detiene y borra los contenedores; los datos y los PDF quedan en sus volúmenes
```

- El proveedor de IA es `fake` (sin gasto). Para usar Claude, exporte `DEMO_LLM_PROVIDER=anthropic`, `DEMO_LLM_MODEL_ANALYSIS` y `DEMO_ANTHROPIC_API_KEY` antes de `demo:up` (ver `.env.example`). Llevan el prefijo `DEMO_` para que las variables `LLM_*` de un `.env` local no activen el gasto en la demo sin querer. La clave solo llega a la API y al trabajador; la migración y la web no la reciben.
- Solo la web publica puerto, y solo en `127.0.0.1`. La API escucha en la red privada de Compose (opt-in `API_ALLOW_NON_LOOPBACK=true`, solo en contenedores) y no publica puerto; acepta `Host: api` además de loopback (`API_ALLOWED_HOSTS`).
- Los análisis van a la cola (`ANALYSIS_EXECUTION=queue`) y los ejecuta el trabajador. Los PDF cargados quedan en el volumen `licita-pliegos`.
- `demo:up` usa el mismo servicio `db` que `npm run db:setup`. Si ya corre `npm run dev`, cambie `LICITA_WEB_PORT` para evitar el choque en el puerto 3000.

## Documentación

- [Plan por fases](docs/PLAN.md)
- [Requisitos (SRS)](docs/requisitos/SRS.md), [arquitectura (C4)](docs/arquitectura/README.md), [modelo de amenazas](docs/seguridad/modelo-amenazas.md) y [fuentes de datos de SECOP](docs/datos/fuentes-secop.md)
- [Decisiones pendientes](docs/decisiones/PENDIENTES.md) y [ADR](docs/decisiones/adr/)
- [Caso de estudio técnico](docs/portafolio/caso-de-estudio.md) (problema, arquitectura, decisiones, evals, costos y lecciones)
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

## Hooks de Git (protección de secretos e historial)

Después de clonar, activa los hooks del repositorio:

```sh
git config core.hooksPath .githooks
```

- `pre-commit`: bloquea commits que incluyan archivos de secretos (variables de entorno, claves, credenciales).
- `pre-push`: revisa **todos** los commits que se van a subir y bloquea si alguno contiene secretos, si el push no es fast-forward (reescritura de historial) o si borra una rama remota.

Requiere Node.js. Si git falla durante la verificación, el hook bloquea (falla cerrado).
