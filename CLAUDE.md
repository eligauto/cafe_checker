# Café Kitchen

Web app con una lista compartida para la cocina de un café: el chef que cierra anota qué quedó listo y qué falta; el que abre lo mira y tilda. Éxito: el que abre sabe qué hacer solo mirando la app.

- Qué construir y por qué: `docs/PRD.md`
- Criterios comprobables y su estado: `docs/acceptance.md`
- Cómo se publica (Railway, `Dockerfile`): `docs/deploy.md`
- Qué se hizo y qué se decidió, por tarea: `docs/changelog.md`

## Stack

Monorepo con pnpm: `apps/web` (React + TypeScript), `apps/api` (NestJS), PostgreSQL.

- API: Drizzle como ORM; esquema en `apps/api/src/db/schema.ts`, migraciones en `apps/api/drizzle/`, configuración en `apps/api/src/config.ts`. Rutas bajo `/api`.
- Web: Vite. En desarrollo redirige `/api` a la API (puerto 3000).
- Tests con Vitest. TypeScript está fijado en 6.0 porque `typescript-eslint` todavía no soporta la 7.
- La API usa módulos ES: los imports relativos llevan extensión `.js`.
- Acceso: `APP_PASSWORD` (sin ella la API no arranca; en local va en `apps/api/.env`). Toda ruta exige sesión salvo las marcadas con `@Public()`, en `apps/api/src/auth/`.

## Comandos

- `pnpm db:up` y `pnpm db:migrate`: levantan PostgreSQL en Docker y aplican las migraciones. Los tests de la API necesitan PostgreSQL corriendo y usan su propia base, `cafe_test`, que se crea y migra sola.
- `pnpm dev`: API en el puerto 3000 y web en el 5173.
- `pnpm --filter api run db:generate`: genera una migración después de cambiar el esquema.
- `./scripts/check.sh`: typecheck, lint y tests, incluido el de navegador (`e2e/`, Playwright). Este necesita Chrome instalado y los puertos 3100 y 5273 libres; usa la base `cafe_e2e_test`. Un hook lo corre al terminar cada turno si cambió algún archivo.
- El `package.json` raíz tiene que definir los scripts `typecheck`, `lint` y `test`, y cada uno debe cubrir todos los workspaces.

## Reglas

- La interfaz va en inglés. La documentación y la conversación, en español. El código, en inglés.
- Los commits siguen Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`), con el mensaje en inglés.
- Diseñá primero para el celular: uso con una mano, en la cocina, con botones grandes.
- No agregues nada de "Queda afuera" del PRD. "Pancake of the day" es solo un botón rápido; la rotación de sabores queda afuera.
- Las preguntas abiertas del PRD las decide el usuario. Si una bloquea la tarea, preguntá; si no, elegí lo más simple y avisá.
- Las fechas (`date`, "hoy", el corte de las 14:00) se calculan en la zona horaria del café, nunca en la del servidor ni en UTC. El café está en Copenhague: `Europe/Copenhagen`. Va en una sola variable de configuración.
- La regla de no duplicar se aplica en la API y de forma atómica: dos chefs pueden tocar el mismo botón a la vez.
- Cada ítem se crea, tilda y borra por separado. Nunca se guarda la lista entera, porque pisaría lo que anotó otro.
- El usuario actual y su rol salen de un único punto por app. `createdBy` y `doneBy` quedan en null por ahora.
- Todos los endpoints de datos exigen la contraseña compartida, validada en la API. Nunca va en el código ni en el bundle del frontend.

## Terminado significa

1. Los criterios tocados tienen un test que los cubre.
2. `./scripts/check.sh` pasa.
3. Si cambió una pantalla, se probó en el navegador a tamaño celular.
4. `docs/acceptance.md` refleja el estado real.
5. `docs/changelog.md` tiene la tarea, con sus decisiones y quién las tomó.
