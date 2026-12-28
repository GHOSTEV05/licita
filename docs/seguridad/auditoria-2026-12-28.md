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
| SEC-117 | Baja | Para reutilizar un análisis se compara el modelo configurado con el que devuelve la API (`response.model`). Si el modelo configurado es un alias, nunca coinciden y no se reutiliza nada: cada `POST /analyses` llama otra vez al LLM. Posible, no verificado. | ⏳ Pendiente | Guardar `requestedModel` y reutilizar por ese campo; agregar una prueba con un falso que devuelva otro id. |
| SEC-118 | Baja | En modo `queue` nada recupera un análisis atascado: si el trabajador muere, el proceso queda «already-running» hasta 4 h. Además, graphile reintenta hasta 3 veces llamando al LLM sin descontar del cupo, y no hay plazo por trabajo. | ✅ Corregido | `recuperar-analisis` (cada 5 min) marca `interrupted` los análisis sin trabajo vivo o «en-proceso» hace más de 45 min. Antes de llamar al LLM se guarda `llm_called_at` (migración 0009): un reintento que la encuentra deja el análisis `interrupted` sin volver a llamar, así que cada análisis del cupo gasta como mucho un intento. Plazo por trabajo `ANALYSIS_TIMEOUT_MINUTES` (🟡 20, máximo 40) y `AbortSignal` (plazo + apagado del trabajador) hasta `messages.parse` del SDK. Pruebas en `test/analysis-queue.integration.test.ts`, `test/llm-client.test.ts`, `test/pliego-analyzer.test.ts` y `test/worker-tasks.test.ts`. |
| SEC-119 | Info | La ingesta programada del trabajador (`cli/worker.ts:130`) descarta en silencio los errores por fila y de los procesos seguidos. | ⏳ Pendiente | Pasar `onRowError` y `onFollowError` con `safeErrorFields`, como hace `cli/ingest.ts`. |
| SEC-120 | Info | El trabajador usa el perfil fijo de la empresa de ejemplo y su carga útil solo lleva `analysisId`. Es correcto con una sola empresa, pero hay que adaptarlo en F3-T06 (ADR-0031). | ⏳ Para F3-T06 | Agregar `company_id` en `analyses` y que `execute` y `get` lo lean de la fila. |
| SEC-121 | Info | `proteger-secretos.mjs` exige que `core.hooksPath` sea exactamente `.githooks`. Con una ruta absoluta equivalente, bloquea por error (falla cerrado). | ✅ Corregido | Compara la ruta resuelta de `core.hooksPath` con la carpeta `.githooks` de la copia: acepta una ruta relativa o absoluta y sigue fallando cerrado ante cualquier otra. |

Otros puntos: `.env.example` no documenta `ANALYSIS_EXECUTION`, `WORKER_CONCURRENCY` ni `INGESTION_SCHEDULE`.

## 2. No verificado

- Qué `model` devuelve la API real cuando se configura un alias (SEC-117).
- CVE de `graphile-worker` y de las demás dependencias.
- Si la *push protection* de GitHub está activa en el repositorio.
