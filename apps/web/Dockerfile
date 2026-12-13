# syntax=docker/dockerfile:1
FROM node:26.15.0-bookworm-slim AS build
WORKDIR /workspace
RUN npm install --global pnpm@12.25.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --parents ./*/*/package.json ./
RUN pnpm --filter '@shipverdict/web...' --fail-if-no-match fetch
COPY . .
RUN pnpm --filter '@shipverdict/web...' --fail-if-no-match install --offline --frozen-lockfile --ignore-scripts
ENV VITE_API_URL=/api
RUN pnpm --filter @shipverdict/web build

FROM nginx/nginx-unprivileged:1.30.9-alpine AS runtime
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
