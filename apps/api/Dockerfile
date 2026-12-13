# syntax=docker/dockerfile:1
FROM node:26.15.0-bookworm-slim AS node

FROM node AS build
WORKDIR /workspace
RUN npm install --global pnpm@12.25.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --parents ./*/*/package.json ./
RUN pnpm --filter '@shipverdict/api...' --fail-if-no-match fetch
COPY . .
RUN pnpm --filter '@shipverdict/api...' --fail-if-no-match install --offline --frozen-lockfile --ignore-scripts
RUN pnpm --filter @shipverdict/api build \
    && pnpm --filter @shipverdict/api --prod deploy /prod/api

FROM node AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build /prod/api/package.json ./
COPY --from=build /prod/api/dist ./dist
COPY --from=build /prod/api/node_modules ./node_modules
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
