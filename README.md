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

## API client

Define each ShipVerdict endpoint in its domain under `packages/contracts/src`. Share the HTTP method, path relative to `/api` (such as `/auth/providers`), and Zod schemas for requests and responses by status code. Infer DTO types from Zod. Fastify routes and domain modules under `packages/api-client/src` consume the same definitions. Keep server-side request validation even when the caller validates input locally.

Each app passes its configured Ky instance to `createApiClient(http)`. The app owns the API prefix, credentials, hooks, and retries. Client methods serialize requests and validate responses against the shared schemas. For example, the web app calls `apiClient.auth.listProviders({ signal })` from TanStack Query. Query keys and cache policy stay in the app. Better Auth handles session and sign-in requests through its own client.

## Database and authentication

Use plural `snake_case` for PostgreSQL table names. Run `vp run @shipverdict/api#db:generate` to generate SQL and `vp run --no-cache @shipverdict/api#db:migrate` to apply reviewed migrations. Migration execution uses `DATABASE_URL`.

Fastify serves Better Auth at `/api/auth`. The React client is exported from `apps/web/src/lib/auth-client.ts` and uses the same-origin `/api` proxy.

Google sign-in is disabled by default. To enable it, create a [Google OAuth web application client](https://developers.google.com/identity/protocols/oauth2/web-server) and set `GOOGLE_ENABLED=true`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in `apps/api/.env`. Register `http://localhost:5173/api/auth/callback/google` as an authorized redirect URI for the default Vite origin. Restart the API and visit `/login`. The first successful Google sign-in creates a ShipVerdict account.

## Testing

Keep domain tests next to the implementation as `*.test.ts` or `*.test.tsx`. Keep tests that span domains in the app or package's `tests/` directory and shared setup in `tests/helpers/`. For example, auth and health route tests live in their respective modules, while `apps/api/tests/openapi.test.ts` checks both domains.

Run `vp check` to lint and type-check tests, `vp test` to run them, or `vp run ready` to also build the workspace. The root TypeScript configuration checks tests without emitting files. Production projects exclude test files.

## Run the full stack with Docker

On first setup, run `cp .env.production.example .env` from the repository root and set `BETTER_AUTH_SECRET` using a separately generated value. Then start the web app, API, and PostgreSQL with their production configuration.

```bash
docker compose up --build -d --wait
```

Open the app at `http://127.0.0.1:8080`. See [Build and deployment](docs/api-build-and-deployment.md) for configuration and deployment details.
