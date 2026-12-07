"""Growly domain constants.

Mirrored exactly from the web app so the API and the app agree:
- plants: ~/workspace/projects/growly/src/model.ts
- roles / role tasks: ~/workspace/projects/growly/src/roleTasks.ts
- themes / avatars: ~/workspace/projects/growly/src/Startup.tsx
"""

PLANTS = [
    ("sunflower", "Sunflower", "monthly"),
    ("rose", "Rose", "monthly"),
    ("mango", "Mango", "monthly"),
    ("tulsi", "Tulsi", "monthly"),
    ("jasmine", "Jasmine", "monthly"),
    ("money-plant", "Money Plant", "monthly"),
    ("apple", "Apple", "monthly"),
    ("bargad", "Bargad", "long-term"),
    ("deodar", "Deodar", "long-term"),
    ("amaltas", "Amaltas", "long-term"),
    ("peepal", "Peepal", "long-term"),
]
PLANT_IDS = [p[0] for p in PLANTS]
PLANT_TYPES = {p[0]: p[2] for p in PLANTS}

THEMES = ["light", "dark", "dawn", "mist"]
THEME_LABELS = {
    "light": "Daylight",
    "dark": "Moonlight",
    "dawn": "Dawn",
    "mist": "Mist",
}

AVATARS = ["sprout", "flower", "fox", "cat", "frog", "bird"]

ROLES = [
    "Developer",
    "Student",
    "Finance student",
    "Business student",
    "Content creator",
    "Other",
]

# Exact predefined daily tasks per role (roleTasks.ts). The backend exposes
# them read-only via /api/role-tasks/ so the mobile app can offer them when a
# role is set in Profile. The backend NEVER auto-adds or deletes habits on a
# role change — the app owns that offer, and deleted tasks must never return.
ROLE_TASKS = {
    "Developer": [
        "Code for 1 hour",
        "Solve 1 DSA problem",
        "Make a GitHub commit",
        "Read one tech article",
        "Plan tomorrow's task",
    ],
    "Student": [
        "Study for 1 hour",
        "Revise today's class notes",
        "Practice 10 questions",
        "Read 10 pages",
        "Plan tomorrow's study",
    ],
    "Finance student": [
        "Study finance for 1 hour",
        "Track today's expenses",
        "Practice 10 numericals",
        "Read one finance article",
        "Review my budget",
    ],
    "Business student": [
        "Study business for 1 hour",
        "Read one business case or article",
        "Practice 10 questions",
        "Note one business idea",
        "Plan tomorrow",
    ],
    "Content creator": [
        "Create one post or reel draft",
        "Edit today's content",
        "Post on social media",
        "Reply to comments",
        "Note 3 content ideas",
    ],
    "Other": [
        "Morning walk",
        "Read 10 pages",
        "Drink enough water",
        "Exercise or stretch",
        "Plan tomorrow",
    ],
}


def season_for(month_number: int):
    """Month -> season, mirroring shared.tsx seasonFor.

    Jan-Feb + Dec = Winter, Mar-May = Spring, Jun-Aug = Summer,
    Sep-Nov = Autumn. The image index matches the web app's season-*.webp.
    """
    if month_number <= 2 or month_number == 12:
        return {"name": "Winter", "image": 0}
    if month_number <= 5:
        return {"name": "Spring", "image": 1}
    if month_number <= 8:
        return {"name": "Summer", "image": 2}
    return {"name": "Autumn", "image": 3}
