# Forge mobile

The coach and athlete apps for iOS and Android, built with Expo. Both roles live
in one app; signing in decides which one opens.

- [AGENTS.md](./AGENTS.md): rules for changing the code.
- [TEST.md](./TEST.md): how to test it, by machine and by hand.

## Run the demo

You need Node 24 and pnpm 10. From the repo root:

```sh
pnpm install
cd forge-mobile
pnpm start
```

Scan the code with Expo Go on a phone, or press `a` for an Android emulator, `i`
for the iOS simulator (Mac only) or `w` for a browser.

With no settings the app runs a demo: sample accounts and data kept in memory,
which reset when you reopen it.

## Connect it to a server

The app needs the web app for its API and Supabase for sign-in. Set all three of
these in `.env.local`, then restart with `pnpm start --clear`:

```sh
EXPO_PUBLIC_API_URL=https://your-forge-web-app
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

They end up inside the app, so never put a secret key there.

**Using your computer as the server.** Run `pnpm dev` in `forge-next` with its
two `NEXT_PUBLIC_SUPABASE_*` settings. The iOS simulator reaches it at
`http://localhost:3000`. A phone needs your computer's network address, such as
`http://192.168.1.20:3000`, and the same Wi-Fi.

**Vercel previews don't work as the server**, because they ask for a Vercel login.

**Google sign-in and email links** return to the app through a redirect URL that
must be listed in Supabase under Authentication → URL Configuration:

- `forge://auth/callback` for an installed build
- `exp://<your computer's address>:8081/--/auth/callback` for Expo Go

Email and password sign-in works without them.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm start` | Runs the app |
| `pnpm storybook` | Runs the app with the design system at `/storybook` |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Checks the code |
| `pnpm bundle` | Builds the iOS and Android JavaScript, as CI does |
| `pnpm storybook:generate` | Refreshes the story list after changing `.rnstorybook/main.ts` |

## Layout

- `src/app`: routes only. They connect screens to navigation.
- `src/features`: screens and their logic, grouped by subject.
- `src/components/ui`: the design system, with stories beside the components.
- `src/theme`: colors, type and spacing for light, dark, coach and athlete.
- `src/lib`: the server, session and demo behind one `Services` type.
- `src/testing`: helpers for tests and stories.
- `../packages/core`: types, plan logic and the API client shared with the web app.

## Not finished

- The assistant's replies are scripted in every build, including ones connected
  to a server. It never reads or changes real data.
- There is no store build setup yet, and the bundle ID in `app.json` is a
  placeholder.

## Troubleshooting

- **Still showing the demo:** Expo reads `.env.local` at startup. Restart with
  `pnpm start --clear`.
- **The phone can't reach the server:** open the API address in the phone's
  browser. If that fails, check the Wi-Fi and allow ports 3000 and 8081 through
  the computer's firewall. Office and guest networks often keep devices apart.
- **Google sign-in doesn't come back to the app:** the redirect URL has to match
  exactly, and the Expo Go one changes with your computer's address.
