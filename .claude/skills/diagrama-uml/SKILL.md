---
name: diagrama-uml
description: Genera o actualiza un diagrama PlantUML (UML 2.5.1 o C4-PlantUML) en docs/arquitectura/diagramas/ a partir del código o del diseño actual, y lo enlaza desde arc42. Úsala cuando se pida un diagrama de clases, secuencia, componentes, estados, despliegue, casos de uso o C4.
argument-hint: "<tipo y tema, p. ej. 'secuencia análisis de pliego' o 'c4 contenedores'>"
---

# Diagrama UML / C4

Petición: $ARGUMENTS

## Pasos

1. Determina el tipo (clases, secuencia, componentes, estados, actividad, despliegue, casos de uso, C4 contexto/contenedores/componentes) y el tema. Si no se indicó, deduce el más útil para el cambio reciente y dilo.
2. Fuente de verdad, en este orden: **código existente** → ADR → `docs/arquitectura/arc42.md` → `docs/requisitos/SRS.md`. Si el código y el diseño difieren, dibuja el código y anota la discrepancia.
3. Archivo: `docs/arquitectura/diagramas/<tipo>-<tema-kebab>.puml`. Si ya existe, actualízalo conservando el estilo.
4. Contenido:
   - `@startuml <nombre>` / `@enduml`, `title`, y comentario de cabecera con fecha, fuente usada y estándar (UML 2.5.1 o C4).
   - UML: notación estándar (visibilidad, multiplicidades, estereotipos, fragmentos `alt/opt/loop` en secuencia).
   - C4: usa la librería estándar (`!include <C4/C4_Context>`, `<C4/C4_Container>`, `<C4/C4_Component>`), con `SHOW_LEGEND()`.
   - Tecnologías aún no decididas se rotulan genéricas con la referencia a la decisión: `"[D-003] BD relacional + vectores"`.
   - Nombres del dominio en español (Proceso, Pliego, RequisitoHabilitante…), coherentes con el glosario de CLAUDE.md.
5. Si `plantuml` está disponible (`plantuml -version` o `java -jar plantuml.jar`), valida la sintaxis con `-checkonly`; si no, revisa manualmente y dilo.
6. Enlaza el diagrama desde la sección correspondiente de `docs/arquitectura/arc42.md` (cree la sección si falta).
7. Informa: archivo, tipo, fuente usada y discrepancias.
