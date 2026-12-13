import test from "node:test";
import assert from "node:assert/strict";
import { createSave } from "../lib/game/save.ts";
import { dueWords, isMastered, newWord, reviewWord } from "../lib/game/srs.ts";

test("new words start due today, then advance by 1/2/4/7/15 days and cap at box 5", () => {
  const today = "2026-12-30";
  let w = newWord(today);
  assert.equal(w.box, 0);
  assert.equal(w.due, today);
  for (const [i, due] of ["2026-12-31", "2027-01-01", "2027-01-03", "2027-01-06", "2027-01-14", "2027-01-14"].entries()) {
    w = reviewWord(w, true, today);
    assert.equal(w.box, Math.min(5, i + 1));
    assert.equal(w.due, due);
    assert.equal(w.correct, i + 1);
    assert.equal(isMastered(w), i >= 2);
    assert.equal(w.learnedAt, today);
  }
});

test("wrong answers drop two boxes, floor at zero and always return tomorrow", () => {
  const day = "2028-02-28";
  for (const box of [0, 1, 2, 3, 4, 5]) {
    const original = { ...newWord(day), box };
    const w = reviewWord(original, false, day);
    assert.equal(w.box, Math.max(0, box - 2));
    assert.equal(w.wrong, 1);
    assert.equal(w.due, "2028-02-29");
    assert.equal(original.box, box);
  }
});

test("due list excludes the current unit and future words, oldest first", () => {
  const s = createSave();
  s.words = {
    "fruit.apple": newWord("2026-11-01"), "hello.hello": newWord("2026-10-02"),
    "animals.dog": newWord("2026-11-02"), "fruit.pear": newWord("2026-10-31"),
  };
  assert.deepEqual(dueWords(s, "2026-11-01", "hello").map(w => w.id), ["fruit.pear", "fruit.apple"]);
});
