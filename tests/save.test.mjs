import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { SAVE_KEY, createSave, createWriter, loadSave, parseSave } from "../lib/game/save.ts";

const now = () => new Date(2026, 11, 31);
const storage = (entries = {}) => ({
  getItem: key => entries[key] ?? null,
  setItem: (key, value) => { entries[key] = value; },
});

test("fresh V3 state is independent, local and has speech recognition off", () => {
  const s = createSave(now);
  assert.equal(SAVE_KEY, "qiqi-english:save:v3");
  assert.equal(s.version, 3);
  assert.equal(s.weekChest.weekKey, "2026-W53");
  assert.deepEqual(s.profile, {
    onboarded: false, childName: "", buddyName: "Mimi", hasPhoto: false, difficulty: "little",
    dailyMinutes: 10, sound: true, speechRate: 0.85, speechConsent: false,
    unlockAll: false, startIsland: "sprout",
  });
  s.coins = 40;
  s.buddy.owned.push("🎀");
  assert.deepEqual(createSave(now).buddy.owned, []);
  assert.deepEqual(loadSave(now, storage({ [SAVE_KEY]: JSON.stringify(s) })).save, s);
  delete s.profile.startIsland;
  assert.equal(parseSave(JSON.stringify(s)).profile.startIsland, "sprout");
});

test("old keys trigger a notice without migration or writes", () => {
  for (const version of [1, 2]) {
    const key = "speaking-island:progress:v" + version;
    const entries = { [key]: "old data" };
    assert.deepEqual(loadSave(now, storage(entries)), { save: createSave(now), legacy: true, storageError: false });
    assert.deepEqual(entries, { [key]: "old data" });
  }
});

test("malformed, stale and invalid nested saves fall back without overwriting storage", () => {
  const s = createSave(now);
  const bad = [
    { version: 2 }, { profile: null }, { words: [] }, { words: { "fruit.pear": { box: 9 } } },
    { buddy: { ...s.buddy, level: 0 } }, { profile: { ...s.profile, speechConsent: "false" } },
    { profile: { ...s.profile, photo: "data:image/png;base64,..." } },
    { days: { "2026-02-30": { battles: 0, newWords: 0, speaks: 0, activeSec: 0, claimed: false } } },
  ];
  for (const raw of ["", "null", "{broken", "{}", ...bad.map(v => JSON.stringify({ ...s, ...v }))]) {
    const local = storage({ [SAVE_KEY]: raw });
    assert.equal(parseSave(raw), null);
    assert.deepEqual(loadSave(now, local), { save: s, legacy: false, storageError: true });
    assert.equal(local.getItem(SAVE_KEY), raw);
  }
});

test("denied reads and full storage degrade safely and a pending save can be retried", () => {
  const blocked = () => { throw new Error("denied"); };
  const local = { getItem: blocked, setItem: blocked };
  assert.equal(loadSave(now, local).storageError, true);
  const results = [];
  const writer = createWriter(ok => results.push(ok), local);
  writer.schedule(createSave(now));
  writer.flush();
  local.setItem = () => {};
  writer.flush();
  assert.deepEqual(results, [false, true]);
});

test("300ms debounce coalesces writes, flush persists immediately and only once", async () => {
  const local = storage();
  const results = [];
  const writer = createWriter(ok => results.push(ok), local);
  const s = createSave(now);
  writer.schedule(s);
  writer.schedule({ ...s, coins: 10 });
  assert.equal(local.getItem(SAVE_KEY), null);
  await wait(330);
  assert.equal(loadSave(now, local).save.coins, 10);
  writer.schedule({ ...s, coins: 20 });
  writer.flush();
  writer.flush();
  assert.equal(loadSave(now, local).save.coins, 20);
  assert.deepEqual(results, [true, true]);
});
