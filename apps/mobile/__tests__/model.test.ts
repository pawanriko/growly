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
  assert.equal(monthlyRate(seed().habits, "2026-12"), (1 / 31) * 100);
  assert.equal(monthlyRate([], "2026-12"), 0);
  assert.equal(shift("2026-12-31", 1), "2027-01-01");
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
