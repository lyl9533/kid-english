import test from "node:test";
import assert from "node:assert/strict";
import { WORD_INDEX } from "../lib/curriculum.ts";
import { matchSentence, matchWord, normalize } from "../lib/audio/match.ts";

test("normalize punctuation, case, whitespace and both apostrophe styles", () => {
  assert.equal(normalize("  IT’S   a T-shirt! "), "its a t shirt");
  assert.equal(normalize("Mimi’s"), normalize("MIMI'S"));
});

test("any alternative may supply an alias, short letters or a compact phrase", () => {
  assert.ok(matchWord(["plum", "A pair, please!"], WORD_INDEX.get("fruit.pear")));
  assert.ok(matchWord(["t shirt"], WORD_INDEX.get("clothes.tshirt")));
  assert.ok(matchWord(["my tshirt"], { en: "T-shirt" }));
  assert.ok(matchWord(["Goodnight!"], { en: "good night" }));
  assert.ok(matchWord(["bee"], WORD_INDEX.get("abc1.b")));
  assert.ok(!matchWord(["hello"], WORD_INDEX.get("abc1.e")));
  assert.ok(!matchWord(["", "..."], WORD_INDEX.get("fruit.pear")));
});

test("edit distance allows one insertion, deletion or substitution only for longer words", () => {
  for (const alt of ["I like applle", "aple", "apxle"]) assert.ok(matchWord([alt], { en: "apple" }));
  assert.ok(!matchWord(["axplee", "ap", "orange"], { en: "apple" }));
  assert.ok(!matchWord(["cap"], { en: "cat" }));
});

test("sentence threshold is inclusive at 60% within a single alternative", () => {
  const sentence = "Please, I like my red blue green apples.";
  assert.ok(matchSentence(["blue apples", "like red apples"], sentence));
  assert.ok(!matchSentence(["like red", "blue green", "apples"], sentence));
  assert.ok(matchSentence(["red apple"], "It's a red apple."));
  assert.ok(matchSentence(["mimi"], "I’m Mimi!"));
  assert.ok(!matchSentence(["", "it is the"], "It is a cat."));
  assert.ok(!matchSentence([""], ""));
});
