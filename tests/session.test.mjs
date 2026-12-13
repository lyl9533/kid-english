import test from "node:test";
import assert from "node:assert/strict";
import { ALL_UNITS, findUnit } from "../lib/curriculum.ts";
import { createSave } from "../lib/game/save.ts";
import { buildSession } from "../lib/game/session.ts";
import { newWord } from "../lib/game/srs.ts";
import { seededRng, shuffle } from "../lib/game/random.ts";

const now = () => new Date(2026, 11, 31, 23, 59);
const save = createSave(now);

test("seeded shuffle and session generation are reproducible without mutating inputs", () => {
  const items = [1, 2, 3, 4, 5];
  assert.deepEqual(shuffle(items, seededRng(7)), shuffle(items, seededRng(7)));
  assert.deepEqual(items, [1, 2, 3, 4, 5]);
  const unit = findUnit("abc1").unit;
  const before = structuredClone(unit);
  const run = seed => buildSession(unit, 3, save, "big", seededRng(seed), now);
  assert.deepEqual(run(23), run(23));
  assert.notDeepEqual(run(23), run(24));
  assert.deepEqual(unit, before);
  assert.deepEqual(save, createSave(now));
});

test("learning cards split odd decks, include one pattern on stage 2 and all words for Boss", () => {
  for (const { unit } of ALL_UNITS) {
    const [a, b, c] = [1, 2, 3].map(n => buildSession(unit, n, save, "little", seededRng(2), now).cards);
    assert.equal(a.length, Math.ceil(unit.words.length / 2));
    assert.deepEqual(b.at(-1), { kind: "pattern", pattern: unit.patterns[0] });
    assert.deepEqual([...a, ...b.slice(0, -1)], c);
    assert.deepEqual(c.map(card => card.word), unit.words);
  }
});

function checkQueue(unit, stage, difficulty, questions) {
  const big = difficulty === "big";
  const context = [unit.id, stage, difficulty].join("/");
  const kinds = questions.map(q => q.kind);
  if (stage === 1) assert.ok(!kinds.includes("talk"));
  if (stage === 2) assert.ok(kinds.filter(k => k === "talk").length >= 2);
  assert.equal(kinds.includes("bubble"), !!unit.letters || (big && stage > 1));
  if (stage === 3) {
    assert.equal(kinds.at(-1), big ? "speak" : "listen");
    if (big) assert.equal(questions.at(-1).sentence, unit.patterns[0].en);
  }

  let last;
  for (const [i, q] of questions.entries()) {
    assert.ok(i < 2 || q.kind !== kinds[i - 1] || q.kind !== kinds[i - 2], context);
    let target = q.word?.en;
    if (q.kind === "listen") {
      assert.equal(q.options.length, big ? 4 : 3);
      assert.ok(q.options.includes(q.word));
      assert.equal(new Set(q.options.map(w => w.big ?? w.emoji)).size, q.options.length);
    } else if (q.kind === "talk") {
      assert.equal(q.options.length, big ? 3 : 2);
      assert.ok(q.options.includes(q.dialog.answer));
      assert.equal(new Set(q.options.map(o => o.text)).size, q.options.length);
      target = unit.words.find(w => (w.big ?? w.emoji) === q.dialog.answer.emoji)?.en;
    } else if (q.kind === "bubble") {
      assert.equal(q.options.length, unit.letters ? 4 : 5);
      assert.equal(new Set(q.options).size, q.options.length);
      assert.ok(q.options.includes(q.target) && q.say);
      const word = unit.words.find(w => unit.letters ? w.big === q.target : q.prompt.endsWith(w.en + "!"));
      assert.ok(word, q.prompt);
      assert.equal(q.target, word.en[0].toUpperCase());
      target = word.en;
    } else {
      assert.equal(q.kind, "speak");
    }
    if (target) assert.notEqual(target, last, context);
    last = target;
  }
}

test("all 192 unit/stage/difficulty combinations satisfy counts, spacing and skill rules", () => {
  for (const { unit } of ALL_UNITS) {
    for (const stage of [1, 2, 3]) {
      for (const difficulty of ["little", "big"]) {
        for (let seed = 0; seed < 12; seed++) {
          const { questions } = buildSession(unit, stage, save, difficulty, seededRng(seed), now);
          assert.equal(questions.length, [0, 6, 7, 10][stage]);
          checkQueue(unit, stage, difficulty, questions);
        }
      }
    }
  }
});

test("up to two due listening questions are inserted from other units before the finale", () => {
  const s = createSave(now);
  s.words["fruit.pear"] = newWord("2026-10-02");
  s.words["room.bed"] = newWord("2027-01-01");
  const unit = findUnit("fruit").unit;
  const run = () => buildSession(unit, 2, s, "little", seededRng(7), now).questions;
  assert.equal(run().length, 7);
  s.words["abc1.a"] = newWord("2026-12-31");
  assert.equal(run().length, 8);
  s.words["hello.hello"] = newWord("2026-12-29");
  s.words["colours.red"] = newWord("2026-12-30");
  const review = run().filter(q => q.word && !unit.words.includes(q.word));
  assert.deepEqual(review.map(q => q.word.id).sort(), ["colours.red", "hello.hello"]);
  assert.ok(review.every(q => q.kind === "listen"));
  for (const { unit: u } of ALL_UNITS) {
    for (const difficulty of ["little", "big"]) {
      for (const stage of [1, 2, 3]) {
        const { questions } = buildSession(u, stage, s, difficulty, seededRng(11), now);
        assert.equal(questions.length, [0, 6, 7, 10][stage] + 2);
        checkQueue(u, stage, difficulty, questions);
      }
    }
  }
});

test("homonyms across units do not cause consecutive repeats or block unrelated reviews", () => {
  const s = createSave(now);
  s.words = {
    "numbers.one": newWord("2026-12-01"),
    "numbers.two": newWord("2026-12-02"),
    "fruit.apple": newWord("2026-12-03"),
    "school.pen": newWord("2026-12-04"),
  };
  const unit = findUnit("count5").unit;
  for (let seed = 0; seed < 50; seed++) {
    const { questions } = buildSession(unit, 1, s, "little", seededRng(seed), now);
    assert.equal(questions.length, 8);
    checkQueue(unit, 1, "little", questions);
  }
});

test("unavailable dialogue falls back to listening without three of a kind", () => {
  const unit = { ...findUnit("hello").unit, dialogs: [] };
  const { questions } = buildSession(unit, 3, save, "little", () => 0, now);
  assert.equal(questions.length, 10);
  assert.ok(!questions.some(q => q.kind === "talk"));
  checkQueue(unit, 3, "little", questions);
});
