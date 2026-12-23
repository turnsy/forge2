# Testing the mobile app

## Automated checks

From `forge-mobile`:

```sh
pnpm lint
pnpm typecheck
pnpm test                    # everything
pnpm test today-screen       # files whose path matches
pnpm test --watch
pnpm bundle                  # catches imports that only fail on iOS or Android
```

If you change shared logic, also run `pnpm --filter @forge/core test`.

CI runs all of these in its **Mobile app** job on every pull request and every push
to `main`. It also checks that the generated Storybook list is current. The first
run with an empty cache is slow because React Native has to compile.

## Writing tests

- Put tests beside the code as `name.test.ts` or `name.test.tsx`.
- Test plain logic directly. Move it out of a component if that makes it testable.
- Test screens with `renderApp(<Screen />, userId)` from `src/testing/render.tsx`.
  It uses the demo server and returns its `data`, so you can check what was saved.
  Pass `null` for someone signed out.
- Find things as a person would, by label or text.
- Cover what can go wrong: invalid input, server errors, leaving with unsaved changes.
- When you add a server operation, test its demo version in
  `src/lib/demo/api.test.ts` and its client call in `packages/core`.
- For a drag, call the responder handlers with `pageX` values, as in
  `src/components/ui/switchers.test.tsx`.

## Visual check

Run `pnpm start` with no `.env.local` settings and press `w`. The demo needs no
server. Check the screens you changed:

- in light and dark
- at 390 wide, at 320 wide, and in a wide window
- with their loading, empty and error states
- for errors in the browser console

The sign-in page has buttons for the demo coach and athlete. To see an athlete who
is waiting for a coach, sign in as `theo@demo.forge` with any password. The demo
coach's invite code is `FORGE-7K2M`.

Shared components can be checked on their own with `pnpm storybook`.

A browser can't show Liquid Glass, the phone's keyboard, haptics, safe areas or
native scrolling. Those need a phone.

## On a phone

Connect to a server as described in the [README](./README.md). Local servers use
whichever Supabase project you point them at, so **use test accounts if that is the
live one**.

**Both roles**
- [ ] Sign in with a password, close the app, reopen it: still signed in.
- [ ] Sign in with Google, and confirm a new account by email. Both return to the app.
- [ ] Drag the bottom menu's highlight between tabs.
- [ ] The keyboard never covers the field being typed in.

**Athlete**
- [ ] Enter an invite code, answer some questions, send the request.
- [ ] Log sets, reopen the app, and find them saved. Complete a day.
- [ ] Drag the day highlight, and swipe the day row when it doesn't fit.
- [ ] Change a profile answer and see it in the change history.

**Coach**
- [ ] Review a request's profile and accept it.
- [ ] Filter athletes by an answer.
- [ ] Assign a plan, edit it, and see the change as the athlete.
- [ ] Add a profile field and see who still has to answer it.

Test on both iOS and Android. Liquid Glass needs iOS 26.
