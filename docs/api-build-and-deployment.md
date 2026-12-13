# Build and deployment

The API runs compiled ESM in Node. Vite bundles the web app. Both builds compile contracts through TypeScript project references, so the API deployment loads shared packages from `dist`. In development, `shipverdict-source` lets both apps watch the shared TypeScript directly.

## Docker

Use the repository root as the build context and Node.js 26 in the builder. With the pinned pnpm installed, run the commands for the apps you are building.

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec vp run @shipverdict/api#build
pnpm --filter @shipverdict/api --prod deploy /prod/api
pnpm exec vp run @shipverdict/web#build
```

The install skips Git-hook setup in the builder. Copy `/prod/api` into the API's Node 26 runtime image and run `node dist/server.js` with `HOST=0.0.0.0` and `DATABASE_URL` set. Run migrations separately with Drizzle Kit. Serve `apps/web/dist` from the web image and route `/api` to the API container.
