---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude
informed: ""
decision-id: D-010
---

# Facturación electrónica DIAN: facturador gratuito al inicio y proveedor autorizado con API al automatizar

## Contexto y planteamiento del problema

Si Licita cobra en Colombia, debe expedir factura electrónica válida ante la DIAN por cada venta. La obligación concreta depende de la figura con la que facture Santiago (persona natural o jurídica, régimen tributario).

## Factores de decisión

* Costo mientras haya pocos clientes.
* Escalabilidad con suscripciones recurrentes.
* Cumplimiento tributario.

## Opciones consideradas

* A — Facturador gratuito de la DIAN (manual)
* B — Proveedor tecnológico autorizado con API
* C — Facturación desde la pasarela de cobro

## Resultado de la decisión

Opción elegida: "**A → B: facturador gratuito DIAN al inicio; proveedor autorizado con API al automatizar. Validar antes con contador**".

### Consecuencias

* Buena, porque no tiene costo al inicio.
* Mala, porque el proceso es manual y no escala. F7-T03 se divide así: primero un procedimiento manual documentado, luego la integración con API cuando el volumen lo justifique.
* La elección del proveedor de B (Alegra, Siigo u otro) es 🔴 y se registrará como nueva decisión cuando llegue el momento.
* Requisito previo: validación con un contador de la figura tributaria. Claude no da asesoría tributaria.

### Confirmación

Antes del primer cobro existe el procedimiento manual documentado en `docs/operacion/` y la validación del contador está anotada.

## Pros y contras de las opciones

### A — Facturador gratuito

* Buena, porque es gratis.
* Mala, porque es manual.

### B — Proveedor con API

* Buena, porque es automático.
* Mala, porque tiene un costo mensual.

### C — Desde la pasarela

* Buena, porque usa un solo proveedor.
* Mala, porque es incierto si existe.

## Más información

[D-010 en PENDIENTES.md](../PENDIENTES.md#d-010--facturación-electrónica-dian).
