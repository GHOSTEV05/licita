---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, arquitecto, auditor-seguridad
informed: ""
decision-id: D-030
---

# Cargas y análisis por empresa, con la caché de extracción compartida por huella

## Contexto y planteamiento del problema

Hoy los PDF cargados (`pliego_files`) y los análisis (`analyses`) cuelgan del **proceso**, no de la empresa que los subió. Con varias cuentas ([ADR-0027](0027-modelo-multiempresa-interfaz-de-una.md)), esto trae dos problemas:

* **Integridad** (AM-01, AM-17): un cliente que suba un PDF alterado cambiaría el pliego, el análisis y la compatibilidad que ven todos los demás.
* **Confidencialidad** (auditoría 2026-12-18, SEC-111; arc42 §5.7, SA-02): la búsqueda revelaría qué procesos analiza un competidor, y `GET /analyses/:id` dejaría leer análisis ajenos.

¿Cómo se aíslan los datos sin pagar dos veces por el mismo archivo?

## Factores de decisión

* Integridad y confidencialidad entre empresas (OWASP ASVS V8, LLM Top 10).
* Costo de LLM ([ADR-0028](0028-presupuesto-api-claude-tope-prepago.md)).
* Simplicidad del aislamiento.

## Opciones consideradas

* A — Compartido por proceso (como hoy)
* B — Todo por empresa, sin compartir nada
* C — Híbrido: cargas y análisis por empresa, caché de extracción compartida por huella

## Resultado de la decisión

Opción elegida: "**C — Híbrido**", respondida por Santiago el 2026-12-18. Funciona así:

* Las cargas y los análisis llevan `company_id`, y toda consulta filtra por él (RLS en PostgreSQL o filtro obligatorio en el repositorio).
* La **caché de extracción** es global y su clave es el contenido: SHA-256 del PDF + versión del prompt + modelo.
  * Si dos empresas suben el mismo archivo, la segunda reutiliza la extracción sin pagar.
  * Si suben archivos distintos, cada una ve el suyo.
* La compatibilidad siempre se calcula con el perfil propio.

### Consecuencias

* Buena, porque elimina la contaminación y la fuga entre empresas, y conserva el ahorro de la caché por huella.
* Buena, porque es la evolución natural del código actual, que ya calcula la huella.
* Mala, porque agrega diseño: una caché global con claves por contenido. Además, el tiempo de respuesta podría revelar que otra empresa ya subió el mismo archivo. El riesgo es bajo, porque los pliegos son públicos. Se puede mitigar sin mostrar en la respuesta si hubo acierto de caché.
* Mitigaciones del riesgo residual:
  * La caché compartida solo guarda la extracción, sin perfil ni datos de la empresa.
  * La verificación de citas se hace contra el texto del PDF de cada empresa.
* Se implementa en F3-T06 (autenticación y multi-tenant) y F6-T07 (registro e inicio de sesión), que quedan desbloqueadas. Cierra SEC-111 y SA-02.

### Confirmación

Pruebas de integración en F3-T06:

1. La empresa B no ve ni las cargas ni los análisis de la empresa A, ni por la búsqueda ni por `GET /analyses/:id` (respuesta 404).
2. Si B sube el mismo PDF que A, la extracción se reutiliza sin llamar al LLM.
3. Si B sube un PDF distinto, A no ve ningún cambio.

## Pros y contras de las opciones

### A — Compartido por proceso

* Buena, porque es lo más barato.
* Mala, porque un PDF alterado contamina a todos y se filtra qué analiza cada empresa.

### B — Todo por empresa

* Buena, porque el aislamiento es total y fácil de razonar.
* Mala, porque cada empresa paga su propio análisis del mismo pliego.

### C — Híbrido

* Buena, porque aísla lo que importa sin pagar dos veces.
* Mala, porque agrega algo de diseño y un riesgo bajo de inferencia por tiempos de respuesta.

## Más información

* [D-030 en PENDIENTES.md](../PENDIENTES.md#d-030--aislamiento-de-pliegos-y-análisis-entre-empresas).
* [Auditoría 2026-12-18](../../seguridad/auditoria-2026-12-18.md), SEC-111.
* [arc42 §5.7](../../arquitectura/arc42.md).
