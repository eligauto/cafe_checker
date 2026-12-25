# Publicar en Railway

La app es un solo servicio (el `Dockerfile` de la raíz: la API, que también sirve la web) más una base PostgreSQL. Las migraciones se aplican solas al arrancar.

## Primera vez

1. En Railway, creá un proyecto y agregá una base **PostgreSQL**.
2. Agregá un servicio desde el repositorio de GitHub `eligauto/cafe_checker`, rama `master`. Railway detecta el `Dockerfile`; no hace falta cambiar el directorio raíz.
3. En el servicio, pestaña **Variables**:

   | Variable | Valor |
   | --- | --- |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (usá el nombre que tenga tu servicio de base) |
   | `APP_PASSWORD` | La contraseña del equipo. Que sea larga y que no sea la de pruebas |
   | `CAFE_TIMEZONE` | `Europe/Copenhagen` |
   | `CLIENT_IP_HEADER` | `x-real-ip` |

4. En **Settings**: elegí una región de Europa (también para la base), poné `/api/health` como *Healthcheck Path* y generá un dominio en *Networking*.
5. No actives un proxy TCP para este servicio: el bloqueo de intentos confía en `X-Real-IP`, que solo es seguro cuando todo entra por el dominio público.

## Después de publicar

- Entrá desde un celular de la cocina, anotá un ítem y comprobá que aparece en otro.
- Probá una contraseña equivocada 10 veces desde un celular: ese se bloquea 15 minutos y los demás tienen que poder entrar. Si se bloquean todos, revisá `CLIENT_IP_HEADER`.
- A la semana, mirá el consumo estimado del mes. El plan Hobby incluye US$5.

Cada push a `master` vuelve a publicar la app.

## Cambiar la contraseña

Cambiá `APP_PASSWORD`. El servicio se reinicia y todos los celulares tienen que ingresar la nueva.
