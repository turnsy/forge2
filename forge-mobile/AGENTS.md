# AGENTS.md

Rules for the mobile app. The [root AGENTS.md](../AGENTS.md) applies too. Setup is
in [README.md](./README.md) and testing in [TEST.md](./TEST.md).

## Where things go

- `src/app/**` holds routes only: read params, pass navigation callbacks, render
  one screen. Coach routes go under `coach/`, athlete routes under `athlete/`.
- `src/features/<subject>/` holds screens and their logic. Screens take callbacks
  such as `onBack` and never import the router, so tests and stories can render them.
- `src/components/ui/` holds shared UI. Use what is there before adding to it, and
  give each new component a story.
- Logic the web app also needs goes in `packages/core`, without React or React Native.
- Validate against JSON Schema on the server. Ajv generates code, which React
  Native's engine can't run.

## Data

- Screens reach the server through `useApi()` and `useServices()`, never `fetch`
  or Supabase directly.
- Use TanStack Query with keys from `src/lib/query-keys.ts`. After a change,
  invalidate everything that shows the changed data.
- A new server operation needs all of these:
  1. its type in `packages/core/src/api/contract.ts` and a call in `client.ts`
  2. a route in `forge-next` that checks who is asking
  3. the same behavior in `src/lib/demo/`, including its errors
- Show loading, error and empty states with `QueryView`. Put save errors in a
  `Message` beside the button that caused them.

## Look

- Take colors, spacing and type from `src/theme/tokens.ts` through `makeStyles`
  and `Text`. Check both light and dark.
- `Glass` is only for controls that float over content: the tab picker, the top
  buttons, the message box and brief confirmations. It is Liquid Glass on iOS 26,
  blur on older iPhones and the web, and a solid surface on Android. Never stack
  it or fade it.
- Page titles are plain centred text between the top buttons. `Screen` does this;
  don't add large headings.
- Sign-in pages use `WelcomeScreen`, centred with the Forge mark.
- A control that picks one of a few choices has a highlight that slides and can be
  dragged. Use `SegmentedControl` for equal choices or `ChipTabs` for a row that
  may scroll. Both share `useSlidingHighlight` with the tab picker.
- Titles use Sora and everything else Geist. Main buttons are ink; the role color
  marks selection and progress.
- Icon-only controls need a label for screen readers.

## Assistant

The chat knows only the `Assistant` type in `src/features/assistant/types.ts`, and
every build uses the scripted `mock-assistant.ts`. To connect the real one,
implement `send` over its event stream and return it from
`src/lib/live/services.ts`. Until then keep the notice that replies are scripted.

## Dependencies

Match native package versions to the ones Expo lists in
`node_modules/expo/bundledNativeModules.json`. A package with native code that Expo
Go doesn't include stops the app from running there, so avoid adding one without
saying so.

## Before you finish

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm bundle`, then follow the
visual check in [TEST.md](./TEST.md). Say plainly what you couldn't test, such as
real devices.
