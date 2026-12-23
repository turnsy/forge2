# AGENTS.md

## Layout

- `forge-next/`: the web app and the API both apps use.
- `forge-mobile/`: the iOS and Android app (Expo). See its [README](./forge-mobile/README.md), [rules](./forge-mobile/AGENTS.md) and [testing guide](./forge-mobile/TEST.md).
- `packages/core/`: types, plan logic and the API client shared by both, imported as `@forge/core/*`.

Logic that both apps need belongs in `packages/core`, without React, Next.js or
React Native. New server operations go in its `api/contract.ts`; the web server
implements them, and the mobile demo's in-memory version must match.

Build a coaching app with separate `/coach` and `/athlete` experiences using Next.js App Router, Supabase Auth/Postgres, Next.js AI, JSON schemas, and **Vercel Sandbox** (Python) for plan artifact execution.

**Plan generation (v1):** See [docs/plan-generation/README.md](./docs/plan-generation/README.md) — coach-only in-memory plan create/iterate via chat, Vercel AI Gateway, server-side upload normalization, **Vercel Sandbox** (Python) codegen + `loadWorkoutPlan()` validation. No DB writes in v1. Ephemeral uploads: [supabase-draft-uploads.md](./docs/plan-generation/supabase-draft-uploads.md).

Rules:

- Keep role-specific surfaces under `app/coach/**` and `app/athlete/**`.
- Reuse domain logic and UI wherever possible; avoid duplicated coach/athlete implementations.
- All reusable components must live in `/forge-next/components`.
- Maintain a central shared theme and a clean, minimal design system used across both apps.
- Prefer composition and shared primitives over one-off styled components.
- In the mobile app, shared UI lives in `forge-mobile/src/components/ui/`, and each component has a story.
- Put shared UI in `forge-next/components/ui/`; reuse those primitives before adding bespoke components in feature folders.
- Keep business logic, permissions, AI transforms, and data shaping out of React page files.
- Enforce auth and authorization on the server.
- Use JSON Schema as the source of truth for structured artifacts and AI I/O.
- Treat plans as structured, versioned artifacts.
- Keep AI prompts, parsing, validation, and repair logic in dedicated modules.
- Prefer typed service/repository layers for Supabase access.
- Write small, testable modules with clear boundaries.
- Require strong unit coverage for validators, permissions, transforms, and domain logic.
- Test components that carry behavior (validation, interaction, conditional UI); thin layout wrappers do not need their own tests—extract any logic worth asserting into `lib/`.
- Do not merge non-trivial work without tests.
- Include loading, empty, error, and success states for user-facing flows.

## Visual QA for UI changes

Use [the local browser workbench](docs/visual-qa.md) for browser-visible changes.
Open the running app in a browser you can inspect and exercise the changed flow
through the UI as a synthetic user. Inspect the rendered result at desktop and
narrow widths. Check the relevant states, including any errors, empty states,
or layout issues introduced by the change. Use console and network evidence
when behavior is unclear. Fix issues in scope and revisit the flow.

Include the routes, roles, viewports, and observed results in the PR. Attach a
short recording for interactive changes or screenshots for static changes.
If browser testing or recording is blocked, state the blocker and what you
were able to verify. Use local fixtures and keep credentials, browser state,
and sensitive data out of evidence.
