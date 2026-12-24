---
name: criterio
description: Implementa uno o más criterios de docs/acceptance.md de punta a punta (test, código, verificación y estado). Usar cuando el usuario pida un criterio por ID, como C4 u O2, o "el próximo criterio".
---

Criterios pedidos: $ARGUMENTS (si está vacío, el primero sin marcar cuyas dependencias ya existan).

1. Leé el criterio en `docs/acceptance.md` y su sección en `docs/PRD.md`. Si depende de una pregunta abierta que cambia el resultado, preguntá antes de seguir.
2. Escribí un test con el ID en el nombre y comprobá que falla por la razón esperada. Para fechas, fijá el reloj: no dependas de la hora real.
3. Implementá lo mínimo para que pase. Las reglas de negocio van en la API.
4. Corré `./scripts/check.sh`. Si cambió una pantalla, probala en el navegador a 375 px de ancho.
5. Marcá el criterio en `docs/acceptance.md` solo si el test pasa.
6. Contale al usuario qué quedó funcionando, qué no pudiste verificar y qué decidiste por tu cuenta.
