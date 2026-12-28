# syntax=docker/dockerfile:1
#
# Imágenes de la app para la demo local con Docker (F3-T07; ADR-0009: la app corre en contenedores).
#   docker build --target api -t licita-api .   → API (node src/server.ts) y trabajador (node src/cli/worker.ts)
#   docker build --target web -t licita-web .   → web Next.js (salida autónoma)
# Lo normal es no construirlas a mano sino con `npm run demo:up` (docker-compose.yml, perfil «demo»).
#
# 🟡 PROVISIONAL (reversible): base `node:26-trixie-slim` por etiqueta, igual que `.nvmrc`; fijar el digest
# (`@sha256:…`) y que Dependabot lo actualice cuando exista el pipeline de imágenes (F8-T03).
ARG NODE_IMAGE=node:26-trixie-slim

# --- Base común: sin npm en las imágenes finales (menos superficie), usuario no root «node» (uid 1000). ---
FROM ${NODE_IMAGE} AS base
ENV NODE_ENV=production \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false
WORKDIR /app

# --- Manifiestos: solo cambian con las dependencias, así la capa de `npm ci` se reutiliza. ---
FROM base AS manifests
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/domain/package.json packages/domain/

# --- Dependencias de producción de la API (y de @licita/domain), exactamente las del lockfile. ---
# --ignore-scripts: ninguna dependencia de la API necesita scripts de instalación (y así no se ejecutan).
FROM manifests AS api-deps
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts --workspace=@licita/api --include-workspace-root=false

# --- API y trabajador: Node ejecuta TypeScript directamente, no hay paso de compilación. ---
FROM base AS api
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
    && mkdir -p /data/pliegos && chown node:node /data/pliegos
COPY --from=api-deps /app/node_modules ./node_modules
COPY package.json ./
COPY packages/domain/package.json packages/domain/
COPY packages/domain/src packages/domain/src
COPY apps/api/package.json apps/api/
COPY apps/api/src apps/api/src
COPY apps/api/prompts apps/api/prompts
WORKDIR /app/apps/api
# Por defecto la API solo escucha en loopback (SEC-008). docker-compose.yml la abre a su red privada con el opt-in
# API_ALLOW_NON_LOOPBACK=true y sin publicar el puerto.
ENV HOST=127.0.0.1 \
    PORT=3001 \
    PDF_STORE_DIR=/data/pliegos
USER node
EXPOSE 3001
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3001/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
# node directo (no npm) para que SIGTERM llegue al proceso y cierre limpio (el trabajador lo necesita).
CMD ["node", "src/server.ts"]

# --- Compilación de la web: dependencias completas (Next y Tailwind son de desarrollo; NODE_ENV=production las
# omitiría sin --include=dev). ---
FROM manifests AS web-build
RUN --mount=type=cache,target=/root/.npm \
    npm ci --include=dev --ignore-scripts --workspace=@licita/web --include-workspace-root=false
COPY tsconfig.base.json ./
COPY packages/domain packages/domain
COPY apps/web apps/web
ENV NEXT_TELEMETRY_DISABLED=1 \
    NEXT_OUTPUT=standalone
RUN npm run build -w @licita/web

# --- Web: solo el servidor autónomo de Next con los módulos que traza. ---
# Los archivos son de root (el proceso no puede modificarlos); solo .next/cache es del usuario «node».
FROM base AS web
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY --from=web-build /app/apps/web/.next/standalone ./
COPY --from=web-build /app/apps/web/.next/static ./apps/web/.next/static
WORKDIR /app/apps/web
RUN mkdir -p .next/cache && chown node:node .next/cache
# 0.0.0.0 dentro del contenedor para que Docker pueda reenviar el puerto; docker-compose.yml solo lo publica
# en 127.0.0.1 del anfitrión y la web rechaza cualquier `Host` que no sea local (AM-20).
ENV NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    LICITA_API_URL=http://127.0.0.1:3001
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/icon.svg').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]
