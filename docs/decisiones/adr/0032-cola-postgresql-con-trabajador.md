---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, arquitecto
informed: ""
decision-id: D-031
---

# El análisis corre en una cola sobre PostgreSQL con un proceso trabajador separado

## Contexto y planteamiento del problema

En el MVP, el análisis corre en segundo plano **dentro del proceso de la API** (🟡 provisional). Si la API se reinicia, los análisis en curso se marcan «interrumpidos» y hay que relanzarlos. Al desplegar en el PaaS de [ADR-0009](0009-hosting-paas.md) habrá reinicios por despliegue, varias instancias y análisis de minutos con la API real. ¿Dónde se ejecuta el análisis en producción?

## Factores de decisión

* Tolerancia a reinicios y reintentos.
* No agregar servicios de pago.
* Complejidad operativa para una sola persona.

## Opciones consideradas

* A — Seguir en el proceso de la API, con recuperación al arrancar
* B — Cola en PostgreSQL (p. ej. pg-boss o graphile-worker) con un proceso trabajador separado
* C — Cola gestionada (Redis del PaaS + BullMQ, o un servicio de colas en la nube)

## Resultado de la decisión

Opción elegida: "**B — Cola en PostgreSQL**", respondida por Santiago el 2026-12-18. Funciona así:

* La API encola el trabajo en la misma transacción que crea el análisis.
* Un proceso trabajador, desplegado como otro servicio del mismo PaaS, lo ejecuta con reintentos, plazo y concurrencia controlada.
* La librería concreta (pg-boss o graphile-worker) se elige en F3-T07 con una prueba corta. Es una decisión 🟡: las dos son de código abierto, sin costo, y se pueden intercambiar detrás de un puerto propio.

### Consecuencias

* Buena, porque aprovecha PostgreSQL ([ADR-0004](0004-postgresql-pgvector.md)) sin servicios nuevos de pago, y el encolado es transaccional con los datos.
* Buena, porque los análisis sobreviven a los despliegues y la carga se reparte entre instancias.
* Mala, porque hay un proceso más que desplegar y vigilar, y algo más de carga sobre PostgreSQL. Mitigación: concurrencia baja y limpieza de los trabajos terminados.
* La 🟡 «análisis en el proceso de la API» queda reemplazada al implementar F3-T07. El código actual (`AnalysisService`, `recoverInterrupted`) se adapta a un puerto `AnalysisQueue`.
* Se desbloquean F3-T07 (contenedores y staging) y F2-T11 (arc42 §6-12 y la vista de despliegue, que incluye el trabajador).
* Si más adelante se migra a AWS o el volumen lo exige, se puede pasar a C sin cambiar el dominio.

### Confirmación

Prueba de integración en F3-T07: se reinicia la API con un análisis en curso, y el trabajador lo completa o lo reintenta sin intervención. La vista de despliegue de arc42 muestra el servicio trabajador.

## Pros y contras de las opciones

### A — En el proceso de la API

* Buena, porque no requiere infraestructura nueva.
* Mala, porque pierde trabajo en cada despliegue y no escala.

### B — Cola en PostgreSQL

* Buena, porque no agrega servicios, ofrece reintentos y es transaccional.
* Mala, porque suma un proceso más y algo de carga en la base.

### C — Cola gestionada

* Buena, porque escala mejor.
* Mala, porque tiene costo mensual y es otra pieza que asegurar.

## Más información

* [D-031 en PENDIENTES.md](../PENDIENTES.md#d-031--ejecución-asíncrona-del-análisis-al-desplegar).
* [arc42 §5.7](../../arquitectura/arc42.md), SA-07.
