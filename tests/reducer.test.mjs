import test from "node:test";
import assert from "node:assert/strict";
import { gameActions, gameReducer } from "../lib/game/reducer.ts";
import { createSave, parseSave } from "../lib/game/save.ts";

import { report } from "../lib/game/report.ts";
test("reports first attempts for this week and ranks errors", () => {
  const g = game();
  g.actions.finishBattle(result);
  assert.equal(report(g.save, "2026-12-31").accuracy, 50);
  assert.equal(report(g.save, "2027-01-04").accuracy, null);
  assert.equal(
    report(g.save, "2026-12-31").practice[0].word.id,
    "hello.goodbye",
  );
  g.save.days["2026-12-28"].hits = 5;
  assert.equal(parseSave(JSON.stringify(g.save)), null);
});
function game() {
  let date = new Date(2026, 11, 28);
  const now = () => date;
  let state = { save: createSave(now) };
  const actions = gameActions(
    (action) => {
      state = gameReducer(state, action);
    },
    now,
    () => 0.5,
  );
  return {
    actions,
    get state() {
      return state;
    },
    get save() {
      return state.save;
    },
    nextDay() {
      date = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    },
  };
}

const result = {
  unitId: "hello",
  stage: 1,
  errors: 1,
  activeSec: 62,
  answers: [
    { wordId: "hello.hello", correct: true },
    { wordId: "hello.goodbye", correct: false },
  ],
};

test("learn, speak, score and claim a seeded sticker once, with immutable snapshots", () => {
  const g = game();
  const a = g.actions;
  const ids = ["hello.hello", "hello.goodbye", "hello.morning"];
  a.learnWords([...ids, ...ids, "missing"]);
  const before = g.save;
  for (let i = 0; i < 3; i++) a.recordSpeak(ids[0]);
  a.claimDaily();
  assert.equal(g.save.coins, 0);
  a.finishBattle(result);
  assert.equal(g.save.coins, 25);
  assert.equal(g.save.buddy.xp, 50);
  assert.equal(g.save.words[ids[0]].box, 1);
  assert.equal(g.save.words[ids[0]].spoken, 3);
  assert.equal(g.save.words[ids[1]].wrong, 1);
  assert.equal(before.words[ids[0]].spoken, 0);
  assert.equal(before.words[ids[0]].box, 0);
  a.claimDaily();
  a.claimDaily();
  assert.equal(g.state.stickerId, ids[1]);
  assert.equal(g.save.coins, 45);
  assert.deepEqual(g.save.days["2026-12-28"], {
    battles: 1,
    questions: 2,
    hits: 1,
    newWords: 3,
    speaks: 3,
    activeSec: 62,
    claimed: true,
  });
  assert.deepEqual(parseSave(JSON.stringify(g.save)), g.save);
  g.nextDay();
  a.learnWords(ids);
  assert.equal(g.save.days["2026-12-29"].newWords, 0);
  assert.equal(g.save.words[ids[0]].box, 1);
});

test("replays keep best stars, count plays, and equips require ownership", () => {
  const g = game();
  const a = g.actions;
  a.equip("🎀");
  assert.equal(g.save.buddy.equipped, null);
  a.finishBattle(result);
  a.finishBattle({ ...result, errors: 8 });
  assert.deepEqual(g.save.stages["hello:1"], {
    stars: 3,
    plays: 2,
    lastAt: "2026-12-28",
  });
  assert.equal(g.save.days["2026-12-28"].activeSec, 124);
  assert.equal(g.save.streak.current, 1);
  a.finishBattle(result);
  assert.equal(g.save.buddy.level, 2);
  a.equip("🎀");
  assert.equal(g.save.buddy.equipped, "🎀");
  a.equip(null);
  assert.equal(g.save.buddy.equipped, null);
});

test("weekly award adds 50 only once per week, including across a year boundary", () => {
  const g = game();
  for (let i = 0; i < 12; i++) {
    g.actions.finishBattle(result);
    const before = g.save.coins;
    g.actions.openWeekChest();
    g.actions.openWeekChest();
    assert.equal(g.save.coins - before, i === 4 || i === 11 ? 50 : 0);
    g.nextDay();
  }
  assert.equal(g.save.weekChest.weekKey, "2027-W01");
  assert.equal(g.save.streak.current, 12);
});

test("invalid imports leave progress intact, valid imports do not grant microphone or transfer photos", () => {
  const g = game();
  const a = g.actions;
  a.updateProfile({ buddyName: "熊熊", startIsland: "sky" });
  const before = g.save;
  assert.equal(a.importSave("{}"), false);
  assert.equal(g.save, before);
  const imported = {
    ...before,
    coins: 200,
    profile: { ...before.profile, speechConsent: true, hasPhoto: true },
  };
  assert.equal(a.importSave(JSON.stringify(imported)), true);
  assert.equal(g.save.coins, 200);
  assert.equal(g.save.profile.hasPhoto, false);
  assert.equal(g.save.profile.speechConsent, false);
  assert.equal(g.save.profile.startIsland, "sky");
  a.resetAll();
  assert.deepEqual(
    g.save,
    createSave(() => new Date(2026, 11, 28)),
  );
});

test("restored areas persist and never regress", () => {
  const g = game();
  g.actions.markAreaSeen("garden", 0.5);
  g.actions.markAreaSeen("garden", 0.25);
  g.actions.markAreaSeen("invalid", 1);
  g.actions.markAreaSeen("garden", Infinity);
  assert.deepEqual(g.save.seenAreas, { garden: 0.5 });
  assert.equal(parseSave(JSON.stringify(g.save)).seenAreas.garden, 0.5);
});
