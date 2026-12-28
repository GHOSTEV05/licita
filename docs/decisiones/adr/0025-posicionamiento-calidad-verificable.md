---
status: aceptado
date: 2026-12-18
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-024
---

# Posicionamiento por calidad verificable, con el portafolio como red de seguridad

## Contexto y planteamiento del problema

El análisis de competencia ([competencia.md](../../negocio/competencia.md)) encontró al menos 7 productos colombianos que analizan pliegos de SECOP II con IA. Tres de ellos ya declaran cruce con el RUP, veredicto por requisito y cita a la página. **Las citas y el cruce con el RUP ya no diferencian a Licita.** ¿Con qué propuesta de valor se presenta Licita en el Lean Canvas (F1-T03) y en el resto del modelo de negocio?

## Factores de decisión

* Diferenciación real y difícil de copiar.
* Los dos objetivos del proyecto: (a) portafolio de AI Engineering y (b) facturar.
* Costo de sostener la diferenciación.

## Opciones consideradas

* A — Mantener [ADR-0006](0006-alcance-mvp-sector-tecnologia.md) tal cual
* B — Diferenciación por calidad verificable
* C — Reenfoque en consultores de licitaciones de TI
* D — Priorizar el valor de portafolio y aceptar una facturación modesta

## Resultado de la decisión

Opción elegida: "**B, con D como red de seguridad**", respondida por Santiago el 2026-12-18. Licita se diferencia por estas cuatro cosas:

* exactitud medida con evals y **publicada**;
* puntaje legal con cita a la norma;
* explicación honesta de la incertidumbre («no determinable» en vez de adivinar);
* nicho de TI.

Si el mercado no paga por eso, el proyecto conserva su valor como portafolio.

### Consecuencias

* Buena, porque nadie publica métricas de exactitud, y es justo lo que valoriza el portafolio de AI Engineering.
* Buena, porque el producto ya se construyó en esa dirección: verificación de citas, veredicto «no determinable», separación entre habilitación y puntaje ([ADR-0013](0013-alcance-score-habilitantes-factores-legales.md)).
* Mala, porque no está probado que las pymes paguen por precisión medida, y hay que sostener esa calidad con evals en cada cambio de prompt o modelo.
* La propuesta de valor se valida con la prueba comparativa F1-T11, sobre los planes gratuitos de Licitta, Leadcitaciones y otros. Santiago crea las cuentas y no se paga nada. Si la prueba muestra que los competidores ya son muy precisos, se reconsideran C o D en una nueva decisión.
* Se desbloquea F1-T03 (Lean Canvas). Las métricas publicadas salen de F5-T08 y F5-T12.

### Confirmación

El Lean Canvas (F1-T03) y el README presentan la exactitud medida como propuesta de valor. Cada cifra publicada sale del runner de evals (F5-T08) con su fecha y su conjunto de datos.

## Pros y contras de las opciones

### A — Mantener ADR-0006

* Buena, porque no cambia el plan.
* Mala, porque deja un producto parecido a otros que ya están en el mercado.

### B — Calidad verificable

* Buena, porque nadie la muestra y se alinea con el portafolio.
* Mala, porque su disposición a pagar no está probada.

### C — Consultores

* Buena, porque es un segmento que paga más.
* Mala, porque Licitta y Licitarus ya tienen planes para consultores y el mercado es más pequeño.

### D — Portafolio

* Buena, porque asegura el objetivo (a).
* Mala, porque debilita el objetivo (b).

## Más información

* [D-024 en PENDIENTES.md](../PENDIENTES.md#d-024--posicionamiento-frente-a-competidores-con-ia).
* [Anexo de competencia detallada](../../negocio/anexos/competencia-detallada.md).
