# Registro de cambios y decisiones

Qué se hizo en cada tarea y qué se decidió, para poder cambiarlo, mejorarlo o cuestionarlo más adelante. Cada decisión tiene un ID (por ejemplo, D7) para citarla. Las preguntas abiertas están en [PRD.md](PRD.md) y el estado de los criterios en [acceptance.md](acceptance.md).

"Quién" indica quién la tomó: **equipo** es una decisión ya confirmada; **Claude** es una propuesta aplicada que todavía se puede revisar sin discusión previa.

## T1. Harness del proyecto

24/12/2026 · `a4fc2d1`, `707a690`

**Cambios:** PRD en Markdown, 18 criterios de aceptación con ID, reglas en `CLAUDE.md`, `scripts/check.sh` con un hook que lo corre al terminar cada turno, permisos y el comando `/criterio`.

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D1 | Monorepo con pnpm (`apps/web`, `apps/api`) | Un solo repo y un solo comando de verificación | Claude | Si la web y la API se publican por separado y el monorepo molesta |
| D2 | El control de duplicados es por lista | "Cut tomatoes" está en las dos | Claude | Si en la cocina un ítem no debería estar listo y pendiente a la vez |
| D3 | "Pancake of the day" es solo un botón rápido | El PRD lo deja fuera y también lo lista como botón | Claude | Al diseñar la rotación de sabores |
| D4 | La hora del café es `Europe/Copenhagen` | El café está en Copenhague | Equipo | Si se usa en otro local |
| D5 | Conventional Commits, mensajes en inglés | Historial legible | Equipo | |

## T2. Base del proyecto

24/12/2026 · `38892ea`

**Cambios:** API en NestJS con `/api/health`, web en React con Vite, PostgreSQL en Docker y la tabla de ítems con su migración.

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D6 | Drizzle como ORM | Liviano y permite usar SQL directo (ver D21) | Claude | Antes de que haya muchas consultas; después cuesta más cambiarlo |
| D7 | TypeScript 6.0 en lugar de 7 | `typescript-eslint` todavía no soporta la 7 | Claude | Cuando la soporte |
| D8 | Reemplazada por D14: los tests usaban la base de desarrollo | | Claude | |

## T3. Contraseña compartida (G4)

24/12/2026 · `c57e92a`

**Cambios:** login con contraseña, sesión por cookie, todas las rutas protegidas salvo login y salud, y pantalla de ingreso.

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D9 | Una contraseña de equipo en `APP_PASSWORD`, sin usuarios | Alcanza para el MVP | Equipo | Al sumar usuarios y roles |
| D10 | La sesión dura 90 días y no se guarda en el servidor | Se escribe la contraseña pocas veces y no hace falta una tabla | Claude | Si hay que cerrar la sesión de un solo celular |
| D11 | Cambiar la contraseña cierra todas las sesiones | Sirve cuando alguien deja el equipo | Claude | Al sumar usuarios |
| D12 | 10 intentos fallidos bloquean 15 minutos, por IP y en memoria | Frena que adivinen la contraseña | Claude | **Al publicar:** detrás de un proxy todos pueden compartir IP y bloquearse juntos |
| D13 | No hay botón para cerrar sesión | El PRD no lo pide | Claude | Si se usan celulares compartidos |

## T4. Base de datos separada para tests

24/12/2026 · `1f8e26a`

**Cambios:** los tests de la API usan `cafe_test`, que se crea y migra sola antes de correrlos.

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D14 | Base `cafe_test` en el mismo PostgreSQL; solo se aceptan nombres terminados en `_test` | Los tests van a escribir y borrar datos sin tocar los de desarrollo | Equipo (separarla); Claude (cómo) | Al sumar integración continua |
| D15 | Los archivos de test de la API corren de a uno | Comparten una sola base | Claude | Si los tests se vuelven lentos |

## T5. Closing: listas, botones rápidos y texto libre (C1, C2, C3, G6)

25/12/2026

**Cambios:** `GET` y `POST /api/items`, pantalla de Closing con las dos listas, y fecha de cada ítem según la hora del café.

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D17 | "What is ready" muestra lo anotado hoy; "Left to do tomorrow", todo lo pendiente de cualquier día | Quien cierra ve lo que ya está anotado y no lo repite | Claude | Al hacer Opening, o si molestan pendientes viejos |
| D18 | El texto admite hasta 200 caracteres y la cantidad hasta 20 | Evita pegados accidentales | Claude | Si alguna nota real no entra |
| D19 | Las dos listas van en una sola pantalla, una debajo de la otra | Lo más simple | Claude | Probándolo en la cocina: para llegar a la segunda hay que bajar bastante |
| D20 | Los botones rápidos están fijos en el código de la web | El PRD da una lista cerrada | Claude | Si cambian seguido o hay que editarlos desde la app |

## T6. Sin duplicados y "remove" (C4 a C8)

25/12/2026

**Cambios:** los botones rápidos no repiten ítems, aunque se toquen a la vez desde dos celulares, y cada ítem tiene un botón "remove" (`DELETE /api/items/:id`).

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D21 | Los toques simultáneos se ordenan con un bloqueo en PostgreSQL (`pg_advisory_xact_lock`), no con un índice único | El texto libre sí puede repetir un ítem; un índice lo impediría | Claude | Si la base deja de ser PostgreSQL |
| D22 | Un botón no repite un ítem escrito a mano, sin distinguir mayúsculas | "boil eggs" y "Boil eggs" son la misma tarea | Claude | Si hace falta tratar como iguales variantes como "Eggs boiled" |
| D23 | Escribir a mano siempre agrega, aunque ya exista | La regla del PRD habla de los botones rápidos, y permite cargar otra cantidad | Claude | Si aparecen repetidos en la cocina |
| D24 | "remove" no tiene confirmación ni deshacer | Lo pide el PRD | Equipo | Si se borran cosas sin querer |

## T7. Opening (O1 a O4) y cierre de G4

25/12/2026

**Cambios:** pantalla de Opening con tareas, contador y lo listo; pestañas Opening/Closing; `GET /api/opening` y `PATCH /api/items/:id` para tildar.

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D25 | Una tarea tildada se puede destildar | Un toque por error no debería obligar a cargarla de nuevo | Claude | Si no se quiere permitir |
| D26 | Cada tarea muestra su fecha, también las de ayer | Se ve de un vistazo cuáles vienen atrasadas | Claude | Si la fecha molesta |
| D27 | Las tildadas quedan en su lugar, tachadas | La lista no salta mientras se trabaja | Claude | Si conviene mandarlas al final |
| D28 | Opening no tiene "remove" ni permite anotar | El PRD los pone en Closing; si el que abre anota es una pregunta abierta | Claude | Al responder esa pregunta |
| D29 | Reemplazada por D31: la app abría siempre en Closing | | Claude | |

## T8. Pantalla según la hora y actualización entre celulares (G1, G2)

25/12/2026

**Cambios:** la app abre en Opening antes de las 14:00 y en Closing después (`GET /api/home`), y las dos pantallas se actualizan solas.

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D31 | La pantalla inicial la decide la API con el reloj del café | No depende de la hora de cada celular | Claude | |
| D32 | La pantalla se elige solo al cargar la app; si queda abierta, no cambia sola | Que no salte mientras alguien está anotando | Claude | Si los celulares quedan con la app abierta de un día para otro |
| D33 | Se consulta cada 5 segundos, solo con la app a la vista, y al volver a ella | Alcanza para "pocos segundos" sin gastar batería de más | Claude | Si el hosting cobra por pedido |

## T9. Dos chefs a la vez y tamaño celular (G3, G5)

25/12/2026

**Cambios:** test de dos chefs anotando a la vez y test en navegador (Playwright) de idioma, ancho de 375 px y tamaño de los controles.

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D34 | Playwright con el Chrome instalado, dentro de `check.sh` | El ancho real no se puede medir sin un navegador | Claude | Si el chequeo de cada turno se vuelve lento, o al sumar integración continua |
| D35 | "En inglés" se comprueba con una lista de palabras permitidas | Cualquier texto nuevo en otro idioma falla; al sumar palabras hay que agregarlas a la lista | Claude | Si mantener la lista molesta |
| D36 | Los controles deben medir al menos 48 px de alto | "Botones grandes", para usar con una mano | Claude | Probándolo en la cocina |

## T10. Preparación para publicar en Railway

25/12/2026

**Cambios:** `Dockerfile`, la API sirve la web compilada, migraciones al arrancar, IP del visitante detrás del proxy y guía en [deploy.md](deploy.md).

| ID | Decisión | Por qué | Quién | Cuándo revisarla |
| --- | --- | --- | --- | --- |
| D37 | Todo en Railway, en un solo servicio | Sin otro proveedor, sin CORS y menos memoria | Equipo | Si el costo pasa de US$5 |
| D38 | Se configura con `Dockerfile` y el panel, sin `railway.json` | Railway está retirando ese archivo | Claude | Si conviene pasar a su configuración como código |
| D39 | La IP del visitante se lee de `X-Real-IP`, solo si `CLIENT_IP_HEADER` está definida | Sin eso, detrás del proxy todos se bloquearían juntos (D12) | Claude | Comprobarlo al publicar; el dato sale del foro de Railway, no de un contrato documentado |
| D40 | Sin copias de seguridad automáticas | El plan Hobby no las incluye y los datos son listas del día | Claude | Si se quiere conservar historial |

## Decisiones de producto

| ID | Decisión | Quién | Fecha |
| --- | --- | --- | --- |
| D16 | Los botones rápidos no cargan cantidad; solo el texto libre | Equipo | 24/12/2026 |
| D30 | El corte entre Opening y Closing pasa de las 12:00 a las 14:00, porque la cocina trabaja hasta las 15:00 o 15:30 | Equipo | 25/12/2026 |

## Pendiente de verificar

- La app se probó en Chrome a 375 px, no en un celular real ni en Safari.
- Falta publicar en Railway y comprobar allí el bloqueo por IP y el consumo del mes.
