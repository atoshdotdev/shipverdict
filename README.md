# ShipVerdict

## Development

Use Node.js 26 and run `vp install`. Copy `apps/api/.env.example` to `apps/api/.env` for local PostgreSQL and API settings. Generate a `BETTER_AUTH_SECRET` with `openssl rand -base64 32`. Set `BETTER_AUTH_URL` to the browser-facing origin, which is `http://localhost:5173` for the default Vite setup.

```bash
docker compose --env-file apps/api/.env -f compose.dev.yaml up -d --wait postgres
vp run --no-cache @shipverdict/api#db:migrate
vp run @shipverdict/api#dev
vp run dev
```

Run the API and web servers in separate terminals. Swagger UI is at `http://127.0.0.1:3000/docs`, with JSON at `/docs/json`. API features live in `apps/api/src/modules`, and shared Zod schemas live in `packages/contracts`.

Organize frontend code by feature under `apps/web/src/features`. Keep route entry points in `apps/web/src/routes` and shared clients and utilities in `apps/web/src/lib`.

Use plural `snake_case` for PostgreSQL table names. Run `vp run @shipverdict/api#db:generate` to generate SQL and `vp run --no-cache @shipverdict/api#db:migrate` to apply reviewed migrations. Migration execution uses `DATABASE_URL`.

Fastify serves Better Auth at `/api/auth`. The React client is exported from `apps/web/src/lib/auth-client.ts` and uses the same-origin `/api` proxy.

Google sign-in is disabled by default. To enable it, create a [Google OAuth web application client](https://developers.google.com/identity/protocols/oauth2/web-server) and set `GOOGLE_ENABLED=true`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in `apps/api/.env`. Register `http://localhost:5173/api/auth/callback/google` as an authorized redirect URI for the default Vite origin. Restart the API and visit `/login`. The first successful Google sign-in creates a ShipVerdict account.

Run `vp run ready` to check, test, and build the workspace.

## Run the full stack with Docker

On first setup, run `cp .env.production.example .env` from the repository root and set `BETTER_AUTH_SECRET` using a separately generated value. Then start the web app, API, and PostgreSQL with their production configuration.

```bash
docker compose up --build -d --wait
```

Open the app at `http://127.0.0.1:8080`. See [Build and deployment](docs/api-build-and-deployment.md) for configuration and deployment details.
