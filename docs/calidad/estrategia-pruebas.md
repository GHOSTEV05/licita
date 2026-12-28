# Estrategia de pruebas de Licita (ISO/IEC/IEEE 29119)

> **Tarea:** F2-T09 · **Versión:** 0.1 (2026-12-19) · **Autor:** Claude (rol QA) · **Revisión:** pendiente de Santiago
> **Normas:**
> * ISO/IEC/IEEE 29119-2 (procesos de prueba).
> * ISO/IEC/IEEE 29119-3 (documentación: este documento cumple el papel de la *estrategia de pruebas* y del *plan de pruebas del proyecto* del MVP).
> * ISO/IEC/IEEE 29119-4 (técnicas de diseño).
> * Atributos de calidad de ISO/IEC 25010 según la [arc42 §10](../arquitectura/arc42.md#10-requisitos-de-calidad).
>
> **Estado que describe:** el código integrado del MVP al 2026-12-19: `feat/f6-t04-ficha` con `fix/auditoria-dominio`, `fix/sec-108-cola-pdf` y `chore/f6-t06-pruebas-e2e`.

## 1. Propósito y alcance

Esta estrategia define **qué se prueba, con qué técnica, en qué nivel, con qué datos y con qué criterio de salida**, para que el MVP (10 de enero de 2027) llegue a la demo con evidencia de calidad y no solo con funcionalidad.

Cubre:
- `packages/domain` (reglas deterministas);
- `apps/api` (Fastify, PostgreSQL, lector de PDF, motor de IA);
- `apps/web` (Next.js);
- las **evals** del motor de IA.

Fuera del MVP, y señalado en la §9: rendimiento con carga, pruebas dinámicas de seguridad (DAST) y pruebas de despliegue.

**Enfoque: pruebas basadas en riesgos** (29119-2, 6.2). El esfuerzo se reparte según la §2: donde un fallo hace perder una licitación al cliente o filtra datos, hay más niveles y técnicas que donde el daño es estético.

## 2. Riesgos de producto que guían las pruebas

La probabilidad (P) y el impacto (I) se califican como A (alta), M (media) o B (baja).

| ID | Riesgo | P | I | Cómo se mitiga con pruebas | Escenario |
|---|---|---|---|---|---|
| RP-01 | La IA extrae mal un requisito habilitante (umbral, comparador, experiencia) | A | A | Evals con el conjunto dorado; verificación de citas y anclaje de valores (unitarias); el veredicto lo dan reglas probadas con tablas de decisión | QS-01, QS-02 |
| RP-02 | Las reglas de compatibilidad dan un veredicto equivocado (SMMLV, UNSPSC, umbral mipyme, «no aplica») | M | A | Unitarias del dominio con particiones de equivalencia, valores límite y tablas de decisión; cobertura alta en `compatibility.ts` | QS-03 |
| RP-03 | Un pliego con prompt injection cambia el resultado | M | A | Unitarias del escape y la delimitación; casos envenenados en las evals | QS-12 |
| RP-04 | Un PDF hostil tumba la API (bomba de descompresión, bucle, cifrado) | M | M | Unitarias del lector con PDF generados (plazo, vigía de memoria, cola con tope) | QS-05 |
| RP-05 | Una empresa ve los datos de otra (cuando haya cuentas) | M | A | Integración por ruta con dos empresas; e2e de acceso por id ajeno | QS-10, QS-11 |
| RP-06 | El gasto del LLM se dispara (bucle, reintentos, repetición) | M | M | Integración de reutilización y límites; la suite nunca llama a la API real | QS-06, QS-07 |
| RP-07 | Un análisis queda colgado tras un reinicio | M | M | Integración de `recoverInterrupted`; con la cola (F3-T07), una prueba de reinicio | QS-08 |
| RP-08 | La interfaz no es accesible o confunde al usuario | M | M | e2e con axe en cada pantalla, a 320 px y solo con teclado; pruebas de mensajes | QS-16, QS-17 |
| RP-09 | La ingesta de SECOP se rompe por cambios en SODA | M | M | Unitarias del cliente SODA con fixtures; tolerancia a campos nuevos | RNF-012 |
| RP-10 | Se filtran datos personales o secretos al repositorio | B | A | `verify:fixtures`, gitleaks en el CI, `npm audit` | RNF-024, RNF-038 |

## 3. Niveles y tipos de prueba

| Nivel o tipo | Objeto | Herramienta | Dónde vive | Cuándo corre | Estado |
|---|---|---|---|---|---|
| **Unitarias** | Dominio puro (`packages/domain`): compatibilidad, citas, anclaje, extracción, UNSPSC, normalización de SECOP. Utilidades de la web | Vitest | `packages/domain/test`, `apps/web/src/**/*.test.ts` | Cada commit (hook) y en el CI | ✅ |
| **Componentes de la API** | Rutas con `app.inject`, lector de PDF con PDF generados por `pdf-lib`, analizador con `FakeLlmClient`, cliente SODA con fixtures | Vitest | `apps/api/test/*.test.ts` | Igual | ✅ |
| **Integración** | API + PostgreSQL real: carga del PDF, análisis atómico, búsqueda sin tildes, ingesta | Vitest con `TEST_DATABASE_URL` (base que termina en `_test`), archivos en serie | `apps/api/test/*.integration.test.ts` | CI (servicio `pgvector/pgvector:pg18`) y en local con Docker | ✅ |
| **Extremo a extremo y accesibilidad** | Web compilada + API real con perfil y procesos en memoria (`e2e-server.ts`); escritorio y móvil; axe WCAG 2.2 A/AA; 320 px; teclado; cabeceras y CSRF | Playwright + `@axe-core/playwright` | `apps/web/e2e/*.spec.ts` | CI (trabajo `web`) | ✅ (F6-T06) |
| **Contrato API ↔ web** | Que las respuestas de la API cumplan lo que la web espera | Hoy: tipos compartidos y e2e contra la API real. Después: validación contra `docs/api/openapi.yaml` | — | — | ⏳ F2-T10 |
| **Evals de IA** | Exactitud y exhaustividad de campos y citas sobre el conjunto dorado, por pliego y por modalidad | Runner propio (F5-T08) | `evals/` (anotaciones privadas fuera del repo, ADR-0021) | Antes de cambiar un prompt o un modelo, y en cada versión | ⏳ F5-T01, F5-T08 |
| **Seguridad estática y de dependencias** | Secretos en el historial, vulnerabilidades de dependencias, revisión de código contra ASVS L2 y OWASP LLM | gitleaks, `npm audit`, skill `/auditoria` | CI y `docs/seguridad/auditoria-*.md` | Cada PR (automático); auditoría antes de fusionar cambios de seguridad | ✅ |
| **Rendimiento y DAST** | p95 de búsqueda y ficha, análisis de 150 páginas, escaneo dinámico | Por elegir en F8-T04 | — | Antes de producción | ⏳ F8-T04 |

**Reglas que valen para todos los niveles**
- **Sin red ni gasto.** `test/setup/block-network.ts` rechaza cualquier `fetch` fuera de localhost. El proveedor del LLM por defecto es `fake` (RNF-030, QS-15).
- **Sin datos reales en el repositorio.** Se usan la empresa de ejemplo sintética y procesos ficticios en los fixtures, verificados por `scripts/verificar-fixtures.mjs` (ADR-0021).
- **Pruebas independientes del orden.** En e2e, cada proyecto (escritorio, móvil, teclado) usa su propio proceso de ejemplo, porque comparten el estado de la API de pruebas.

## 4. Técnicas de diseño de pruebas (29119-4)

| Técnica | Dónde se aplica | Ejemplo en el código |
|---|---|---|
| Partición de equivalencia | Comparadores de indicadores, tipos de requisito, modalidades analizables | Prueba de liquidez «≥ 1,5» con valores dentro y fuera, y con el dato ausente («no determinable») |
| Valores límite | Umbrales exactos; límites del PDF (30 MB, 300 páginas, 60 s, 3 M de caracteres); tope de la cola; límites diarios | `rechaza archivos más grandes que el límite`; cola llena con 2 lecturas admitidas |
| Tablas de decisión | Veredicto por requisito (cumple, no cumple, no determinable, no aplica, requiere documento) según el estado de la cita y los datos del perfil | Pruebas de `computeCompatibility` con `elementStatus` verificado, solo cita o no verificado |
| Transición de estados | Estados del análisis: en cola → en proceso → completado, fallido o interrumpido; y desactualizado al cambiar el pliego | Integración del análisis atómico; e2e «anuncia el estado» y «quedó desactualizado» |
| Basadas en escenarios (casos de uso) | Recorrido de la demo (CU del SRS) | `demo.spec.ts`: buscar → ficha → carga → análisis → resultado → perfil |
| Predicción de errores y ataques | PDF hostiles, `Host` falso, CSRF, HTML en el texto del modelo, inyección de instrucciones | `rechaza los subrecursos pedidos desde otro sitio`; texto del modelo escapado; PDF cifrado |
| Pruebas de propiedad del resultado | Determinismo (mismo análisis y perfil → mismo resultado) | QS-03 |
| Evals con oráculo humano | Exactitud de la extracción frente a anotaciones hechas por una persona ([guía de anotación](../../evals/guia-anotacion.md)) | F5-T08 |

## 5. Entornos y datos de prueba

| Entorno | Para qué | Datos |
|---|---|---|
| Local de desarrollo | Unitarias, componentes e integración | PostgreSQL en Docker en `127.0.0.1:55432`, base `licita_test`. `npm test` usa `scripts/run-vitest.mjs`, que normaliza la letra de unidad en Windows |
| CI de GitHub Actions | Todo lo automático | Servicio PostgreSQL efímero; Chromium de Playwright; sin secretos |
| Servidor e2e | Web compilada contra la API real | Perfil en memoria y 23 procesos ficticios (`apps/api/test/support/e2e-processes.ts`); análisis con resultado fijo y estados que avanzan con cada consulta |
| Evals | Calidad de la IA | 5 pliegos reales de TI anotados (`evals/mini/seleccion.md`), fuera del repositorio; API real con el presupuesto de [ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md) |

Estos son los **datos sintéticos** que se usan:
- la empresa de ejemplo (`SAMPLE_COMPANY_ID`, persona jurídica ficticia);
- PDF generados en la prueba con `pdf-lib` o escritos a mano;
- fixtures de SODA redactados.

Nunca se usan perfiles de clientes reales (ADR-0019: no hay uso secundario de datos de clientes).

## 6. Criterios de entrada, suspensión y salida

**Entrada a la revisión de un PR.** La rama parte de `origin/main` o de la rama de la que depende, y las verificaciones locales pasan.

**Salida («definición de terminado», CLAUDE.md §5).** Todo esto se cumple a la vez:
1. Formato, lint y verificación de tipos limpios.
2. Unitarias, componentes e integración con base de datos en verde.
3. Si la tarea toca la web: compilación y toda la suite e2e en verde, con 0 violaciones de axe.
4. Si la tarea toca la IA (prompt, modelo o esquema): evals ejecutadas y sin regresión por encima del umbral (cuando exista F5-T12). Mientras no haya evals, el cambio se marca como no evaluado en el PR.
5. Si la tarea toca seguridad (autenticación, datos, IA, pagos): auditoría con `/auditoria` y ningún hallazgo crítico ni alto abierto.
6. Documentación y diagramas actualizados, y la tarea marcada en `docs/PLAN.md`.

**Suspensión.** Se detiene la verificación y se informa sin forzar el commit si pasa algo de esto:
- una prueba falla de forma intermitente sin causa entendida (no se aceptan reintentos para «ponerla en verde»);
- la base de pruebas no está disponible;
- una decisión 🔴 bloquea el comportamiento esperado.

**Salida del MVP (10 de enero).**
- Todo lo anterior en `main`.
- Escenarios QS verificados según la [arc42 §10](../arquitectura/arc42.md#10-requisitos-de-calidad), salvo los que dependen de despliegue o de cuentas (QS-08 con cola, QS-09, QS-10, QS-11).
- Primera corrida del mini conjunto dorado publicada con fecha y modelo.

## 7. Métricas

| Métrica | Fuente | Meta del MVP |
|---|---|---|
| Pruebas que pasan por nivel | Salida de Vitest y Playwright en el CI | 100 % |
| Cobertura de líneas de `packages/domain/src/compatibility.ts` | `npm run coverage` (v8) | ≥ 🟡 80 % (RNF-032) |
| Exactitud de campos y de citas; *recall* de habilitantes | Runner de evals (F5-T08) | ≥ 🟡 80 % (RNF-001) |
| Violaciones de axe *serious* o *critical* | e2e | 0 (RNF-014) |
| Hallazgos de auditoría críticos o altos abiertos | `docs/seguridad/auditoria-*.md` | 0 |
| Pruebas intermitentes | Reintentos del CI (1 en CI) | 0 conocidas sin causa |

## 8. Evals del motor de IA (protocolo)

1. **Conjunto.** Mini conjunto dorado de 5 pliegos de TI (F5-T01), ampliado a 20-30 y estratificado por modalidad (F5-T12, ADR-0012). Incluye casos envenenados con orden visible, texto blanco, omisión dirigida y valor contradictorio (QS-12).
2. **Cuándo.** Antes de aceptar cualquier cambio de prompt (`apps/api/prompts/`), de modelo, de esfuerzo o del esquema de extracción; y en cada versión del producto. Un cambio sin evals no se fusiona como mejora de calidad.
3. **Qué se mide.** Exactitud por campo, exactitud de citas (página y fragmento), *recall* de habilitantes, tasa de «no determinable», tokens y costo por pliego (F5-T09). Todo por pliego y por modalidad.
4. **Cómo se publica.** Cifra, fecha, modelo, versión del prompt y conjunto de datos. Es la base del posicionamiento de [ADR-0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md): nunca se publica una cifra sin esa trazabilidad.
5. **Desarrollo frente a demo.** Se desarrolla con Haiku y se valida con Sonnet antes de la demo ([ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md)).

## 9. Brechas conocidas y próximos pasos

| Brecha | Efecto | Tarea |
|---|---|---|
| El umbral de cobertura (RNF-032) existe como meta, pero `vitest.config.ts` no lo exige | Una caída de cobertura no rompe el CI | Agregar `coverage.thresholds` para `compatibility.ts` y ejecutar `coverage` en el CI (🟢, próxima tarea de calidad) |
| No hay contrato OpenAPI | Los cambios de forma de la API solo se detectan por los tipos y las e2e | F2-T10 |
| No hay evals ejecutadas | Sin medida de exactitud (QS-01) ni de resistencia a inyección con casos reales (QS-12) | F5-T01 (pliegos de Santiago), F5-T08, créditos de ADR-0028 |
| Aislamiento entre empresas sin pruebas | No existe todavía (no hay cuentas) | F3-T06: pruebas de integración de QS-10 y QS-11 como criterio de aceptación |
| No hay pruebas de rendimiento ni DAST | QS-04, QS-09 y parte de ASVS sin medir | F8-T04 |
| Sin prueba de reinicio con la cola | QS-08 con la cola de ADR-0032 | F3-T07 |

## 10. Roles

| Rol | Quién | Responsabilidad |
|---|---|---|
| Responsable del producto | Santiago | Aprueba los criterios de salida, revisa los PR, anota o valida el conjunto dorado y decide las 🔴 |
| Diseño y ejecución de pruebas | Claude (subagente `qa` y quien implemente la tarea) | Escribe las pruebas con cada cambio, ejecuta la suite y las evals, e informa los resultados tal como salieron |
| Auditoría de seguridad | Subagente `auditor-seguridad` (solo lectura) | Revisa los cambios que tocan seguridad antes de fusionar |
