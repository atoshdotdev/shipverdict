# Build and deployment

The API runs compiled ESM in Node. Vite bundles the web app. Both builds compile `@shipverdict/contracts` through TypeScript project references. The web build also compiles `@shipverdict/api-client` and bundles it with the app. The API loads contracts from `dist`. In development, `shipverdict-source` lets both apps watch the shared TypeScript directly.

## Run the full stack with Docker

On first setup, run `cp .env.production.example .env` from the repository root and generate a `BETTER_AUTH_SECRET` with `openssl rand -base64 32`. Compose loads the root `.env` automatically. Start the web app, API, and PostgreSQL with this command.

```bash
docker compose up --build -d --wait
```

Open the web app at `http://127.0.0.1:8080` and Swagger UI at `/docs`. Nginx serves the Vite build and forwards `/api` and `/docs` to Fastify. The readiness check queries PostgreSQL through Drizzle.

Stop the stack with `docker compose down`.

Both Dockerfiles use the repository root as the build context. pnpm installs the selected app, its workspace dependencies, and root tooling. The API image gets its production dependencies from `pnpm deploy`.

Compose reads `POSTGRES_PASSWORD`, `DATABASE_URL`, and `BETTER_AUTH_SECRET` from the local environment and provides each as a file under `/run/secrets` in the service that needs it. The corresponding `_FILE` variables point to those files.

For deployment, supply real credentials, terminate HTTPS at your production ingress, and set `BETTER_AUTH_URL` to the public HTTPS origin. Use that same origin to serve the web app and proxy all of `/api` to Fastify. Invitation links use this public origin. Apply the reviewed Drizzle migrations to the target database before serving authentication traffic.

## Configure Google sign-in

Google sign-in is disabled by default. **Existing deployments must set `GOOGLE_ENABLED=true` to keep Google sign-in working after upgrading.** Credentials alone no longer enable it.

1. Set `GOOGLE_ENABLED=true`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in the root Compose `.env`. The API fails to start if either credential is missing or blank while Google is enabled.
2. In Google Cloud, register the instance's public origin (`BETTER_AUTH_URL`) followed by `/api/auth/callback/google` as an authorized redirect URI.
3. Run `docker compose up -d --wait api` to apply environment changes to an existing installation. The first successful sign-in creates a user account.

If you mount a secret file into the API container, set `GOOGLE_CLIENT_SECRET_FILE` in the container environment to its path. This file takes precedence over `GOOGLE_CLIENT_SECRET`.

Set `GOOGLE_ENABLED=false` to disable Google without removing credentials. The API skips reading the Google secret file and omits Google from `GET /api/auth/providers`. With Google disabled, there are currently no sign-in options. The browser reads the provider list from the API, so changes require no frontend rebuild.

## Configure organization creation

Set `ALLOW_ORGANIZATION_CREATION=false` to allow joining existing organizations by invitation while preventing new organizations. Create the first organization before disabling creation on a fresh instance. This setting leaves account registration unchanged.

## Configure invitation lifetime

Set `ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS` in `apps/api/.env` for local development or the root `.env` for Docker Compose. The default is `604800` (seven days). The API accepts whole seconds from `300` (five minutes) through `2592000` (30 days). Invalid values prevent startup.

For a one-day lifetime, set `ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS=86400`. Restart the local API or run `docker compose up -d --wait api`. New and resent invitations use the updated lifetime. Existing links keep their original expiry until revoked or replaced.
