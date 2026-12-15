# Evals de Licita

Conjuntos dorados y, más adelante, el runner de evals (F5-T08) del motor de IA: extracción de requisitos, fechas y presupuesto con citas al pliego, y compatibilidad.

## Qué hay en el repositorio y qué no

El repositorio es **público** y los pliegos reales **no** se suben ([ADR-0021](../docs/decisiones/adr/0021-repo-publico-evals-privadas.md)):

| En el repositorio (`evals/`) | Fuera del repositorio (carpeta privada) |
|---|---|
| Esta guía, la [guía de anotación](guia-anotacion.md), la [selección de procesos](mini/seleccion.md) y un [ejemplo ficticio](mini/ejemplo-anotacion.json) del formato | Los PDF de los pliegos y adendas, y las anotaciones reales (`<proceso>.json`) |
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
    └── anotaciones/
        └── CO1.BDOS.11136224.json
```

## Conjuntos

| Conjunto | Tarea | Tamaño | Estado |
|---|---|---|---|
| `mini` | F5-T01 | 5 pliegos de TI, estratificados por modalidad (ADR-0012) | Selección hecha; faltan la descarga y la anotación |
| extenso | F5-T12 (post-MVP) | 20 a 30 pliegos | Pendiente |
