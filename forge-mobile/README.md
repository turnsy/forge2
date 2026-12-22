# Forge mobile

The coach and athlete apps for iOS and Android, built with Expo.

## Run

From the repo root run `pnpm install`, then from this folder:

```sh
pnpm start       # the app; press i, a or w, or scan the code with a phone
pnpm storybook   # the same app with the design system at /storybook
pnpm typecheck && pnpm lint && pnpm test
```

With no settings the app runs a demo: sample accounts and data kept in memory.
To use a real server, set all three of these in `.env.local`:

```sh
EXPO_PUBLIC_API_URL=https://your-forge-web-app
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

To use the web app on your computer as the server, run `pnpm dev` in
`forge-next` with its two `NEXT_PUBLIC_SUPABASE_*` settings. The iOS simulator
reaches it at `http://localhost:3000`; a phone needs your computer's network
address instead. Vercel previews don't work as the server because they ask for a
Vercel login.

Google sign-in and email confirmation return to `forge://auth/callback`, which
must be in the Supabase project's redirect URLs. In Expo Go that address is
`exp://<your computer>:8081/--/auth/callback` instead.

## Layout

- `src/theme`: colors, type and spacing for light, dark, coach and athlete.
- `src/components/ui`: the design system. Each component has a story beside it.
- `src/features`: screens and their logic, grouped by subject.
- `src/app`: routes only. They connect screens to navigation.
- `src/lib`: the server, session and demo behind one `Services` type.

Run `pnpm storybook:generate` after changing `.rnstorybook/main.ts`.

## Look

- `Glass` is only for controls that float over content: the tab picker, the top
  buttons and the message box. It is Liquid Glass on iOS 26, blur on older
  iPhones and the web, and a solid surface on Android.
- Page titles are plain centred text between the top buttons.
- Titles use Sora; everything else uses Geist.
- The Forge mark stands for the assistant. It also leads the sign-in pages.
- Main buttons are ink. The role color marks selection and progress.

## The assistant

Its replies are scripted in every build, including ones connected to a server.
The chat only knows the `Assistant` type in `src/features/assistant/types.ts`.
To connect the real one, implement `send` over its event stream and return it
from `src/lib/live/services.ts`.
