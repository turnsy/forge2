# Local browser workbench

Run Forge and Supabase on the machine where the browser runs. Use this setup
to explore a change, inspect how it renders, and repeat the same flow after a
fix. Next.js stays running with hot reload while you click through the app.

## Start

Use Node 24, pnpm 10, Supabase CLI 2.122.0 on PATH, a local Docker daemon, and
Chrome or Chromium. The launcher uses Supabase's slim images. Keep ports
3187, 54321, and 54322 free. Start in a clean worktree without Next.js
`.env` files. The launcher supplies the local Supabase URL and key, and
uses a separate Supabase project for this checkout.

From `forge-next`, run:

```sh
pnpm install --frozen-lockfile
pnpm qa
```

Leave that terminal running. Open [local Forge](http://127.0.0.1:3187) in
the browser on the same machine. If the agent runs on a Cloud desktop, open
the URL in that desktop's browser. Use the generated synthetic logins in
`forge-next/.visual-qa/accounts.json`. Open a second browser profile or
incognito session when you need both roles concurrently. The coach's invite
code is `48261037`.

On a local machine with a nonstandard Docker socket, set
`FORGE_QA_DOCKER_SOCKET` to its absolute Unix socket path. Use a trusted,
isolated machine because the Supabase CLI can publish its service ports on
all interfaces. Plain browser flows use local auth and data. External
services such as OAuth, email delivery and AI generation are outside this
setup.

## Verify a change

1. Sign in as the relevant role and open the changed route through the app.
2. Click through the task, using the second profile for role handoffs. For a
   basic smoke check, request a link using the coach code, accept from the
   coach's pending invites, and confirm the athlete sees their coach after a
   reload.
3. Inspect the rendered UI at a desktop width and a narrow width. Look at the
   spacing, overflow, focus, and any changed loading, empty, success or error
   states. Open the console or network panel to investigate unexpected behavior.
4. Make any needed fixes and repeat the affected steps. Put the routes, roles,
   viewports, results and representative recording or screenshots in the PR.

Use the browser or an agent's browser controls. An automated check can help
repeat a known flow, and the running app remains open for direct exploration.

## Stop or reset

Use Ctrl+C to stop Next.js. Supabase and its data remain available for the
next run. Run `pnpm qa:stop` to stop this checkout's Supabase stack and keep
its data. To discard the QA data and apply the current migrations again, stop
Next.js, run `pnpm qa:reset`, then run `pnpm qa`. The launcher recreates the
synthetic accounts on startup. Use the reset when switching to a branch with
different migrations.

If Docker runs out of space, check the Docker daemon's storage before
retrying. If Next.js detects an existing dev process for this checkout, stop
that process or use a separate clean worktree.

## Docker-free mode

On supported Linux and macOS systems, Supabase CLI 2.122.0 also offers an
experimental native runtime. Use it when Docker storage is constrained. It
runs the real Postgres, Auth, REST and Storage services and uses the same
Forge migrations and synthetic accounts.

From `forge-next`, choose a dedicated writable directory outside the repo.
The example uses the temporary disk, so the fixtures can disappear when the
machine restarts.

```sh
export FORGE_QA_NATIVE_DIR="$(mktemp -d /tmp/forge-native-qa.XXXXXX)"
pnpm qa
```

Keep that variable set for `pnpm qa:stop` and `pnpm qa:reset`. Generated
credentials are in `$FORGE_QA_NATIVE_DIR/accounts.json`. The CLI also writes its
port registry to `~/.supabase` and downloads pinned native bundles from GitHub
on first start. A sandbox needs write access to that registry. If a managed
environment requires an HTTP proxy, its policies must allow those downloads.
Use a locally writable directory with enough space for the bundles and
database. Stop other stacks using 54321 or 54322 before starting this one.

If the checkout disk is also tight, put the QA checkout and its Next.js
build output on the larger disk. Moving the database alone does not move
`forge-next/.next`. Allow room for the dependencies and Next.js cache as
well as the native bundles.
