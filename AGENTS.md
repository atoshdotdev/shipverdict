# Working on ShipVerdict

ShipVerdict helps teams decide whether a specific change is ready for production. Keep evidence tied to the exact candidate, decisions attributable and deployment separate from approval.

## Before changing behavior

- Check [scope and delivery order](docs/product/roadmap.md). Treat planned work as context. Implement only the requested step.
- For workflows and UI, read the [product vision](docs/product/vision.md) and [design principles](docs/product/principles.md).
- For tenancy, invitations or ownership, read [organizations](docs/architecture/organizations.md). For sign-in and sessions, read [authentication](docs/architecture/authentication.md).
- For access checks, agent delegation or release decisions, read [authorization](docs/architecture/authorization.md). For security events and attribution, read [audit logging](docs/architecture/audit-logging.md).

## Making changes

- Keep feature phases on separate branches and commits small enough to review independently. Include relevant tests and docs with each behavior change. Respect agreed review stops.
- Put Fastify domain code in `apps/api/src/modules`. Define ShipVerdict endpoints in `packages/contracts`, expose them through `packages/api-client` and verify OpenAPI agrees. Follow the [repository conventions](README.md) for Better Auth, Drizzle migrations and tests.
- Make business actions available through documented APIs. Return stable IDs, concise typed results and actionable errors so agents can complete tasks without browser navigation.
- Enforce access on the server for each resource. Test allowed and denied paths, including cross-organization access and revoked permissions. Keep secrets and private evidence out of logs, fixtures and docs.
- Put web behavior in `apps/web/src/features`, keep route files thin and translate all visible and accessible labels. Verify keyboard use, the next action in empty states, and recovery from errors.
- Update the [docs index](docs/README.md) when adding pages. Distinguish shipped behavior from plans. Record significant trade-offs in [decision records](docs/decisions/README.md).

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
