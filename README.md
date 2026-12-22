# forge2

- `forge-next/`: web app and API (Next.js)
- `forge-mobile/`: iOS and Android app ([setup](forge-mobile/README.md))
- `packages/core/`: types, plan logic and API client shared by both

Run `pnpm install` once at the root; the lockfile there covers all three.

Schemas:

- `forge-next/schemas/workout-plan.schema.json`

Example workout plan:

- `forge-next/schemas/examples/workout-plan.example.json`

For local UI testing, see the [browser workbench](docs/visual-qa.md).
