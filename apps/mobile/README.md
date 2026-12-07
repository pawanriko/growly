# Growly — Android App (React Native / Expo)

The Growly habit-tracker garden as a native Android app, built from the same
spec and logic as the web app (`~/workspace/projects/growly`). Completing
habits grows a virtual garden; streaks unlock plants.

**Brand note:** Growly keeps its own green / bluish-green / golden design
language. It does **not** use the glassy theme from the ShortLink project.

## Features (all working, no placeholder screens)

- **Loading screen** (~2 s, sprouting seed + sun glow + progress), then
  **onboarding** for first-time users only: welcome → name → avatar → theme
  → role (Developer / Student / Finance student / Business student /
  Content creator / Other, with "I'll choose later") → finish.
- **One floating glossy pill header**: Growly logo, Today, Months, Stats,
  date, sun/moon theme toggle, sound toggle, Profile avatar. No sidebar.
- **Today**: current month's garden (garden-day backdrop, sprite-atlas
  plants, Day 0 = seed only, growth = watered days ÷ days in month),
  habit checklist — ticking waters the plant (droplets + glow + chime +
  haptic) — and a stats summary on scroll (streak, today's %, weekly bars).
- **Months**: 12 monthly gardens, 3 per row; every card shows its season
  image + season name (Winter / Spring / Summer / Autumn — never blank);
  tap a month to open its full garden with that month's habits.
- **Stats**: current streak, best streak, today's completion, monthly %,
  fully grown plants, last-7-days bars, and a Reset demo data option.
- **+ Add button**: name, visual plant picker (all 11 plants: sunflower,
  rose, mango, tulsi, jasmine, money plant, apple, bargad, deodar, amaltas,
  peepal), optional reminder time (HH:MM, with a reminder toast). Long-press
  a habit (or tap •••) to edit / delete it.
- **Profile**: editable name, 6 predefined avatars, 4 themes (Daylight,
  Moonlight, Dawn, Mist), editable role. Changing role offers
  "Add daily tasks for {role}?" — accepting adds that role's 5 daily tasks
  once, skipping names that already exist; it never deletes habits, and a
  deleted predefined task never comes back.
- **Role tasks**: after onboarding with a role, its 5 daily tasks are added
  once (tracked so reloads never duplicate them).
- **Sound**: a soft water-drop chime on tick when sound is on (bundled
  `assets/sounds/water.wav`, played with expo-audio), plus haptic feedback.
- **Offline-first**: everything persists in AsyncStorage with the same keys
  and data shape as the web app. When `EXPO_PUBLIC_API_URL` is set, the app
  also syncs with the Django backend (token auth) — sign in from the Stats
  tab. If the backend is unreachable, the app keeps working fully offline.

## Screens / files

| File | What it does |
| --- | --- |
| `src/App.tsx` | Loading → onboarding → header + Today / Months / Stats, profile + sign-in sheets |
| `src/model.ts` | Growth / streak / month math, plants, seed data (ported from web `model.ts`) |
| `src/roleTasks.ts` | 5 predefined tasks per role (ported from web `roleTasks.ts`) |
| `src/themes.ts` | The 4 Growly themes |
| `src/storage.ts` | AsyncStorage persistence (same keys as web localStorage) |
| `src/api.ts` | Optional Django backend sync client |
| `src/sound.ts` | Water chime (expo-audio) + haptics |
| `src/components/Garden.tsx` | Garden scene: backdrop, sprite plants, sway, particles, watering |
| `src/components/Sprite.tsx` | Plant sprite cropped from the 4×3 atlas |
| `src/components/Startup.tsx` | Loading screen + 6-step onboarding |
| `src/components/HabitDialog.tsx` | Add / edit habit sheet with plant picker |
| `src/components/StatsView.tsx` | Stats cards + weekly bars |
| `__tests__/model.test.ts` | Growth / streak / role-task tests (ported from web) |

## Run it (Expo Go)

```sh
cd apps/mobile
npm install
npm start
# scan the QR code with Expo Go on Android
```

Optional backend sync:

```sh
EXPO_PUBLIC_API_URL=https://<your-backend-host> npm start
```

## Build a release APK

```sh
cd apps/mobile
npx expo prebuild --platform android   # generates android/ (needs Android SDK)
cd android
./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

Requirements for the Gradle build: JDK 17 and the Android SDK
(`ANDROID_HOME` set, command-line tools + platform-tools + Android 35
platform + build-tools installed). The prebuilt `android/` folder is
generated and intentionally not committed.

## Tests & checks

```sh
npm test        # node:test — growth, streak, stage blending, role tasks
npm run typecheck
npm run export  # expo export --platform android (Metro bundle check)
```

## Backend contract

The Django backend lives in `../../backend/` and exposes:

- `POST /api/auth/register/`, `POST /api/auth/login/` → `{token}`
- `GET/PATCH /api/profile/`
- `GET/POST /api/habits/`, `PATCH/DELETE /api/habits/{id}/`
- `POST /api/habits/{id}/toggle/` `{date}`
- `GET /api/stats/`
