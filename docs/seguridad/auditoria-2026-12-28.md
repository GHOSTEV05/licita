# Auditoría de seguridad: 2026-12-28

| Campo | Valor |
|---|---|
| Fecha | 2026-12-28 |
| Alcance | Integración de las 12 ramas pendientes en `chore/integrar-ramas-pendientes` (commit bb13d9c, PR #2): cola y trabajador (ADR-0032), análisis, carga del PDF y hooks de `.githooks/` y `.claude/hooks/`. |
| Auditor | Subagente `auditor-seguridad` (solo lectura) |
| Estándares | STRIDE, OWASP ASVS 4.0.3 nivel 2, OWASP Top 10, OWASP Top 10 for LLM Applications |
| Resultado | Riesgo global **medio-bajo**. **No se perdió ninguna corrección previa al integrar:** SEC-001 a SEC-113, UML-02, UML-03 y UML-10 siguen presentes y conectadas. Hallazgos nuevos: 1 medio, 4 bajos y 3 informativos. Ninguno expone contenido del pliego. |

## 1. Hallazgos y estado

| ID | Severidad | Hallazgo | Estado | Corrección |
|---|---|---|---|---|
| SEC-114 | Media | `.githooks/verificar-secretos.mjs` leía las rutas sin `-z`. Con `core.quotePath=true`, git las devuelve entre comillas y con escapes octales cuando tienen caracteres no ASCII, y las expresiones regulares no las reconocían. Verificado: `configuración/.env`, `secrets/clave-ñ.txt` y `llave-ñ.pem` pasaban pre-commit y pre-push. | ✅ Corregido | `rutasGit()` usa `-z` y `core.quotePath=false`. La prueba de regresión `test/hooks/verificar-secretos.test.ts` falla con el hook anterior. |
| SEC-115 | Baja | Los hooks solo revisan nombres de archivo, no el contenido. Una clave `sk-ant-…` pegada en un `.md` o en un fixture pasa por pre-commit y por pre-push. | ✅ Corregido | pre-commit revisa el diff del índice y pre-push el contenido de cada commit que se sube (`git log -p -m`), con patrones de alta precisión (Anthropic, PEM, AWS, GitHub, Slack); el mensaje nombra el archivo y el tipo de clave, nunca la clave. Pruebas en `test/hooks/verificar-secretos.test.ts`; sin falsos positivos en todo el historial. |
| SEC-116 | Baja | `.claude/hooks/proteger-secretos.mjs` compara tokens exactos: `--forc` y `--no-veri`, abreviaturas que git acepta, pasan sin detectarse. Tampoco bloquea `commit-tree` ni `update-ref`. | ✅ Corregido | Detecta las abreviaturas de `--force` y cualquier `--no-v…`, y bloquea por subcomando `commit-tree`, `update-ref`, `fast-import`, `replace` y `hash-object -w`. Pruebas en `test/hooks/proteger-secretos.test.ts`. |
| SEC-117 | Baja | Para reutilizar un análisis se compara el modelo configurado con el que devuelve la API (`response.model`). Si el modelo configurado es un alias, nunca coinciden y no se reutiliza nada: cada `POST /analyses` llama otra vez al LLM. Posible, no verificado. | ✅ Corregido (PR #14) | `analyses.requested_model` guarda el modelo configurado al pedir el análisis y la reutilización compara por ese campo (`analysis-service.ts`); el cliente falso puede responder con otro id para probarlo (`fake-llm-client.ts`). |
| SEC-118 | Baja | En modo `queue` nada recupera un análisis atascado: si el trabajador muere, el proceso queda «already-running» hasta 4 h. Además, graphile reintenta hasta 3 veces llamando al LLM sin descontar del cupo, y no hay plazo por trabajo. | ◐ Parcial | Hecho en el tren (#18): la tarea `recuperar-analisis` marca los análisis huérfanos y `pruneFailed` limpia los trabajos agotados (`ANALYZE_MAX_ATTEMPTS = 3`). Falta: contar los reintentos o los tokens en el cupo y pasar un `AbortSignal` hasta el SDK. |
| SEC-119 | Info | La ingesta programada del trabajador (`cli/worker.ts:130`) descarta en silencio los errores por fila y de los procesos seguidos. | ✅ Corregido (PR #14) | La tarea de ingesta del trabajador (`worker/tasks.ts`) pasa `onRowError` y `onFollowError` con `safeErrorFields`, como `cli/ingest.ts`, y el resumen de la ingesta cuenta los procesos seguidos que fallaron (`followed_failed`). |
| SEC-120 | Info | El trabajador usa el perfil fijo de la empresa de ejemplo y su carga útil solo lleva `analysisId`. Es correcto con una sola empresa, pero hay que adaptarlo en F3-T06 (ADR-0031). | ⏳ Para F3-T06 | Agregar `company_id` en `analyses` y que `execute` y `get` lo lean de la fila. |
| SEC-121 | Info | `proteger-secretos.mjs` exige que `core.hooksPath` sea exactamente `.githooks`. Con una ruta absoluta equivalente, bloquea por error (falla cerrado). | ✅ Corregido | Compara la ruta resuelta de `core.hooksPath` con la carpeta `.githooks` de la copia: acepta una ruta relativa o absoluta y sigue fallando cerrado ante cualquier otra. |

Otros puntos: ~~`.env.example` no documenta `ANALYSIS_EXECUTION`, `WORKER_CONCURRENCY` ni `INGESTION_SCHEDULE`~~ (ya las documenta).

## 2. No verificado

- Qué `model` devuelve la API real cuando se configura un alias (SEC-117).
- CVE de `graphile-worker` y de las demás dependencias.
- Si la *push protection* de GitHub está activa en el repositorio.

## 3. Auditoría de la demo con Docker (PR #16)

Revisión de `Dockerfile`, `docker-compose.yml` y la configuración de red de la API para la demo con Docker (F3-T07). Las correcciones van en el PR #17.

| ID | Severidad | Hallazgo | Estado | Corrección |
|---|---|---|---|---|
| SEC-122 | Media | En Linux, Docker Engine anterior a la versión 28 deja llegar desde la red local a puertos ligados a `127.0.0.1` y a puertos no publicados por la IP del bridge. | ✅ Documentado | El README y `docker-compose.yml` exigen Docker Engine 28 o posterior y advierten no ejecutar la demo con datos reales en redes no confiables. |
| SEC-123 | Baja | El servicio `migrate` heredaba la clave de IA y el token de SODA, y no tenía límites de memoria ni el endurecimiento de los demás contenedores. | ✅ Corregido | `migrate` solo recibe la base y el registro (`*db-env`), con `mem_limit` y `memswap_limit` de 512m y el ancla `*hardening` (solo lectura, `no-new-privileges`, `cap_drop: ALL`). |
| SEC-124 | Baja | Un `.env` local con `LLM_PROVIDER=anthropic` activaba el proveedor de pago dentro de la demo y podía gastar créditos sin que se pidiera. | ✅ Corregido | La demo usa variables propias con prefijo `DEMO_` (`DEMO_LLM_PROVIDER`, `DEMO_LLM_MODEL_ANALYSIS`, `DEMO_ANTHROPIC_API_KEY`), con `fake` por defecto. |
| SEC-125 | Baja | La imagen base `node:26-trixie-slim` se toma por etiqueta, sin digest fijado: una reconstrucción puede traer otra imagen. | 🟡 Abierto | Provisional registrada en PENDIENTES.md: fijar `@sha256:…` y que Dependabot lo actualice con el pipeline de imágenes (F8-T03). |
| SEC-126 | Baja | Los contenedores tenían `mem_limit` sin `memswap_limit`, así que podían usar swap por encima del límite. | ✅ Corregido | Cada servicio de la app fija `memswap_limit` igual a su `mem_limit`. |
| SEC-127 | Baja | `API_ALLOWED_HOSTS` aceptaba direcciones IP y nombres numéricos, lo que debilitaba la defensa de la cabecera `Host` (AM-20). | ✅ Corregido | `apps/api/src/config.ts` rechaza en `API_ALLOWED_HOSTS` los literales IP (`isIP`) y los nombres cuya última etiqueta es numérica (RFC 1123 §2.1). |
| SEC-128 | Info | El trabajador no tiene healthcheck: un proceso colgado (vivo pero sin avanzar) no se detecta. | 🟡 Abierto | Provisional registrada en PENDIENTES.md: sin puerto HTTP, Docker solo lo reinicia si el proceso cae. |
| SEC-129 | Info | Con `API_ALLOW_NON_LOOPBACK=true` la API escuchaba fuera de loopback sin ninguna advertencia. | ✅ Corregido | `apps/api/src/server.ts` registra una advertencia al arrancar fuera de loopback. |
