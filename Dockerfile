# syntax=docker/dockerfile:1

# ── Base ──────────────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=1
RUN npm install -g pnpm@10.18.0
WORKDIR /app

# ── Dependencies ──────────────────────────────────────────────────────────────
# Only the manifests are copied first so the install layer is cached until a
# dependency actually changes.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY artifacts/api-server/package.json ./artifacts/api-server/
COPY artifacts/music-platform/package.json ./artifacts/music-platform/
COPY lib/db/package.json ./lib/db/
RUN pnpm install --frozen-lockfile

# ── Build ─────────────────────────────────────────────────────────────────────
# Kept as a named stage because `docker compose run migrate` reuses it: the
# schema push needs drizzle-kit and the TypeScript sources.
FROM deps AS build
COPY . .
RUN pnpm run build

# ── Runtime ───────────────────────────────────────────────────────────────────
# The API is bundled by esbuild into a single ESM file, so the production image
# needs neither node_modules nor the TypeScript sources.
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=8080 \
    STORAGE_DIR=/data
WORKDIR /app

COPY --from=build /app/artifacts/api-server/dist ./artifacts/api-server/dist
COPY --from=build /app/artifacts/music-platform/dist ./artifacts/music-platform/dist
COPY --from=build /app/package.json ./package.json
COPY deploy/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

RUN mkdir -p /data && chown -R node:node /app /data \
  && chmod +x /usr/local/bin/docker-entrypoint.sh
VOLUME ["/data"]
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# The entrypoint starts as root to fix volume ownership, then re-execs as `node`.
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["node", "--enable-source-maps", "artifacts/api-server/dist/index.mjs"]
