# Gestión de riesgos de IA de Licita (referencia ISO/IEC 42001 y NIST AI RMF)

> **Tarea:** F2-T08 · **Versión:** 0.1 (2026-12-19) · **Autor:** Claude (rol de ingeniería de IA) · **Revisión:** pendiente de Santiago
> **Marcos de referencia:**
> * **NIST AI Risk Management Framework 1.0** (NIST AI 100-1, enero de 2023), con sus cuatro funciones: GOBERNAR, MAPEAR, MEDIR y GESTIONAR.
> * Su **perfil de IA generativa** (NIST AI 600-1, julio de 2024).
> * **ISO/IEC 42001:2023**, para sistemas de gestión de IA. Se usa su Anexo A como lista de controles. Licita **no busca certificarse**.
>
> **Relación con otros documentos:**
> * La seguridad técnica del LLM está en [owasp-llm-top10.md](../seguridad/owasp-llm-top10.md) y las amenazas en el [modelo de amenazas](../seguridad/modelo-amenazas.md) (AM-xx).
> * Los riesgos de datos personales están en [tratamiento-datos.md §7](../legal/tratamiento-datos.md#7-riesgos-específicos-de-ia) (IA-1 a IA-9).
> * Los escenarios de calidad están en la [arc42 §10](../arquitectura/arc42.md#10-requisitos-de-calidad) (QS-xx) y las pruebas en la [estrategia de pruebas](../calidad/estrategia-pruebas.md).
>
> Este documento no repite esos controles: los **gobierna**, es decir, dice quién decide, con qué evidencia y qué se hace cuando algo falla.

## 1. El sistema de IA

| Aspecto | Descripción |
|---|---|
| **Qué hace la IA** | Un solo uso: **extraer** de un pliego de SECOP II los requisitos habilitantes, los factores de ponderación, el cronograma y el presupuesto, cada uno con **cita** a página y fragmento (`PliegoAnalyzer`, prompt `apps/api/prompts/extraccion-pliego/v1.md`) |
| **Qué no hace** | No decide si la empresa cumple: eso lo calculan reglas deterministas (`computeCompatibility`, ADR-0013). No ve el perfil de la empresa. No tiene herramientas ni agentes. No usa embeddings ni RAG en el MVP |
| **Modelo** | Claude, detrás del puerto `LlmClient` (ADR-0005): Haiku 5.5 en desarrollo y Sonnet 5.5 en evals y en la demo ([ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md)). Por defecto, el proveedor es `fake`, sin red |
| **Usuarios** | Gerentes, analistas comerciales y consultores de pymes de TI que deciden si se presentan a un proceso |
| **Decisión que apoya** | Presentarse o no a una licitación, y qué documentos o requisitos preparar. **La decisión la toma una persona**, que puede verificar cada cita en el pliego oficial |
| **Personas afectadas** | La empresa usuaria (puede perder una oportunidad o presentarse sin cumplir). De forma indirecta, los funcionarios cuyos nombres aparecen en el pliego (datos públicos que se envían al proveedor; IA-1) |
| **Clasificación de impacto** | Impacto **económico moderado** para la empresa usuaria. No es una decisión automatizada sobre personas naturales (IA-8): el resultado se presenta como **estimación**, y prevalece el pliego (LEG-25, RNF-040) |

## 2. GOBERNAR: políticas, roles y responsabilidades

### 2.1 Políticas de IA (ISO/IEC 42001 A.2)

1. **La IA extrae; las reglas deciden.** Ningún veredicto de habilitación ni de puntaje sale del modelo (ADR-0013, RF-040).
2. **Sin cita verificada no hay afirmación.** Un elemento cuya cita no está en la página, o cuyo valor no está anclado, queda «no determinable» o «no verificado» y se muestra así (RF-026, RF-027).
3. **Prompts y esquemas versionados en el repositorio.** Cada análisis guarda la versión del prompt (con su huella SHA-256) y el modelo (RF-033).
4. **Evals antes de cambiar.** Ningún cambio de prompt, modelo, esfuerzo o esquema se acepta como mejora sin correr el conjunto dorado (estrategia de pruebas §8). Las cifras que se publican llevan fecha, modelo y conjunto (ADR-0025).
5. **Honestidad sobre la incertidumbre.** Se prefiere «no determinable» a adivinar. Los textos del modelo van rotulados «no verificado».
6. **Datos mínimos al proveedor.** Al LLM solo va el texto del pliego, nunca el perfil de la empresa ni datos de clientes (RNF-027, IA-2). No hay uso secundario de datos de clientes (ADR-0019).
7. **Gasto acotado.** Se usan créditos prepagados sin recarga automática, caché por huella y límites diarios (ADR-0028).

### 2.2 Roles (ISO/IEC 42001 A.3)

| Rol | Quién | Responsabilidad sobre la IA |
|---|---|---|
| Dueño del sistema de IA | Santiago | Acepta los riesgos residuales, aprueba los cambios de modelo o de proveedor (🔴), decide qué se publica de las métricas y atiende los incidentes con clientes |
| Ingeniería de IA | Claude (subagente `ingeniero-ia`) | Diseña prompts y esquemas, corre las evals y propone cambios con evidencia. Nunca cambia de modelo ni de proveedor por su cuenta |
| Calidad | Claude (subagente `qa`) | Mantiene las evals y el umbral de regresión (F5-T12) e informa los resultados tal como salieron |
| Seguridad | Subagente `auditor-seguridad` | Revisa los cambios del motor de IA contra OWASP LLM y el modelo de amenazas |
| Anotación del conjunto dorado | Santiago, con preanotación de Claude verificada por una persona | Asegura que el oráculo de las evals sea correcto ([guía de anotación](../../evals/guia-anotacion.md)) |

### 2.3 Proveedores (ISO/IEC 42001 A.10)

| Proveedor | Para qué | Control |
|---|---|---|
| Anthropic (API de Claude) | Extracción | Contrato comercial de la API sin entrenamiento con los datos (⚠ verificar los términos vigentes antes de comprar créditos; IA-4). Transmisión internacional (LEG-16, ADR-0017). Puerto `LlmClient` para poder cambiar de proveedor |
| Langfuse en la nube (post-MVP) | Trazas | Redacción estricta antes de emitir (ADR-0018). Retención de 30 días (DP-14) |
| pdf.js (Mozilla) | Lectura del PDF | Librería de código abierto en un worker con límites (AM-06). Versión fijada y `npm audit` en el CI |

### 2.4 Transparencia con los usuarios (ISO/IEC 42001 A.8)

* La ficha muestra:
  * el modelo y la versión del prompt del análisis;
  * las citas con página y enlace al documento original en SECOP;
  * los elementos «no verificado» y «no determinable»;
  * la advertencia de que el resultado es una estimación (RNF-040).
* Las páginas legales (F7-T05) explican el uso de IA, el proveedor y la transmisión internacional.
* Las métricas de exactitud se publican con su método (ADR-0025). Una cifra sin método no se publica.

## 3. MAPEAR: contexto, impactos y registro de riesgos

### 3.1 Características de confiabilidad (NIST AI RMF §3) y cómo aplican

| Característica | Qué significa para Licita |
|---|---|
| Válida y fiable | La extracción coincide con el pliego. Es el riesgo dominante (RIA-01 a RIA-03) |
| Segura (*safe*) | Un error no debe empujar a la empresa a una decisión dañina sin que pueda notarlo: citas, «no determinable», advertencia |
| Segura y resiliente (*secure*) | Prompt injection, PDF hostiles, consumo sin límite (OWASP LLM01, LLM10) |
| Responsable y transparente | Versiones, citas, roles de la §2.2, registro de incidentes |
| Explicable e interpretable | Cada veredicto dice qué dato del perfil usó, qué exige el pliego y dónde lo dice |
| Con privacidad reforzada | El perfil no va al LLM; se redactan las trazas; se fija una retención (tratamiento-datos §3.1) |
| Justa, con sesgos gestionados | Los pliegos mal digitalizados o de ciertas modalidades no deben quedar sistemáticamente peor analizados sin que se sepa (RIA-07) |

### 3.2 Registro de riesgos de IA

La probabilidad (P) y el impacto (I) se califican como A (alta), M (media) o B (baja). El riesgo inherente es el que habría sin controles.

| ID | Riesgo | P | I | Inherente | Controles (dónde) | Residual |
|---|---|---|---|---|---|---|
| **RIA-01** | **Requisito inventado o con un valor alterado** (umbral, comparador, SMMLV) | M | A | Alto | Verificación de citas y anclaje de valores; veredicto determinista; solo cuentan los elementos `verified` (LLM09, QS-02) | Medio-bajo |
| **RIA-02** | **Requisito omitido**: la empresa se ve «habilitada» con menos requisitos de los reales | M | A | Alto | *Recall* de habilitantes en las evals (QS-01); aviso de las páginas no enviadas y de los documentos escaneados; «por confirmar» si faltan categorías básicas (SEC-101) | **Medio**: sin evals no hay medida (F5-T08) |
| **RIA-03** | **Cita real fuera de contexto**: el umbral de otro lote o el de las mipymes | M | M | Medio | Anclaje por tramo del indicador; `appliesTo` para el umbral diferencial mipyme | Medio |
| **RIA-04** | **Prompt injection** que cambia lo extraído (texto oculto, instrucciones) | M | A | Alto | Delimitación y escape; sin herramientas; salida con esquema; veredicto por reglas; avisos del modelo (LLM01, QS-12) | Medio (omisión dirigida) |
| **RIA-05** | **Deriva del modelo**: el proveedor actualiza o retira el modelo y cambia el comportamiento | M | M | Medio | Modelo fijado por id en la configuración; versión guardada en cada análisis; evals antes de cambiar | Bajo, cuando exista el umbral en CI (F5-T12) |
| **RIA-06** | **Gasto excesivo** por bucles, reintentos o abuso | M | M | Medio | Tope prepagado; caché por huella; límites diarios; un solo reintento (ADR-0028, QS-07) | Bajo |
| **RIA-07** | **Calidad desigual** según el formato del pliego (escaneado, tablas, columnas) o la modalidad, sin que el usuario lo sepa | A | M | Alto | El PDF escaneado se detecta y se avisa (sin OCR en el MVP); métricas por modalidad (ADR-0012) | Medio hasta tener evals estratificadas (F5-T12) |
| **RIA-08** | **Exceso de confianza del usuario** («la IA dijo que cumplo») | M | A | Alto | Advertencia de estimación; citas con enlace; «no determinable» visible; «qué te falta» como lista de trabajo, no como garantía | Medio |
| **RIA-09** | **Datos personales al proveedor** (nombres de funcionarios en el pliego) | A | B | Medio | Datos públicos; minimización; contrato sin entrenamiento; transmisión documentada (IA-1, AM-13) | Bajo (aceptado) |
| **RIA-10** | **Contaminación entre empresas**: un PDF alterado por una empresa cambia lo que ven las demás | M | A | Alto (post-MVP) | Cargas y análisis por empresa; caché solo por huella idéntica ([ADR-0031](../decisiones/adr/0031-aislamiento-por-empresa-cache-por-huella.md), QS-11) | Bajo, tras F3-T06 |
| **RIA-11** | **Métrica publicada engañosa** (conjunto pequeño o sesgado) | M | M | Medio | Se publica con el tamaño del conjunto, la fecha, el modelo y el método; el conjunto crece a 20-30 pliegos (F5-T12) | Bajo-medio |
| **RIA-12** | **El proveedor no está disponible** (caída, 429) | M | B | Bajo | El análisis falla con un motivo claro; la búsqueda y la ficha siguen funcionando (QS-09) | Bajo |

## 4. MEDIR: métricas, métodos y umbrales

| Métrica | Riesgo | Método | Umbral o meta | Estado |
|---|---|---|---|---|
| Exactitud de campos y de citas | RIA-01, RIA-03 | Runner de evals sobre el conjunto dorado (F5-T08) | ≥ 🟡 80 % (RNF-001) | ⏳ Faltan los 5 PDF y los créditos |
| *Recall* de requisitos habilitantes | RIA-02 | Evals: requisitos anotados que la extracción encontró | ≥ 🟡 90 % (propuesta; se calibra con la primera corrida) | ⏳ |
| Tasa de elementos «no verificado» o «solo cita» | RIA-01, RIA-08 | Conteo por análisis (ya guardado en `elements`) | Se vigila: un salto tras un cambio indica regresión | Datos disponibles; falta el panel (F8-T02) |
| Cambio de veredicto en los casos envenenados | RIA-04 | Evals con casos envenenados | 0 cambios | ⏳ F5-T01, F5-T08 |
| Exactitud por modalidad y por tipo de PDF | RIA-07 | Evals estratificadas | Diferencia ≤ 🟡 10 puntos entre modalidades | ⏳ F5-T12 |
| Costo por pliego y gasto mensual | RIA-06 | `usage` de cada llamada (F5-T09) | ≤ 🟡 USD 0,35 por pliego y ≤ USD 40 al mes (QS-06) | ⏳ F5-T09 |
| Regresión entre versiones | RIA-05 | Umbral en el CI con el conjunto extenso | Sin caída mayor que el umbral de F5-T12 | ⏳ F5-T12 |

Todas las métricas se calculan con el **proveedor real**. Las pruebas automáticas con `FakeLlmClient` verifican los controles (citas, anclaje, esquema), no la calidad del modelo.

## 5. GESTIONAR: tratamiento, respuesta y mejora

### 5.1 Tratamiento

* **Se mitigan** los riesgos RIA-01 a RIA-08 y RIA-10 a RIA-12 con los controles del registro.
* **Se acepta** RIA-09: son datos públicos, minimizados y con contrato.
* Santiago acepta el riesgo residual **medio** de RIA-02, RIA-04, RIA-07 y RIA-08 para la **demo del MVP**, con estas condiciones:
  1. el resultado se presenta como estimación con citas;
  2. se corre el mini conjunto dorado antes de la demo;
  3. no se cobra a clientes hasta tener el conjunto extenso (F5-T12) y el aislamiento entre empresas (F3-T06).

### 5.2 Respuesta a incidentes de IA

Un **incidente de IA** puede ser cualquiera de estos:
* un requisito inventado, omitido o alterado que un usuario reporta;
* una inyección que tuvo efecto;
* un gasto fuera de lo previsto;
* una fuga de datos por el motor.

1. **Contener.** Si el problema es sistemático, se apaga el análisis con `LLM_PROVIDER=fake`: las fichas siguen funcionando y el análisis responde «la IA no está activa». Si es de un pliego, se marca el análisis y se avisa a la empresa.
2. **Reproducir.** Se toma la versión del prompt y el modelo guardados en el análisis y se reproduce el caso con el mismo PDF.
3. **Agregar el caso al conjunto dorado** (anotado por una persona) para que no vuelva a pasar sin que lo detecten las evals.
4. **Corregir y medir.** Se ajusta el prompt, el esquema o las reglas, y se corren las evals completas antes de desplegar.
5. **Comunicar.** Se informa a las empresas afectadas qué pasó y qué análisis deben revisar. Si hay datos personales comprometidos, se notifica a la SIC según la Ley 1581 (LEG-13).
6. **Registrar.** Se anota el incidente en `docs/operacion/` (F8-T05) con la causa, la corrección y la evidencia.

### 5.3 Revisión periódica

* **Cada versión del producto:** se corren las evals y se revisan el registro y las métricas de esta guía.
* **Cada 6 meses o ante un cambio de proveedor:** se revisan los términos del proveedor (entrenamiento, retención, región) y los controles de ISO/IEC 42001 de la §6.
* **Cambio de modelo o de proveedor:** es una decisión 🔴 de Santiago, con las evals como evidencia.

## 6. Correspondencia con el Anexo A de ISO/IEC 42001 (referencia)

| Control (grupo) | Cómo se cubre en Licita | Estado |
|---|---|---|
| A.2 Políticas de IA | §2.1 de este documento; CLAUDE.md §5 (IA) | ✅ |
| A.3 Organización interna | §2.2 (roles); regla de decisiones 🔴/🟡/🟢 (ADR-0001) | ✅ |
| A.4 Recursos | Presupuesto (ADR-0028); conjunto dorado; herramientas de evals | ◐ (evals pendientes) |
| A.5 Evaluación de impactos | §1 y §3 de este documento; tratamiento-datos §7 | ✅ (revisar con datos reales) |
| A.6 Ciclo de vida | Prompts versionados; evals antes de cambiar; pruebas; auditorías; respuesta a incidentes (§5.2) | ◐ (umbral en CI: F5-T12) |
| A.7 Datos | Conjunto dorado privado (ADR-0021); sin datos de clientes (ADR-0019); fixtures redactados | ✅ |
| A.8 Información para las partes interesadas | §2.4: citas, versión del modelo, advertencia, páginas legales | ◐ (páginas legales: F7-T05) |
| A.9 Uso responsable | La persona decide; estimación con citas; límites de uso | ✅ |
| A.10 Terceros | §2.3: contratos y términos del proveedor; puerto `LlmClient` | ◐ (verificar términos antes de comprar créditos) |

## 7. Pendientes

| Acción | Tarea |
|---|---|
| Correr el mini conjunto dorado y fijar los umbrales reales de exactitud y *recall* | F5-T01, F5-T08 |
| Medir el costo real por pliego | F5-T09 |
| Conjunto extenso estratificado y umbral de regresión en el CI | F5-T12 |
| Panel de métricas del motor (tasa de no verificados, costo, latencia) | F8-T02 |
| Registro de incidentes y runbook «apagar la IA» | F8-T05 |
| Verificar los términos de la API de Claude (entrenamiento, retención, región) antes de comprar créditos | Acción de Santiago (ADR-0028) |
