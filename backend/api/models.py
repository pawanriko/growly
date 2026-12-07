import uuid

from django.conf import settings
from django.db import models

from .constants import AVATARS, PLANT_IDS, ROLES, THEMES


class Profile(models.Model):
    """Per-user Growly profile: display name, avatar, theme, role, sound."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile"
    )
    display_name = models.CharField(max_length=100, blank=True, default="")
    avatar = models.CharField(
        max_length=20, choices=[(a, a) for a in AVATARS], default="sprout"
    )
    theme = models.CharField(
        max_length=20, choices=[(t, t) for t in THEMES], default="light"
    )
    # Empty string = role not set yet ("I'll choose later").
    role = models.CharField(
        max_length=30, choices=[(r, r) for r in ROLES], blank=True, default=""
    )
    sound_on = models.BooleanField(default=False)
    # Roles whose predefined tasks have already been offered/applied, so the
    # app never re-adds a deleted predefined task on reload (roleTasks rule).
    applied_roles = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Profile({self.user.username})"


class Habit(models.Model):
    """One habit = one plant in the garden."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="habits"
    )
    name = models.CharField(max_length=200)
    plant_id = models.CharField(
        max_length=20, choices=[(p, p) for p in PLANT_IDS]
    )
    created_at = models.DateTimeField()
    reminder = models.TimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"Habit({self.user.username}: {self.name})"

    def completion_dates(self):
        return [c.date for c in self.completions.all()]


class Completion(models.Model):
    """One ticked day for one habit. Unique per (habit, date)."""

    habit = models.ForeignKey(
        Habit, on_delete=models.CASCADE, related_name="completions"
    )
    date = models.DateField()

    class Meta:
        unique_together = [("habit", "date")]
        ordering = ["date"]

    def __str__(self):
        return f"Completion({self.habit.name} {self.date})"
