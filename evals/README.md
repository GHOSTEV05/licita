# Evals de Licita

Conjuntos dorados y runner de evals (F5-T08) del motor de IA: extracción de requisitos, fechas y presupuesto con citas al pliego, y compatibilidad.

## Qué hay en el repositorio y qué no

El repositorio es **público** y los pliegos reales **no** se suben ([ADR-0021](../docs/decisiones/adr/0021-repo-publico-evals-privadas.md)):

| En el repositorio (`evals/`) | Fuera del repositorio (carpeta privada) |
|---|---|
| Esta guía, la [guía de anotación](guia-anotacion.md), la [selección de procesos](mini/seleccion.md), un [ejemplo ficticio](mini/ejemplo-anotacion.json) del formato y un [conjunto ficticio](ejemplo/mini/) para probar el runner | Los PDF de los pliegos y adendas, y las anotaciones reales (`<proceso>.json`) |
| Métricas agregadas que publique el runner (F5-T08) | Salidas completas del modelo sobre pliegos reales |

Aunque los pliegos son documentos públicos de SECOP II, pueden contener nombres, firmas y números de documento de funcionarios y personas naturales. Por eso viven en almacenamiento privado y las citas que se publiquen deben ir redactadas.

## Carpeta privada

🟡 **PROVISIONAL:** la carpeta privada es `../licita-evals/` (hermana del repositorio) o la que indique la variable `LICITA_EVALS_DIR`. La copia de respaldo en almacenamiento S3-compatible queda para cuando exista (ADR-0009). `.gitignore` excluye además `evals/privado/` por si alguien la crea dentro del repo por error.

```text
licita-evals/
└── mini/
    ├── pdf/
    │   └── CO1.BDOS.11136224/
    │       ├── pliego-definitivo.pdf
    │       └── adenda-01.pdf
    ├── anotaciones/
    │   └── CO1.BDOS.11136224.json
    ├── texto/                      (opcional) texto por página ya extraído
    │   └── CO1.BDOS.11136224/
    │       └── pliego.json
    └── predicciones/               (opcional) salida fija para el cliente falso
        └── CO1.BDOS.11136224.json
```

El nombre de cada PDF es el `fileName` de su documento en la anotación.

## Conjuntos

| Conjunto | Tarea | Tamaño | Estado |
|---|---|---|---|
| `mini` | F5-T01 | 5 pliegos de TI, estratificados por modalidad (ADR-0012) | Selección hecha; faltan la descarga y la anotación |
| extenso | F5-T12 (post-MVP) | 20 a 30 pliegos | Pendiente |

## Runner de evals (F5-T08)

Pasa cada pliego anotado por el mismo `PliegoAnalyzer` del producto (prompt versionado, validación con el esquema, verificación de citas contra el texto) y compara la salida con la anotación campo por campo. El código está en `apps/api/src/evals/`.

```bash
npm run evals                                   # cliente falso: sin red ni costo
npm run evals -- --informe informe.md --json metricas.json
npm run evals -- --dir ../licita-evals --conjunto mini
```

**Qué conjunto usa.** `--dir`, o la variable `LICITA_EVALS_DIR`, o `../licita-evals` si existe. Si no encuentra ninguno, usa el [conjunto ficticio del repositorio](ejemplo/mini/) y lo avisa en el informe. Las rutas relativas se resuelven desde la carpeta donde se escribe el comando.

**Qué devuelve el modelo.** Por defecto, el `FakeLlmClient`:

- si existe `predicciones/<proceso>.json`, devuelve esa salida (el ejemplo ficticio trae una con errores a propósito: una adenda ignorada, un umbral equivocado, un requisito omitido, uno inventado, una cita en la página equivocada y un factor omitido);
- si no, devuelve la propia anotación (**modo oráculo**). Sirve para validar la anotación y la tubería: debe dar 100 %; si no, la anotación tiene un error (por ejemplo, una cita que no está en la página indicada).

Con `--proveedor anthropic --confirmar-costo` usa el modelo real configurado (`LLM_MODEL_ANALYSIS` y `ANTHROPIC_API_KEY` en el entorno; [ADR-0028](../docs/decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md)). Cada pliego es una llamada paga: sin `--confirmar-costo` el runner se niega.

### Métricas

| Métrica | Cómo se calcula |
|---|---|
| Presupuesto, valor por lote, puntaje total | Exactitud: el número coincide. Extraer un valor que la anotación no trae cuenta como error. |
| Fechas | Se emparejan por tipo de hito. Exactitud del instante (la zona se normaliza) y precisión / exhaustividad / F1 de los hitos. |
| Requisitos habilitantes | Se emparejan por tipo (y por indicador si ambos traen regla). Un requisito acierta si coinciden todos sus campos: indicador, comparador, umbral, unidad y cobertura indeterminada; en experiencia, clases UNSPSC, forma de cubrirlas, valor mínimo, base y máximo de contratos; además, a quién aplica y los lotes. Precisión / exhaustividad / F1, global y por tipo, y exactitud de cada campo entre los pares. |
| Factores de ponderación | Se emparejan por tipo; aciertan si coincide el puntaje máximo. Precisión / exhaustividad / F1. |
| Página de la cita | Entre los elementos emparejados: alguna cita de la salida está en el mismo documento y página que alguna de la anotación. 🟡 PROVISIONAL: tolerancia 0 páginas (`--tolerancia-paginas`). |
| Fragmento verificable | Entre todas las citas de la salida: el fragmento está en la página citada del PDF (`verifyCitation`, RF-027). Se cuenta aparte la cita que sí está en otra página. |
| Estado de los elementos | Verificado, solo cita (algún valor no está en la cita) o no verificado, como lo ve la compatibilidad. |

Los resultados salen globales, **por modalidad** ([ADR-0012](../docs/decisiones/adr/0012-modalidades-mvp.md)) y **por origen de la anotación** (`humana` o `preanotada-verificada`, [guía §4](guia-anotacion.md#4-pre-anotación-asistida)). Un análisis fallido (salida inválida, pliego escaneado…) cuenta todos los elementos como faltantes. El código de salida es 1 si hay anotaciones inválidas o análisis fallidos.

**Privacidad.** El informe no copia fragmentos del pliego: solo rutas, tipos, números y páginas. Aun así, el de un conjunto real debe guardarse en la carpeta privada; al repositorio solo van métricas agregadas (ADR-0021).

### Cómo medir con los pliegos reales

1. Descargar los PDF de [la selección](mini/seleccion.md) en `../licita-evals/mini/pdf/<proceso>/`.
2. Anotar cada pliego con la [guía](guia-anotacion.md) en `../licita-evals/mini/anotaciones/<proceso>.json`.
3. `npm run evals` (oráculo): valida el formato, el SHA-256 y que cada cita de la anotación esté en su página. Corregir hasta que dé 100 %.
4. Con el modelo real: `npm run evals -- --proveedor anthropic --confirmar-costo --informe ../licita-evals/mini/informe.md`.
