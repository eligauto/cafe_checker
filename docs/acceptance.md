# Criterios de aceptación

Salen de `docs/PRD.md`. Marcá uno solo cuando un test lo cubra y pase; el nombre del test incluye el ID (por ejemplo, `C4: ...`). Si cambia el PRD, actualizá esta lista.

## Closing

- [ ] **C1** Hay dos listas: "What is ready" y "Left to do tomorrow".
- [ ] **C2** Cada lista muestra los botones rápidos del PRD, y tocar uno agrega el ítem.
- [ ] **C3** Se puede agregar un ítem con texto libre y cantidad opcional. No se acepta texto vacío.
- [ ] **C4** Un botón rápido de "por hacer" no agrega nada si ese ítem ya está pendiente, aunque sea de otro día.
- [ ] **C5** Un botón rápido de "listo" no agrega nada si ese ítem ya se anotó como listo hoy; al día siguiente sí agrega.
- [ ] **C6** "Cut tomatoes" está en las dos listas y puede anotarse en ambas: el control de duplicados es por lista.
- [ ] **C7** Dos toques simultáneos del mismo botón, desde dos celulares, crean un solo ítem.
- [ ] **C8** "remove" quita el ítem al instante, sin confirmación.

## Opening

- [ ] **O1** Muestra los pendientes y cuántos faltan. Las tareas tildadas no cuentan.
- [ ] **O2** Muestra lo listo de la última fecha que tenga algo listo, con esa fecha.
- [ ] **O3** Una tarea sin tildar sigue apareciendo los días siguientes, con la fecha en que se anotó.
- [ ] **O4** Una tarea tildada queda tachada ese día y no aparece al siguiente.

## General

- [ ] **G1** A las 11:59 la app abre en Opening; a las 12:00, en Closing (hora del café).
- [ ] **G2** Lo que anota un celular aparece en otro en pocos segundos, sin recargar.
- [ ] **G3** Dos chefs que anotan ítems distintos a la vez conservan ambos.
- [ ] **G4** Sin la contraseña compartida, la API no deja ver, crear, tildar ni borrar. (Protección y login listos y probados; se marca cuando existan los endpoints de datos con sus tests.)
- [ ] **G5** Toda la interfaz está en inglés y se usa bien a 375 px de ancho, sin scroll horizontal.
- [ ] **G6** Un ítem anotado a las 00:30 lleva la fecha de ese nuevo día en la hora del café.
