# Tratamiento de datos personales y uso de datos públicos de SECOP: análisis inicial

> **Tarea:** F1-T10 · **Estado:** borrador v1 (2026-12-14) · **Autor:** analista de negocio (Claude) · **Revisión:** pendiente de Santiago y de un abogado
>
> Contexto: [dominio.md](../negocio/dominio.md), [ADR-0005](../decisiones/adr/0005-llm-multiproveedor-claude-principal.md) (LLM multiproveedor, Claude principal), [ADR-0006](../decisiones/adr/0006-alcance-mvp-sector-tecnologia.md) (alcance del MVP), [ADR-0008](../decisiones/adr/0008-pasarela-pagos-wompi.md) (Wompi), [ADR-0009](../decisiones/adr/0009-hosting-paas.md) (PaaS + Postgres gestionado), [ADR-0010](../decisiones/adr/0010-observabilidad-llm-langfuse.md) (Langfuse), [ADR-0011](../decisiones/adr/0011-facturacion-electronica-dian.md) (facturación DIAN) [ADR-0013](../decisiones/adr/0013-alcance-score-habilitantes-factores-legales.md) (score con habilitantes + factores legales) y [ADR-0015](../decisiones/adr/0015-perfil-rup-manual-luego-pdf.md) (perfil RUP: captura manual en el MVP, PDF con IA después).

---

## 0. Advertencia

**Este documento es un análisis técnico preliminar hecho por el equipo de producto. No es asesoría legal ni reemplaza el concepto de un abogado.** Sirve para orientar el diseño del producto (privacidad desde el diseño) y para preparar una revisión jurídica eficiente.

Convenciones:

- **⚖ revisar con abogado:** interpretación o supuesto jurídico que debe validar un profesional antes de lanzar.
- **⚠ por verificar:** dato o referencia que no se pudo confirmar en la fuente oficial durante esta tarea.
- **Supuesto:** afirmación de diseño o de negocio sin fuente.
- `[n]`: remite a la sección [Fuentes](#12-fuentes).
- `[depende de D-NNN]`: depende de una decisión pendiente en [PENDIENTES.md](../decisiones/PENDIENTES.md).

---

## Índice

1. [Resumen](#1-resumen)
2. [Marco normativo](#2-marco-normativo)
3. [Inventario de datos personales](#3-inventario-de-datos-personales)
4. [Roles: responsable, encargados, transmisión y transferencia](#4-roles-responsable-encargados-transmisión-y-transferencia)
5. [Obligaciones (checklist LEG)](#5-obligaciones-checklist-leg)
6. [Datos abiertos de SECOP: reutilización comercial y datos personales](#6-datos-abiertos-de-secop-reutilización-comercial-y-datos-personales)
7. [Riesgos específicos de IA](#7-riesgos-específicos-de-ia)
8. [Recomendaciones de minimización para el MVP y relación con D-014](#8-recomendaciones-de-minimización-para-el-mvp-y-relación-con-d-014)
9. [Preguntas para el abogado](#9-preguntas-para-el-abogado)
10. [Decisiones detectadas](#10-decisiones-detectadas)
11. [Brechas en el PLAN](#11-brechas-en-el-plan)
12. [Fuentes](#12-fuentes)

---

## 1. Resumen

- Licita trata **pocos datos personales propios**, como los de los usuarios de la plataforma. Además, maneja **muchos datos públicos** de SECOP que contienen datos personales: funcionarios, representantes legales y contratistas personas naturales. Que un dato sea público **no exime** de cumplir la ley. Según la Ley 1581, art. 10 parágrafo `[1]`, quien accede a datos públicos sin autorización igual debe cumplir sus disposiciones, incluidos los principios de finalidad y circulación restringida.
- Los datos de **personas jurídicas** (indicadores financieros, UNSPSC y experiencia de una SAS) **no son datos personales** según la Ley 1581, art. 3 lit. c `[1]`. Cuando el proponente es **persona natural**, todo su perfil sí lo es. ⚖
- Los proveedores (LLM, Langfuse, hosting, correo) actúan como **encargados**, y casi todos están fuera de Colombia. Esto configura una **transmisión internacional**, que exige un **contrato de transmisión** (Decreto 1377, arts. 24-25) `[2]` o la autorización del titular.
- Los datasets de SECOP II en datos.gov.co se publican bajo **CC BY-SA 4.0** `[14]` `[15]`. Permiten el uso comercial con **atribución** y **compartir igual**. Los términos del sitio web de SECOP I **prohíben la explotación comercial** de su contenido `[17]`, por lo que la ingesta debe usar los datos abiertos y no el raspado del portal. ⚖
- Hay **28 obligaciones** (LEG-01 a LEG-28) en la §5. Ocho decisiones nuevas se describen en la §10 sin registrar.

---

## 2. Marco normativo

| Norma | Qué regula (relevante para Licita) | Artículos clave | Fuente |
|---|---|---|---|
| **Ley Estatutaria 1581 de 2012**, régimen general de protección de datos personales | Ámbito y exclusiones (art. 2), definiciones (art. 3), principios (art. 4), datos sensibles (arts. 5-6), niños, niñas y adolescentes (art. 7), derechos del titular (art. 8), autorización (art. 9), casos sin autorización, incluidos los **datos públicos** (art. 10), deber de informar (art. 12), consultas (art. 14), reclamos (art. 15), requisito de procedibilidad ante la SIC (art. 16), deberes del responsable (art. 17) y del encargado (art. 18), sanciones de **hasta 2.000 SMMLV** (art. 23), RNBD (art. 25) y **transferencia internacional** (art. 26). | arts. 2-26 | `[1]` |
| **Decreto 1377 de 2013**, compilado en el **Decreto 1074 de 2015**, Libro 2, Parte 2, Título 2, Capítulo 25 | Define dato público, transmisión y transferencia (art. 3 → 2.2.2.25.1.3). Regula la recolección limitada a lo pertinente (art. 4 → 2.2.2.25.2.1), la autorización (arts. 5, 7 y 8 → 2.2.2.25.2.2, .2.4 y .2.5), la revocatoria (art. 9 → 2.2.2.25.2.6), las limitaciones temporales (art. 11 → 2.2.2.25.2.8), los menores (art. 12 → 2.2.2.25.2.9), la política de tratamiento (art. 13 → 2.2.2.25.3.1), el aviso de privacidad (arts. 14-15 → 2.2.2.25.3.2-3), las medidas de seguridad (art. 19 → 2.2.2.25.3.7), la persona o área responsable (art. 23 → 2.2.2.25.4.4), la transferencia y transmisión internacional (art. 24 → 2.2.2.25.5.1), el **contrato de transmisión** (art. 25 → 2.2.2.25.5.2, **⚠ por verificar** la numeración) y la **responsabilidad demostrada** (arts. 26-27 → 2.2.2.25.6.1-2). | arts. 3-27 | `[2]` `[3]` |
| **Decreto 886 de 2014**, modificado por el **Decreto 090 de 2018** (Decreto 1074, Capítulo 26) | Reglamenta el **RNBD**. Desde el Decreto 090 de 2018, solo están obligados a inscribir sus bases de datos las **sociedades y entidades sin ánimo de lucro con activos totales superiores a 100.000 UVT** y las personas jurídicas de naturaleza pública (art. 2.2.2.26.1.2). Las bases creadas después de los plazos iniciales se inscriben dentro de los **2 meses** siguientes a su creación (art. 2.2.2.26.3.1). | arts. 2.2.2.26.1.2 y 2.2.2.26.3.1 | `[4]` |
| **Circular Única de la SIC, Título V** (protección de datos) | Lista de **países con nivel adecuado** de protección (numeral 3.2, según la Circular Externa 005 de 2017, que incluyó a EE. UU.; la Circular 008 de 2017 añadió a Japón). Regula la **declaración de conformidad** para transferir a otros países, el reporte de **incidentes de seguridad** al RNBD dentro de los **15 días hábiles** siguientes a su detección y el reporte semestral de reclamos (Circular Externa 001 de 2017). **⚠ por verificar** la versión vigente del Título V: existe un proyecto de actualización de la SIC `[8]`. | Título V, caps. 2-3 | `[5]` `[6]` `[8]` `[9]` `[10]` |
| **Circular Externa 002 de 2024 de la SIC** | Lineamientos para el tratamiento de datos personales en **sistemas de inteligencia artificial**: criterios de idoneidad, necesidad, razonabilidad y proporcionalidad, y recomendaciones de análisis de riesgo y privacidad. La obligatoriedad de una **evaluación de impacto** está **⚠ por verificar** en el texto oficial. | Todo el documento | `[7]` |
| **Ley Estatutaria 1266 de 2008**, habeas data financiero | Regula los datos financieros, crediticios y comerciales de los operadores de información (centrales de riesgo). Sus bases están excluidas de la Ley 1581 (art. 2). **Aplicabilidad a Licita: probablemente no aplica.** Licita no es fuente ni operador de información crediticia y no reporta comportamiento de pago. Los indicadores del RUP provienen de un registro público con otra finalidad. Se usa su clasificación de datos (público, semiprivado, privado) como referencia. ⚖ | arts. 2-3 | `[13]` (**⚠** no consultado en esta tarea) |
| **Ley 1712 de 2014**, transparencia y acceso a la información pública | Principio de **máxima publicidad** (art. 2) y calidad de la información **«reutilizable»** (art. 3). Define los **datos abiertos** como datos puestos a disposición «para su reutilización» (art. 6 lit. j). Clasifica como información pública clasificada la del ámbito privado o semiprivado de una persona (art. 6 lit. c), con una excepción por daño a la **intimidad** que se limita en el caso de los servidores públicos (art. 18 lit. a). Obliga a publicar la contratación (arts. 9 lit. e y 10) y a divulgar parcialmente los documentos (art. 21). | arts. 2, 3, 6, 9, 10, 18, 21 | `[11]` |
| **Ley 1150 de 2007**, art. 6 | El RUP lo llevan las Cámaras de Comercio, y «la información contenida en el registro es pública y su consulta será gratuita». **⚠ por verificar** el inciso exacto en el texto oficial. Esto sustenta que el contenido del certificado RUP es dato público. | art. 6 | `[12]` |
| **Código de Comercio**, art. 26 | El registro mercantil es público. Los datos del representante legal en el certificado de existencia y representación son públicos. **⚠ por verificar** (no consultado). | art. 26 | `[25]` |
| **Ley 527 de 1999**, comercio electrónico | Valor probatorio de los mensajes de datos. Sirve de base para la autorización electrónica y su prueba. **⚠ por verificar** (no consultado). | arts. 5-11 | `[21]` |
| **Corte Constitucional, Sentencia C-748 de 2011** | Control previo de constitucionalidad de la Ley 1581, con su alcance sobre los datos públicos y las transferencias, incluida la excepción del art. 26 lit. f. **⚠ por verificar** (no consultado). | — | `[22]` |
| **Licencias y términos de datos abiertos** | Los datasets de SECOP II en datos.gov.co están bajo **CC BY-SA 4.0**. Los términos del sitio de Colombia Compra Eficiente tienen condiciones propias. Se analizan en la §6. | — | `[14]` `[15]` `[16]` `[17]` `[18]` |

### 2.1 Conceptos que usa este documento

- **Dato personal:** información vinculada o que pueda asociarse a una o varias **personas naturales** determinadas o determinables (Ley 1581, art. 3 lit. c) `[1]`. Los datos de una persona jurídica quedan por fuera, salvo que identifiquen a una persona natural, por ejemplo una SAS unipersonal cuya razón social es el nombre del socio. ⚖
- **Categorías:**
  - **Dato público:** el que no es semiprivado, privado ni sensible. Incluye el estado civil, la profesión u oficio y la **calidad de comerciante o de servidor público** (Decreto 1377, art. 3) `[2]`.
  - **Semiprivado y privado:** definidos en la Ley 1266, art. 3 `[13]`. El semiprivado interesa a un sector o grupo de personas, como los datos financieros. El privado solo interesa al titular.
  - **Sensible:** afecta la intimidad o puede generar discriminación, como la salud, el origen étnico o los datos biométricos (Ley 1581, art. 5) `[1]`.
- **Responsable:** quien decide sobre la base de datos o el tratamiento. **Encargado:** quien trata los datos por cuenta del responsable (Ley 1581, art. 3) `[1]`.
- **Transmisión:** comunicación de datos dentro o fuera de Colombia para que un **encargado** los trate por cuenta del responsable. **Transferencia:** envío de datos a un receptor que es a su vez **responsable**, dentro o fuera del país (Decreto 1377, art. 3) `[2]`.

---

## 3. Inventario de datos personales

Notas:

- La **retención propuesta** es un **supuesto** de diseño. ⚖ en todos los casos.
- La **base legal** sigue la lógica colombiana: la regla es la **autorización** (art. 9). Las excepciones están en el **art. 10**: dato público, orden legal o judicial, entre otras. La ejecución de un contrato aparece como excepción solo para **transferencias internacionales** (art. 26 lit. e). En la Ley 1581 no existe una base de «interés legítimo» equivalente a la del RGPD europeo. ⚖

| ID | Dato / conjunto | Titulares | Origen | Finalidad | Base legal propuesta | Categoría | Retención propuesta (supuesto) |
|---|---|---|---|---|---|---|---|
| **DP-01** | Cuenta de usuario: nombre, correo, teléfono, cargo, empresa | Usuarios (gerentes, analistas, consultores) | El propio titular en el registro y el onboarding (F3-T06, F6-T02) | Crear y administrar la cuenta, autenticar, prestar el servicio, dar soporte | **Autorización** previa, expresa e informada (art. 9). La ejecución del contrato de servicio refuerza la necesidad, pero no reemplaza la autorización. ⚖ | Nombre: público (identificación). Correo y teléfono: **privado** (supuesto ⚖). El correo corporativo con nombre y apellido sigue siendo dato personal (supuesto ⚖). | Mientras la cuenta esté activa + **6 meses**. Después se suprime o anonimiza. La prueba de la autorización (DP-02) se conserva aparte. |
| **DP-02** | Prueba de la autorización: versión del texto aceptado, fecha y hora, usuario, IP, finalidades marcadas | Usuarios | Generada por el sistema | Acreditar la autorización (Decreto 1377, art. 8) y la responsabilidad demostrada | **Obligación legal** del responsable (Ley 1581, art. 17 lit. b) | Privado | Mientras dure el tratamiento + el término de prescripción de las acciones sancionatorias. ⚖ (plazo a definir) |
| **DP-03** | Credenciales y seguridad: hash de contraseña, factores MFA, sesiones, IP, agente de usuario | Usuarios | Sistema (F3-T06) | Autenticación y seguridad (ASVS L2) | Autorización (incluida en la de DP-01) + deber de seguridad (art. 17 lit. d) | Privado | Hash: mientras exista la cuenta. Sesiones e IP: **90 días** (supuesto). |
| **DP-04** | Preferencias de alertas: correo de destino, palabras clave, UNSPSC, frecuencia | Usuarios | Usuario (F6-T05) | Enviar alertas de oportunidades | Autorización. Las alertas son parte del servicio; los correos **comerciales o de marketing** requieren una finalidad **separada** (LEG-26). | Privado | Mientras la cuenta esté activa |
| **DP-05** | Perfil de empresa **persona jurídica**: NIT, razón social, indicadores, UNSPSC, experiencia, tamaño empresarial | **No hay titular persona natural** (salvo el caso de la nota ⚖) | Usuario. Captura manual o PDF según **[ADR-0015: manual en el MVP; PDF en fase posterior]** | Calcular el score de compatibilidad | No es dato personal (art. 3 lit. c). Se trata como **confidencial comercial** por contrato. ⚖ | N/A (dato de persona jurídica). En el RUP es información pública (Ley 1150, art. 6) `[12]`. | Mientras la cuenta esté activa + 6 meses |
| **DP-06** | Perfil de empresa **persona natural proponente**: nombre, cédula, indicadores, experiencia | Proponente persona natural (comerciante) | Usuario **[ADR-0015: manual en el MVP; PDF en fase posterior]** | Calcular el score | **Autorización** del titular, que normalmente es el mismo usuario. Lo que consta en el RUP es dato público (Ley 1150, art. 6; Decreto 1377, art. 3, «calidad de comerciante»), pero Licita lo recibe del titular y con una finalidad propia. ⚖ | Público en su origen (RUP). Si Licita lo trata, conviene aplicar las garantías del **semiprivado** (datos financieros). ⚖ | Mientras la cuenta esté activa + 6 meses |
| **DP-07** | Representante legal y **socios** en el certificado RUP o en el de existencia y representación: nombre, cédula, cargo, a veces facultades | Representante legal, socios, revisor fiscal | Certificado RUP cargado en PDF **solo si D-014 = B**, o captura manual del nombre del representante si D-014 = A | Ninguna necesaria para el score (ver §8). Como máximo, mostrar el nombre del representante para diligenciar formatos (fuera del MVP). | Dato público en el registro (Código de Comercio, art. 26; Ley 1150, art. 6), pero **sujeto a los principios** (art. 10 parágrafo). **Recomendación: no conservar.** ⚖ | Público en su origen | **No conservar.** Si D-014 = B, eliminar el PDF y el texto extraído tras la confirmación del usuario (supuesto: **≤ 24 h**). |
| **DP-08** | Personal propuesto (hojas de vida, certificaciones) | Profesionales del equipo de la pyme | **Fuera del MVP** (los habilitantes técnicos se describen en dominio.md §4.2) | — | — | Privado. Puede contener datos **sensibles** (salud, discapacidad). | No se recolecta en el MVP |
| **DP-09** | Atributos para factores de ponderación: empresa de mujeres, de personas con discapacidad, trabajadores con discapacidad, mujer cabeza de familia, población étnica, reincorporados | Socios y trabajadores de la pyme | Usuario **[ADR-0013: aplica]** | Calcular los factores legales del score si D-012 = B | Si se capturan **a nivel de empresa** (sí/no certificado), no son datos personales. Si identifican a personas son **datos sensibles** y requieren autorización explícita y facultativa (art. 6). ⚖ | **Sensible** si identifica a la persona (art. 5) | Solo indicadores booleanos de empresa, mientras la cuenta esté activa |
| **DP-10** | Datos de SECOP en datasets OCDS/CSV: nombres de funcionarios (ordenador del gasto, supervisor), representantes legales de entidades y proveedores, **número de documento**, nombre del proveedor adjudicado persona natural, y además **género, domicilio, nacionalidad, banco, tipo y número de cuenta** del dataset de contratos `[15]` | Servidores públicos, contratistas personas naturales, representantes legales | datos.gov.co (F4-T01, F4-T03) | Mostrar procesos e inteligencia de mercado (quién adjudica, a quién) | **Dato público** (art. 10 lit. b; Decreto 1377, art. 3; Ley 1712). **No requiere autorización**, pero aplican los principios de finalidad, necesidad y circulación restringida (art. 10 parágrafo) `[1]`. ⚖ | Público: nombre y cargo de funcionarios y contratistas en su calidad de tales. **Género** y **datos bancarios**: aunque estén publicados, se recomienda **no ingerirlos** (minimización). ⚖ | Columnas no necesarias: **no se ingieren** (LEG-19). Las necesarias, mientras el proceso sea relevante para búsqueda o histórico (supuesto: **5 años** desde el cierre). ⚖ |
| **DP-11** | Datos personales dentro de **pliegos y documentos** PDF: firmas, nombres y cargos de funcionarios, a veces datos de contacto y, en informes de evaluación, nombres de proponentes personas naturales | Funcionarios y proponentes | SECOP II (F4-T05) | Análisis del pliego con IA y citas navegables | Dato público (documento publicado por mandato de la Ley 1712 y la Ley 1150) + art. 10 parágrafo. ⚖ | Público (en su mayoría) | Ver la [§3.1](#31-retención-de-los-pliegos-cargados-y-de-lo-que-se-deriva-de-ellos-sec-112): tope de **12 meses** después del cierre del proceso (supuesto). Sobre la redistribución, ver §6.3. |
| **DP-12** | Pago: **token** de tarjeta de Wompi, marca, últimos 4 dígitos, referencia de transacción, estado, nombre y correo del pagador | Pagador (usuario o empresa) | Wompi (F7-T02) | Cobrar la suscripción | Autorización + necesidad contractual | Privado (financiero → trato de **semiprivado**) | Token: mientras la suscripción esté activa; se elimina al cancelar. Transacciones: según la obligación contable (ver DP-13). **Licita no almacena el número completo de tarjeta ni el CVV**, porque Wompi tokeniza (**⚠ por verificar** en la documentación vigente de Wompi qué datos devuelve el token). |
| **DP-13** | Facturación DIAN: nombre o razón social, NIT o cédula, dirección, correo de facturación, valor | Cliente (persona natural o jurídica) | Usuario (F7-T03) | Expedir la factura electrónica | **Obligación legal** tributaria (art. 10 lit. a, por analogía; la base exacta es ⚖ / contador) | Privado o semiprivado si es persona natural | Plazo de conservación de los documentos contables y tributarios. Supuesto: **10 años** (Ley 962 de 2005, art. 28) `[23]`. **⚠ por verificar** con un contador. |
| **DP-14** | **Trazas del LLM** (Langfuse): prompt, respuesta, metadatos, id de tenant, id de pliego | Indirectamente, cualquier titular cuyo dato llegue al prompt | Sistema (F8-T02) | Depuración, costos, calidad y evals | Autorización de los usuarios (finalidad «operación y mejora del servicio») + seudonimización. ⚖ | Depende del contenido. **Objetivo: sin datos personales** (redacción, LEG-20). | Trazas con contenido: **30 días** (supuesto). Métricas agregadas sin contenido: indefinido. |
| **DP-15** | **Logs** de la aplicación y de auditoría: usuario, IP, acción, recurso | Usuarios | Sistema (F8-T01) | Seguridad, auditoría y soporte | Autorización + deber de seguridad | Privado | Logs operativos: **90 días** (supuesto). Logs de auditoría de seguridad: **1 año** (supuesto). |
| **DP-16** | Copias de seguridad | Todos los anteriores | Sistema (F8-T03) | Recuperación ante desastres | Deber de seguridad | Igual que el origen | Rotación de **30 días** (supuesto). La supresión se propaga cuando la copia expira. ⚖ |
| **DP-17** | Solicitudes de titulares (consultas y reclamos) | Cualquier titular | Canal de atención (LEG-08) | Atender derechos ARCO / habeas data | Obligación legal (arts. 14-15) | Privado | Supuesto: **2 años** tras el cierre de la solicitud. ⚖ |
| **DP-18** | Datos de **clientes de un consultor**: el consultor carga perfiles de varias pymes | Representantes y, si aplica, proponentes personas naturales de los clientes del consultor | Usuario consultor | Que el consultor evalúe compatibilidades para sus clientes | El **consultor es responsable** y **Licita encargada** frente a esos datos (§4.1). El consultor debe tener la autorización de sus clientes. ⚖ | Según DP-05 y DP-06 | Según el contrato con el consultor |

### 3.1 Retención de los pliegos cargados y de lo que se deriva de ellos (SEC-112)

Los pliegos son documentos públicos, pero contienen datos personales de funcionarios y, a veces, de proponentes (DP-11). La auditoría de 2026-12-18 (SEC-112) encontró que los PDF reemplazados y el texto por página no tenían plazo de retención (Ley 1581, art. 4 lit. b; Decreto 1377, art. 11). Esta tabla fija qué guarda Licita y cuánto tiempo.

Los plazos son **supuestos** ⚖. Según [ADR-0019](../decisiones/adr/0019-retencion-tras-revision-legal.md), se usan como valores de configuración no publicados hasta que el abogado los valide (F7-T06, pregunta 15 de la §9).

| Conjunto | Dónde se guarda | Datos personales | Retención propuesta (supuesto ⚖) | Estado |
|---|---|---|---|---|
| **PDF cargado** (pliego o adenda) | Almacén de archivos (`PDF_STORE_DIR` en la demo; almacenamiento S3-compatible al desplegar), con la huella SHA-256 como nombre | Nombres, cargos y firmas de funcionarios; a veces datos de contacto (DP-11) | Mientras lo use el proceso. Se borra al reemplazarlo, si ningún otro registro usa esa huella. Tope: **12 meses** después de la fecha de cierre del proceso | Borrado al reemplazar: **hecho** (SEC-103, con candado por huella). Tope por fecha: **hecho** (F8-T07, trabajo `retencion-pliegos`) |
| **Texto por página** (`pliego_files.pages`) | PostgreSQL | Lo mismo que el PDF | Igual que el PDF. Se borra con su fila | Se borra con el registro del PDF |
| **Extracción del análisis** (`analyses.extraction`, con los fragmentos citados) | PostgreSQL | Los fragmentos citados pueden incluir nombres (DP-11) | Igual que el PDF del que sale. Los análisis **desactualizados** (el pliego cambió) se conservan **30 días** para comparar y luego se suprimen | **Hecho** (F8-T07): tope con el PDF y 30 días desde el cambio del pliego |
| **Caché de extracción por huella** ([ADR-0028](../decisiones/adr/0028-presupuesto-api-claude-tope-prepago.md), [ADR-0031](../decisiones/adr/0031-aislamiento-por-empresa-cache-por-huella.md)) | En memoria en el MVP; persistente después | Lo mismo que la extracción | Vence a los **7 días** (🟡 `ANALYSIS_CACHE_TTL_DAYS`), menos que el tope de 12 meses: no sobrevive al PDF del que salió. Cuando sea persistente, se borrará además cuando ya no exista ningún PDF con esa huella | En memoria: vence a los 7 días y se pierde al reiniciar (RET-05) |
| **Compatibilidad** con el perfil | No se guarda: se calcula al leer | Perfil de empresa (DP-05, DP-06) | No se almacena | — |
| **Pliegos del conjunto dorado** | Fuera del repositorio ([ADR-0021](../decisiones/adr/0021-repo-publico-evals-privadas.md)) | Lo mismo que el PDF | Mientras se usen para evals; se revisan cada año | Fuera de la aplicación |

**Reglas**

1. **Supresión por cuenta.** Cuando una empresa elimina su cuenta o revoca la autorización (LEG-10), se borran sus cargas y sus análisis ([ADR-0031](../decisiones/adr/0031-aislamiento-por-empresa-cache-por-huella.md)). La extracción compartida por huella solo se borra cuando ninguna empresa usa ya ese PDF. No contiene datos de la empresa: solo lo que dice el pliego.
2. **Qué queda después del tope.** Se eliminan el PDF, el texto por página y la extracción. Solo se conservan metadatos sin datos personales (huella, número de páginas, fechas, modelo y versión del prompt), si hacen falta para métricas de costo y calidad.
3. **Copias de seguridad.** La supresión se propaga cuando expira la copia (DP-16, 30 días).
4. **Implementación (hecha en F8-T07).** El trabajo programado `retencion-pliegos` (LEG-18) aplica los plazos con dos valores de configuración 🟡: `PLIEGO_RETENTION_MONTHS` (12) y `STALE_ANALYSIS_RETENTION_DAYS` (30). Corre cada día en el trabajador de la cola de [ADR-0032](../decisiones/adr/0032-cola-postgresql-con-trabajador.md) (`RETENTION_SCHEDULE`, 🟡 08:00 UTC) y también a mano con `npm run retention -w @licita/api [-- --dry-run]`. Una prueba de integración (`apps/api/test/retention.integration.test.ts`) verifica que, al vencer el tope, se borren el PDF, sus filas y el archivo del almacén. Detalle técnico en la §6.6 de arc42.
   - **Cierre del proceso** (🟡): la fecha `processes.closing_at` (cierre de la recepción de ofertas en SECOP II, que la ingesta actualiza si una adenda corre el cronograma). Si el proceso no la tiene, el plazo se cuenta desde la última carga de PDF o el último análisis del proceso.
   - **Desactualizado desde** (🟡): la carga del primer PDF actual posterior al análisis; si no la hay, la fecha del análisis.
   - Se conservan el proceso y la lista de documentos de SECOP (datos públicos, sin el contenido del pliego). Un proceso con un análisis en curso se salta y se reintenta al día siguiente.
   - **Tope absoluto** (🟡, RET-03): si `closing_at` está muy en el futuro (dato erróneo), el plazo se cuenta desde la última carga o el último análisis más un plazo: nada se conserva más de 24 meses desde la última actividad.
   - A un proceso que ya pasó el tope no se le aceptan cargas ni análisis nuevos (409 `RETENTION_EXPIRED`, RET-02).
   - Los archivos de cada proceso se borran justo después de borrar sus filas. Un PDF del almacén sin registro y con más de 24 h (🟡 `RETENTION_ORPHAN_GRACE_HOURS`) se borra como huérfano. Si el almacén no existe o no se puede escribir, la pasada se detiene sin borrar nada (RET-01, RET-04).
   - La caché de extracción en memoria vence a los 7 días (RET-05); cuando sea persistente (ADR-0031), la retención deberá borrarla también.

**Por qué 12 meses después del cierre (supuesto).** Este plazo cubre lo siguiente:

* las adendas tardías y la evaluación;
* las observaciones al informe de evaluación;
* las preguntas del cliente sobre un proceso al que se presentó.

Pasado ese tiempo, el pliego ya no sirve para la finalidad del análisis (principio de temporalidad). Si la empresa quiere consultarlo, el original sigue en SECOP II. ⚖

---

## 4. Roles: responsable, encargados, transmisión y transferencia

### 4.1 Licita como responsable y como encargado

| Situación | Rol de Licita | Justificación | Consecuencia |
|---|---|---|---|
| Datos de sus usuarios (DP-01 a DP-04, DP-12 a DP-17) | **Responsable** | Licita decide los fines y los medios | Todas las obligaciones de la Ley 1581, art. 17 |
| Datos públicos ingeridos de SECOP (DP-10, DP-11) | **Responsable** del nuevo tratamiento (búsqueda e inteligencia de mercado) | Licita decide recolectarlos, combinarlos y mostrarlos con fines propios. ⚖ | Principios y deberes, sin autorización (art. 10) |
| Perfil de la propia empresa del usuario (DP-05, DP-06) | **Responsable** | El usuario entrega los datos a Licita para un servicio que Licita define | Autorización del titular o, para datos de terceros, garantía del usuario de contar con ella (LEG-06) |
| Perfiles de clientes cargados por un **consultor** (DP-18) | **Encargado** (supuesto ⚖) | El consultor decide para qué clientes evalúa. Licita trata por cuenta del consultor. | Se requiere una **cláusula de encargo** en los términos (LEG-28). Licita cumple los deberes del art. 18. |

**Identidad del responsable:** hoy no está definido si el responsable es **Santiago como persona natural** o una **sociedad** (p. ej. una SAS). El ADR-0011 ya advierte que la figura tributaria se valida con un contador. Esto afecta la política de tratamiento, el RNBD y la responsabilidad patrimonial. Ver la decisión detectada **DD-L1** (§10).

### 4.2 Proveedores y su rol

Ninguna afirmación sobre ubicación o retención de un proveedor se da por cierta sin revisar sus **términos vigentes** antes de contratar.

| Proveedor (ADR) | Rol probable | Datos que recibe | Ubicación probable | Instrumento requerido | Notas |
|---|---|---|---|---|---|
| **Anthropic** (LLM principal, ADR-0005) | Encargado | Fragmentos de pliegos (públicos) y perfil de empresa **minimizado y seudonimizado** (§7) | EE. UU. (**⚠ por verificar**) | Contrato de transmisión (términos comerciales + DPA del proveedor) que cubra el contenido mínimo del Decreto 1377, art. 25. ⚖ | Según su Privacy Center y su documentación de API, Anthropic **no usa por defecto** las entradas y salidas de la API para entrenar, conserva los datos **30 días** por defecto y ofrece **retención cero (ZDR)** bajo acuerdo `[19]`. **⚠ por verificar en los términos vigentes** al contratar. |
| **Otro proveedor LLM o de embeddings** (ADR-0005, 🟡 por evals) | Encargado | Igual que el anterior. Los embeddings se calculan sobre texto de pliegos. | **⚠ por verificar** | Igual | Aún sin elegir. Revisar su política de entrenamiento y retención **antes** de enviarle datos. **⚠ por verificar en los términos vigentes.** |
| **Langfuse** (ADR-0010) | Encargado si se usa la nube. Si se autoaloja, no hay un tercero adicional (los datos quedan en el hosting propio). | Trazas (DP-14) **redactadas** | Nube: región **UE (Irlanda)** o **EE. UU. (Oregón)**, entre otras. Algunos subencargados procesan en EE. UU. incluso en la región UE `[20]`. | DPA de Langfuse `[20]` + contrato de transmisión | Elegir entre nube y autoalojado: ver **DD-L3**. |
| **Railway / Render** + **Postgres gestionado (Neon/Supabase)** + **almacenamiento S3-compatible** (ADR-0009) | Encargados | **Todos** los datos de la plataforma | Según la región elegida. **⚠ por verificar** qué regiones ofrece cada uno y si alguna está en Colombia. | DPA / contrato de transmisión de cada uno | La región es una decisión con impacto legal: ver **DD-L2**. |
| **Wompi** (ADR-0008) | **Por definir** ⚖. Puede actuar como encargado en el procesamiento del cobro o como **responsable independiente** de los datos de tarjeta que recibe directamente del pagador (widget o tokenización). | Datos de tarjeta (directamente del pagador), nombre, correo, valor | Colombia (supuesto, **⚠ por verificar**) | Términos de afiliación de Wompi. Si es encargado, contrato de transmisión. | La tokenización reduce el alcance PCI DSS de Licita. **⚠ por verificar** qué datos devuelve y conserva. |
| **Proveedor de correo transaccional** (alertas, verificación de cuenta) | Encargado | Correo, nombre y contenido de las alertas | **⚠ por verificar** (aún sin elegir) | Contrato de transmisión | Sin decisión ni tarea en el PLAN: ver **DD-L7** y la §11. |
| **DIAN** (facturador gratuito, ADR-0011) | **Autoridad pública**, no encargado | Datos de facturación (DP-13) | Colombia | Ninguno: es entrega por **obligación legal** (art. 10 lit. a). ⚖ | Si después se usa un **proveedor tecnológico autorizado** (opción B del ADR-0011), ese proveedor será **encargado** y requerirá un contrato de transmisión. |
| **GitHub / CI** (repositorio) | Encargado si el repositorio contiene datos personales | Fixtures de SECOP (F4-T01) y pliegos del conjunto dorado (F5-T01) | EE. UU. (**⚠ por verificar**) | Evitarlo: **redactar** los datos personales de fixtures y evals (LEG-19) | Si el repositorio es **público** (portafolio), publicar pliegos con nombres y cédulas es una **redistribución** de datos personales. Ver **DD-L6**. |

### 4.3 Transmisión frente a transferencia internacional

| | **Transmisión internacional** | **Transferencia internacional** |
|---|---|---|
| Definición (Decreto 1377, art. 3) `[2]` | Los datos salen del país hacia un **encargado** que los trata por cuenta del responsable | Los datos salen del país hacia otro **responsable**, que decide sobre ellos |
| Caso típico en Licita | LLM, Langfuse en la nube, hosting, base de datos, correo | Un proveedor que use los datos **para sus propios fines**, por ejemplo para entrenar modelos (supuesto ⚖). Compartir datos con un aliado comercial. |
| Qué exige | **Contrato de transmisión** con el contenido mínimo del Decreto 1377, art. 25: alcance, actividades del encargado, obligaciones de seguridad y confidencialidad, y tratamiento conforme a la finalidad autorizada. **Con ese contrato no se requiere informar al titular ni pedir su consentimiento** para la transmisión (art. 24 num. 2) `[2]`. La otra vía es la autorización del titular. | Destino con **nivel adecuado** según la lista de la SIC (Circular Única, Título V, num. 3.2, con EE. UU. y la UE incluidos desde la Circular 005 de 2017) `[5]` `[6]`, **o** una excepción del art. 26: autorización **expresa e inequívoca** del titular, necesidad para ejecutar un contrato con el titular, entre otras `[1]`. Si no, **declaración de conformidad** ante la SIC (**⚠ por verificar** el trámite vigente). |
| ¿Aplica la lista de países adecuados? | El Decreto 1377 no la exige expresamente para la transmisión con contrato. Es **buena práctica** elegir proveedores en países de la lista. ⚖ | Sí (art. 26) |
| Recomendación | Firmar o aceptar el DPA de cada proveedor y **verificar** que cubra los mínimos del art. 25 (LEG-16). Registrar el inventario de encargados. | **Evitar** transferencias en el MVP: proveedores con **no entrenamiento** contractual y sin uso para fines propios. Si son inevitables, pedir autorización expresa. |

**⚠ por verificar:** que la lista del numeral 3.2 siga vigente sin cambios después de 2017. Se encontró un proyecto de resolución de la SIC que actualizaría el Título V `[8]`.

---

## 5. Obligaciones (checklist LEG)

Leyenda: **⚖** = requiere validación del abogado antes de implementar o publicar. **Tarea** = tarea de [PLAN.md](../PLAN.md) donde se implementa. «(sin tarea)» = brecha (ver §11). Estado inicial: `[ ]` pendiente para todas.

| ID | Obligación | Norma | Tarea del PLAN | ⚖ | Estado |
|---|---|---|---|---|---|
| **LEG-01** | **Identificar al responsable del tratamiento**: nombre o razón social, NIT o cédula, domicilio, correo y teléfono. Es la base de la política y del aviso. | Ley 1581, art. 17; Decreto 1377, art. 13 num. 1 | F7-T05 (depende de **DD-L1**) | ⚖ | [ ] |
| **LEG-02** | **Política de tratamiento de la información** en lenguaje claro, con el contenido mínimo: responsable, tratamiento y finalidades, derechos, área de atención, procedimiento para ejercer derechos y fecha de vigencia. Debe publicarse y ser accesible. La política no puede ser inferior a los deberes de la ley. | Ley 1581, arts. 17 lit. k y 25; Decreto 1377, arts. 13, 16 y 17 | F7-T05 | ⚖ | [ ] |
| **LEG-03** | **Aviso de privacidad** en cada punto de recolección (registro, onboarding, formulario de contacto, carga de documentos), con contenido mínimo: responsable, finalidades, derechos y cómo acceder a la política. Si hay datos sensibles, debe indicar que responder es facultativo. | Decreto 1377, arts. 14, 15 y 16 | F7-T05 (texto), F6-T02 (UI), F3-T06 | ⚖ | [ ] |
| **LEG-04** | **Autorización previa, expresa e informada**, obtenida a más tardar al recolectar y con **finalidades específicas**. Debe ser **separada** de la aceptación de los términos y condiciones y **sin casillas premarcadas**: el silencio no es una conducta inequívoca. Finalidades propuestas (granulares): (a) prestar el servicio, (b) comunicaciones comerciales, (c) uso de datos agregados o anonimizados para mejorar el producto. Si cambia la finalidad, se pide una **nueva autorización**. | Ley 1581, arts. 4 lit. c, 9 y 12; Decreto 1377, arts. 5 y 7 | F6-T02, F3-T06 | ⚖ | [ ] |
| **LEG-05** | **Prueba de la autorización**: registro inmutable (append-only) con el id de usuario, la versión y el hash del texto aceptado, las finalidades marcadas, la fecha y hora, la IP y el canal. Debe permitir entregar copia al titular que la pida. | Ley 1581, arts. 8 lit. b y 17 lit. b; Decreto 1377, art. 8; Ley 527 de 1999 (valor del mensaje de datos, **⚠**) | F3-T06 (modelo de datos y servicio) | — | [ ] |
| **LEG-06** | **Datos de terceros cargados por el usuario** (representante legal, socios, personal, clientes del consultor): el usuario **declara y garantiza** que tiene autorización o legitimación para entregarlos. Licita solo pide los mínimos (§8). | Ley 1581, art. 9; Decreto 1377, art. 4 | F6-T02, F7-T05 (cláusula en los términos) **[ADR-0015: manual en el MVP; PDF en fase posterior]** | ⚖ | [ ] |
| **LEG-07** | **Datos sensibles**: no recolectarlos en el MVP. *(F6-T02: el esquema del perfil cumple; los textos libres «contratante» y «objeto» podrían recibir el nombre o la cédula de una persona natural contratante, por eso el formulario lo advierte. Ver la auditoría del 2026-12-15, SEC-006.)* Si D-012 = B requiere atributos de discapacidad, mujer cabeza de familia, etnia u otros, capturarlos **solo como booleanos a nivel de empresa** con su soporte documental y **sin identificar personas**. Si es inevitable identificarlas, se requiere autorización **explícita** y facultativa. | Ley 1581, arts. 5 y 6; Decreto 1377, art. 6 | F5-T02 (esquema de perfil), F6-T02 **[ADR-0013: aplica]** | ⚖ | [ ] |
| **LEG-08** | **Consultas** (derecho de acceso): canal (correo dedicado y/o formulario), identificación del solicitante, respuesta en **10 días hábiles**, prorrogables una vez por **5 días hábiles** con aviso de los motivos. El acceso es gratuito según el art. 8 lit. f. **⚠ por verificar** las condiciones de gratuidad del Decreto 1377, art. 21. | Ley 1581, arts. 8 y 14; Decreto 1377, arts. 20, 21 y 23 | F7-T05 (publicar el canal), F8-T05 (procedimiento) | — | [ ] |
| **LEG-09** | **Reclamos** (corrección, actualización, supresión, incumplimiento): si el reclamo está incompleto, se pide subsanarlo en **5 días**; tras **2 meses** sin respuesta del titular se entiende desistido. Con el reclamo completo, se marca **«reclamo en trámite»** en máximo **2 días hábiles**. Respuesta en **15 días hábiles**, prorrogables por **8 días hábiles** con aviso de los motivos. El titular debe agotar este trámite antes de acudir a la SIC (requisito de procedibilidad). | Ley 1581, arts. 15 y 16 | F8-T05 (procedimiento), F3-T06 (marca «reclamo en trámite» en el modelo) | — | [ ] |
| **LEG-10** | **Revocatoria y supresión**: el usuario puede eliminar su cuenta y revocar la autorización. La supresión se **propaga** a los encargados (LLM con ZDR o expiración, Langfuse, correo) y a las copias de seguridad cuando expiran. **Excepción:** datos que deben conservarse por deber legal o contractual, como la facturación. | Ley 1581, art. 8 lit. e; Decreto 1377, art. 9 | F3-T06, F8-T03 (copias de seguridad) | ⚖ (excepciones) | [ ] |
| **LEG-11** | **Designar una persona o área** responsable de la protección de datos, que atiende consultas y reclamos. En el MVP sería Santiago (supuesto). | Decreto 1377, art. 23 | F7-T05 (publicarla en la política), F8-T05 | — | [ ] |
| **LEG-12** | **Responsabilidad demostrada** (accountability): manual interno de políticas y procedimientos, **inventario de bases de datos y de encargados** (este documento es el punto de partida), registro de decisiones y capacitación. Proporcional al tamaño del responsable. | Ley 1581, art. 17 lit. k; Decreto 1377, arts. 26 y 27 | (sin tarea) → proponer `docs/legal/` + F8-T05 | ⚖ | [ ] |
| **LEG-13** | **Medidas de seguridad** técnicas y administrativas: OWASP ASVS L2, cifrado en tránsito y en reposo, **aislamiento multi-tenant** (RLS), mínimo privilegio, MFA para administración, gestión de secretos, registros de auditoría y pruebas de seguridad. | Ley 1581, arts. 4 lit. g y 17 lit. d; Decreto 1377, art. 19 | F2-T05, F2-T06, F3-T05, F3-T06, F8-T04 | — | [ ] |
| **LEG-14** | **Gestión y reporte de incidentes**: procedimiento para detectar, contener y evaluar. Se informa a la SIC las violaciones de los códigos de seguridad. Según el Título V de la Circular Única, el reporte se hace al RNBD dentro de los **15 días hábiles** siguientes a la detección. Pendiente definir si se notifica a los titulares afectados. | Ley 1581, arts. 17 lit. n y 18 lit. k; Circular Única SIC, Título V (**⚠ por verificar** la versión vigente) `[9]` `[10]` | F8-T05 (runbook), F8-T01 (detección) | ⚖ (cómo reportar si no hay inscripción en el RNBD; notificación a titulares) | [ ] |
| **LEG-15** | **RNBD**: hoy **no es obligatorio** si el responsable es persona natural o una sociedad con activos **≤ 100.000 UVT**. Para 2026 son unos **$5.237 millones COP**, suponiendo una UVT de $52.374 (**⚠ por verificar** el valor de la UVT 2026 en la resolución de la DIAN). Revisarlo **cada año** con los estados financieros. Si se supera el umbral, inscribir dentro de los **2 meses**. | Ley 1581, art. 25; Decreto 1074, arts. 2.2.2.26.1.2 y 2.2.2.26.3.1 (mod. Decreto 090 de 2018) `[4]` | (sin tarea) → revisión anual | ⚖ | [ ] |
| **LEG-16** | **Contratos de transmisión** (DPA) con cada encargado: LLM, embeddings, Langfuse en la nube, PaaS, Postgres gestionado, almacenamiento, correo y, si aplica, Wompi y el proveedor de facturación. Verificar el contenido mínimo, los **subencargados**, la **no utilización para fines propios** y la **retención**. Llevar un inventario de encargados. | Decreto 1377, arts. 24 y 25; Ley 1581, art. 17 lit. e | F5-T04 (LLM), F8-T02 (Langfuse), F3-T07 (hosting), F7-T02 (Wompi), F7-T03; correo (sin tarea) | ⚖ | [ ] |
| **LEG-17** | **Transferencias internacionales**: verificar que no haya transferencias (§4.3). Si las hay, verificar el país en la lista de la SIC o una excepción del art. 26, y la autorización expresa si es la vía. Documentar la **región** de cada servicio (ADR-0009 y ADR-0010 lo piden). | Ley 1581, art. 26; Circular Única, Título V, num. 3.2 `[5]` `[6]` | F3-T07, F8-T02 (depende de **DD-L2**, **DD-L3**) | ⚖ | [ ] |
| **LEG-18** | **Limitación temporal y política de retención**: plazos por categoría (§3) con **supresión o anonimización automática** mediante jobs programados. | Ley 1581, art. 4 lit. b; Decreto 1377, art. 11 | F3-T04 (modelo), F8-T03 (jobs y copias de seguridad) (depende de **DD-L4**) | ⚖ (plazos) | [ ] |
| **LEG-19** | **Minimización en la ingesta y en el repositorio**: **no ingerir** columnas de SECOP innecesarias (número de cuenta, banco, tipo de cuenta, género, domicilio y nacionalidad del representante, documentos de identidad de funcionarios). Mantener solo lo necesario para la búsqueda y las citas. Los **fixtures** de F4-T01 y los pliegos del **conjunto dorado** F5-T01 se **redactan** si el repositorio es o será público. | Ley 1581, arts. 4 lits. b y f y 10 parágrafo; Decreto 1377, art. 4 | F4-T01, F4-T02, F4-T04, F5-T01 | ⚖ (alcance) | [ ] |
| **LEG-20** | **Minimización y seudonimización antes del LLM y en las trazas**: no enviar al LLM datos personales del perfil que no sean necesarios. Sustituir identificadores por tokens. **Redactar** los datos personales en las trazas de Langfuse con una prueba automática, como pide el ADR-0010. Ver §7. | Ley 1581, art. 4 lits. b, f y g; Circular SIC 002 de 2024 `[7]` | F5-T04 (`LlmClient`), F5-T06, F8-T02 | — | [ ] |
| **LEG-21** | **Evaluación de impacto en privacidad** del motor de IA: datos, flujos, riesgos y controles. Lo recomienda la Circular 002 de 2024; su obligatoriedad está **⚠ por verificar**. Encaja con la gestión de riesgos de IA (ISO/IEC 42001 / NIST AI RMF). | Circular SIC 002 de 2024 `[7]`; Decreto 1377, art. 26 (proporcionalidad) | F2-T08 | ⚖ | [ ] |
| **LEG-22** | **Menores de edad: no aplica.** Licita es B2B y sus usuarios son empleados o representantes de empresas, o consultores. Los términos deben exigir que el usuario sea **mayor de edad** y actúe en nombre de una empresa o de su actividad profesional. No se recolectan datos de menores. Los pliegos y datasets de SECOP no deberían contenerlos (supuesto). Si apareciera alguno, se suprime. | Ley 1581, art. 7; Decreto 1377, art. 12 | F7-T05, F6-T02 | — | [ ] |
| **LEG-23** | **Derechos frente a datos públicos de SECOP**: un funcionario o contratista puede pedir a Licita rectificar o suprimir su dato. Definir el criterio: si el dato es público y necesario para la finalidad, se puede mantener, pero se responde dentro de plazo y se corrige si la fuente oficial cambió. Indicarlo en la política. | Ley 1581, arts. 8, 10 parágrafo, 14 y 15 | F7-T05, F8-T05 | ⚖ | [ ] |
| **LEG-24** | **Licencia de los datos de SECOP (CC BY-SA 4.0)**: **atribución** visible a Colombia Compra Eficiente con indicación de cambios y enlace a la licencia. Analizar el efecto **«compartir igual»** si Licita redistribuye datasets derivados, por ejemplo mediante una API o exportaciones (§6). | CC BY-SA 4.0, sec. 3 `[16]`; metadatos de datos.gov.co `[14]` `[15]` | F4-T01 (documentar), F7-T05 (aviso en la UI y en los términos) | ⚖ | [ ] |
| **LEG-25** | **Términos y condiciones de Licita**: naturaleza del servicio (el score es una **estimación** y no asesoría jurídica ni garantía de habilitación), limitación de responsabilidad, confidencialidad del perfil empresarial (DP-05), cláusula de encargo para consultores (LEG-28), uso aceptable, ley aplicable. | Ley 1480 de 2011 (Estatuto del Consumidor), si aplica a pymes como consumidoras (**⚠ por verificar**); Código de Comercio | F7-T05 | ⚖ | [ ] |
| **LEG-26** | **Comunicaciones comerciales** separadas de las alertas del servicio: autorización específica (finalidad b de LEG-04), enlace para darse de baja en cada correo y respeto de los canales y horarios autorizados. **⚠ por verificar** si la Ley 2300 de 2023, sobre contacto a consumidores, aplica a comunicaciones B2B. | Ley 1581, arts. 4 lit. b y 9; Ley 2300 de 2023 (**⚠** no consultada) | F5-T10, F6-T05, F7-T05 | ⚖ | [ ] |
| **LEG-27** | **Conservación de los datos de facturación** por deber legal, que es también una excepción a la supresión. Definir el plazo con un contador (supuesto: 10 años) y separar estos datos de los de la cuenta para poder suprimir el resto. | Ley 962 de 2005, art. 28 (**⚠**); Estatuto Tributario (**⚠**); ADR-0011 | F7-T03 | ⚖ (contador) | [ ] |
| **LEG-28** | **Licita como encargado frente a consultores** (DP-18): cláusula de encargo en los términos con el contenido mínimo del Decreto 1377, art. 25. El consultor declara que tiene la autorización de sus clientes. Licita cumple los deberes del encargado: confidencialidad, seguridad, actualizar en **5 días hábiles** y marcar «reclamo en trámite». | Ley 1581, art. 18; Decreto 1377, art. 25 | F7-T05, F3-T06 (multi-tenant por consultor) | ⚖ | [ ] |

**Total: 28 obligaciones** (LEG-01 a LEG-28), de las cuales **21** llevan la marca ⚖.

---

## 6. Datos abiertos de SECOP: reutilización comercial y datos personales

### 6.1 Licencia de los datasets en datos.gov.co

Se verificaron los metadatos de la API de datos.gov.co el 2026-12-14:

| Dataset | ID | Publicador | Licencia |
|---|---|---|---|
| SECOP II - Procesos de Contratación | `p6dx-8zbt` | Agencia Nacional de Contratación Pública - Colombia Compra Eficiente | **Creative Commons Atribución-CompartirIgual 4.0 Internacional (CC BY-SA 4.0)** `[14]` |
| SECOP II - Contratos Electrónicos | `jbjy-vk9h` | Igual | **CC BY-SA 4.0** `[15]` |

Consecuencias (⚖ en todas):

1. **Se permite el uso comercial.** CC BY-SA 4.0 autoriza reproducir, adaptar y compartir el material para cualquier fin, incluido el comercial, con condiciones `[16]`. La Ley 1712 refuerza que los datos abiertos se publican «para su reutilización» (art. 6 lit. j) `[11]`.
2. **Atribución obligatoria:** indicar la fuente (Colombia Compra Eficiente / SECOP II), el enlace a la licencia y que los datos **fueron modificados** (normalizados o enriquecidos). Esto se implementa en la UI y en los términos (LEG-24).
3. **Compartir igual (ShareAlike):** si Licita **comparte** material adaptado, como un dataset derivado, una API pública o exportaciones masivas, debe hacerlo bajo la misma licencia o una compatible `[16]`. **Pregunta abierta:** si mostrar resultados de búsqueda o fichas de proceso en una app de pago equivale a «compartir material adaptado» y qué partes, como el score o los requisitos extraídos por IA, constituyen obra propia y no material adaptado. ⚖ Ver la decisión detectada **DD-L5**.
4. **Sin garantías:** la licencia no garantiza exactitud. Licita debe advertir que la fuente oficial prevalece.
5. **Otros datasets:** cada dataset trae su propia licencia en los metadatos. F4-T01 debe registrar la licencia de **cada** dataset que se use (p. ej. los datos OCDS o el PAA). **⚠ por verificar** la licencia de la publicación OCDS de CCE.

### 6.2 Términos de uso del portal SECOP

- Los términos y condiciones del sitio de Colombia Compra Eficiente para **SECOP I** dicen que los usuarios «no pueden reproducir, modificar o explotar comercialmente el material contenido en este sitio», que no se puede citar ni distribuir sin consentimiento previo y escrito, y que no se pueden crear vínculos sin autorización `[17]`.
- Los **términos de uso de SECOP II** (documento CCE-GTI-IDI-05, 2021) `[18]` **no se pudieron leer** en esta tarea porque el PDF no se pudo extraer. **⚠ por verificar** si contienen restricciones sobre descargas automatizadas, robots o uso comercial.
- **Implicación:** la ingesta del MVP debe basarse en los **datos abiertos con licencia CC BY-SA** (datos.gov.co / API SODA / OCDS) y **no en raspar el portal**. ⚖

### 6.3 Documentos PDF del proceso (pliegos, adendas)

- La licencia CC BY-SA de los datasets cubre los **registros tabulares**. Los **documentos PDF** se descargan de SECOP II mediante los enlaces del dataset, y **no está claro** que la licencia del dataset los cubra. ⚖
- **Argumentos a favor de su uso:**
  - Son documentos públicos de publicación obligatoria (Ley 1150, art. 8; Ley 1712, arts. 9-10) `[11]` `[12]`.
  - La Ley 23 de 1982, art. 41, permitiría reproducir actos administrativos `[24]`. **⚠ por verificar** si el pliego se considera acto administrativo para este efecto y la redacción exacta del artículo.
  - El análisis con IA y la cita de fragmentos breves con fuente se parecen al derecho de cita.
- **Riesgo:** **redistribuir copias completas** de los PDF desde la infraestructura de Licita, por ejemplo con el visor de citas navegables de F6-T04, en lugar de enlazar al original. ⚖
- **Opciones de diseño (para el abogado y para DD-L5):** (a) guardar el PDF solo para procesarlo y, en la UI, mostrar fragmentos citados con un enlace al original en SECOP; (b) servir el PDF completo desde Licita con atribución.

### 6.4 Datos personales dentro de datos públicos

- **Son datos públicos y no requieren autorización** los nombres y cargos de funcionarios en su calidad de servidores públicos, y el nombre del contratista y su condición de tal, porque la calidad de comerciante o servidor público es dato público según el Decreto 1377, art. 3 `[2]`. La Ley 1712, art. 18 lit. a, limita la protección de la intimidad de los servidores públicos `[11]`.
- **Siguen aplicando los principios.** La Ley 1581, art. 10 parágrafo, dice que quien accede a ellos debe «en todo caso» cumplir la ley `[1]`. Para Licita esto implica:
  - **Finalidad:** usar estos datos para buscar y evaluar procesos e inteligencia de mercado, **no** para perfilar personas ni para mercadeo directo a funcionarios o contratistas.
  - **Circulación restringida:** no exponer masivamente datos que la finalidad no necesita (cédulas, cuentas bancarias, género). Que la fuente los publique **no implica** que Licita deba replicarlos (LEG-19).
  - **Veracidad:** mantenerlos sincronizados con la fuente y reflejar las correcciones (LEG-23).
- **Combinación y perfilamiento:** cruzar datos públicos de varias fuentes para construir perfiles de personas naturales (p. ej. «historial de contratos del contratista X») puede generar un tratamiento distinto al de la fuente. ⚖ Recomendación del MVP: agregar la inteligencia de mercado a nivel de **entidad** y de **proveedor persona jurídica**. Para los proveedores personas naturales, mostrar solo lo que ya aparece en la ficha del proceso.

---

## 7. Riesgos específicos de IA

| # | Riesgo | Controles propuestos | LEG / Tarea |
|---|---|---|---|
| IA-1 | **Envío de pliegos al LLM.** Son públicos, pero contienen nombres de funcionarios y, en los informes de evaluación, datos de proponentes. | Enviar solo las **secciones relevantes** (requisitos, factores, cronograma) tras el chunking. Las firmas y los bloques de nombres pueden quitarse con un filtro previo (opcional; el riesgo es bajo porque son datos públicos). El envío se trata como **transmisión** al encargado bajo contrato (LEG-16). | LEG-16, LEG-20 · F5-T05, F5-T06 |
| IA-2 | **Envío del perfil de empresa al LLM.** El perfil puede contener datos personales: el nombre del representante y, si el proponente es persona natural, todo el perfil. | **Minimización:** al LLM solo van los atributos necesarios para comparar (indicadores, UNSPSC, experiencia en SMMLV, tamaño), **sin** nombre, NIT, cédula ni datos de contacto. **Seudonimización:** la empresa se identifica con un token (`EMPRESA_1`) y el NIT se reemplaza en el backend. Las **reglas deterministas** (comparar umbrales de indicadores) se ejecutan **fuera del LLM** siempre que se pueda, lo que reduce los datos enviados. | LEG-20 · F5-T02, F5-T04, F5-T07 |
| IA-3 | **Trazas de observabilidad** (Langfuse) que guardan prompts y respuestas completos. | La interfaz propia (ADR-0010) aplica una **redacción** antes de emitir: detectores de cédula/NIT, correo, teléfono y nombres conocidos del tenant. Tiene una **prueba automática** de redacción y **retención corta** de las trazas con contenido (supuesto: 30 días). El acceso a Langfuse se limita a administradores con MFA. La elección entre nube y autoalojado se trata en **DD-L3**. | LEG-20, LEG-18 · F8-T02 |
| IA-4 | **Retención y entrenamiento por el proveedor.** | Usar solo **planes comerciales o API** con **no entrenamiento** contractual. Evaluar la **retención cero (ZDR)** si se envían datos personales. Revisar los términos y subencargados de **cada** proveedor (incluido el de embeddings) antes de activarlo. Lo publicado por Anthropic (no entrenamiento por defecto en la API, retención de 30 días, ZDR bajo acuerdo) `[19]` está **⚠ por verificar en los términos vigentes** al contratar. Lo mismo aplica a cualquier otro proveedor. | LEG-16, LEG-17 · F5-T04, F5-T08 |
| IA-5 | **Prompt injection en pliegos** que intente exfiltrar datos de otros tenants o del perfil. | Aislamiento por tenant en el contexto: nunca mezclar perfiles en un mismo prompt. Salidas estructuradas validadas. Herramientas sin acceso a datos de otros tenants. Se detalla en F2-T07 (OWASP LLM Top 10). | LEG-13 · F2-T07, F5-T06 |
| IA-6 | **Cachés y embeddings.** El caché de prompts del proveedor y los embeddings de texto con datos personales. | Calcular embeddings **solo sobre texto de pliegos**, nunca sobre perfiles. **⚠ por verificar** la política de retención del caché de prompts de cada proveedor. | LEG-20 · F5-T05 |
| IA-7 | **Uso de datos de clientes para evals** o para mejorar prompts (nueva finalidad). | **No** usar perfiles reales de clientes en el conjunto dorado. Si se necesitan, pedir autorización específica (finalidad c de LEG-04) o usar perfiles **sintéticos** o anonimizados. Ver **DD-L4**. | LEG-04 · F5-T01, F5-T08 |
| IA-8 | **Decisiones automatizadas** y explicabilidad del score. | El score es una **estimación** con citas, no una decisión sobre personas, y lo revisa el usuario. Indicarlo en los términos (LEG-25). La Ley 1581 no tiene una regla específica de decisiones automatizadas equivalente al art. 22 del RGPD; la Circular 002 de 2024 da lineamientos. **⚠ por verificar.** | LEG-21, LEG-25 · F2-T08 |
| IA-9 | **Carga del certificado RUP en PDF** (solo si D-014 = B). El documento completo, con socios y cédulas, se envía al LLM para extraerlo. | Extracción en **dos etapas**: (1) un parser determinista o un recorte local que aísle solo las secciones de indicadores, clasificación y experiencia; (2) solo esas secciones van al LLM. Se borran el PDF y el texto crudo tras la confirmación del usuario. **[ADR-0015: manual en el MVP; PDF en fase posterior]** | LEG-06, LEG-20 · F6-T02, F5-T06 |

---

## 8. Recomendaciones de minimización para el MVP y relación con D-014

D-014 quedó resuelta en [ADR-0015](../decisiones/adr/0015-perfil-rup-manual-luego-pdf.md): **A (captura manual) en el MVP y B (PDF con IA) después**. Esta sección conserva el análisis de las opciones como requisito previo para pasar a B.

### 8.1 Qué necesita realmente el score

Según [dominio.md §4](../negocio/dominio.md#4-requisitos-habilitantes-frente-a-factores-de-ponderación), el score necesita:

- los **indicadores financieros y organizacionales**;
- los **códigos UNSPSC** inscritos (clase);
- la **experiencia**: contratante, valor en SMMLV, UNSPSC y porcentaje de participación;
- el **tamaño empresarial**;
- el **estado del RUP** (vigencia y firmeza);
- **[ADR-0013: aplica]**, los atributos para los factores legales.

**Ninguno de esos datos requiere los nombres ni las cédulas** del representante legal o de los socios. Para el score, la **identidad de las personas naturales es innecesaria**.

### 8.2 Efecto de cada opción de D-014

| Opción de D-014 | Datos personales que entran | Obligaciones adicionales | Riesgo legal relativo |
|---|---|---|---|
| **A — Captura manual** | Solo los que el usuario escriba. El formulario puede diseñarse **sin campos** de representante ni socios. Si el proponente es persona natural, sus datos (DP-06). | LEG-03, LEG-04 y LEG-06 en su versión mínima | **Bajo** |
| **B — PDF del RUP con IA** | El certificado completo: representante legal, a veces socios y revisor fiscal, cédulas y domicilio (DP-07) | LEG-06 reforzado (el usuario garantiza la autorización de terceros). Transmisión del PDF al LLM (LEG-16; LEG-17 si hay transferencia). Borrado del original y del texto crudo (LEG-18). Recorte previo (IA-9). Redacción en las trazas (LEG-20). | **Medio.** Se mitiga bastante con el recorte local y el borrado inmediato. |
| **C — Integración con RUES u otro proveedor** | Lo que entregue el proveedor (posiblemente el certificado completo) | Contrato con el proveedor de datos. Licita **recolecta de un tercero**, lo que exige verificar la base legal de esa recolección, además de LEG-16 y LEG-17. **⚠ por verificar** los términos del RUES. | **Medio-alto / desconocido** |

### 8.3 Recomendaciones para el MVP (independientes de la opción)

1. **Esquema de perfil sin personas** (F5-T02): el modelo de dominio de «Proponente/Empresa» y «Perfil RUP» no incluye campos de personas naturales, salvo el **caso del proponente persona natural**, que se marca de forma explícita para aplicar las garantías de dato personal.
2. Si se elige **B**: hacer el **recorte local antes del LLM** (IA-9), **descartar** los socios, el representante y las cédulas en la extracción, mostrar al usuario **qué se extrajo** antes de guardar y **borrar** el PDF.
3. **Ingesta de SECOP** con una **lista blanca de columnas** (LEG-19), no con una lista negra.
4. **Trazas LLM** redactadas y de retención corta (LEG-20, IA-3).
5. **Fixtures y conjunto dorado** redactados si el repositorio es o será público (LEG-19, DD-L6).
6. **Atributos de factores legales** (D-012 = B) solo como booleanos de empresa con soporte documental (LEG-07).
7. **Perfiles sintéticos** para evals y demos de portafolio (IA-7).

---

## 9. Preguntas para el abogado

1. ¿Conviene que el responsable del tratamiento sea Santiago como **persona natural** o una **sociedad**? ¿Qué implica cada figura en responsabilidad, RNBD y sanciones (art. 23)? (LEG-01, DD-L1)
2. ¿Los **indicadores, UNSPSC y experiencia** de una persona jurídica quedan totalmente por fuera de la Ley 1581? ¿Cómo tratar una **SAS unipersonal** cuya razón social identifica a su socio?
3. ¿Los datos del **representante legal y de los socios** que constan en el RUP y en el certificado de existencia, que son públicos por la Ley 1150, art. 6 y el Código de Comercio, art. 26, pueden tratarse **sin autorización** cuando Licita los recibe del usuario y no de la Cámara de Comercio? ¿Basta la declaración del usuario (LEG-06)?
4. Para el **proponente persona natural**, ¿la información financiera que consta en su RUP público debe tratarse como pública o como semiprivada cuando la entrega el propio titular a Licita?
5. ¿Es válida una **autorización electrónica** por casilla no premarcada separada de los términos, con un registro de evidencia como el de LEG-05, a la luz del Decreto 1377, art. 7 y la Ley 527 de 1999? ¿Se recomiendan finalidades separadas para mejora del producto y marketing?
6. Los proveedores de IA, observabilidad y hosting en el extranjero que actúan como encargados, ¿configuran **transmisión** (con contrato y sin necesidad de autorización ni de nivel adecuado) o **transferencia**? ¿Sus DPA estándar cumplen el **contenido mínimo** del Decreto 1377, art. 25, o hay que añadir algo?
7. ¿Sigue vigente la **lista de países con nivel adecuado** del numeral 3.2 del Título V de la Circular Única, con EE. UU. incluido? ¿Hay cambios recientes o en curso?
8. Si un proveedor de IA usara datos para **sus propios fines** (p. ej. abuso o seguridad), ¿eso lo convierte en responsable y la operación en **transferencia**?
9. ¿Cómo debe actuar Licita ante un **incidente de seguridad** si **no está obligada a inscribirse en el RNBD**? ¿Se reporta igual a la SIC? ¿Por qué canal y en qué plazo? ¿Debe notificarse a los titulares?
10. ¿La **Circular Externa 002 de 2024** de la SIC hace **obligatoria** una evaluación de impacto para un sistema como el de Licita? ¿Qué contenido mínimo tendría?
11. **Datos públicos de SECOP:** ¿puede Licita mostrar nombres de funcionarios y contratistas personas naturales en búsquedas e inteligencia de mercado? ¿Hay límites para **cruzar o agregar** esos datos (perfilamiento)? ¿Qué responder si un titular pide suprimirlos de Licita aunque sigan en SECOP? (LEG-23)
12. **Licencia CC BY-SA 4.0:** ¿la cláusula **«compartir igual»** obliga a licenciar bajo CC BY-SA los datos normalizados, el score o los requisitos extraídos que Licita muestre en una app de pago o exponga por API? ¿Qué forma de atribución es suficiente?
13. ¿Pueden **almacenarse y servirse** desde Licita copias completas de los **pliegos PDF** descargados de SECOP II, o es más prudente mostrar fragmentos y enlazar al original? ¿Aplica la Ley 23 de 1982, art. 41, a los pliegos?
14. ¿Contienen los **términos de uso de SECOP II** (CCE-GTI-IDI-05) restricciones sobre descargas automatizadas o explotación comercial, como los de SECOP I, que afecten la ingesta desde datos.gov.co o la descarga de documentos?
15. ¿Qué **plazos de retención** son razonables para cada categoría de la §3, incluidos los pliegos cargados y sus derivados (§3.1: 12 meses después del cierre del proceso y 30 días para los análisis desactualizados)? ¿Cuál es el plazo de conservación de la prueba de autorización y de los datos de facturación?
16. Frente a los **consultores** que cargan datos de sus clientes, ¿es adecuado que Licita actúe como **encargado** con una cláusula en los términos? ¿Qué debe declarar el consultor?
17. ¿Qué papel tiene **Wompi** en el tratamiento de los datos de pago: encargado de Licita o responsable independiente? ¿Qué debe decir la política de Licita al respecto?
18. ¿Aplican el **Estatuto del Consumidor** (Ley 1480 de 2011) y la **Ley 2300 de 2023** a una suscripción SaaS B2B con pymes? ¿Qué cláusulas de los términos serían abusivas o ineficaces?
19. Si D-012 incluye **factores de discapacidad, mujer cabeza de familia o etnia**, ¿capturar solo un booleano a nivel de empresa evita el tratamiento de datos sensibles? ¿Qué soporte documental puede pedirse sin tratarlos?
20. ¿Publicar en un **repositorio público** (portafolio) pliegos reales anotados y fixtures de SECOP con nombres y cédulas genera responsabilidad para Santiago? ¿Basta con redactar esos datos?
21. ¿Puede Licita **servir copias de los PDF** de los procesos (pliegos, adendas) desde su propia plataforma, con atribución, o debe limitarse a mostrar fragmentos citados y enlazar al documento en SECOP? ¿Cómo aplica la cláusula «compartir igual» de CC BY-SA 4.0 a los datos derivados (requisitos extraídos, scores)? (D-020)

---

## 10. Decisiones detectadas

Estas decisiones aparecieron durante el análisis y son 🔴 (impacto legal o económico, o costosas de revertir). **No se registraron** en `PENDIENTES.md` porque así lo pidió la tarea. **Actualización 2026-12-14:** se registraron como D-016 a D-023 en `PENDIENTES.md` (ver la flecha en la primera columna). Las que ya existen se referencian por su ID.

| ID provisional | Decisión | Por qué es 🔴 | Opciones | Afecta |
|---|---|---|---|---|
| **DD-L1** → [D-016](../decisiones/PENDIENTES.md), resuelta en [ADR-0024](../decisiones/adr/0024-persona-natural-en-beta-sas-antes-de-cobrar.md): persona natural en la beta, SAS antes de cobrar | **Figura jurídica del responsable del tratamiento** (y titular del negocio) | Impacto legal y económico: responsabilidad, RNBD y facturación. Se cruza con el ADR-0011 (validación con un contador). | A) Santiago como persona natural. B) Constituir una SAS antes del lanzamiento. C) Persona natural en la beta privada y SAS antes de cobrar. | LEG-01, LEG-02, LEG-15, F7-T05, F7-T03 |
| **DD-L2** → [D-017](../decisiones/PENDIENTES.md) | **Región de alojamiento** de la base de datos, el almacenamiento y la app | Trata datos personales en otra jurisdicción (transmisión internacional). El ADR-0009 dejó como 🟡 la elección Railway/Render y Neon/Supabase, pero la **región** tiene impacto legal. | A) EE. UU. (país en la lista de la SIC). B) UE. C) Sudamérica, si existe y es adecuada (**⚠ por verificar**). | LEG-16, LEG-17, F3-T07 |
| **DD-L3** → [D-018](../decisiones/PENDIENTES.md) | **Langfuse en la nube o autoalojado**: propuesta de **reclasificarlo de 🟡 a 🔴** | El ADR-0010 lo dejó como 🟡, pero la nube implica un nuevo encargado, una transmisión internacional y un DPA, y puede tener costo. | A) Langfuse en la nube, región UE o EE. UU., con redacción estricta. B) Autoalojado en el mismo PaaS. C) Solo OpenTelemetry propio en el MVP. | LEG-16, LEG-17, LEG-20, F8-T02 |
| **DD-L4** → [D-019](../decisiones/PENDIENTES.md) | **Política de retención y de uso secundario de datos**: plazos de la §3 y uso de datos de clientes para evals o mejora del producto | Define finalidades y plazos frente a los titulares, con impacto legal. | A) Plazos mínimos propuestos en la §3 y ningún uso secundario. B) Plazos propuestos + uso agregado y anonimizado con autorización específica. C) Validar plazos con el abogado antes de fijarlos. | LEG-04, LEG-18, IA-7, F8-T03, F5-T01 |
| **DD-L5** → [D-020](../decisiones/PENDIENTES.md) | **Redistribución de datos y documentos de SECOP**: alcance de la licencia CC BY-SA (compartir igual) y si se sirven copias de los PDF | Licencias e impacto legal. Afecta el diseño del visor de citas (F6-T04) y una posible API pública. | A) Mostrar solo fragmentos citados y enlazar al PDF original. B) Servir el PDF desde Licita con atribución. C) Publicar los datos derivados bajo CC BY-SA como parte del portafolio. | LEG-24, F4-T05, F6-T04 |
| **DD-L6** → [D-021](../decisiones/PENDIENTES.md) | **Visibilidad del repositorio y tratamiento de datos reales en fixtures y conjunto dorado** | Un repositorio público con pliegos y datasets reales redistribuye datos personales y material licenciado. | A) Repositorio privado. B) Público con datos redactados o sintéticos. C) Público con un conjunto dorado aparte privado. | LEG-19, F4-T01, F5-T01, F9 |
| **DD-L7** → [D-022](../decisiones/PENDIENTES.md) | **Proveedor de correo transaccional** (alertas, verificación) | Servicio de pago o con límites, nuevo encargado de datos personales. No hay decisión ni tarea. | A) Proveedor SaaS de correo transaccional (a evaluar). B) Correo del propio PaaS, si existe. C) SMTP de un proveedor de correo corporativo. | LEG-16, F5-T10, F3-T06 |
| **DD-L8** → [D-023](../decisiones/PENDIENTES.md) | **Contratar revisión legal** (abogado de protección de datos y de propiedad intelectual) antes del lanzamiento | Costo económico y requisito para cerrar los ⚖. | A) Abogado independiente por horas, con las preguntas de la §9. B) Consultorio jurídico universitario. C) Plantillas comerciales de política y términos + revisión puntual. | Todas las LEG con ⚖, F7-T05 |

Relación con decisiones existentes:

- **D-014** (obtención del perfil RUP): resuelta en ADR-0015 (A → B). La §8 define las condiciones para pasar a B.
- **D-012** (alcance del score): resuelta en ADR-0013 (B). Aparece el riesgo de **datos sensibles** (LEG-07); la consecuencia se añadió al ADR-0013.
- **D-015** (régimen especial): no tiene efecto en protección de datos más allá de la LEG-19.

---

## 11. Brechas en el PLAN

Obligaciones sin tarea clara en [PLAN.md](../PLAN.md). **No se edita el PLAN en esta tarea**; se listan para que el agente principal las considere:

| Brecha | Obligaciones | Propuesta |
|---|---|---|
| No hay tarea para el **manual interno, el inventario de bases de datos y encargados ni la revisión anual del RNBD** | LEG-12, LEG-15, LEG-16 | Nueva tarea en la fase 7 u 8: «Programa de cumplimiento Ley 1581 (manual interno, inventario, DPA, revisión anual)» |
| No hay tarea para el **proveedor de correo** | LEG-16, LEG-26 | Registrar DD-L7 y vincularla a F5-T10 |
| F7-T05 concentra mucho: política, aviso, términos, licencia y canal de derechos | LEG-01 a LEG-04, LEG-08, LEG-22 a LEG-25, LEG-28 | Dividir F7-T05 o añadir CA explícitos por LEG |
| **Validación con abogado** sin tarea | Todas las ⚖ | Tarea «Revisión legal externa» antes de F8-T03, bloqueada por DD-L8 |

---

## 12. Fuentes

Fecha de consulta: 2026-12-14, salvo que se indique otra cosa.

1. **Ley Estatutaria 1581 de 2012.** Normograma de la Cancillería: https://cancilleria.gov.co/normograma/compilacion/docs/ley_1581_2012.htm. Texto de la Secretaría del Senado (no accesible durante la consulta): http://www.secretariasenado.gov.co/senado/basedoc/ley_1581_2012.html
2. **Decreto 1377 de 2013**, con la tabla de compilación en el Decreto 1074 de 2015. Normograma de la Cancillería: https://cancilleria.gov.co/normograma/compilacion/docs/decreto_1377_2013.htm
3. **Decreto 1074 de 2015**, Decreto Único Reglamentario del sector Comercio, Industria y Turismo, Capítulos 25 y 26. https://cancilleria.gov.co/normograma/compilacion/docs/decreto_1074_2015.htm (**⚠** no consultado directamente; numeración tomada de [2] y [4])
4. **Decreto 090 de 2018**, que modifica el RNBD. Función Pública: https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=85039. Resumen de prensa: https://www.asuntoslegales.com.co/analisis/catalina-herrera-von-norden-530696/cambios-en-el-registro-nacional-de-bases-de-datos-2596772
5. **Circular Externa 005 de 2017 de la SIC**, sobre transferencias internacionales y países con nivel adecuado. https://cancilleria.gov.co/normograma/compilacion/docs/circular_superindustria_0005_2017.htm
6. **Circular Externa 008 de 2017 de la SIC**, que añade a Japón a la lista. https://ambitojuridico.com/sites/default/files/BancoMedios/Archivos/circexterna-008-17%28sic%29.pdf
7. **Circular Externa 002 de 2024 de la SIC**, sobre el tratamiento de datos personales en sistemas de IA. https://sedeelectronica.sic.gov.co/sites/default/files/normativa/Circular%20Externa%20No.%20002%20del%2021%20de%20agosto%20de%202024.pdf
8. **Proyecto de resolución de la SIC** que actualiza la Circular Única, Título V (boletín de Forvis Mazars). https://www.forvismazars.com/co/es/acerca-de-nosotros/noticias-publicaciones-y-media/nuestras-noticias-y-publicaciones/governace-compliance-and-risk-management/sic-publica-resolucion-a-circular-unica (**⚠** estado por verificar)
9. **Circular Única de la SIC, Título V** (versión del 29-09-2022). https://sedeelectronica.sic.gov.co/sites/default/files/normatividad/092022/T%C3%ADtulo%20V%20Versi%C3%B3n%2029-09-2022.pdf (**⚠** confirmar que es la versión vigente)
10. **SIC, Circular Externa 002 de 2015** (RNBD) y **Guía para la gestión de incidentes de seguridad** (2020). https://jurinfo.jep.gov.co/Normograma/Compilacion/docs/circular_superindustria_0002_2015.htm · https://www.ambitojuridico.com/sites/default/files/BancoMedios/Archivos/guia_gestion_incidentes_dic21_2020.pdf
11. **Ley 1712 de 2014**, de transparencia y acceso a la información pública. https://cancilleria.gov.co/normograma/compilacion/docs/ley_1712_2014.htm
12. **Ley 1150 de 2007**, art. 6 (RUP; información pública y consulta gratuita). https://cancilleria.gov.co/normograma/compilacion/docs/ley_1150_2007.htm (**⚠** inciso exacto por verificar)
13. **Ley Estatutaria 1266 de 2008**, de habeas data financiero. https://cancilleria.gov.co/normograma/compilacion/docs/ley_1266_2008.htm (**⚠** no consultado en esta tarea)
14. **datos.gov.co**, metadatos del dataset «SECOP II - Procesos de Contratación» (`p6dx-8zbt`), con licencia CC BY-SA 4.0. https://www.datos.gov.co/api/views/p6dx-8zbt.json
15. **datos.gov.co**, metadatos del dataset «SECOP II - Contratos Electrónicos» (`jbjy-vk9h`), con licencia CC BY-SA 4.0 y columnas con datos personales. https://www.datos.gov.co/api/views/jbjy-vk9h.json
16. **Creative Commons Atribución-CompartirIgual 4.0 Internacional**, texto legal. https://creativecommons.org/licenses/by-sa/4.0/legalcode
17. **Colombia Compra Eficiente**, términos y condiciones (SECOP I): copyright, prohibición de explotación comercial y aviso de datos personales. https://operaciones.colombiacompra.gov.co/secop/terminos-y-condiciones
18. **Colombia Compra Eficiente**, «Términos y condiciones de uso del Sistema Electrónico de Contratación Pública – SECOP II» (CCE-GTI-IDI-05, 19-11-2021). https://www.colombiacompra.gov.co/wp-content/uploads/2024/10/cce-gti-idi-05_terminos_y_condiciones_de_uso_del_sistema_electronico_de_contratacion_publica_-_secop_ii_19-11-2021.pdf (**⚠** no se pudo extraer el texto)
19. **Anthropic**, sobre retención y uso de datos de la API. Documentación: https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention · Privacy Center: https://privacy.claude.com/en/articles/7996868-how-long-do-you-store-my-organization-s-data · Términos comerciales: https://www.anthropic.com/legal/commercial-terms (**⚠ por verificar en los términos vigentes** al contratar)
20. **Langfuse**, regiones de datos, DPA y subencargados. https://langfuse.com/security/data-regions · https://langfuse.com/security/dpa · https://langfuse.com/security/subprocessors (**⚠ por verificar en los términos vigentes**)
21. **Ley 527 de 1999**, de comercio electrónico. https://cancilleria.gov.co/normograma/compilacion/docs/ley_0527_1999.htm (**⚠** no consultado)
22. **Corte Constitucional, Sentencia C-748 de 2011.** https://www.corteconstitucional.gov.co/relatoria/2011/C-748-11.htm (**⚠** no consultado)
23. **Ley 962 de 2005**, art. 28 (conservación de libros y papeles del comerciante). https://cancilleria.gov.co/normograma/compilacion/docs/ley_0962_2005.htm (**⚠** no consultado; validar con un contador)
24. **Ley 23 de 1982**, de derechos de autor, art. 41. https://cancilleria.gov.co/normograma/compilacion/docs/ley_0023_1982.htm (**⚠** no consultado)
25. **Código de Comercio (Decreto 410 de 1971)**, art. 26 (publicidad del registro mercantil). https://cancilleria.gov.co/normograma/compilacion/docs/decreto_0410_1971.htm (**⚠** no consultado)
26. Documento interno: [docs/negocio/dominio.md](../negocio/dominio.md) (RUP, UNSPSC, habilitantes y factores).
