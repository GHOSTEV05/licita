---
status: aceptado
date: 2026-12-14
decision-makers: Santiago
consulted: Claude, analista-negocio
informed: ""
decision-id: D-022
---

# Correo transaccional con Resend detrás de una interfaz Mailer

## Contexto y planteamiento del problema

Las alertas (F5-T10) y la verificación y recuperación de cuenta (F3-T06) envían correos. El proveedor es un nuevo encargado de datos personales (correos de usuarios) y puede tener costo.

## Factores de decisión

* Integración con Node/TypeScript.
* Plan gratuito para el MVP.
* Entregabilidad.
* Región de los datos y DPA (Ley 1581).

## Opciones consideradas

* A — Resend
* B — Amazon SES
* C — Postmark
* D — Brevo

## Resultado de la decisión

Opción elegida: "**A — Resend, verificando antes límites, región de datos y DPA**".

### Consecuencias

* Buena, porque tiene un SDK de TypeScript simple y un plan gratuito para empezar.
* Buena, porque detrás de la interfaz `Mailer` se puede cambiar a SES si crece el volumen.
* Condición: antes de F3-T06 hay que verificar en la documentación vigente de Resend los límites del plan gratuito, la región de procesamiento y la disponibilidad de un DPA. Si algo falla, se pasa a B (SES) actualizando este ADR.
* No se crea ninguna cuenta sin acción de Santiago. Se requiere un dominio propio para el remitente (SPF/DKIM), que depende de la decisión de marca y dominio.

### Confirmación

Pruebas de contrato de `Mailer` con un adaptador falso; el correo de verificación se prueba en staging.

## Pros y contras de las opciones

### A — Resend

* Buena, porque tiene buena DX y un plan gratuito.
* Mala, porque es un proveedor joven.

### B — SES

* Buena, porque es barato a escala.
* Mala, porque su configuración es pesada.

### C — Postmark

* Buena, porque tiene buena entregabilidad.
* Mala, porque no tiene plan gratuito permanente.

### D — Brevo

* Buena, porque tiene plan gratuito y sirve para marketing.
* Mala, porque es menos transaccional.

## Más información

[D-022 en PENDIENTES.md](../PENDIENTES.md#d-022--proveedor-de-correo-transaccional).
