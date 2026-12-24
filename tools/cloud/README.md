# Saving to the site, and signing in

Harry signs in with Google and every change saves by itself; everyone else sees the last saved version. It runs on Firebase's free
Spark plan, which needs no card. If the free daily allowance ever ran out, Firebase would stop answering until it resets and the site
would fall back to the layouts in the code. `login.js` does the signing in and `cloud.js` the saving; `config.js` names the project.

## Setting it up (once, in Harry's Google account)

At https://console.firebase.google.com:

1. **Create a project**. Google Analytics isn't needed.
2. **Authentication > Get started > Google > Enable**, pick a support email, **Save**. Then in its **Settings > Authorised domains**, add `harry-nichols.github.io`.
3. **Firestore Database > Create database**: Standard edition, the `(default)` ID, location `europe-west2 (London)`, production mode.
4. Its **Rules** tab: paste `firestore.rules` with Harry's user ID in place of `HARRY-USER-ID-HERE`, then **Publish**. The ID is the **User UID** in **Authentication > Users**, where Harry is listed after signing in to the site once.
5. **Project settings > Your apps > Web (`</>`)**: register an app without Hosting. Put its `projectId` and `apiKey` in `config.js` and raise its `?v=` in `index.html`.

When `firestore.rules` changes, step 4 has to be done again by hand.

## How saving behaves

- One document, `site/live`, holds the phases that differ from `DEFAULTS`, each with the layout it started from, plus changed labels, moved finance
  sliders and Features switches. A phase Harry has not touched follows the code. For a phase Harry has edited, a newer layout in the code is offered to
  Harry in the bar at the bottom. Taking it brings in the updates around what Harry moved, added or deleted (`around` in `layouts.js`), and never undoes
  those changes. Changes saved before 22 Dec 2026 don't say which layout they started from, so it is looked up in `tools/layout/history.json`.
  Visitors get the update at once, around Harry's saved changes.
- A device saves only over the version it last saw. If another device saved in between, it asks which to keep, and the other goes to "Restore my earlier layout".
  Two tabs of one browser don't ask: each shows what the other changes.
- Visitors' own changes stay in their browser, signed in or not. A phase, label, slider or switch they changed stays as they have it, and all the others
  keep following Harry's version. Models loaded from a `.glb` file are not saved.

## Test

`test.cjs` runs the real page against Firebase's emulator with these rules, playing Harry's laptop and phone, a visitor and an older browser.
Google's own sign-in window is the one part it can't cover. `node tools/layout/check.mjs` tests the layout half in a second, without a browser.
