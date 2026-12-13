import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ISLANDS, ALL_UNITS, WORD_INDEX, buildDialogs, findUnit } from "../lib/curriculum.ts";

test("five islands, 32 distinct units and stable, globally unique word ids", () => {
  assert.deepEqual(ISLANDS.map(i => i.id), ["sprout", "orchard", "toyland", "village", "sky"]);
  assert.deepEqual(ISLANDS.map(i => i.units.length), [8, 6, 6, 6, 6]);
  assert.equal(new Set(ALL_UNITS.map(({ unit }) => unit.id)).size, 32);
  let count = 0;
  for (const entry of ALL_UNITS) {
    const { unit } = entry;
    assert.equal(findUnit(unit.id), entry);
    assert.ok(unit.words.length >= 4 && unit.patterns.length >= 1, unit.id);
    for (const word of unit.words) {
      const [unitId, slug, ...rest] = word.id.split(".");
      assert.equal(unitId, unit.id);
      assert.ok(slug && !rest.length && word.en && word.zh && word.emoji);
      assert.equal(WORD_INDEX.get(word.id), word);
      count++;
      if (word.audio) {
        assert.equal(unit.id, "fruit");
        assert.ok(existsSync("public" + word.audio));
      }
    }
  }
  assert.equal(WORD_INDEX.size, count);
});

test("letter cards cover A to Z with pronunciation and big glyphs", () => {
  const letters = ALL_UNITS.flatMap(({ unit }) => unit.letters ? unit.words : []);
  assert.ok(letters.every(w => w.big && w.say));
  assert.equal(letters.map(w => w.big).join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
});

test("all dialog templates expand with at least two distinct wrong answers", () => {
  for (const { unit } of ALL_UNITS) {
    const dialogs = buildDialogs(unit);
    assert.ok(dialogs.length, unit.id);
    for (const d of dialogs) {
      assert.ok(d.q && d.show && d.wrong.length >= 2, unit.id);
      const answers = [d.answer, ...d.wrong];
      assert.ok(answers.every(a => a.emoji && a.text && !a.text.includes("{w}")));
      assert.equal(new Set(answers.map(a => a.text)).size, answers.length);
    }
  }
});
