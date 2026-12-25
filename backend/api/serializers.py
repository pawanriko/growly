from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .constants import AVATARS, PLANT_IDS, ROLES, THEMES
from .models import Completion, Habit, Profile


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["username", "email", "password"]

    def validate_password(self, value):
        # Enforce AUTH_PASSWORD_VALIDATORS (common/numeric/similarity),
        # not just the serializer min_length.
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
        )
        Profile.objects.get_or_create(user=user)
        return user


class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = Profile
        fields = [
            "username",
            "email",
            "display_name",
            "avatar",
            "theme",
            "role",
            "sound_on",
            "applied_roles",
        ]

    def validate_avatar(self, value):
        if value not in AVATARS:
            raise serializers.ValidationError(f"avatar must be one of {AVATARS}")
        return value

    def validate_theme(self, value):
        if value not in THEMES:
            raise serializers.ValidationError(f"theme must be one of {THEMES}")
        return value

    def validate_role(self, value):
        # "" is allowed: role not set yet ("I'll choose later").
        if value and value not in ROLES:
            raise serializers.ValidationError(f"role must be one of {ROLES}")
        return value


class HabitSerializer(serializers.ModelSerializer):
    completions = serializers.SerializerMethodField()
    growth = serializers.SerializerMethodField()

    class Meta:
        model = Habit
        fields = [
            "id",
            "name",
            "plant_id",
            "created_at",
            "reminder",
            "completions",
            "growth",
        ]
        read_only_fields = ["id", "completions", "growth"]

    def get_completions(self, habit):
        return sorted(c.date.isoformat() for c in habit.completions.all())

    def get_growth(self, habit):
        """Growth % in the habit's creation month's current view month.

        The mobile app computes per-month growth itself from `completions`;
        this field is a convenience: growth in the current calendar month.
        """
        from datetime import date

        from .utils import growth as growth_fn

        today = date.today()
        return round(
            growth_fn(habit.completion_dates(), today.year, today.month), 2
        )

    def validate_plant_id(self, value):
        if value not in PLANT_IDS:
            raise serializers.ValidationError(f"plant_id must be one of {PLANT_IDS}")
        return value

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("name must not be empty")
        return value.strip()


class ToggleSerializer(serializers.Serializer):
    date = serializers.DateField()

    def validate_date(self, value):
        from datetime import date as date_cls

        if value > date_cls.today():
            raise serializers.ValidationError("date must not be in the future")
        return value


class CompletionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Completion
        fields = ["date"]
