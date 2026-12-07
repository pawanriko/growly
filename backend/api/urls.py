from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register(r"habits", views.HabitViewSet, basename="habit")

urlpatterns = [
    path("health/", views.health, name="health"),
    path("meta/", views.meta, name="meta"),
    path("auth/register/", views.register, name="register"),
    path("auth/login/", views.login, name="login"),
    path("profile/", views.ProfileView.as_view(), name="profile"),
    path("habits/<uuid:habit_id>/toggle/", views.toggle_completion, name="toggle"),
    path("stats/", views.stats, name="stats"),
    path("months/", views.months, name="months"),
    path("", include(router.urls)),
]
