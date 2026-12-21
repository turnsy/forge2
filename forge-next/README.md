# forge-next

This is the home for the NextJS frontend of Forge. Routes are grouped by `athlete`, `coach`, serving different users.

## Production builds

Run `pnpm build` from this directory. It builds Eve before Next.js; a local
`next build` alone does not prepare the Eve runtime. The generated
Vercel Eve service also uses `pnpm build:eve`.

Deploy on Vercel from source (Git integration or `vercel deploy`), with system
environment variables exposed to the build. Both `VERCEL_DEPLOYMENT_ID` and
`VERCEL_PROJECT_ID` must be present: Eve provisions the plan sandbox during its
Vercel build, and the project identity must match the runtime so it looks up the
same template. Missing identity fails the build instead of shipping an agent
that fails on the first plan-generation request. Do not deploy local build
output with `vercel deploy --prebuilt`.

After enabling system variables, redeploy from source and verify that the Eve
build log reports `initialized 1 sandbox template`. Then test a conversation
with multiple replies and a plan-generation request. A successful local build
does not verify hosted sandbox provisioning; it requires Vercel authentication
and the production project's deployment context.

## Local browser QA

Use Node 24, pnpm 10, Supabase CLI 2.122.0 on PATH and local Docker on
`/var/run/docker.sock`. Use a trusted, isolated machine because the CLI
publishes its local service ports on all interfaces. Leave ports 3187, 54321 and 54322 free and stop any
other Next dev process in this checkout. Use a clean checkout without Next
`.env` files. Run from `forge-next`:

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium --only-shell
pnpm test:e2e
```

Each run copies the repository config and migrations into a temporary project,
starts Supabase and Next locally, and seeds confirmed QA coach and athlete
accounts with a fresh password and numeric invite code 48261037. No email,
model keys or hosted project are needed. Two independent Chromium contexts
sign in through Forge. The coach adds a required Sport field, the athlete
answers Rowing and requests a link, and the coach accepts. The athlete must
see an active coach and Rowing after reloading settings.

Rerun to reset. The script discards its own stack and browser sessions on
exit. After a hard interruption, identify the exact `forge-qa-<id>` suffix
in `docker ps -a` and run `supabase stop --project-id forge-qa-<id> --no-backup`
with that identifier only. Never use a linked reset. OAuth, email delivery,
other field types, skipped answers and mobile layout remain manual checks.
