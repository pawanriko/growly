# Growly Backend — API Reference

Base URL: `http://127.0.0.1:8000/api/` (local) or your Render URL.
Auth (except `health`, `meta`, `auth/*`): header
`Authorization: Token <token>`. All bodies/responses are JSON.

## GET /api/health/
Public.
```json
{ "status": "ok" }
```

## GET /api/meta/
Public. Static domain data so the app never hard-codes a stale copy.
```json
{
  "plants": [{ "id": "sunflower", "type": "monthly" }, "... 11 plants total"],
  "roles": ["Developer", "Student", "Finance student", "Business student", "Content creator", "Other"],
  "role_tasks": { "Developer": ["Code for 1 hour", "Solve 1 DSA problem", "..."], "...": [] }
}
```

## POST /api/auth/register/
Public. `password` must be 8+ characters.
Request:
```json
{ "username": "pawan", "email": "pawan@example.com", "password": "growly-pass-123" }
```
Response `201`:
```json
{ "token": "<40-char token>", "user": { "id": 1, "username": "pawan", "email": "pawan@example.com" } }
```
Errors: `400` duplicate username / short password / missing fields.

## POST /api/auth/login/
Public.
Request: `{ "username": "pawan", "password": "growly-pass-123" }`
Response `200`: same shape as register. Error `400`: `{"detail": "Invalid username or password."}`

## GET /api/profile/
Returns the caller's profile.
```json
{ "username": "pawan", "email": "pawan@example.com", "display_name": "Pawan",
  "avatar": "sprout", "theme": "light", "role": "Developer",
  "sound_on": false, "applied_roles": [] }
```

## PATCH /api/profile/
Partial update. Validated values:
- `avatar`: `sprout | flower | fox | cat | frog | bird`
- `theme`: `light | dark | dawn | mist` (Daylight / Moonlight / Dawn / Mist)
- `role`: `Developer | Student | Finance student | Business student | Content creator | Other`, or `""` (not set yet)
- `display_name`: string, `sound_on`: boolean, `applied_roles`: list of role names

Changing `role` never adds or deletes habits — the app owns the role-task offer.
Invalid value → `400` with field errors.

## GET /api/habits/
List the caller's habits, oldest first.
```json
[{ "id": "ef7ae732-...", "name": "Morning walk", "plant_id": "sunflower",
   "created_at": "2026-12-01T08:00:00Z", "reminder": "07:00:00",
   "completions": ["2026-12-07"], "growth": 3.23 }]
```
`growth` = growth % in the current calendar month (convenience; the app
computes per-month growth from `completions`).

## POST /api/habits/
Request:
```json
{ "name": "Morning walk", "plant_id": "sunflower",
  "created_at": "2026-12-01T08:00:00Z", "reminder": "07:00" }
```
`plant_id` must be one of the 11 plants; `name` must be non-empty;
`reminder` is optional (`HH:MM` or null). Response `201` = habit object.

## GET /api/habits/{id}/
Single habit (same shape). Other users' habits → `404`.

## PATCH /api/habits/{id}/
Partial update of `name`, `plant_id`, `created_at`, `reminder`.

## DELETE /api/habits/{id}/
Deletes the habit and its completions. Response `204`, no body.

## POST /api/habits/{id}/toggle/
Tick or untick one day.
Request: `{ "date": "2026-12-07" }` (must not be in the future)
Response `200` = habit object plus:
```json
{ "...habit fields...", "toggled_date": "2026-12-07", "done": true }
```
Calling twice with the same date toggles on then off. Unknown habit → `404`.

## GET /api/stats/
```json
{ "current_streak": 1, "best_streak": 3, "today_done": 1, "today_total": 1,
  "today_pct": 100.0,
  "weekly": [{ "date": "2026-12-01", "done": 0, "total": 1 }, "... 7 days, ending today"],
  "monthly_rate": 3.23, "fully_grown": 0, "total_habits": 1 }
```
`fully_grown` = number of (habit, month) pairs completed every day of that month.

## GET /api/months/?year=2026
Always 12 entries, including months with no activity.
```json
{ "year": 2026, "months": [
  { "month": "2026-01", "name": "January", "season": "Winter", "season_image": 0,
    "completions": 0, "total_possible": 0, "pct": 0.0, "habits": 0 },
  "...",
  { "month": "2026-12", "name": "December", "season": "Winter", "season_image": 0,
    "completions": 1, "total_possible": 31, "pct": 3.23, "habits": 1 }
] }
```
Seasons: Jan–Feb + Dec Winter, Mar–May Spring, Jun–Aug Summer, Sep–Nov Autumn.
`total_possible` counts only habits that existed by the end of that month.
Invalid `year` → `400`.
