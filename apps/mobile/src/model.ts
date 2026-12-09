// Growly core model — ported exactly from the web app (src/model.ts).
// Growth = completions in month / days in month * 100. Day 0 = seed only.
// Plants never die or shrink. No task classification: any plant, any habit.

export const KEY = "growly";

export const plants = [
  { id: "sunflower", name: "Sunflower", note: "A little sunshine" },
  { id: "rose", name: "Rose", note: "Beauty in patience" },
  { id: "mango", name: "Mango", note: "Sweet little wins" },
  { id: "tulsi", name: "Tulsi", note: "Rooted in wellness" },
  { id: "jasmine", name: "Jasmine", note: "Quietly flourishing" },
  { id: "money-plant", name: "Money plant", note: "Room to grow" },
  { id: "apple", name: "Apple", note: "The fruits of effort" },
  { id: "bargad", name: "Bargad", note: "Deep, lasting roots" },
  { id: "deodar", name: "Deodar", note: "Steady and strong" },
  { id: "amaltas", name: "Amaltas", note: "A golden tomorrow" },
  { id: "peepal", name: "Peepal", note: "Grow for a lifetime" },
] as const;

export type PlantId = (typeof plants)[number]["id"];

/** Long-term trees render larger in the garden (web parity: index > 6). */
export function isTree(plantId: PlantId): boolean {
  return plants.findIndex((p) => p.id === plantId) > 6;
}

export type Habit = {
  id: string;
  name: string;
  plantId: PlantId;
  createdAt: string;
  completions: string[];
  reminder?: string;
};

export type Data = { habits: Habit[]; theme: "light" | "dark" };

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function parseDay(s: string): Date {
  return new Date(s + "T12:00:00");
}

export function shift(s: string, n: number): string {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** The garden opens on December 2026; dates before 2 Dec 2026 clamp to it. */
export function appToday(): string {
  const now = new Date();
  return dateKey(now < new Date(2026, 11, 2) ? new Date(2026, 11, 2) : now);
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

export function count(h: Habit, month: string): number {
  return new Set(h.completions.filter((d) => d.startsWith(month))).size;
}

export function growth(h: Habit, month: string): number {
  return Math.min(100, (count(h, month) / daysInMonth(month)) * 100);
}

export function streak(dates: string[], today: string): number {
  const set = new Set(dates);
  let day = set.has(today) ? today : shift(today, -1);
  let result = 0;
  while (set.has(day)) {
    result++;
    day = shift(day, -1);
  }
  return result;
}

export function bestStreak(dates: string[]): number {
  const ds = [...new Set(dates)].sort();
  let best = 0;
  let n = 0;
  ds.forEach((d, i) => {
    n = i && shift(ds[i - 1], 1) === d ? n + 1 : 1;
    best = Math.max(best, n);
  });
  return best;
}

export function seed(): Data {
  return {
    theme: "light",
    habits: [
      {
        id: "walk",
        name: "Morning walk",
        plantId: "sunflower",
        createdAt: "2026-12-01T08:00:00",
        completions: [],
        reminder: "07:00",
      },
      {
        id: "read",
        name: "Read 10 pages",
        plantId: "tulsi",
        createdAt: "2026-12-01T08:00:00",
        completions: [],
        reminder: "20:00",
      },
      {
        id: "sugar",
        name: "No sugar",
        plantId: "rose",
        createdAt: "2026-12-01T08:00:00",
        completions: [],
      },
    ],
  };
}

/** Validate raw stored data the same way the web app's load() does. */
export function parseData(raw: unknown): Data {
  try {
    if (!raw || typeof raw !== "object") return seed();
    const data = raw as { habits?: unknown; theme?: unknown };
    if (!Array.isArray(data.habits)) return seed();
    return {
      theme: data.theme === "dark" ? "dark" : "light",
      habits: (data.habits as Habit[])
        .filter(
          (h) =>
            h &&
            typeof h.id === "string" &&
            typeof h.name === "string" &&
            typeof h.createdAt === "string" &&
            plants.some((p) => p.id === h.plantId) &&
            Array.isArray(h.completions),
        )
        .map((h) => {
          const completions = [
            ...new Set(
              h.completions.filter(
                (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && dateKey(parseDay(d)) === d,
              ),
            ),
          ];
          // v1.0-v1.1.1 accidentally shipped the three demo habits with one
          // fake completion, so a new garden started at 3.2% instead of Day 0.
          const legacyDemoIds = new Set(["walk", "read", "sugar"]);
          const isUntouchedLegacyDemo =
            legacyDemoIds.has(h.id) &&
            h.createdAt === "2026-12-01T08:00:00" &&
            completions.length === 1 &&
            completions[0] === "2026-12-01";
          return {
            ...h,
            completions: isUntouchedLegacyDemo ? [] : completions,
          };
        }),
    };
  } catch {
    return seed();
  }
}

/** Parse the AsyncStorage payload without ever throwing during an app update.
 * Older releases and interrupted writes can leave an invalid JSON string.
 * Startup must still reach the UI instead of terminating on JSON.parse. */
export function parseStoredData(raw: string | null): Data {
  if (!raw) return seed();
  try {
    return parseData(JSON.parse(raw));
  } catch {
    return seed();
  }
}

export function eligible(h: Habit, day: string): boolean {
  return h.createdAt.slice(0, 10) <= day;
}

/** Garden-wide monthly growth — the ONE definition used everywhere a month
 * percentage is shown (Stats "This month", the month cards, the month
 * view, the Stats header): distinct days in the month on which at least
 * one habit was watered, divided by the days in the month. A month with
 * check-ins on a single day is 1 / daysInMonth (3.2% for a 31-day month),
 * no matter how many habits were watered that day. */
export function monthlyRate(habits: Habit[], month: string): number {
  const days = new Set(
    habits.flatMap((h) => h.completions.filter((d) => d.startsWith(month))),
  );
  return (days.size / daysInMonth(month)) * 100;
}

/** Weekly chart counts for one day: the denominator is the total number of
 * habits, the same on every day of the week, so bars never read 0/3 on one
 * day and 0/8 on another. A habit can only be "done" on a day it was
 * actually watered, so the numerator stays honest. */
export function weekDayCount(
  habits: Habit[],
  day: string,
): { done: number; due: number } {
  return {
    done: habits.filter((h) => h.completions.includes(day)).length,
    due: habits.length,
  };
}

/** Growth-stage opacities for the three layered sprites (web Garden parity). */
export function stageOpacities(growthPercent: number): {
  sprout: number;
  young: number;
  full: number;
} {
  const g = growthPercent / 100;
  const sprout = 1 - Math.min(1, g / 0.22);
  const full = Math.max(0, (g - 0.45) / 0.55);
  return { sprout, young: (1 - sprout) * (1 - full), full };
}

/** Display scale for a plant at a growth fraction (web Garden parity). */
export function plantScale(growthPercent: number, plantId: PlantId): number {
  const g = growthPercent / 100;
  return (0.6 + 0.4 * Math.sqrt(g)) * (isTree(plantId) ? 1.3 : 1);
}
