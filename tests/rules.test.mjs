import test from "node:test";
import assert from "node:assert/strict";
import { createSave } from "../lib/game/save.ts";
import { ALL_UNITS } from "../lib/curriculum.ts";
import { recommendedStage, addXp, battleRewards, hitDamage, isUnlocked } from "../lib/game/rules.ts";

test("stage, unit and island gates require at least one star from the prerequisite", () => {
  const s = createSave();
  assert.equal(isUnlocked(s, "hello", 1), true);
  for (const [key, id, stage] of [
    ["hello:1", "hello", 2], ["hello:2", "hello", 3],
    ["hello:3", "abc1", 1], ["body:3", "school", 1],
  ]) {
    s.stages[key] = { stars: 0 };
    assert.equal(isUnlocked(s, id, stage), false);
    s.stages[key].stars = 1;
    assert.equal(isUnlocked(s, id, stage), true);
  }
});

test("startIsland opens all earlier stages and just the starting stage without stars", () => {
  const s = createSave();
  s.profile.startIsland = "toyland";
  assert.ok(isUnlocked(s, "hello", 3));
  assert.ok(isUnlocked(s, "fruit", 2));
  assert.ok(isUnlocked(s, "classroom", 1));
  assert.ok(!isUnlocked(s, "classroom", 2));
  assert.ok(!isUnlocked(s, "room", 1));
  assert.ok(!isUnlocked(s, "family", 1));
  s.profile.unlockAll = true;
  assert.ok(isUnlocked(s, "myweek", 3));
  assert.ok(!isUnlocked(s, "unknown", 1));
  assert.deepEqual(s.stages, {});
});

test("reward boundaries, including unlimited errors and Boss bonuses", () => {
  for (const [errors, stars, coins, xp] of [
    [0, 3, 25, 50], [1, 3, 25, 50], [2, 2, 20, 40],
    [3, 2, 20, 40], [4, 1, 15, 30], [100, 1, 15, 30],
  ]) {
    for (const n of [1, 2]) assert.deepEqual(battleRewards(errors, n), { stars, coins, xp });
    assert.deepEqual(battleRewards(errors, 3), { stars, coins: coins * 2, xp: xp + 30 });
  }
});

test("level thresholds, overflow, consecutive outfits and no duplicates", () => {
  const buddy = createSave().buddy;
  assert.equal(addXp(buddy, 99).level, 1);
  assert.equal(addXp(buddy, 100).xp, 0);
  assert.deepEqual(addXp(buddy, 320), { level: 3, xp: 20, owned: ["🎀", "🕶️"], equipped: null });
  const high = addXp({ ...buddy, owned: ["🎀"] }, 3600);
  assert.equal(high.level, 9);
  assert.deepEqual(high.owned, ["🎀", "🕶️", "🎩", "👑", "🌟", "🦸", "🌈"]);
  assert.deepEqual(buddy.owned, []);
});

test("combo increases display only and the last correct hit always clears HP", () => {
  assert.deepEqual(hitDamage(10, 3, 3), { hp: 70, display: 15 });
  for (const count of [6, 7, 10, 12]) {
    assert.equal(hitDamage(count, 1, 1).hp, hitDamage(count, 1, 3).hp);
    assert.equal(hitDamage(count, count, count).hp, 0);
  }
});

test("recommend the first unfinished unlocked stage, starting with the selected book", () => {
  const s = createSave();
  assert.deepEqual(recommendedStage(s), { unitId: "hello", stage: 1 });
  s.stages["hello:1"] = { stars: 1 };
  assert.deepEqual(recommendedStage(s), { unitId: "hello", stage: 2 });
  s.profile.startIsland = "orchard";
  assert.deepEqual(recommendedStage(s), { unitId: "school", stage: 1 });
  for (const { unit } of ALL_UNITS) {
    for (const n of [1, 2, 3]) s.stages[`${unit.id}:${n}`] = { stars: 3 };
  }
  assert.deepEqual(recommendedStage(s), { unitId: "school", stage: 1 });
});
