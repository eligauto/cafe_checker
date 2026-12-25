# One image: the API, which also serves the built web app.
FROM node:24-alpine AS base
RUN npm install --global pnpm@12.4.2
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY apps apps
RUN pnpm run build

FROM base
ENV NODE_ENV=production
RUN pnpm install --frozen-lockfile --prod --filter api
COPY --from=build /app/apps/api/dist apps/api/dist
COPY --from=build /app/apps/web/dist apps/web/dist
COPY apps/api/drizzle apps/api/drizzle
WORKDIR /app/apps/api
USER node
# exec, so the API receives the stop signal and closes the database cleanly.
CMD ["sh", "-c", "node dist/migrate.js && exec node dist/main.js"]
