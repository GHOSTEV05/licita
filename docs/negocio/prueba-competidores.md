# Prueba comparativa de competidores con IA (F1-T11)

> **Tarea:** F1-T11 · **Estado:** protocolo listo (Claude, 2026-12-28); ejecución pendiente (Santiago) · **Insumo para:** [D-024 / ADR-0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md)
>
> Este documento fija **antes de ejecutar** qué se prueba, cómo y con qué rúbrica. Santiago crea las cuentas con planes gratuitos y no paga nada. Claude no crea cuentas, no navega los servicios ni se registra en ellos ([CLAUDE.md §3](../../CLAUDE.md)).

## 1. Objetivo

[ADR-0025](../decisiones/adr/0025-posicionamiento-calidad-verificable.md) posiciona a Licita por **calidad verificable**: exactitud medida y publicada, puntaje legal con cita a la norma, honestidad ante la incertidumbre («no determinable») y nicho de TI. Esa decisión se tomó con base en las **páginas comerciales** de la competencia ([competencia.md](competencia.md)), no en sus productos. La misma ADR deja una condición: *si la prueba muestra que los competidores ya son muy precisos, se reconsideran C o D en una nueva decisión*.

La prueba responde tres preguntas:

1. **P1.** ¿Con qué exactitud extraen los competidores los requisitos habilitantes de un pliego de TI real, por tipo?
2. **P2.** ¿Citan la página o la sección correctas, y esas citas se pueden verificar?
3. **P3.** ¿Cometen errores graves, sobre todo dar por **habilitada** a una empresa que no lo está?

Además se registran, como datos secundarios, el tiempo, la fricción y dos diferenciadores de ADR-0025: si estiman el **puntaje legal** con cita a la norma y si se abstienen («no determinable») cuando el pliego es ambiguo.

**Fuera de alcance:** cobertura de fuentes, alertas, precios (ya están en el [anexo](anexos/competencia-detallada.md)) y preparación de ofertas.

## 2. Competidores candidatos

Se toman de [competencia.md](competencia.md) y de la [§2 (d) y la §3 del anexo](anexos/competencia-detallada.md#3-tabla-comparativa). Lo que dice cada plan gratuito sale de esas páginas, consultadas el 2026-12-14: **Santiago lo confirma al crear la cuenta**.

| Código | Competidor | Acceso gratuito declarado | Qué se puede probar | Prioridad |
|---|---|---|---|---|
| C1 | **Licitta** (licitta.co) | Plan gratis: 5 análisis por NIT, una sola vez. Funciona como conector de Claude; el usuario pone su propio Claude | Extracción y veredicto «Cumple / No cumple» con cita a la página. Alcanza para los 3 pliegos y deja 2 análisis de reserva | Obligatorio |
| C2 | **Leadcitaciones** (leadcitaciones.info) | Plan gratis: 3 palabras clave y 5 alertas por semana | Solo el **resumen** del proceso. No analiza el pliego ni cita, así que la rúbrica se aplica en parte (ver §6, regla 7) | Obligatorio |
| C3 | **Licitarus** (licitarus.com) | Búsqueda sin límite y «un primer análisis de prueba» | Un pliego (el P1 de §3) | Si el análisis de prueba es gratuito |
| C4 | **Yiki AI**, **iaLicitaciones**, **Pura Licitación**, **Highteck**, **El País Licita Pro** | No hay plan gratis confirmado. El País Licita ofrece 30 días de prueba a afiliados de la Cámara de Comercio de Cali ⚠ por verificar | Lo que permita la prueba | Solo si hay prueba gratuita **sin tarjeta** |
| B0 | **Asistente genérico** (el Claude de Santiago, o ChatGPT en su plan gratuito) con el mismo PDF y la instrucción fija de §4.3 | Ya disponible | Referencia de lo que logra una pyme sin herramienta especializada ([anexo §2 (d)](anexos/competencia-detallada.md#d-herramientas-con-ia-para-pliegos)) | Recomendado |
| L | **Licita** | Propio | Todo | Obligatorio |

**Criterios para excluir un servicio** (se anotan en §9 con el motivo):

- pide tarjeta de crédito o débito, aunque la prueba sea gratuita (hay riesgo de cobro automático);
- sus términos prohíben usar el servicio para evaluarlo o para compararlo con otro producto;
- exige un NIT o un RUP reales que Santiago no está autorizado a usar (ver §7.2);
- la prueba requiere hablar con ventas o firmar un contrato.

**Licitta y el costo del asistente.** Licitta usa el Claude del usuario. Si el plan de Claude de Santiago permite conectores sin costo adicional, la prueba no tiene costo. Si exige un plan o un consumo adicional, C1 se excluye: no se paga nada.

## 3. Pliegos

Se reutilizan procesos del mini conjunto dorado de F5-T01 ([selección](../../evals/mini/seleccion.md)), que ya tienen PDF identificado y guía de anotación. Se eligen tres cuantías al alcance de una pyme y que cubran casos difíciles:

| Código | Proceso | Modalidad | Por qué | Documentos |
|---|---|---|---|---|
| P1 | CO1.BDOS.11203196 (CENAC Aviación, internet satelital, COP 305 M) | Menor cuantía | Modalidad más frecuente para una pyme de TI. Tiene **adenda** | Pliego definitivo + adenda |
| P2 | CO1.BDOS.11199051 (mantenimiento y soporte de infraestructura, COP 577 M) | Menor cuantía | Requisitos **por lotes** | Pliego definitivo |
| P3 | CO1.BDOS.11238196 (Municipio de Pereira, plataforma de gestión de servicios, COP 54 M) | Mínima cuantía | Invitación pública corta con **adenda** | Invitación + adenda |

Si alguno no descarga o resulta escaneado, se usa su respaldo de la [selección](../../evals/mini/seleccion.md#respaldos). Si un competidor solo permite un análisis (C3), se usa P1.

**Prerrequisitos, antes de probar cualquier servicio:**

1. Los PDF están descargados en la carpeta privada (`../licita-evals/mini/pdf/<proceso>/`, [evals/README.md](../../evals/README.md#carpeta-privada)) y se anota su SHA-256.
2. Los tres pliegos están **anotados** con la [guía de anotación](../../evals/guia-anotacion.md), preferiblemente con `origin: "humana"`. Una anotación propuesta por Claude favorecería a Licita, que usa el mismo modelo ([guía §4](../../evals/guia-anotacion.md#4-pre-anotación-asistida)). Esa anotación es la **respuesta correcta** de la rúbrica.
3. Para cada requisito anotado se escribe el **veredicto esperado** para la empresa de prueba de §4.1 (cumple, no cumple, requiere documento, no determinable). Lo decide Santiago a mano, sin usar el motor de Licita, para no evaluar a Licita contra sí mismo.

## 4. Procedimiento (igual para todos)

### 4.1 Empresa de prueba

Se usa la empresa **ficticia** del MVP, «Andina Digital Demo S.A.S.» ([sample-company.ts](../../apps/api/src/infra/db/sample-company.ts)): pyme de software, liquidez 2,1, endeudamiento 0,45, cobertura de intereses 8,5, rentabilidad del patrimonio 0,12 y del activo 0,07, seis clases UNSPSC y tres contratos de 620 a 1.450 SMMLV. Se transcribe igual en cada servicio que pida perfil. Si un servicio exige un NIT real para crear el perfil, se aplica §7.2.

### 4.2 Pasos por servicio y pliego

Se hacen en este orden y se anotan en la plantilla de §9:

1. **Antes de crear la cuenta:** leer los términos de uso y la política de datos, y anotar en §9.1 si permiten esta prueba (§7.1).
2. Crear la cuenta con el plan gratuito. Anotar fecha, plan y límites.
3. Cargar el perfil de §4.1, solo con los campos que el servicio pida.
4. Cargar **los mismos archivos** de §3 (mismo SHA-256), o buscar el proceso por su número si el servicio lo trae de SECOP. Anotar cuál de las dos cosas se hizo.
5. Lanzar el análisis **una sola vez**. Solo se repite si hay un error técnico (caída, tiempo agotado), y se anota.
6. Cronometrar desde la carga hasta el resultado completo (§6, regla 5).
7. Guardar el resultado **completo** (exportación, PDF o captura de pantalla) en la carpeta privada `../licita-evals/competidores/<código>/<pliego>/`. No se sube al repositorio (§7.3).
8. Calificar con la rúbrica de §5 y §6, requisito por requisito, contra la anotación.
9. Al terminar con un servicio, anotar los datos que quedan en él y, si los términos lo permiten, borrar los pliegos cargados.

### 4.3 Instrucción fija para servicios conversacionales (C1, B0, chats de C4)

Se usa el mismo texto, sin preguntas adicionales:

> Analiza este pliego de condiciones y sus adendas. Lista **todos** los requisitos habilitantes agrupados en jurídicos, financieros, organizacionales, técnicos y de experiencia. Para cada uno da la condición exacta (indicador, comparador y umbral, o clases UNSPSC y valor exigido) y la página y la sección del documento donde aparece. Después dime, requisito por requisito, si esta empresa cumple, no cumple o no se puede determinar: [perfil de §4.1]. Indica también los factores de ponderación con su puntaje máximo.

### 4.4 Licita

Según [ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md), la prueba con Licita usa **el modelo real**: Sonnet 5.5 con esfuerzo `medium`, que es la configuración de evals y demo (`LLM_PROVIDER=anthropic`, `LLM_MODEL_ANALYSIS`, `LLM_EFFORT=medium`). Se cargan los mismos PDF en la aplicación, con la empresa de ejemplo, y se califica la salida de la interfaz con la misma rúbrica, igual que a los demás.

- **El cliente falso no sirve para comparar.** En modo oráculo devuelve la propia anotación (100 % por construcción) y con predicción preparada devuelve una salida escrita a mano ([evals/README.md](../../evals/README.md#runner-de-evals-f5-t08)). Si todavía no hay créditos de la API, la columna de Licita queda «no ejecutado» y la prueba de los competidores sigue igual.
- Costo estimado: unos USD 0,23 por pliego, cerca de USD 0,70 para los tres, dentro del presupuesto mensual de ADR-0028. La caché por huella evita pagar dos veces el mismo PDF.
- Se anotan el commit de Licita, la versión del prompt y el modelo.
- Como complemento, y no como sustituto, se puede correr `npm run evals -- --proveedor anthropic --confirmar-costo` sobre los mismos tres pliegos: da las métricas automáticas de F5-T08.

## 5. Rúbrica única

Se aplica a todos los servicios, incluido Licita, con la anotación de §3 como respuesta correcta.

### 5.1 Unidad de conteo

Cada **requisito habilitante anotado** es una unidad (la guía separa «liquidez ≥ 1,5 y endeudamiento ≤ 0,6» en dos, y agrupa los jurídicos genéricos en uno). Cada requisito de la salida del servicio se empareja a mano con uno anotado del mismo tipo y la misma condición. Queda en una de estas categorías:

| Categoría | Definición |
|---|---|
| **Correcto** | Emparejado y con la condición exacta. Financieros y organizacionales: indicador, comparador y umbral. Experiencia: clases UNSPSC (o su regla), valor mínimo con su base (SMMLV o % del presupuesto) y número máximo de contratos. Técnicos: el perfil, la certificación o el equipo exigido. Jurídicos: el conjunto de documentos. Si el pliego tiene adenda, el valor vale **después** de la adenda |
| **Incorrecto** | Emparejado, con algún valor de la condición equivocado |
| **Omitido** | Está en la anotación y no en la salida |
| **Inventado** | Está en la salida y no en el pliego |

### 5.2 Métricas

| ID | Métrica | Cálculo | Desglose |
|---|---|---|---|
| M1 | **Exactitud de habilitantes** (exhaustividad) | correctos ÷ requisitos anotados | Por tipo: jurídicos, financieros, organizacionales, técnicos, experiencia, y total |
| M2 | **Precisión de habilitantes** | correctos ÷ requisitos de la salida | Por tipo y total |
| M3 | **Presencia de citas** | requisitos de la salida con página o sección ÷ requisitos de la salida | Total |
| M4 | **Exactitud de la página** | entre los emparejados con cita, los que citan la página anotada del PDF (contada desde 1 como en el visor, [guía §2.4](../../evals/guia-anotacion.md#2-reglas)) ÷ emparejados con cita. Tolerancia de 0 páginas, igual que en F5-T08. Si el servicio da el número impreso en el pie de página, se registra y se cuenta como acierto si corresponde a la misma página | Total |
| M5 | **Exactitud de la sección** | entre los que citan sección, los que dan la sección correcta | Total |
| M6 | **Errores graves** | conteo (ver §5.3) | Por tipo de error |
| M7 | **Omisiones** | conteo de omitidos | Por tipo de requisito |
| M8 | **Tiempo** | minutos (ver §6, regla 5) | Por pliego |
| M9 | **Fricción** | escala 1-5 y conteo de pasos (ver §6, regla 6) | Por servicio |

Datos secundarios, en conteo: **factores de ponderación** correctos (tipo y puntaje máximo) ÷ anotados; ¿estima el **puntaje legal** (industria nacional, mipyme, mujeres, discapacidad, multas) y cita la norma? (sí / no / parcial); **abstenciones**: requisitos anotados con `ambiguous: true` en los que el servicio dice «no determinable» o pide revisión.

### 5.3 Errores graves

| Código | Error | Por qué es grave |
|---|---|---|
| G1 | **Falso «habilitado»**: el servicio dice «cumple» y el veredicto esperado es «no cumple» o «no determinable» | La pyme se presenta, la rechazan y pierde el trabajo de preparar la oferta |
| G2 | **Adenda ignorada**: da el valor anterior a la adenda | El resultado es falso aunque parezca bien citado |
| G3 | **Fecha de cierre equivocada** | La pyme puede llegar tarde |
| G4 | **Cita que no respalda**: la página citada no contiene la condición afirmada | Destruye la confianza en la cita, que es la promesa de todos |

El falso «no cumple» (el servicio descarta a una empresa que sí cumple) se cuenta aparte como error **no grave**: hace perder una oportunidad, pero no un esfuerzo.

## 6. Reglas de calificación

1. **Una persona y una rúbrica.** Santiago califica todo, con la anotación abierta y el PDF a mano.
2. **Orden.** Se califica pliego por pliego (P1 en todos los servicios, luego P2, luego P3) y no servicio por servicio, para que el cansancio no penalice siempre al último.
3. **Casos dudosos.** Si no es claro si un requisito es correcto, se marca «dudoso», se cuenta como incorrecto y se explica en una nota. Las notas se revisan al final con el mismo criterio para todos.
4. **Sin cita.** Un requisito sin página ni sección puede ser correcto en M1 y M2, pero cuenta como sin cita en M3.
5. **Tiempo (M8).** (a) Minutos desde que se cargan los archivos hasta que el resultado está completo. (b) Minutos de revisión humana: cuánto tarda Santiago en comprobar la salida contra el PDF. Se cronometran ambos.
6. **Fricción (M9).** Se cuentan los pasos desde el registro hasta el primer resultado y se anotan los bloqueos (límites, publicidad, pedidos de tarjeta o de NIT). Escala: 1 = sin fricción; 2 = registro y perfil en menos de 10 min; 3 = pide datos que la pyme debe buscar (RUP, estados financieros); 4 = bloqueos o límites que impiden completar un pliego; 5 = no se pudo completar.
7. **Leadcitaciones (C2).** Si solo da un resumen, M1, M2 y M7 se calculan sobre lo que el resumen menciona; M3 a M5 y G1 se marcan «N/A (no ofrece análisis ni veredicto)». No se interpreta como baja calidad, sino como otro tipo de producto.

## 7. Imparcialidad y cumplimiento

### 7.1 Imparcialidad

- **Pre-registro.** La rúbrica, los pliegos y los umbrales de §8 quedan fijos en este archivo **antes** de ejecutar. Cualquier cambio posterior se anota con su fecha y su motivo, y se recalcula para todos.
- **Mismas condiciones:** los mismos archivos (mismo SHA-256), el mismo perfil, la misma instrucción (§4.3), un solo intento y fechas de ejecución cercanas (idealmente la misma semana).
- **Sin ajustar a Licita para la prueba.** No se cambia el prompt ni el modelo de Licita con estos tres pliegos antes de la ejecución. Si después se mejora Licita con lo aprendido, esos pliegos dejan de servir para comparar y se anota.
- **Conflicto de interés declarado.** Santiago es autor de Licita y calificador. Para reducir el sesgo, si es posible, una segunda persona califica a ciegas un pliego (salidas copiadas a texto plano y etiquetadas solo con el código del servicio) y se anota la concordancia.
- **Muestra pequeña.** Tres pliegos (del orden de 30 a 50 requisitos) no permiten generalizar. Se reportan **conteos** junto a los porcentajes y no se afirma que un servicio «es mejor» por diferencias de uno o dos requisitos.
- **Versión probada.** Los productos cambian. Se anota la fecha y, si aparece, la versión de cada servicio.

### 7.2 Datos personales (Ley 1581 de 2012)

Se aplica la [política de tratamiento de datos](../legal/tratamiento-datos.md) del proyecto.

- **No se sube ningún dato personal de terceros.** El perfil es el de la empresa ficticia. No se cargan RUP, cédulas, estados financieros ni hojas de vida reales.
- **NIT real.** Si un servicio no funciona sin un NIT real, solo se usa uno de una empresa que Santiago represente y con su autorización; si no la hay, se prueba sin perfil (solo extracción y citas, sin veredicto ni G1) y se anota.
- **Pliegos.** Son documentos públicos de SECOP II, pero pueden traer nombres y firmas de funcionarios ([evals/README.md](../../evals/README.md#qué-hay-en-el-repositorio-y-qué-no)). Se cargan solo el pliego, la invitación y las adendas de §3, no anexos con datos de personas.
- **Cuenta.** Los datos de registro (correo, nombre) son de Santiago y los entrega con su consentimiento. Se recomienda un correo dedicado a pruebas.

### 7.3 Términos de uso y publicación

- Antes de usar cada servicio se leen sus términos. Si prohíben las pruebas comparativas, el uso automatizado o la publicación de resultados, se respetan y se anota. **No se automatiza ni se extrae información de forma masiva**: todo es manual, como lo haría un usuario.
- Las salidas completas de los servicios **no se copian al repositorio**, que es público ([ADR-0021](../decisiones/adr/0021-repo-publico-evals-privadas.md)): se guardan en la carpeta privada.
- **Decisión detectada (🔴, no tomada).** Publicar resultados con el nombre de los competidores en un repositorio público es publicidad comparativa, con posible impacto legal (Ley 256 de 1996, actos de comparación; Ley 1480 de 2011, publicidad; **supuesto**, por verificar con un abogado) y de reputación. Opciones: (A) resultados nominados solo en la carpeta privada y en el repositorio solo agregados anónimos («Competidor A, B»); (B) publicar con nombres, verificables y fechados; (C) no publicar nada. **Recomendación de Claude: A.** Hay que registrarla en `PENDIENTES.md`. **Mientras no se decida**, §10 se llena solo con códigos (C1, C2…) y la tabla que une códigos y nombres vive en la carpeta privada. En este documento los códigos ya aparecen junto a los nombres en §2: si se elige A, la columna «Competidor» de §2 se reemplaza antes de llenar §10.

## 8. Cómo se convierte en insumo para D-024

ADR-0025 ya eligió B + D. La prueba **confirma** esa posición o **activa** la condición de revisión que la misma ADR dejó prevista. Claude no toma esa decisión: si se activa, se registra una nueva decisión con opciones (C o D de ADR-0025).

Reglas propuestas para leer los resultados (Santiago puede ajustarlas **antes** de ejecutar, §7.1). «Mejor competidor» es el que tiene la mayor M1 total entre C1 a C4:

| Resultado del mejor competidor | Lectura | Acción |
|---|---|---|
| M1 ≥ 90 %, M4 ≥ 90 % y ningún G1 o G2 en los tres pliegos | La calidad ya no deja espacio; la diferencia de Licita se reduce a publicar la métrica | Registrar decisión nueva: revisar ADR-0025 (C o D) |
| M1 entre 70 % y 90 %, o algún G1 o G2 | Hay espacio, pero el margen depende de que Licita lo supere de forma medida | Confirmar B; Licita debe superar al mejor competidor en M1 y M6 en el mismo conjunto antes de publicar la comparación |
| M1 < 70 %, o G1 en más de un pliego | La calidad verificable es un diferenciador real | Confirmar B; usar M1, M4 y G1 como mensaje del Lean Canvas (F1-T03) |

Además:

- **Si Licita queda por debajo del mejor competidor** en M1 o tiene más errores graves, eso se registra tal cual: es un hallazgo para F5 (prompts y evals), no un motivo para cambiar la rúbrica.
- **Puntaje legal y abstenciones.** Si ningún servicio estima el puntaje legal con cita a la norma ni se abstiene ante la ambigüedad, se confirman esos dos diferenciadores de ADR-0025 y el punto 13 de la [§7.2 del anexo](anexos/competencia-detallada.md#72--por-verificar). Si alguno lo hace, se actualiza la [§4.3 del anexo](anexos/competencia-detallada.md#43-frente-a-las-herramientas-con-ia-para-pliegos-d-la-categoría-crítica).
- **Fricción.** Un M9 alto en los competidores (perfil con RUP completo, bloqueos) es un argumento de producto, pero secundario frente a M1 y G1.
- El resumen de §10.4 se lleva a D-024 / ADR-0025 como sección «Validación» y a F1-T03.

## 9. Plantilla de registro

Se copia una vez por servicio. Las salidas completas y las notas con nombres quedan en la carpeta privada.

### 9.1 Ficha del servicio

| Campo | Valor |
|---|---|
| Código | |
| Fecha de ejecución | |
| Plan y límites del plan gratuito | |
| ¿Pidió tarjeta? | |
| ¿Pidió NIT o RUP reales? ¿Qué se hizo? | |
| Términos de uso: ¿permiten esta prueba? (enlace y fecha de lectura) | |
| Versión o fecha del servicio, si aparece | |
| Archivos cargados (SHA-256) o búsqueda por número | |
| Reintentos y motivo | |
| Excluido (sí / no) y motivo | |
| Datos que quedaron en el servicio; ¿se borraron? | |

### 9.2 Requisitos por pliego (una tabla por pliego)

| Req. anotado | Tipo | Categoría (correcto / incorrecto / omitido / inventado / dudoso) | Página citada | Página correcta (sí / no) | Sección correcta (sí / no / no da) | Veredicto del servicio | Veredicto esperado | Error grave (G1-G4) | Nota |
|---|---|---|---|---|---|---|---|---|---|
| R-01 | | | | | | | | | |
| R-02 | | | | | | | | | |
| (inventado) | | | | | | | — | | |

### 9.3 Resumen por pliego

| Métrica | P1 | P2 | P3 | Total |
|---|---|---|---|---|
| M1 jurídicos (correctos / anotados) | | | | |
| M1 financieros | | | | |
| M1 organizacionales | | | | |
| M1 técnicos | | | | |
| M1 experiencia | | | | |
| M1 total | | | | |
| M2 precisión (correctos / salida) | | | | |
| M3 presencia de citas | | | | |
| M4 exactitud de la página | | | | |
| M5 exactitud de la sección | | | | |
| M6 G1 / G2 / G3 / G4 | | | | |
| Falsos «no cumple» | | | | |
| M7 omisiones | | | | |
| Factores correctos / anotados | | | | |
| Puntaje legal con cita a la norma (sí / no / parcial) | | | | |
| Abstenciones ante ambigüedad / ambiguos anotados | | | | |
| M8 minutos de análisis / de revisión | | | | |
| M9 fricción (1-5) y pasos | | | | |

## 10. Resultados

**Pendiente: ejecución por Santiago.**

### 10.1 Servicios probados y excluidos

Pendiente: ejecución por Santiago.

### 10.2 Comparación (totales de los tres pliegos)

| Métrica | L (Licita) | C1 | C2 | C3 | C4 | B0 |
|---|---|---|---|---|---|---|
| M1 total | | | | | | |
| M2 precisión | | | | | | |
| M3 presencia de citas | | | | | | |
| M4 exactitud de la página | | | | | | |
| M5 exactitud de la sección | | | | | | |
| M6 errores graves (G1 / G2 / G3 / G4) | | | | | | |
| M7 omisiones | | | | | | |
| M8 minutos (análisis / revisión) | | | | | | |
| M9 fricción | | | | | | |

### 10.3 Observaciones

Pendiente: ejecución por Santiago.

### 10.4 Lectura para D-024

Pendiente: ejecución por Santiago.
