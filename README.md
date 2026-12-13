# ShipVerdict

## Development

Use Node.js 26 and run `vp install`. Copy `apps/api/.env.example` to `apps/api/.env` for local PostgreSQL and API settings.

```bash
docker compose --env-file apps/api/.env -f compose.dev.yaml up -d --wait postgres
vp run @shipverdict/api#dev
vp run dev
```

Run the API and web servers in separate terminals. Swagger UI is at `http://127.0.0.1:3000/docs`, with JSON at `/docs/json`. API features live in `apps/api/src/modules`, and shared Zod schemas live in `packages/contracts`.

Use `vp run @shipverdict/api#db:generate` to generate SQL and `vp run @shipverdict/api#db:migrate` to apply reviewed migrations. Migration execution uses `DATABASE_URL`.

Run `vp run ready` to check, test, and build the workspace.

## Run the full stack with Docker

On first setup, run `cp .env.production.example .env` from the repository root. Then start the web app, API, and PostgreSQL with their production configuration.

```bash
docker compose up --build -d --wait
```

Open the app at `http://127.0.0.1:8080`. See [Build and deployment](docs/api-build-and-deployment.md) for configuration and deployment details.
