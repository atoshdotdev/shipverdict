# ShipVerdict

ShipVerdict helps teams decide whether a change is ready for production and see the evidence behind that decision. Start with the [documentation](docs/README.md) for current capabilities, the roadmap and design decisions.

## Development

Run **`vpr dev`** from the repository root for daily development. It starts PostgreSQL with Docker Compose, waits for the database health check, then runs the API and web dev servers in parallel. Open [ShipVerdict](http://localhost:5173) or [Swagger UI](http://127.0.0.1:3000/docs). The OpenAPI document is at [`/docs/json`](http://127.0.0.1:3000/docs/json).

Press Ctrl+C to stop both servers. PostgreSQL stays running in the background. Run `vpr db:stop` to stop it and keep your data.

### First run

Use Node.js 26, Vite+, and Docker with Compose. From the repository root, run `vp install`. If you don't have `apps/api/.env` yet, copy `apps/api/.env.example` there and set `BETTER_AUTH_SECRET` to the output of `openssl rand -base64 32`. Keep `BETTER_AUTH_URL=http://localhost:5173` for the default web origin.

```bash
vpr db
vpr migrate
vpr dev
```

Starting the stack reuses a running development database. Migrations are explicit. Check that `DATABASE_URL` points to your development database before running `vpr migrate`.

### Development commands

Run **`vpr`** without arguments to search the task menu. Use the arrow keys and Enter to run a task.

| Command        | Action                                                    |
| -------------- | --------------------------------------------------------- |
| `vpr dev`      | Start PostgreSQL, the API, and the web app                |
| `vpr web`      | Start only the Vite web server                            |
| `vpr api`      | Start only the API in Node watch mode                     |
| `vpr db`       | Start PostgreSQL in the background and wait until healthy |
| `vpr db:logs`  | Follow PostgreSQL logs until Ctrl+C                       |
| `vpr db:stop`  | Stop the development database without removing its volume |
| `vpr generate` | Generate a Drizzle migration from schema changes          |
| `vpr migrate`  | Apply pending migrations to `DATABASE_URL`                |
| `vpr ready`    | Check, run Vitest and build the workspace                 |
| `vpr test:e2e` | Build the web app and run Playwright against PostgreSQL   |

For separate logs, run `vpr db` once, then `vpr api` and `vpr web` in separate terminals. If you manage PostgreSQL yourself, skip `vpr db` and use the individual app commands.

[Vite+ Run](https://viteplus.dev/guide/run) provides `vpr` as shorthand for `vp run`. The built-in [`vp dev`](https://viteplus.dev/guide/dev) always starts Vite. The root [tasks](https://viteplus.dev/config/run) live in `vite.config.ts`. Preview a command with `vpr --dry-run dev`.

### Project layout

API features live in `apps/api/src/modules`, and shared Zod schemas live in `packages/contracts`.

For features with business rules and persistence, follow the [organizations module](apps/api/src/modules/organizations). Use `routes.ts` for HTTP and session handling, `service.ts` for authorization and business decisions, and `repository.ts` for database operations. Pass the database to the repository and the repository to the service. Group related writes and audit events in one transaction. Test service decisions with a fake repository and verify persistence against PostgreSQL.

Organize frontend code by feature under `apps/web/src/features`. Keep route entry points in `apps/web/src/routes` and shared clients and utilities in `apps/web/src/lib`.

## API client

Define each ShipVerdict endpoint in its domain under `packages/contracts/src`. Share the HTTP method, path relative to `/api` (such as `/auth/providers`), and Zod schemas for requests and responses by status code. Infer DTO types from Zod. Fastify routes and domain modules under `packages/api-client/src` consume the same definitions. Keep server-side request validation even when the caller validates input locally.

Each app passes its configured Ky instance to `createApiClient(http)`. The app owns the API prefix, credentials, hooks, and retries. Client methods serialize requests and validate responses against the shared schemas. For example, the web app calls `apiClient.auth.listProviders({ signal })` from TanStack Query. Query keys and cache policy stay in the app. Better Auth handles session and sign-in requests through its own client.

## Database and authentication

Use plural `snake_case` for PostgreSQL table names. Run `vpr generate` to generate SQL, review it, then run `vpr migrate` to apply the migration.

Fastify serves Better Auth at `/api/auth`. The React client is exported from `apps/web/src/lib/auth-client.ts` and uses the same-origin `/api` proxy.

Google sign-in is disabled by default. To enable it, create a [Google OAuth web application client](https://developers.google.com/identity/protocols/oauth2/web-server) and set `GOOGLE_ENABLED=true`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in `apps/api/.env`. Register `http://localhost:5173/api/auth/callback/google` as an authorized redirect URI for the default Vite origin. Restart the API and visit `/login`. The first successful Google sign-in creates a ShipVerdict account.

## Testing

Keep domain tests next to the implementation as `*.test.ts` or `*.test.tsx`. Keep tests that span domains in the app or package's `tests/` directory and shared setup in `tests/helpers/`. For example, auth and health route tests live in their respective modules, while `apps/api/tests/openapi.test.ts` checks both domains.

Run tests from the repository root. Start Docker for database and browser tests. The first run may take longer while Docker pulls the images.

| Command                         | Coverage                                                 | Requires Docker |
| ------------------------------- | -------------------------------------------------------- | --------------- |
| `vp test --project unit`        | Tests that run without PostgreSQL                        | No              |
| `vp test --project integration` | API suites that use PostgreSQL                           | Yes             |
| `vp test`                       | Both Vitest projects                                     | Yes             |
| `vpr ready`                     | Formatting, lint, types, both Vitest projects and builds | Yes             |
| `vpr test:e2e`                  | Browser workflows in Chromium                            | Yes             |

[Testcontainers](apps/api/tests/helpers/postgres.ts) starts fresh PostgreSQL on a random port, applies the [Drizzle migrations](apps/api/drizzle) and removes the container after the run. Vitest shares one database across its integration suites. Each Playwright worker gets its own. Tests need no database URL, local migrations or running development stack.

Name database suites `*.integration.test.ts` and get the connection URL with `inject('databaseUrl')` from `vite-plus/test`. Use unique records so tests can run in parallel. If Docker or migrations fail, the suite fails during setup.

Browser workflows live in the private [Playwright Test workspace](e2e). Keep scenarios in `e2e/tests/*.spec.ts` and reusable browser setup in [fixtures](e2e/fixtures). Each call to `account()` creates a verified test user with an independent session and browser context. Use role and label locators with Playwright’s retrying assertions.

The root TypeScript configuration checks API and shared package tests using NodeNext resolution. The web app checks frontend tests using bundler resolution, including during the web build. Frontend tests can use extensionless imports and the `@/` alias even when you run `vp test` from the repository root. Vite leaves test files out of the production bundle unless application code imports them.

### Verify organizations end to end

With Docker running, install Chromium once per Playwright version and run the [organization scenarios](e2e/tests/organizations.spec.ts) from the repository root.

```bash
(cd e2e && vp exec playwright install --only-shell chromium)
vp run test:e2e
```

On Linux, use `(cd e2e && vp exec playwright install --with-deps --only-shell chromium)` if system libraries are missing. The task builds the web app and serves it alongside Fastify on a temporary loopback origin. Keep the default same-origin `/api` URL. No development server or Google credentials are needed.

The scenarios start after sign-in. See the [acceptance checks](docs/architecture/organizations.md#phase-1-acceptance-checks) for coverage and the separate Google sign-in check. Neither `vp test` nor `vp run ready` runs Playwright.

From `e2e/`, run `vp exec playwright show-report` to inspect results and failure traces. Keep reports and traces private because they can contain test session cookies and invitation links.

## Run the full stack with Docker

On first setup, run `cp .env.production.example .env` from the repository root and set `BETTER_AUTH_SECRET` using a separately generated value. Then start the web app, API, and PostgreSQL with their production configuration.

```bash
docker compose up --build -d --wait
```

Open the app at `http://127.0.0.1:8080`. See [Build and deployment](docs/api-build-and-deployment.md) for configuration and deployment details.

## Web translations

English is the initial and fallback language. Add shared labels to [common.ts](apps/web/src/i18n/en/common.ts) and feature copy to its own namespace, such as [auth.ts](apps/web/src/i18n/en/auth.ts). Keep the English objects typed with `as const` so TypeScript can check keys and interpolation names.

Use `useTranslation()` for shared labels or pass the feature namespace. Translate whole sentences, including accessible labels and error messages. Keep values such as provider names separate from the wording.

```tsx
const { t } = useTranslation('auth');
return <Button>{t(($) => $.signIn.continueWith, { provider: 'Google' })}</Button>;
```

Oxlint uses [eslint-plugin-i18next](https://github.com/edvardchen/eslint-plugin-i18next) to warn about hardcoded JSX text, template literals in JSX and selected UI props listed in [vite.config.ts](vite.config.ts). The rule skips strings outside JSX, so remember to translate standalone option labels and other UI copy defined in variables.

To add a feature, export its namespace from each language's [index.ts](apps/web/src/i18n/en/index.ts). The app derives the namespace list from English.

To add a language, create a sibling of `en` under [src/i18n](apps/web/src/i18n), mirror the namespaces and keys, and preserve placeholders like `{{provider}}`. Import that language's default export once and add it to `resources` (for example, `{ en, fr }`) in [index.ts](apps/web/src/i18n/index.ts). Call `i18n.changeLanguage(code)` to switch without reloading. Startup stays in English until you replace the fixed `lng` with a saved preference or browser language.
