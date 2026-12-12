# ShipVerdict

## Development

Copy `apps/api/.env.example` to `apps/api/.env` if you don't have one yet. From the repository root, start PostgreSQL and the API in separate commands.

```bash
docker compose --env-file apps/api/.env -f compose.dev.yaml up -d --wait postgres
vp run @shipverdict/api#dev
```

Compose uses `POSTGRES_*` to initialize the local database. Fastify and Drizzle use `DATABASE_URL` with the published address `127.0.0.1:5432`. If you change the local credentials, update both the `POSTGRES_*` values and the URL. Percent-encode special characters in the URL credentials. For an existing volume, change the credentials in PostgreSQL as well because the image only initializes them on an empty volume.

API features live in `apps/api/src/modules/`. Each feature owns its routes and can add business logic and a `schema.ts` as it grows. `app.ts` registers feature routes under the shared `/api` prefix. `config/` defines the validated settings, and `database/` owns the shared Drizzle client.

The API writes structured JSON logs to stdout. Set `LOG_LEVEL` in `apps/api/.env` to adjust verbosity. It defaults to `info`. Use `request.log` in route handlers to include the request ID and `app.log` for application events.

Swagger UI is at `http://127.0.0.1:3000/docs`, and the generated OpenAPI document is at `/docs/json`. Define HTTP request and response schemas in `packages/contracts` and attach them to Fastify routes. Fastify uses those schemas for request validation and response serialization, and Swagger generates the OpenAPI document from the same route definitions. Both apps can import the schemas and inferred types from `@shipverdict/contracts`.

Once a module exports tables from `schema.ts`, generate and review the migration before applying it. Drizzle Kit writes migrations to `apps/api/drizzle/`.

```bash
vp run @shipverdict/api#db:generate
vp run @shipverdict/api#db:migrate
```

- Check everything is ready:

```bash
vp run ready
```

- Run the tests:

```bash
vp run -r test
```

- Build the monorepo:

```bash
vp run -r build
```

- Run the development server:

```bash
vp run dev
```
