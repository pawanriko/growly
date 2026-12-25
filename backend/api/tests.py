"""Tests for the Growly backend API.

Covers: register/login, profile validation, habit CRUD, toggle
idempotency, streak/best-streak math (ported from model.ts), stats,
months, and auth enforcement. Run: python manage.py test
"""

from datetime import date, timedelta

from django.contrib.auth.models import User
from django.test import TestCase
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from api.utils import best_streak, growth, monthly_rate, streak


def make_user(username="pawan", password="growly-pass-123"):
    user = User.objects.create_user(username=username, email=f"{username}@example.com", password=password)
    token = Token.objects.create(user=user)
    return user, token.key


def auth_client(token):
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
    return client


def habit_payload(name="Morning walk", plant="sunflower", created="2026-12-01T08:00:00Z"):
    return {"name": name, "plant_id": plant, "created_at": created}


class UtilsTests(TestCase):
    def test_growth_december(self):
        dates = [date(2026, 12, d) for d in (1, 2, 3)]
        self.assertAlmostEqual(growth(dates, 2026, 12), 3 / 31 * 100)
        self.assertEqual(growth([], 2026, 12), 0.0)  # Day 0 = seed only
        full = [date(2026, 12, d) for d in range(1, 32)]
        self.assertEqual(growth(full, 2026, 12), 100.0)

    def test_streak_ends_today_or_yesterday(self):
        today = date(2026, 12, 8)
        self.assertEqual(streak([date(2026, 12, d) for d in (6, 7, 8)], today), 3)
        # No completion today yet: streak counts back from yesterday.
        self.assertEqual(streak([date(2026, 12, d) for d in (6, 7)], today), 2)
        self.assertEqual(streak([date(2026, 12, 5)], today), 0)  # gap

    def test_best_streak(self):
        dates = [date(2026, 12, d) for d in (1, 2, 3, 5, 6)]
        self.assertEqual(best_streak(dates), 3)
        self.assertEqual(best_streak([]), 0)

    def test_monthly_rate(self):
        rate = monthly_rate(
            [[date(2026, 12, 1)], [date(2026, 12, 1), date(2026, 12, 2)]], 2026, 12
        )
        self.assertAlmostEqual(rate, 3 / (2 * 31) * 100)


class AuthTests(TestCase):
    def test_register_returns_token_and_user(self):
        resp = self.client.post(
            "/api/auth/register/",
            {"username": "riko", "email": "riko@example.com", "password": "growly-pass-123"},
            format="json",
        )
        self.assertEqual(resp.status_code, 201)
        self.assertIn("token", resp.data)
        self.assertEqual(resp.data["user"]["username"], "riko")
        # Duplicate username is rejected.
        resp2 = self.client.post(
            "/api/auth/register/",
            {"username": "riko", "email": "x@example.com", "password": "growly-pass-123"},
            format="json",
        )
        self.assertEqual(resp2.status_code, 400)

    def test_login_good_and_bad(self):
        make_user()
        ok = self.client.post(
            "/api/auth/login/", {"username": "pawan", "password": "growly-pass-123"}, format="json"
        )
        self.assertEqual(ok.status_code, 200)
        self.assertIn("token", ok.data)
        bad = self.client.post(
            "/api/auth/login/", {"username": "pawan", "password": "wrong-pass"}, format="json"
        )
        self.assertEqual(bad.status_code, 400)

    def test_unauthenticated_endpoints_reject(self):
        for url in ("/api/profile/", "/api/habits/", "/api/stats/", "/api/months/"):
            self.assertEqual(self.client.get(url).status_code, 401)

    def test_health_and_meta_are_public(self):
        self.assertEqual(self.client.get("/api/health/").json(), {"status": "ok"})
        meta = self.client.get("/api/meta/").json()
        self.assertEqual(len(meta["plants"]), 11)
        self.assertEqual(len(meta["role_tasks"]["Developer"]), 5)


class ProfileTests(TestCase):
    def setUp(self):
        _, token = make_user()
        self.client = auth_client(token)

    def test_get_and_patch_profile(self):
        resp = self.client.get("/api/profile/")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.data["theme"], "light")
        patched = self.client.patch(
            "/api/profile/",
            {"display_name": "Pawan", "avatar": "fox", "theme": "dark",
             "role": "Developer", "sound_on": True},
            format="json",
        )
        self.assertEqual(patched.status_code, 200)
        self.assertEqual(patched.data["display_name"], "Pawan")
        self.assertEqual(patched.data["role"], "Developer")

    def test_invalid_avatar_theme_role_rejected(self):
        for field, bad in (("avatar", "dragon"), ("theme", "neon"), ("role", "Wizard")):
            resp = self.client.patch("/api/profile/", {field: bad}, format="json")
            self.assertEqual(resp.status_code, 400, field)
        # Empty role is allowed ("I'll choose later").
        resp = self.client.patch("/api/profile/", {"role": ""}, format="json")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.data["role"], "")

    def test_role_patch_never_touches_habits(self):
        self.client.post("/api/habits/", habit_payload(), format="json")
        self.client.patch("/api/profile/", {"role": "Student"}, format="json")
        habits = self.client.get("/api/habits/").json()
        self.assertEqual(len(habits), 1)
        self.assertEqual(habits[0]["name"], "Morning walk")


class HabitTests(TestCase):
    def setUp(self):
        _, token = make_user()
        self.client = auth_client(token)

    def test_create_list_update_delete(self):
        created = self.client.post("/api/habits/", habit_payload(), format="json")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["completions"], [])
        self.assertEqual(created.data["growth"], 0.0)
        hid = created.data["id"]
        self.assertEqual(len(self.client.get("/api/habits/").json()), 1)
        updated = self.client.patch(
            f"/api/habits/{hid}/", {"name": "Evening walk", "reminder": "18:30"}, format="json"
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["name"], "Evening walk")
        self.assertEqual(updated.data["reminder"], "18:30:00")
        self.assertEqual(self.client.delete(f"/api/habits/{hid}/").status_code, 204)
        self.assertEqual(self.client.get("/api/habits/").json(), [])

    def test_invalid_plant_and_empty_name_rejected(self):
        bad_plant = self.client.post("/api/habits/", habit_payload(plant="cactus"), format="json")
        self.assertEqual(bad_plant.status_code, 400)
        empty = self.client.post("/api/habits/", habit_payload(name="   "), format="json")
        self.assertEqual(empty.status_code, 400)

    def test_habits_are_per_user(self):
        self.client.post("/api/habits/", habit_payload(), format="json")
        _, token2 = make_user("other")
        other = auth_client(token2)
        self.assertEqual(other.get("/api/habits/").json(), [])

    def test_toggle_is_idempotent_in_effect(self):
        hid = self.client.post("/api/habits/", habit_payload(), format="json").data["id"]
        today = date.today().isoformat()
        on = self.client.post(f"/api/habits/{hid}/toggle/", {"date": today}, format="json")
        self.assertEqual(on.status_code, 200)
        self.assertTrue(on.data["done"])
        self.assertIn(today, on.data["completions"])
        off = self.client.post(f"/api/habits/{hid}/toggle/", {"date": today}, format="json")
        self.assertFalse(off.data["done"])
        self.assertNotIn(today, off.data["completions"])
        # Future dates are rejected.
        future = (date.today() + timedelta(days=1)).isoformat()
        self.assertEqual(
            self.client.post(f"/api/habits/{hid}/toggle/", {"date": future}, format="json").status_code,
            400,
        )

    def test_toggle_unknown_habit_404(self):
        self.assertEqual(
            self.client.post(
                "/api/habits/00000000-0000-0000-0000-000000000000/toggle/",
                {"date": "2026-12-01"}, format="json",
            ).status_code,
            404,
        )


class StatsMonthsTests(TestCase):
    def setUp(self):
        _, token = make_user()
        self.client = auth_client(token)
        # Habit created 2026-12-01, ticked Dec 1, 2, 3.
        hid = self.client.post("/api/habits/", habit_payload(), format="json").data["id"]
        self.hid = hid
        for d in ("2026-12-01", "2026-12-02", "2026-12-03"):
            self.client.post(f"/api/habits/{hid}/toggle/", {"date": d}, format="json")

    def test_stats_shape(self):
        resp = self.client.get("/api/stats/")
        self.assertEqual(resp.status_code, 200)
        for key in ("current_streak", "best_streak", "today_done", "today_total",
                    "today_pct", "weekly", "monthly_rate", "fully_grown", "total_habits"):
            self.assertIn(key, resp.data)
        self.assertEqual(len(resp.data["weekly"]), 7)
        self.assertEqual(resp.data["total_habits"], 1)
        self.assertEqual(resp.data["best_streak"], 3)

    def test_months_always_returns_twelve(self):
        resp = self.client.get("/api/months/?year=2026")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(len(resp.data["months"]), 12)
        dec = resp.data["months"][11]
        self.assertEqual(dec["name"], "December")
        self.assertEqual(dec["season"], "Winter")
        self.assertEqual(dec["completions"], 3)
        self.assertEqual(dec["total_possible"], 31)
        jan = resp.data["months"][0]
        self.assertEqual(jan["season"], "Winter")
        self.assertEqual(jan["completions"], 0)
        self.assertEqual(jan["total_possible"], 0)  # habit did not exist in Jan
        self.assertEqual(self.client.get("/api/months/?year=abc").status_code, 400)


class SecurityTests(TestCase):
    """Rate limiting + password validators (security checklist 2026-12-25)."""

    def setUp(self):
        from django.core.cache import cache

        cache.clear()
        self.client = APIClient()

    def test_login_throttled_after_10_attempts_per_minute(self):
        make_user()
        for _ in range(10):
            resp = self.client.post(
                "/api/auth/login/",
                {"username": "pawan", "password": "wrong-pass"},
                format="json",
            )
            self.assertEqual(resp.status_code, 400)
        resp = self.client.post(
            "/api/auth/login/",
            {"username": "pawan", "password": "wrong-pass"},
            format="json",
        )
        self.assertEqual(resp.status_code, 429)

    def test_register_rejects_common_password(self):
        resp = self.client.post(
            "/api/auth/register/",
            {"username": "riko", "email": "riko@example.com",
             "password": "password123"},
            format="json",
        )
        self.assertEqual(resp.status_code, 400)

    def test_cors_is_allowlist_not_wildcard(self):
        from django.conf import settings

        self.assertFalse(getattr(settings, "CORS_ALLOW_ALL_ORIGINS", False))
        self.assertIn(
            "https://growly-seven-pi.vercel.app", settings.CORS_ALLOWED_ORIGINS
        )
