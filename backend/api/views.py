import calendar
from datetime import date, timedelta

from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import generics, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes, throttle_scope
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.response import Response

from .constants import PLANT_IDS, PLANT_TYPES, ROLE_TASKS, ROLES, season_for
from .models import Completion, Habit, Profile
from .serializers import (
    HabitSerializer,
    ProfileSerializer,
    RegisterSerializer,
    ToggleSerializer,
    UserSerializer,
)
from .utils import best_streak, count_in_month, days_in_month, monthly_rate, streak


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok"})


@api_view(["GET"])
@permission_classes([AllowAny])
def meta(request):
    """Static Growly domain data for the mobile app (plants, roles, tasks)."""
    return Response(
        {
            "plants": [
                {"id": pid, "type": PLANT_TYPES[pid]} for pid in PLANT_IDS
            ],
            "roles": ROLES,
            "role_tasks": ROLE_TASKS,
        }
    )


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([ScopedRateThrottle])
@throttle_scope("register")
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    token, _ = Token.objects.get_or_create(user=user)
    return Response(
        {"token": token.key, "user": UserSerializer(user).data},
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([ScopedRateThrottle])
@throttle_scope("login")
def login(request):
    username = request.data.get("username", "")
    password = request.data.get("password", "")
    # authenticate() runs a dummy hash for unknown usernames, so the
    # response time does not reveal whether the account exists, and it
    # refuses inactive accounts.
    user = authenticate(request, username=username, password=password)
    if user is None:
        return Response(
            {"detail": "Invalid username or password."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "user": UserSerializer(user).data})


class ProfileView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/profile/ — the caller's own profile.

    PATCHing `role` never auto-adds or deletes habits; the mobile app shows
    the "Add daily tasks for {role}?" offer and creates habits itself.
    """

    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        profile, _ = Profile.objects.get_or_create(user=self.request.user)
        return profile


class HabitViewSet(viewsets.ModelViewSet):
    serializer_class = HabitSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Habit.objects.filter(user=self.request.user).prefetch_related(
            "completions"
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def toggle_completion(request, habit_id):
    """POST /api/habits/{id}/toggle/ {date} — tick/untick one day.

    Idempotent in effect: calling twice with the same date returns to the
    original state (toggle on, then off).
    """
    try:
        habit = Habit.objects.get(id=habit_id, user=request.user)
    except Habit.DoesNotExist:
        return Response({"detail": "Habit not found."}, status=status.HTTP_404_NOT_FOUND)
    serializer = ToggleSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    day = serializer.validated_data["date"]
    existing = Completion.objects.filter(habit=habit, date=day).first()
    if existing:
        existing.delete()
        done = False
    else:
        Completion.objects.create(habit=habit, date=day)
        done = True
    return Response({**HabitSerializer(habit).data, "toggled_date": day.isoformat(), "done": done})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def stats(request):
    """GET /api/stats/ — streaks, today, weekly graph, monthly rate, fully grown.

    Mirrors the web app: streak = consecutive days ending today (or
    yesterday); best_streak = longest run; fully_grown = number of
    (habit, month) pairs completed every day of that month.
    """
    today = date.today()
    habits = list(
        Habit.objects.filter(user=request.user).prefetch_related("completions")
    )
    all_dates = [d for h in habits for d in h.completion_dates()]
    eligible_today = [h for h in habits if h.created_at.date() <= today]
    done_today = sum(1 for h in eligible_today if today in h.completion_dates())
    weekly = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        eligible = [h for h in habits if h.created_at.date() <= day]
        weekly.append(
            {
                "date": day.isoformat(),
                "done": sum(1 for h in eligible if day in h.completion_dates()),
                "total": len(eligible),
            }
        )
    fully = 0
    for h in habits:
        for month_key in {d.strftime("%Y-%m") for d in h.completion_dates()}:
            y, m = (int(x) for x in month_key.split("-"))
            if count_in_month(h.completion_dates(), y, m) == days_in_month(y, m):
                fully += 1
    return Response(
        {
            "current_streak": streak(all_dates, today),
            "best_streak": best_streak(all_dates),
            "today_done": done_today,
            "today_total": len(eligible_today),
            "today_pct": round(
                done_today / len(eligible_today) * 100, 2
            )
            if eligible_today
            else 0.0,
            "weekly": weekly,
            "monthly_rate": round(
                monthly_rate(
                    [h.completion_dates() for h in habits], today.year, today.month
                ),
                2,
            ),
            "fully_grown": fully,
            "total_habits": len(habits),
        }
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def months(request):
    """GET /api/months/?year=2026 — 12 monthly garden summaries.

    Every month is returned, including months with no activity (they show
    their season visual, never a blank card — same rule as the web app).
    """
    try:
        year = int(request.query_params.get("year", date.today().year))
    except ValueError:
        return Response(
            {"detail": "year must be an integer."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not 2000 <= year <= 2100:
        return Response(
            {"detail": "year must be between 2000 and 2100."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    habits = list(
        Habit.objects.filter(user=request.user).prefetch_related("completions")
    )
    out = []
    for m in range(1, 13):
        last_day = date(year, m, days_in_month(year, m))
        eligible = [h for h in habits if h.created_at.date() <= last_day]
        completions = sum(count_in_month(h.completion_dates(), year, m) for h in eligible)
        total_possible = len(eligible) * days_in_month(year, m)
        season = season_for(m)
        out.append(
            {
                "month": f"{year}-{m:02d}",
                "name": calendar.month_name[m],
                "season": season["name"],
                "season_image": season["image"],
                "completions": completions,
                "total_possible": total_possible,
                "pct": round(completions / total_possible * 100, 2)
                if total_possible
                else 0.0,
                "habits": len(eligible),
            }
        )
    return Response({"year": year, "months": out})

