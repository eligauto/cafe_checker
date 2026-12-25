# PRD Café Kitchen

23 de diciembre de 2026 · Elias Nicolas Gauto

## Problema y objetivo

Hoy la cocina deja lo hecho y lo pendiente en un mensaje de Facebook. El objetivo es reemplazarlo por una web app propia con una lista compartida: el chef que cierra anota y el que abre ve qué falta.

La versión está lograda si el que abre sabe qué hacer solo mirando la app, sin preguntar ni buscar en el chat.

## Alcance de esta versión

| Entra | Queda afuera |
| --- | --- |
| Web app propia, sin depender de Claude | Usuarios, login y roles |
| Sección Closing (cierre) | Integración con el horario del jefe |
| Sección Opening (apertura) | Pancake of the day |
| Lista compartida entre chefs | Pedidos a proveedores |
| Interfaz en inglés | |
| Uso desde el navegador del celular | |

## Cómo se usa y requisitos

1. Al cerrar, el chef anota en Closing lo que queda listo y lo que falta hacer.
2. Al otro día, el que abre mira Opening.
3. Tilda cada tarea a medida que la hace.

### Horario de la cocina

| Días | Abre | Cierra |
| --- | --- | --- |
| Lunes a viernes | 7:30 | 15:00 |
| Sábado y domingo | 8:00 | 15:30 |

### Closing

- Dos listas: **What is ready** y **Left to do tomorrow**.
- Botones rápidos para lo habitual y texto libre para el resto.
- La cantidad es opcional y se carga solo al escribir el ítem a mano.
- Un botón rápido no duplica un pendiente ni algo ya anotado como listo ese día.
- Cada ítem se puede quitar con "remove", sin confirmación.

| Lista | Botones rápidos |
| --- | --- |
| Listo | Pancake dough, Pancake of the day, Cut tomatoes, Tuna, Eggs, Cracked eggs, Chicken, Muesli, B. beans |
| Por hacer | Boil eggs, Cook chicken, Make muesli, Make pancake dough, Make tuna, Cut tomatoes |

### Opening

- Muestra los pendientes, cuántos faltan y lo listo de la última fecha anotada.
- Una tarea sin tildar sigue apareciendo los días siguientes, con la fecha en que se anotó.
- Una tarea tildada queda tachada ese día y desaparece de la vista al siguiente.

Antes de las 14:00 la app abre en Opening; después, en Closing.

## Arquitectura propuesta

| Parte | Propuesta |
| --- | --- |
| Frontend | React con TypeScript, pensado para el celular |
| Backend | API en NestJS |
| Base de datos | PostgreSQL |
| Actualización | La app vuelve a consultar los datos cada pocos segundos |
| Acceso | Una contraseña compartida del equipo, sin usuarios individuales |

Sin ningún control de acceso, cualquiera con el enlace podría ver y borrar la lista.

## Datos y escalabilidad

Cada ítem se guarda por separado, así dos chefs pueden anotar cosas distintas a la vez sin pisarse.

| Campo | Qué guarda |
| --- | --- |
| type | Listo o por hacer |
| text, qty | Nombre y cantidad |
| date, createdAt | Cuándo se anotó |
| done, doneAt | Si está hecho y cuándo |
| createdBy, doneBy | Quién lo anotó y quién lo hizo (vacíos por ahora) |

Para sumar login, la app tiene un único punto que devuelve el usuario actual y su rol. El horario del jefe podría usar la fecha de cada ítem para asignar quién abre y quién cierra.

## Estado actual y limitaciones

La web app todavía no está construida. El prototipo actual (enlazado en el PDF original) depende de Claude y sirve solo como referencia de pantallas y comportamiento.

Limitaciones previstas en esta versión:

- No se puede editar un ítem: hay que quitarlo y cargarlo de nuevo.
- No hay vista de historial.
- Un cierre anotado después de medianoche queda con la fecha del día siguiente.
- Si un cierre no anota nada listo, se sigue viendo lo del cierre anterior, con su fecha.

## Más adelante

- **Usuarios y roles**, coordinados con el horario que arma el jefe.
- **Pancake of the day:** rotar sabores según ingredientes, a mejorar.
- **Pedidos:** lunes, miércoles, viernes y domingo, a partir de la lista de stock. Depende de tener disponible la página del proveedor.

## Preguntas para definir

- [x] ¿Los botones rápidos tienen que permitir cargar la cantidad (por ejemplo, 4½ de masa)? No: la cantidad se carga solo al escribir el ítem a mano.
- [ ] ¿Faltan o sobran ítems en los botones rápidos?
- [ ] ¿El que abre también necesita anotar cosas durante el día?
- [ ] ¿Hace falta una nota libre, como "mañana hacemos muesli juntos"?
- [x] ¿Alcanza con una contraseña compartida del equipo para entrar? Sí para el MVP, en una variable de entorno; más adelante, usuarios individuales.
- [ ] ¿Dónde se va a hospedar y quién paga, si tiene costo?
- [ ] ¿Cuánto historial se quiere consultar?
