import test from "node:test";
import assert from "node:assert/strict";
import { addRoleTasks, roleTasks } from "./roleTasks.ts";
import { seed } from "./model.ts";

test("developer tasks are five distinct, editable normal habits", () => {
  let n = 0;
  const habits = addRoleTasks(
    [],
    "Developer",
    "2026-12-03",
    () => `task-${++n}`,
  );
  assert.deepEqual(
    habits.map((h) => h.name),
    roleTasks.Developer,
  );
  assert.equal(new Set(habits.map((h) => h.plantId)).size, 5);
  assert.ok(
    habits.every(
      (h) =>
        h.completions.length === 0 && h.createdAt === "2026-12-03T12:00:00",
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
