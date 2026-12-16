# Build and deployment

The API runs compiled ESM in Node. Vite bundles the web app. Both builds compile contracts through TypeScript project references, so the API deployment loads shared packages from `dist`. In development, `shipverdict-source` lets both apps watch the shared TypeScript directly.

## Run the full stack with Docker

On first setup, run `cp .env.production.example .env` from the repository root and generate a `BETTER_AUTH_SECRET` with `openssl rand -base64 32`. Compose loads the root `.env` automatically. Start the web app, API, and PostgreSQL with this command.

```bash
docker compose up --build -d --wait
```

Open the web app at `http://127.0.0.1:8080` and Swagger UI at `/docs`. Nginx serves the Vite build and forwards `/api` and `/docs` to Fastify. The readiness check queries PostgreSQL through Drizzle.

Stop the stack with `docker compose down`.

Both Dockerfiles use the repository root as the build context. pnpm installs the selected app, its workspace dependencies, and root tooling. The API image gets its production dependencies from `pnpm deploy`.

Compose reads `POSTGRES_PASSWORD`, `DATABASE_URL`, and `BETTER_AUTH_SECRET` from the local environment and provides each as a file under `/run/secrets` in the service that needs it. The corresponding `_FILE` variables point to those files.

For deployment, supply real credentials, terminate HTTPS at your production ingress, and set `BETTER_AUTH_URL` to the public HTTPS origin. Use that same origin to serve the web app and proxy `/api/auth`. Apply the reviewed Drizzle migrations to the target database before serving authentication traffic.
