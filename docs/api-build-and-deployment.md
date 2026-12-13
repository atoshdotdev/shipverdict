# Build and deployment

The API runs compiled ESM in Node. Vite bundles the web app. Both builds compile contracts through TypeScript project references, so the API deployment loads shared packages from `dist`. In development, `shipverdict-source` lets both apps watch the shared TypeScript directly.

## Run the full stack with Docker

On first setup, run `cp .env.production.example .env` from the repository root. Compose loads the root `.env` automatically. Start the web app, API, and PostgreSQL with this command.

```bash
docker compose up --build -d --wait
```

Open the web app at `http://127.0.0.1:8080` and Swagger UI at `/docs`. Nginx serves the Vite build and forwards `/api` and `/docs` to Fastify. The readiness check queries PostgreSQL through Drizzle.

Stop the stack with `docker compose down`.

Both Dockerfiles use the repository root as the build context. pnpm installs the selected app, its workspace dependencies, and root tooling. The API image gets its production dependencies from `pnpm deploy`.

Compose reads `POSTGRES_PASSWORD` and `DATABASE_URL` from the local environment and provides each as a file under `/run/secrets` in the service that needs it. The corresponding `_FILE` variables point to those files.

For deployment, supply real credentials and terminate HTTPS at your production ingress. Run reviewed Drizzle migrations separately before deploying schema-dependent changes.
