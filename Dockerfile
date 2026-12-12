# Build Onlook web client
FROM oven/bun:1 AS build

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV STANDALONE_BUILD=true

# Next.js bakes NEXT_PUBLIC_* into the pages, so they are needed while building.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_POSTHOG_KEY
ARG NEXT_PUBLIC_POSTHOG_HOST
ARG NEXT_PUBLIC_GLEAP_API_KEY
ARG NEXT_PUBLIC_FEATURE_COLLABORATION
ARG NEXT_PUBLIC_FEATURE_PUBLISHING
ARG NEXT_PUBLIC_HOSTING_DOMAIN
ARG NEXT_PUBLIC_PREVIEW_PROXY_URL
ARG NEXT_PUBLIC_PREVIEW_UPSTREAM_DOMAIN

# Copy everything (monorepo structure); .dockerignore keeps .env files out
COPY . .

RUN bun install --frozen-lockfile

# The server secrets are only read when the app runs. These stand-ins satisfy the build's env
# check and exist for this one command; no real secret is ever part of the image.
RUN cd apps/web/client && \
    SUPABASE_DATABASE_URL=postgresql://build:build@localhost:5432/build \
    SUPABASE_SERVICE_ROLE_KEY=build \
    OPENROUTER_API_KEY=build \
    bun run build:standalone

FROM oven/bun:1-slim

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# The standalone output holds the server and only the packages it uses
COPY --from=build /app/apps/web/client/.next/standalone ./
# Next.js's file tracing misses sharp's native libraries (image compression), so copy it whole
COPY --from=build /app/node_modules/sharp ./node_modules/sharp
COPY --from=build /app/node_modules/@img ./node_modules/@img
COPY --from=build /app/node_modules/detect-libc ./node_modules/detect-libc
COPY --from=build /app/node_modules/semver ./node_modules/semver

# Expose the application port
EXPOSE 3000

# Health check to ensure the application is running
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD bun -e "fetch('http://localhost:3000').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

# Start the Next.js server
CMD ["bun", "apps/web/client/server.js"]
