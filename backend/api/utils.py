"""Growth / streak math, ported 1:1 from the web app's model.ts.

Rules (do not change):
- growth(habit, month) = min(100, unique completions in month / days in month * 100)
- Day 0 (no completions) = seed only, i.e. growth 0.
- streak(dates, today): consecutive days ending today, or yesterday if
  today has no completion yet.
- best_streak: longest run of consecutive completion days.
- monthly_rate: total completions / (habits * days in month) * 100.
- Plants never die or shrink; a missed day simply adds no growth.
"""

import calendar
from datetime import date, timedelta


def days_in_month(year: int, month: int) -> int:
    return calendar.monthrange(year, month)[1]


def shift(day: date, n: int) -> date:
    return day + timedelta(days=n)


def count_in_month(completion_dates, year: int, month: int) -> int:
    """Unique completion days inside the given month (model.ts count)."""
    return len({d for d in completion_dates if d.year == year and d.month == month})


def growth(completion_dates, year: int, month: int) -> float:
    return min(100.0, count_in_month(completion_dates, year, month) / days_in_month(year, month) * 100)


def streak(completion_dates, today: date) -> int:
    dates = set(completion_dates)
    day = today if today in dates else shift(today, -1)
    result = 0
    while day in dates:
        result += 1
        day = shift(day, -1)
    return result


def best_streak(completion_dates) -> int:
    days = sorted(set(completion_dates))
    best = 0
    run = 0
    for i, d in enumerate(days):
        run = run + 1 if (i and shift(days[i - 1], 1) == d) else 1
        best = max(best, run)
    return best


def monthly_rate(habits_completions, year: int, month: int) -> float:
    """habits_completions: iterable of completion-date lists for one month."""
    habits_completions = list(habits_completions)
    if not habits_completions:
        return 0.0
    total = sum(count_in_month(c, year, month) for c in habits_completions)
    return total / (len(habits_completions) * days_in_month(year, month)) * 100
