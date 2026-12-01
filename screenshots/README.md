# App Store screenshots

Captures the app's real UI — scoreboard, celebration overlay, team picker, share
sheet, lock-screen notifications — using handcrafted fixture games instead of
live ESPN data, so every shot shows the exact rivalry loss you want.

## Why `build:screenshot`, not `build`

`SCREENSHOT_ACTIVE` in `src/App.tsx` is
`SCREENSHOT_MODE && import.meta.env.MODE === 'screenshot'`. A plain
`npm run build` always runs `vite build` with no `--mode` flag, which defaults
to `--mode production`, so fixtures can **never** show up in a real release
build, even if `SCREENSHOT_MODE` is left on by accident. To actually activate
screenshot mode you must build with `--mode screenshot`, which is a real
static build (not `vite dev`/live-reload) — just one tagged so the app can
tell it apart from a release build.

(Note: `import.meta.env.DEV` doesn't work for this — it's tied to the Vite
*command*, `serve` vs `build`, not to `--mode`, so it's `false` for every
`vite build` output no matter what mode you pass. `MODE` is a plain string
and does follow `--mode` correctly for builds, which is why we gate on that
instead.)

## Steps

1. Open `src/App.tsx` and set, near the top (next to `DEBUG_MODE`):
   - `SCREENSHOT_MODE = true`
   - `SCREENSHOT_SCENE` to the scene you want (see the `ScreenshotScene` union
     for the full list: `scoreboard`, `celebrate-yankees`, `celebrate-duke`,
     `celebrate-celtics`, `celebrate-cowboys`, `celebrate-packers`, `enemies`,
     `share-duke`)
2. Build and sync:
   ```
   npm run build:screenshot
   npx cap sync ios
   ```
3. Open `ios/App/App.xcworkspace` (or `App.xcodeproj`) in Xcode, select the
   **iPhone 17 Pro Max** simulator (6.9", captures at 1320×2868), and hit Run.
   The app launches straight into the requested scene — no onboarding, no
   real network calls, no FCM/Firestore registration.
4. From a terminal, set a clean status bar and capture:
   ```
   ./screenshots/prep-sim.sh
   ./screenshots/shoot.sh scoreboard
   ```
   Repeat step 1–4 (new scene → rebuild → sync → re-run → shoot) for each
   scene. Shots land in `screenshots/output/<name>.png` (gitignored).

## Lock-screen notification shots

`screenshots/push/*.apns` holds one fake push per rivalry, worded to match the
real Cloud Function's notifications (`functions/index.js`). With the app
installed and the simulator unlocked to the home/lock screen:

```
./screenshots/push-all.sh
```

fires each one with a 2-second pause between them — pause the sequence
(Ctrl+C) and `./screenshots/shoot.sh <name>` once the banner/lock-screen
notification you want is on screen. Or push and shoot a single rivalry:

```
xcrun simctl push booted com.mattpusateri.theylost screenshots/push/yankees.apns
./screenshots/shoot.sh notif-yankees
```

## When you're done

Set `SCREENSHOT_MODE = false` back in `src/App.tsx`, then do a normal
`npm run build && npx cap sync ios` before your next real TestFlight/App Store
build. (Even if you forget, see "Why `build:screenshot`, not `build`" above —
a plain `npm run build` defaults to `--mode production` and can't activate
screenshot mode regardless.)
