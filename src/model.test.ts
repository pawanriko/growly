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
} from "./model.ts";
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
