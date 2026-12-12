<h1 align="center">🌱 Growly</h1>

<p align="center"><b>Your everyday garden</b> — build habits, keep your streak alive, and watch your garden grow.</p>

<p align="center">
  <a href="https://growly-seven-pi.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-3DD68C?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo"></a>
  <a href="https://pawanriko.github.io/growly/"><img src="https://img.shields.io/badge/Android%20APK-3DDD85?style=for-the-badge&logo=android&logoColor=white" alt="Android APK"></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="MIT License"></a>
  <a href="https://github.com/pawanriko/growly/releases/latest"><img src="https://img.shields.io/github/v/release/pawanriko/growly?style=for-the-badge" alt="Latest release"></a>
  <a href="https://github.com/pawanriko/growly/stargazers"><img src="https://img.shields.io/github/stars/pawanriko/growly?style=for-the-badge" alt="Stars"></a>
  <a href="https://github.com/pawanriko/growly/forks"><img src="https://img.shields.io/github/forks/pawanriko/growly?style=for-the-badge" alt="Forks"></a>
</p>

<p align="center">
  <a href="https://growly-seven-pi.vercel.app">Live demo</a> · <a href="https://pawanriko.github.io/growly/">Android download</a> · <a href="#run-locally">Run locally</a> · MIT
</p>

<p align="center">
  <img src=".github/images/animated-header.svg" alt="Growly animated banner — pulsing sun, swaying sprout and drifting clouds over green hills" width="100%" />
</p>

<p align="center">
  <img src=".github/images/typing.svg" alt="Rotating taglines: build habits keep your streak alive — watch your garden grow month by month — small steps daily blooms monthly" width="620" />
</p>

<img src="screenshots/live-desktop.jpg" alt="Growly live app — garden view with habits, plants and streak" width="100%" />

<table>
  <tr>
    <td width="33%" valign="top"><b>🌱 Living garden</b><br/><sub>Every habit is a plant — complete habits and watch 12 monthly gardens grow, month by month.</sub></td>
    <td width="33%" valign="top"><b>🔥 Streaks & stats</b><br/><sub>Animated numbers, weekly graph and streaks that unlock new plants.</sub></td>
    <td width="33%" valign="top"><b>🎨 Four themes</b><br/><sub>Daylight, Moonlight, Dawn and Mist — each garden re-skins to match the mood.</sub></td>
  </tr>
  <tr>
    <td valign="top"><b>📴 Works offline</b><br/><sub>Installable PWA with a cached shell; habit data stays in localStorage. No account needed.</sub></td>
    <td valign="top"><b>📱 Android app</b><br/><sub>Expo / React Native build with the same garden, growth math and themes — offline-first, syncs when an API URL is set.</sub></td>
    <td valign="top"><b>🧩 Full-stack API</b><br/><sub>Optional Django + DRF backend (auth, profile, habits, completions, streaks) deployable on Render.</sub></td>
  </tr>
</table>

Complete editable export of published Growly version 11. React 19, TypeScript and Vite. No platform account, backend, API key or platform SDK is needed.

## Try it live / on Android

<table>
  <tr>
    <td valign="top">

**🌐 Live app:** https://growly-seven-pi.vercel.app

Growly is deployed on Vercel from this repository's `main` branch.

**📱 Download page (with QR):** https://pawanriko.github.io/growly/

**⬇️ Direct APK:** https://github.com/pawanriko/growly/releases/download/v1.1.2/Growly-1.1.2.apk

    </td>
    <td align="center" valign="top">
      <img src="docs/qr-android.png" alt="QR code to open the Growly Android download page" width="150" /><br/>
      <sub><b>Scan to download<br/>for Android</b></sub>
    </td>
  </tr>
</table>

Release build from `apps/mobile/` — Expo SDK 58 / React Native 0.88, arm64-v8a + armeabi-v7a, minSdk 24 (Android 7.0+), signed with the debug keystore for sideloading. The download page lives in `docs/` and is published with GitHub Pages.

Build note: `npx expo prebuild` writes `compileSdk 36`, but the Expo SDK 58 modules require **`compileSdk 37`** — set it in `android/build.gradle` (and use build-tools 37.0.0) before running `./gradlew assembleRelease`.

## How it fits together

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/images/architecture-dark.svg" />
    <img src=".github/images/architecture-light.svg" alt="Growly architecture: the web PWA, Android app and download page all share one garden core (growth math, habits, streaks, themes); data stays on-device offline and syncs only when the optional Django API URL is set" width="880" />
  </picture>
</p>

<p align="center">
  <img src=".github/images/workflow.svg" alt="Animated Growly workflow: add a habit, check in daily, streak grows, plant grows, monthly garden, stats and unlocks — packets travel along the flow" width="100%" />
</p>

<p align="center">
  <img src=".github/images/demo.svg" alt="Animated phone demo cycling through seed, young plant, blooming plant and full garden stages with synced explanations" width="720" />
</p>

## Run locally

Use Node.js 22.18+ and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For production:

```sh
npm run build
npx vite preview
```

Deploy the generated `dist/` folder to any static HTTPS host at the domain root. Configure SPA fallback to index.html if needed. Root-relative asset URLs require root hosting (for GitHub Pages use a custom domain or user/organization root site). The ZIP intentionally excludes dist and node_modules.

## Full-stack app (new)

- `backend/` — Django + DRF API (auth, profile, habits, completions, streaks/stats). See `backend/README.md` and `backend/API.md`. Deploy with the `render.yaml` at the repo root (Render Blueprint, free tier).
- `apps/mobile/` — React Native (Expo SDK 58) Android app with the same garden, growth math, onboarding, role tasks and themes as the web app. Works fully offline (AsyncStorage) and syncs to the Django API when `EXPO_PUBLIC_API_URL` is set. See `apps/mobile/README.md` for the APK build (`npx expo prebuild` + Gradle).

<details>
<summary><strong>Project map & data behavior (reference)</strong></summary>

## Project map

- `src/App.tsx`: application state, Today, Months, Stats, header and profile composition; habit editing and persistence wiring.
- `src/Garden.tsx`: garden rendering, plant stages and watering animation.
- `src/Statistics.tsx`: animated numbers and weekly graph.
- `src/HabitDialog.tsx`: add/edit/delete habit dialog.
- `src/shared.tsx`: logo, plant atlas sprite and display helpers.
- `src/Startup.tsx`: loading, onboarding, avatar/theme/role choices.
- `src/model.ts`: habits, growth, streaks, month calculations and storage loading.
- `src/roleTasks.ts`: exact predefined daily tasks and duplicate prevention.
- `src/CursorGlow.tsx`: cursor effect.
- `src/style.css`: existing styles and mobile overrides, in their original cascade order.
- `public/assets`: garden artwork, botanical atlases, logo and four seasonal images.
- `public/icons`, `public/manifest.webmanifest`: install metadata and icons.
- `scripts/pwa.mjs`: generates the production service worker as `dist/sw.js`, including all built assets. No generated build files need to be checked in.

## Data and behavior

Growth is completed unique days divided by days in the month, multiplied by 100. Day 0 renders a seed marker. The existing date, plant rendering and all app behavior are preserved. Sound is synthesized with WebAudio; there is no missing sound asset.

Storage keys: `growly` contains habits and the legacy theme. `growly-sound` stores sound preference. Profile uses `growly-profile-name`, `growly-profile-avatar`, `growly-profile-theme`, `growly-profile-role`. Onboarding uses `growly-onboarding-completed`; `growly-role-task-sets` prevents re-adding applied role tasks. No export migration or data reset is performed. Browser data belongs to the origin: deploying at a new domain does not automatically transfer existing localStorage.

Four themes: light/Daylight, dark/Moonlight, dawn/Dawn, mist/Mist. Typography uses the original Google Fonts stylesheet (DM Sans and Fraunces); these remain an external font dependency. All garden, plant, season and icon assets are included locally.

</details>

## PWA

Serve over HTTPS (localhost also works). Production registers `/sw.js`. The shell is cached after the first successful visit. Updates wait for existing tabs to close, keeping each open session consistent; activation removes only older Growly shell caches. Habit data remains in localStorage. Development mode does not register the worker.

## Tests

```sh
npm test
npm run build
node --test scripts/pwa.test.mjs
```

The export separates garden, shared rendering, statistics and habit dialogs without changing JSX or logic. See FILES.txt for the complete package inventory. This is the source for the current published version, not a redesigned app. Browser access failures on the live platform prevent a fresh full visual comparison during this export; prior desktop/phone screenshot checks are described in the conversation. Do not interpret a successful build as a new browser verification.

<p align="center">
  <a href="https://growly-seven-pi.vercel.app">Live app</a> · <a href="https://github.com/pawanriko/growly/releases">Releases</a> · <a href="LICENSE">MIT License</a>
</p>
