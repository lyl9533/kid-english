import test from "node:test";
import assert from "node:assert/strict";
import { addDays, checkIn, dailyReady, isoWeek, localDate, weekProgress } from "../lib/game/daily.ts";
import { createSave } from "../lib/game/save.ts";

test("calendar uses local midnight and handles leap days and DST weekends", () => {
  assert.equal(localDate(() => new Date(2026, 0, 1, 0, 1)), "2026-01-01");
  assert.equal(localDate(() => new Date(2026, 11, 31, 23, 59)), "2026-12-31");
  assert.equal(addDays("2024-02-28", 2), "2024-03-01");
  assert.equal(addDays("2026-03-08", 1), "2026-03-09");
  assert.equal(addDays("2026-11-01", 1), "2026-11-02");
});

test("streak counts days once, crosses months and years, and preserves best on a gap", () => {
  let streak = createSave().streak;
  for (const day of ["2026-12-30", "2026-12-30", "2026-12-31", "2027-01-01"]) {
    streak = checkIn(streak, day);
  }
  assert.deepEqual(streak, { current: 3, best: 3, lastDay: "2027-01-01" });
  assert.deepEqual(checkIn(streak, "2027-01-03"), { current: 1, best: 3, lastDay: "2027-01-03" });
});

test("daily requires all three tasks and an unclaimed chest", () => {
  const stats = { battles: 1, newWords: 3, speaks: 3, claimed: false };
  assert.ok(dailyReady(stats));
  for (const patch of [{ battles: 0 }, { newWords: 2 }, { speaks: 2 }, { claimed: true }]) {
    assert.ok(!dailyReady({ ...stats, ...patch }));
  }
});

test("week 53 crosses New Year, requires five distinct battle days and resets on Monday", () => {
  const s = createSave();
  assert.equal(isoWeek("2027-01-03"), "2026-W53");
  assert.equal(isoWeek("2027-01-04"), "2027-W01");
  assert.equal(isoWeek("2025-12-29"), "2026-W01");
  for (let i = 0; i < 6; i++) s.days[addDays("2026-12-27", i)] = { battles: 3 };
  assert.equal(weekProgress(s, "2026-12-31").days, 4);
  assert.ok(!weekProgress(s, "2026-12-31").ready);
  assert.ok(weekProgress(s, "2027-01-01").ready);
  s.weekChest = { weekKey: "2026-W53", opened: true };
  assert.ok(!weekProgress(s, "2027-01-03").ready);
  assert.deepEqual(weekProgress(s, "2027-01-04"), { weekKey: "2027-W01", days: 0, ready: false, opened: false });
});
