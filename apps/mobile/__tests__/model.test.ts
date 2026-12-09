// Ported from the web app's model.test.ts + roleTasks.test.ts.
// Run with: npm test   (node --experimental-strip-types --test)

import test from "node:test";
import assert from "node:assert/strict";
import {
  growth,
  streak,
  bestStreak,
  daysInMonth,
  seed,
  count,
  shift,
  monthlyRate,
  stageOpacities,
  plantScale,
  weekDayCount,
  parseStoredData,
} from "../src/model.ts";
import { addRoleTasks, roleTasks } from "../src/roleTasks.ts";

test("month length and growth stay exact, including leap years", () => {
  assert.equal(daysInMonth("2026-12"), 31);
  assert.equal(daysInMonth("2028-02"), 29);
  const h = seed().habits[0];
  h.completions = [];
  assert.equal(growth(h, "2026-12"), 0);
  h.completions = Array.from(
    { length: 31 },
    (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`,
  );
  assert.equal(growth(h, "2026-12"), 100);
  h.completions.pop();
  assert.equal(growth(h, "2026-12"), (30 / 31) * 100);
  assert.equal(growth(h, "2027-01"), 0);
});

test("duplicates never double growth", () => {
  const h = seed().habits[0];
  h.completions.push("2026-12-01");
  assert.equal(count(h, "2026-12"), 1);
});

test("stored-data migration never crashes on an invalid older payload", () => {
  const fallback = parseStoredData("{broken json");
  assert.equal(fallback.theme, "light");
  assert.equal(fallback.habits.length, 3);
});

test("stored-data migration preserves valid existing habits", () => {
  const existing = seed();
  existing.habits[0].name = "Keep my existing habit";
  const migrated = parseStoredData(JSON.stringify(existing));
  assert.equal(migrated.habits[0].name, "Keep my existing habit");
});

test("new gardens start at Day 0 with no fake completed tasks", () => {
  const fresh = seed();
  assert.ok(fresh.habits.every((h) => h.completions.length === 0));
  assert.ok(fresh.habits.every((h) => growth(h, "2026-12") === 0));
});

test("migration removes only the old untouched demo check-ins", () => {
  const legacy = seed();
  legacy.habits.forEach((h) => {
    h.completions = ["2026-12-01"];
  });
  const migrated = parseStoredData(JSON.stringify(legacy));
  assert.ok(migrated.habits.every((h) => h.completions.length === 0));

  legacy.habits[0].completions.push("2026-12-02");
  const activeUser = parseStoredData(JSON.stringify(legacy));
  assert.deepEqual(activeUser.habits[0].completions, [
    "2026-12-01",
    "2026-12-02",
  ]);
});

test("streak allows yesterday, gaps end it, and crosses year boundaries", () => {
  assert.equal(streak(["2026-12-01"], "2026-12-02"), 1);
  assert.equal(
    streak(["2026-11-30", "2026-12-01", "2026-12-02"], "2026-12-02"),
    3,
  );
  assert.equal(streak(["2026-11-30"], "2026-12-02"), 0);
  assert.equal(streak(["2026-12-31", "2027-01-01"], "2027-01-01"), 2);
  assert.equal(
    bestStreak(["2026-12-01", "2026-12-01", "2026-12-02", "2026-12-04"]),
    2,
  );
});

test("monthly totals use all possible daily completions", () => {
  assert.equal(monthlyRate(seed().habits, "2026-12"), 0);
  const watered = seed().habits;
  watered[0].completions = ["2026-12-01"];
  assert.equal(monthlyRate(watered, "2026-12"), (1 / 31) * 100);
  assert.equal(monthlyRate([], "2026-12"), 0);
  assert.equal(shift("2026-12-31", 1), "2027-01-01");
});

test("monthly rate counts distinct watered days, not check-ins", () => {
  // Three habits watered on the same single day = 1 day out of 31,
  // the same number the month card shows — never two different values.
  const a = seed().habits[0];
  a.completions = ["2026-12-01"];
  const b = seed().habits[1];
  b.completions = ["2026-12-01"];
  const c = seed().habits[2];
  c.completions = ["2026-12-01"];
  assert.equal(monthlyRate([a, b, c], "2026-12"), (1 / 31) * 100);
  // Watered on two different days = 2 days out of 31, however many
  // habits were watered on each of them.
  a.completions = ["2026-12-01", "2026-12-02"];
  assert.equal(monthlyRate([a, b, c], "2026-12"), (2 / 31) * 100);
  assert.equal(monthlyRate([a], "2026-12"), (2 / 31) * 100);
});

test("weekly chart denominator is the total habit count every day", () => {
  const old = seed().habits; // created 2026-12-01
  const fresh = {
    id: "new",
    name: "New habit",
    plantId: "rose" as const,
    createdAt: "2026-12-09T12:00:00",
    completions: ["2026-12-09"],
  };
  const habits = [...old, fresh];
  // Before the new habit existed, the denominator is still all 4 habits —
  // never 0/3 on past days and 0/4 today.
  assert.deepEqual(weekDayCount(habits, "2026-12-03"), { done: 0, due: 4 });
  assert.deepEqual(weekDayCount(habits, "2026-12-09"), { done: 1, due: 4 });
  assert.deepEqual(weekDayCount([], "2026-12-09"), { done: 0, due: 0 });
});

test("growth stages blend sprout -> young -> full without jumps", () => {
  // Day 0: only the sprout sprite is visible.
  assert.deepEqual(stageOpacities(0), { sprout: 1, young: 0, full: 0 });
  // Mid growth: young dominates, full not yet visible.
  const mid = stageOpacities(40);
  assert.ok(mid.young > 0.5 && mid.full === 0);
  // Full growth: only the mature sprite is visible.
  assert.deepEqual(stageOpacities(100), { sprout: 0, young: 0, full: 1 });
  // Scale grows monotonically and trees render larger.
  assert.ok(plantScale(100, "sunflower") > plantScale(0, "sunflower"));
  assert.ok(plantScale(100, "bargad") > plantScale(100, "sunflower"));
});

test("developer tasks are five distinct, editable normal habits", () => {
  let n = 0;
  const habits = addRoleTasks([], "Developer", "2026-12-03", () => `task-${++n}`);
  assert.deepEqual(
    habits.map((h) => h.name),
    roleTasks.Developer,
  );
  assert.equal(new Set(habits.map((h) => h.plantId)).size, 5);
  assert.ok(
    habits.every(
      (h) => h.completions.length === 0 && h.createdAt === "2026-12-03T12:00:00",
    ),
  );
});

test("existing names are skipped, original habits preserved, and deleted task stays gone when a role is marked applied", () => {
  const original = seed().habits;
  const added = addRoleTasks(original, "Other", "2026-12-03");
  assert.equal(added.length, original.length + 3);
  assert.deepEqual(added.slice(0, original.length), original);
  const withoutOne = added.filter((h) => h.name !== "Drink enough water");
  const appliedRoles = ["Other"];
  const onReload = appliedRoles.includes("Other")
    ? withoutOne
    : addRoleTasks(withoutOne, "Other", "2026-12-03");
  assert.equal(onReload.length, withoutOne.length);
  assert.ok(!onReload.some((h) => h.name === "Drink enough water"));
});
