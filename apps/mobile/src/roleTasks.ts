// Role-based predefined daily tasks — ported exactly from the web app
// (src/roleTasks.ts). Five daily habits per role. Tasks are added only once,
// never duplicated, and a deleted predefined task must never come back.

import { plants, type Habit } from "./model.ts";

export const roleTasks: Record<string, readonly string[]> = {
  Developer: [
    "Code for 1 hour",
    "Solve 1 DSA problem",
    "Make a GitHub commit",
    "Read one tech article",
    "Plan tomorrow's task",
  ],
  Student: [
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
  Other: [
    "Morning walk",
    "Read 10 pages",
    "Drink enough water",
    "Exercise or stretch",
    "Plan tomorrow",
  ],
};

export const roles = Object.keys(roleTasks);

export function addRoleTasks(
  habits: Habit[],
  role: string,
  today: string,
  createId: () => string = () =>
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
): Habit[] {
  const names = roleTasks[role];
  if (!names) return habits;
  const seen = new Set(habits.map((h) => h.name.trim().toLocaleLowerCase()));
  const additions: Habit[] = [];
  names.forEach((name, index) => {
    const key = name.toLocaleLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    additions.push({
      id: createId(),
      name,
      plantId: plants[index % plants.length].id,
      createdAt: today + "T12:00:00",
      completions: [],
    });
  });
  return [...habits, ...additions];
}
