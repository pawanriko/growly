# Growly

A React, Vite, TypeScript habit garden with Tailwind CSS and Framer Motion.

## Run

- `npm install`
- `npm run dev`
- `npm run test`
- `npm run build`

## Behavior

One localStorage key (`growly`) holds habits, ISO completion dates, optional reminder times, and theme. There is no backend and no cross-device sync. In-app reminders run only while the app is open. Sound is opt-in for the current session.

The experience starts on December 2, 2026 and follows the device calendar thereafter. Each monthly garden uses its own completion history; historical gardens remain available in Months. Monthly growth is unique completed days divided by calendar days in the selected month. Long-term trees follow this same requested monthly formula and render larger. Missing days never subtract growth within a month; explicitly undoing a tick corrects that day's completion. Current streak allows a sequence ending today or yesterday.

The three initial habits each have a December 1 completion. New habits have no completions and render soil only until first watered. Generated full and young botanical atlas images are cross-faded with a sprout and scaled continuously as completion changes. The day background is relit with blue overlays and moonlight color grading in night mode.

## Checks

Unit tests cover month length, leap years, exact full growth, duplicate completions, month boundaries, streak gaps, year boundaries, and monthly rates. Browser checks cover adding a seed, check-ins, undo, saved data and theme after reload, twelve-month navigation, monthly detail, statistics, and a 390-pixel mobile viewport.
