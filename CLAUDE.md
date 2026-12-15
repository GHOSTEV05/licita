# Licita — Guía de trabajo para Claude

## 1. Producto

**Licita** es un SaaS con IA que ayuda a **pymes colombianas** a ganar contratos públicos:

1. **Encuentra** procesos de contratación en **SECOP II** (datos abiertos / OCDS).
2. **Analiza pliegos PDF** y extrae requisitos habilitantes, de experiencia y factores de evaluación.
3. **Calcula la compatibilidad** entre el proceso y el perfil de la empresa (RUP, códigos UNSPSC, indicadores financieros, experiencia) con **explicación y citas** al pliego (página/sección).
4. **Alerta** oportunidades relevantes.

Objetivos: (a) proyecto de portafolio de AI Engineering de Santiago, (b) producto capaz de **facturar**.
Usuarios: gerentes y equipos comerciales de pymes que se presentan a licitaciones; consultores de licitaciones.

## 2. Glosario del dominio

| Término | Definición |
|---|---|
| **SECOP II** | Sistema Electrónico de Contratación Pública de Colombia (Colombia Compra Eficiente) donde se publican y gestionan los procesos. |
| **Proceso de contratación** | Procedimiento por el que una entidad estatal selecciona contratista (licitación pública, selección abreviada, concurso de méritos, mínima cuantía, contratación directa). |
| **Pliego de condiciones** | Documento (proyecto y definitivo) que fija objeto, requisitos, criterios de evaluación, cronograma y reglas del proceso. Fuente principal que analiza la IA. |
| **Requisitos habilitantes** | Condiciones mínimas que el proponente debe cumplir para que su oferta sea evaluada: **jurídicos**, **financieros** (liquidez, endeudamiento, cobertura de intereses), **organizacionales** (rentabilidad del patrimonio y del activo), **técnicos** y de **experiencia**. No otorgan puntaje: habilitan o no. |
| **Factores de ponderación** | Criterios que sí otorgan puntaje (precio, calidad, apoyo a la industria nacional, emprendimientos de mujeres, mipyme, etc.). |
| **Experiencia acreditada** | Contratos previos que el proponente demuestra (normalmente vía RUP) clasificados en códigos UNSPSC y expresados en SMMLV. |
| **RUP** | Registro Único de Proponentes, llevado por las Cámaras de Comercio; certifica experiencia, capacidad financiera y organizacional, y clasificación UNSPSC. |
| **UNSPSC** | Clasificador de bienes y servicios de Naciones Unidas (segmento, familia, clase, producto) usado para clasificar procesos y experiencia. |
| **Adenda** | Documento que modifica el pliego después de publicado (cronograma, requisitos…). Puede cambiar el resultado de compatibilidad. |
| **OCDS** | Open Contracting Data Standard: estándar abierto para publicar datos de contratación (planning, tender, award, contract, implementation). |
| **Proponente / oferente** | Persona natural o jurídica (o consorcio/unión temporal) que presenta oferta. |
| **SMMLV** | Salario mínimo mensual legal vigente; unidad usada para cuantías y experiencia. |
| **CDP** | Certificado de Disponibilidad Presupuestal de la entidad. |
| **Compatibilidad (score)** | Métrica propia de Licita: grado de cumplimiento estimado de la empresa frente a los habilitantes y factores de un proceso, siempre con justificación y citas. |

## 3. REGLA DE DECISIONES (obligatoria)

Toda decisión se clasifica **antes** de actuar:

| Nivel | Qué es | Qué hace Claude |
|---|---|---|
| 🔴 **BLOQUEANTE** | Stack, proveedor LLM, base de datos, nube, pasarela de pago, precios, alcance del MVP, marca/nombre/dominio, licencias, cualquier cosa **costosa de revertir** o con **impacto legal o económico** (contratar servicios de pago, tratar datos personales de forma nueva, términos y condiciones, etc.). | **Nunca la toma.** 1) Ejecuta `/registrar-decision` → entrada en `docs/decisiones/PENDIENTES.md` con ID `D-NNN`, contexto, 2-4 opciones con pros/contras, recomendación, qué bloquea y campo vacío `Decisión de Santiago:`. 2) Marca la(s) tarea(s) en `docs/PLAN.md` con `[BLOQUEADA por D-NNN]`. 3) Continúa con la siguiente tarea no bloqueada. |
| 🟡 **PROVISIONAL** | Reversible con poco costo (nombre de una carpeta interna, librería auxiliar intercambiable, valor por defecto de configuración). | Elige un default razonable, lo marca en código/doc con `🟡 PROVISIONAL (motivo)` y lo añade a la tabla «Provisionales» de `PENDIENTES.md`. |
| 🟢 **MENOR** | Detalle de implementación sin impacto externo. | Decide y lo registra en el mensaje de commit o en «Registro de decisiones menores» de `docs/PLAN.md`. |

Reglas adicionales:
- **Ante la duda entre 🔴 y 🟡, es 🔴.**
- Las decisiones resueltas por Santiago se convierten en **ADR formato MADR** en `docs/decisiones/adr/NNNN-titulo.md` (usa `/aplicar-decisiones`).
- Nunca implementes código que presuponga una 🔴 pendiente (p. ej. no instales un SDK de LLM si D-004 está pendiente).
- Nunca ejecutes acciones con costo (crear cuentas, comprar dominios, desplegar en nube de pago).

## 4. Estándares obligatorios

| Estándar | Aplica a | Artefacto |
|---|---|---|
| ISO/IEC/IEEE 29148 | Requisitos (SRS, IDs `RF-xxx`, `RNF-xxx`, criterios verificables) | `docs/requisitos/SRS.md` |
| ISO/IEC/IEEE 42010 + **arc42** + **C4** | Descripción de arquitectura, vistas y puntos de vista | `docs/arquitectura/arc42.md`, `docs/arquitectura/diagramas/` |
| UML 2.5.1 en **PlantUML** | Diagramas de clases, secuencia, componentes, estados, despliegue | `docs/arquitectura/diagramas/*.puml` |
| BPMN 2.0 | Procesos de negocio | `docs/requisitos/bpmn/*.bpmn` (+ descripción .md) |
| ISO/IEC 25010 | Atributos de calidad y escenarios | sección 10 de arc42 + RNF del SRS |
| OWASP ASVS **nivel 2** + OWASP Top 10 | Seguridad web/API | `docs/seguridad/asvs-l2.md` |
| OWASP Top 10 for LLM Applications | Seguridad IA (prompt injection en pliegos, fuga de datos, etc.) | `docs/seguridad/owasp-llm-top10.md` |
| STRIDE | Modelado de amenazas | `docs/seguridad/modelo-amenazas.md` |
| ISO/IEC 42001 + NIST AI RMF (referencia) | Gestión de riesgos de IA | `docs/ia/gestion-riesgos-ia.md` |
| ISO/IEC/IEEE 29119 | Estrategia, planes y casos de prueba | `docs/calidad/estrategia-pruebas.md` |
| WCAG 2.2 AA | Accesibilidad del frontend | criterios en historias de UI + pruebas automáticas |
| OpenAPI 3.1 | Contrato de la API | `docs/api/openapi.yaml` |
| OCDS | Modelo de datos de contratación | mapeo en `docs/datos/ocds-mapeo.md` |
| Ley 1581 de 2012 (+ Decreto 1377/2013) | Datos personales en Colombia | `docs/legal/tratamiento-datos.md` |

## 5. Convenciones

- **Commits:** Conventional Commits; tipo en inglés, descripción en español (`feat(ingesta): descargar procesos de SECOP II`).
- **Ramas:** una por funcionalidad: `feat/<tema>`, `fix/<tema>`, `docs/<tema>`, `chore/<tema>`. No trabajar directo en `main`. **Claude nunca fusiona ni hace push a `main`**: sube su rama con `git push -u origin <rama>` cuando las verificaciones están en verde, y Santiago revisa y fusiona el pull request en GitHub (decisión de Santiago, 2026-12-14). Cada tarea parte de `origin/main` actualizado; si depende de una rama aún no fusionada, parte de esa rama y lo indica. Nunca push forzado ni borrado de ramas remotas.
- **Secretos:** nunca en el código ni en el repo. Solo `.env.example` con nombres de variables. No leas ni escribas `.env` (hay un hook que lo bloquea).
- **Definición de terminado:** pruebas que pasan, lint y typecheck limpios, documentación y diagramas actualizados, tarea marcada en `docs/PLAN.md`.
- **IA:** prompts versionados en el repo, salidas estructuradas validadas con esquema, toda afirmación de compatibilidad con cita al pliego, evals antes de cambiar un prompt o modelo.
- **Idioma:** documentación y UI en español (Colombia); identificadores de código en inglés.

## 6. Mapa de trabajo

| Necesidad | Usa |
|---|---|
| Modelo de negocio, BPMN, SRS | subagente `analista-negocio` |
| arc42, C4, UML, ADR | subagente `arquitecto`, skill `/diagrama-uml` |
| RAG, extracción, prompts, evals, costos | subagente `ingeniero-ia` |
| Revisión de seguridad | skill `/auditoria` (usa `auditor-seguridad`, solo lectura) |
| Pruebas y evals | subagente `qa` |
| Docs y README sincronizados | subagente `documentador` |
| Registrar una 🔴 | `/registrar-decision` |
| Aplicar respuestas de Santiago | `/aplicar-decisiones` |
| Avanzar | `/siguiente-tarea` |
| Estado del proyecto | `/resumen` |

Archivos clave: `docs/PLAN.md` (fuente de verdad de tareas), `docs/decisiones/PENDIENTES.md`, `docs/decisiones/adr/`.
