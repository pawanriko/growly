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
export type Habit = {
  id: string;
  name: string;
  plantId: PlantId;
  createdAt: string;
  completions: string[];
  reminder?: string;
};
export type Data = { habits: Habit[]; theme: "light" | "dark" };
export function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function parseDay(s: string) {
  return new Date(s + "T12:00:00");
}
export function shift(s: string, n: number) {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
export function appToday() {
  const now = new Date();
  return dateKey(now < new Date(2026, 11, 2) ? new Date(2026, 11, 2) : now);
}
export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}
export function count(h: Habit, month: string) {
  return new Set(h.completions.filter((d) => d.startsWith(month))).size;
}
export function growth(h: Habit, month: string) {
  return Math.min(100, (count(h, month) / daysInMonth(month)) * 100);
}
export function streak(dates: string[], today: string) {
  const set = new Set(dates);
  let day = set.has(today) ? today : shift(today, -1);
  let result = 0;
  while (set.has(day)) {
    result++;
    day = shift(day, -1);
  }
  return result;
}
export function bestStreak(dates: string[]) {
  const ds = [...new Set(dates)].sort();
  let best = 0,
    n = 0;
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
        completions: ["2026-12-01"],
        reminder: "07:00",
      },
      {
        id: "read",
        name: "Read 10 pages",
        plantId: "tulsi",
        createdAt: "2026-12-01T08:00:00",
        completions: ["2026-12-01"],
        reminder: "20:00",
      },
      {
        id: "sugar",
        name: "No sugar",
        plantId: "rose",
        createdAt: "2026-12-01T08:00:00",
        completions: ["2026-12-01"],
      },
    ],
  };
}
export function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seed();
    const data = JSON.parse(raw);
    if (!Array.isArray(data.habits)) return seed();
    return {
      theme: data.theme === "dark" ? "dark" : "light",
      habits: data.habits
        .filter(
          (h: Habit) =>
            h &&
            typeof h.id === "string" &&
            typeof h.name === "string" &&
            typeof h.createdAt === "string" &&
            plants.some((p) => p.id === h.plantId) &&
            Array.isArray(h.completions),
        )
        .map((h: Habit) => ({
          ...h,
          completions: [
            ...new Set(
              h.completions.filter(
                (d) =>
                  /^\d{4}-\d{2}-\d{2}$/.test(d) && dateKey(parseDay(d)) === d,
              ),
            ),
          ],
        })),
    };
  } catch {
    return seed();
  }
}
export function eligible(h: Habit, day: string) {
  return h.createdAt.slice(0, 10) <= day;
}
export function monthlyRate(habits: Habit[], month: string) {
  return habits.length
    ? (habits.reduce((n, h) => n + count(h, month), 0) /
        (habits.length * daysInMonth(month))) *
        100
    : 0;
}
