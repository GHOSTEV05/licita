# Guía de anotación de pliegos (conjunto dorado)

Esta guía dice cómo anotar un pliego para que sirva de respuesta correcta al evaluar la extracción de Licita (F5-T06) y su compatibilidad (F5-T07). Anotar un pliego toma entre 1 y 2 horas. Para el conjunto mini (F5-T01) bastan cinco.

## 1. Qué se anota

| Bloque | Qué incluye | Qué no incluye |
|---|---|---|
| **Presupuesto oficial** | Valor total en pesos, con IVA si el pliego lo dice así. Si hay lotes, el valor de cada lote. | CDP, vigencias futuras, forma de pago. |
| **Fechas** | Cierre (presentación de ofertas), publicación del pliego definitivo y, si están, plazo de observaciones, audiencia de riesgos o de aclaraciones, informe de evaluación y adjudicación. Con hora y zona horaria (Colombia, −05:00). | Plazo de ejecución del contrato. |
| **Requisitos habilitantes** | Cada condición de cumple / no cumple: jurídicos, financieros, organizacionales, técnicos y de experiencia. | Formularios, garantías y obligaciones del contratista. |
| **Factores de ponderación** | Cada criterio que da puntaje y su puntaje máximo: precio, calidad, industria nacional, mipyme, mujeres, discapacidad y otros. | Reglas de desempate. |

## 2. Reglas

1. **Fuente.** Se anota el **pliego definitivo** (o la invitación pública en mínima cuantía) con **todas sus adendas**. Si una adenda cambia un valor, se anota el valor final y se cita la adenda; el valor anterior va en `notes`.
2. **Un requisito, una condición verificable.** Si el pliego dice «liquidez ≥ 1,5 y endeudamiento ≤ 0,6», son dos requisitos. Los jurídicos genéricos (certificado de existencia, RUT, antecedentes) se anotan juntos en un solo requisito jurídico con varias citas.
3. **Valores normalizados.** Indicadores en decimal (0,6, no 60 %). Experiencia en SMMLV si el pliego la da así; si la da como porcentaje del presupuesto, se anota el porcentaje con `valueBasis: "percent-budget"`. Las clases UNSPSC exigidas se anotan con 8 dígitos terminados en 00 (`43233200`).
4. **Página = página del PDF**, contada desde 1 como la muestra el visor, **no** el número impreso en el pie. Si la condición ocupa dos páginas, se cita la página donde empieza.
5. **Cita literal y corta.** El fragmento se copia tal cual (hasta 300 caracteres) y debe bastar para justificar el valor anotado. Los nombres, firmas y números de documento de personas se reemplazan por `[REDACTADO]`.
6. **Lo que el pliego no dice no se inventa.** Si un pliego no exige cobertura de intereses, simplemente no aparece. Si una condición es ambigua, se anota con `"ambiguous": true` y una nota que explique las dos lecturas posibles.
7. **Umbrales diferenciales para mipymes.** Si el pliego fija un umbral distinto para mipymes, se anotan los dos requisitos y el de mipymes lleva `appliesTo: "mipyme"`.
8. **Lotes.** Si los requisitos cambian por lote, cada requisito lleva `lots: ["1"]`. Si aplican a todos, se omite.
9. **Indeterminado.** Si el pliego dice cómo trata la cobertura de intereses indeterminada (sin gastos de intereses), se anota en la regla con `undeterminedPasses: true|false`.

## 3. Formato

🟡 **PROVISIONAL:** un archivo JSON por proceso (`<id del portafolio>.json`) con `formatVersion: 1`. El bloque `extraction` usa **exactamente** el esquema de salida del análisis (`pliegoExtractionSchema` en `packages/domain/src/extraction.ts`, F5-T02), así que se valida con el mismo código. Si el formato cambia, se sube la versión y el runner (F5-T08) convierte los archivos anteriores. El ejemplo completo, con datos ficticios, está en [mini/ejemplo-anotacion.json](mini/ejemplo-anotacion.json).

| Campo | Contenido |
|---|---|
| `process` | `portfolioId`, `modality`, `secopUrl` |
| `documents[]` | `key` (nombre corto que usan las citas), `role` (`pliego-definitivo`, `invitacion`, `adenda`), `secopDocumentId`, `fileName`, `sha256` del PDF y `pages` |
| `extraction.schemaVersion` | `1` |
| `extraction.budget` | `totalCop`, `lots[]` (opcional) y `citations[]`; `null` si el pliego no lo dice |
| `extraction.schedule[]` | `kind` (`cierre`, `pliego-definitivo`, `observaciones`, `audiencia`, `evaluacion`, `adjudicacion`, `otro`), `value` (ISO 8601 con zona) y `citations[]` |
| `extraction.requirements[]` | `id` (R-01…), `type` (`juridico`, `financiero`, `organizacional`, `tecnico`, `experiencia`), `description`, `rule` (para indicadores: `indicator`, `comparator`, `threshold`, `unit`), `experience` (para experiencia: `unspscClasses`, `minValue`, `valueBasis`, `maxContracts`, `classMatch`: `any` o `all`), `lots`, `ambiguous`, `citations[]` |
| `extraction.scoringFactors[]` | `id` (F-01…), `type`, `maxPoints`, `citations[]` |
| `extraction.totalPoints`, `extraction.pluralBidders`, `extraction.warnings` | Puntaje total del pliego con su cita (`{ value, citations }`, o `null`), regla de proponentes plurales como texto con cita (o `null`) y avisos (vacío al anotar) |
| `annotation` | `annotator` (iniciales), `date`, `minutes` empleados y `origin` (`humana` o `preanotada-verificada`) |

Cada cita es `{ "document": "<key>", "page": 34, "section": "4.2.1", "quote": "…" }`. La sección es opcional y el fragmento debe tener entre 20 y 400 caracteres.

## 4. Pre-anotación asistida

🟡 **PROVISIONAL:** para ahorrar tiempo, Claude puede leer el PDF de la carpeta privada (con `npm run pdf:inspect -w @licita/api -- <pdf> --json <salida>`, que usa el mismo lector del producto y numera las páginas igual) y proponer la anotación. Santiago la verifica **contra la página citada, campo por campo**, y entonces el archivo queda con `origin: "preanotada-verificada"`.

**Riesgo:** si el mismo modelo propone las respuestas y luego se evalúa contra ellas, sus errores pueden pasar como aciertos. Para mitigarlo:

- la verificación humana es obligatoria;
- las métricas se reportan separando las anotaciones `humana` de las `preanotada-verificada`;
- en el conjunto extenso (F5-T12), al menos la mitad de los pliegos se anota sin asistencia.

## 5. Lista de control antes de cerrar un pliego

- [ ] El `sha256` coincide con el PDF guardado en la carpeta privada. En Windows: `Get-FileHash -Algorithm SHA256 .\pliego-definitivo.pdf` (PowerShell); en Linux o macOS: `sha256sum pliego-definitivo.pdf`.
- [ ] Están todas las adendas publicadas hasta el cierre.
- [ ] Cada requisito y cada factor tiene al menos una cita con página.
- [ ] Ninguna cita contiene datos de personas sin redactar.
- [ ] El archivo pasa la validación del runner: `npm run evals` en modo oráculo da 100 % y no informa problemas de la anotación ([README](README.md#runner-de-evals-f5-t08)).

## 6. Cómo se mide (F5-T08)

- **Campos simples** (presupuesto, fechas): coincidencia exacta tras normalizar.
- **Requisitos y factores:** precisión y exhaustividad, emparejando por tipo y regla. Un requisito financiero acierta si coinciden el indicador, el comparador y el umbral.
- **Citas:** porcentaje de elementos acertados cuya página citada es la anotada, con tolerancia de 0 páginas.
- Resultados por modalidad ([ADR-0012](../docs/decisiones/adr/0012-modalidades-mvp.md)).
