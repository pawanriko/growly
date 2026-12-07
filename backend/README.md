# Growly Backend API

Django 5.1 + Django REST Framework API for the Growly habit-tracker app
(React Native / Expo Android app + web app). Token auth, per-user habits,
completions, profiles, streaks and stats.

Growth/streak math is ported 1:1 from the web app
(`~/workspace/projects/growly/src/model.ts`):

- `growth = min(100, unique completions in month / days in month * 100)`
- Day 0 (no completions) = seed only, growth 0.
- Streak = consecutive days ending today (or yesterday if today is unticked).
- Plants never die or shrink; a missed day adds no growth.

## Quick start

```sh
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver 127.0.0.1:8000
```

API base: `http://127.0.0.1:8000/api/` — see `API.md` for every endpoint.

## Environment variables

| Variable | Default | Notes |
|---|---|---|
| `DJANGO_SECRET_KEY` | dev-only key | **Set a real one in production** |
| `DJANGO_DEBUG` | `True` | Set `False` in production |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated; add your Render host |
| `DATABASE_URL` | (SQLite `db.sqlite3`) | `postgres://user:pass@host:port/db` for Postgres |

No `.env` file is used and no secrets are committed.

## Tests

```sh
.venv/bin/python manage.py test
.venv/bin/python manage.py check
```

18 tests, all passing: auth, profile validation, habit CRUD, toggle
idempotency, streak/best-streak/growth math, stats, months, per-user
isolation, unauthenticated rejection.

## Deploy (Render free)

`render.yaml` is included. When this folder is pushed into the
`pawanriko/growly` repo under `backend/`, copy `render.yaml` to the repo
root (or point Render at it) — Render reads Blueprints from the repo root.
It provisions a free Python web service (Singapore), runs migrations +
collectstatic on build, and starts gunicorn. Set `DATABASE_URL` in Render
if you add a free Postgres instance; without it the service uses SQLite
(ephemeral on Render — use Postgres for real data).

## Layout

```
manage.py
growly_backend/   settings, urls, wsgi, asgi
api/
  constants.py    plants, themes, avatars, roles, role tasks, seasons
  utils.py        growth / streak / best-streak / monthly-rate math
  models.py       Profile, Habit, Completion
  serializers.py  validation (plant/avatar/theme/role lists)
  views.py        auth, profile, habits, toggle, stats, months, meta
  urls.py
  tests.py        18 tests
  migrations/     0001_initial.py
```

## Design notes

- Auth is DRF token auth (`Authorization: Token <key>`). Register and
  login return the token; all other endpoints require it.
- `PATCH /api/profile/` changing `role` **never** auto-adds or deletes
  habits. The mobile app shows the "Add daily tasks for {role}?" offer
  and creates habits itself, skipping names that already exist, and never
  re-adds a task the user deleted. `Profile.applied_roles` tracks which
  roles were already offered so the app can enforce that.
- `GET /api/meta/` exposes the static plant/role/task lists so the app
  never hard-codes a stale copy.
- `GET /api/months/` always returns all 12 months, including empty ones
  (they show their season visual, never a blank card).
