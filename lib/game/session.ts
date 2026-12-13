import { buildDialogs, findUnit, type Dialog, type Pattern, type Unit, type Word } from "../curriculum.ts";
import { localDate, type Now } from "./daily.ts";
import { shuffle, type Rng } from "./random.ts";
import type { Difficulty, SaveV3, StageNo } from "./save.ts";
import { dueWords } from "./srs.ts";

export type Question =
  | { kind: "listen"; word: Word; options: Word[] }
  | { kind: "speak"; word: Word; sentence?: string }
  | { kind: "talk"; dialog: Dialog; options: { text: string; emoji: string }[] }
  | { kind: "bubble"; target: string; prompt: string; say: string; options: string[] };

export type LearnCard = { kind: "word"; word: Word } | { kind: "pattern"; pattern: Pattern };
export type Session = { cards: LearnCard[]; questions: Question[] };

function listen(word: Word, unit: Unit, difficulty: Difficulty, rng: Rng): Question {
  const others = unit.words.filter(w => w.id !== word.id);
  const wrong = shuffle(others, rng).slice(0, difficulty === "little" ? 2 : 3);
  return { kind: "listen", word, options: shuffle([word, ...wrong], rng) };
}

function bubble(word: Word, unit: Unit, rng: Rng): Question {
  const target = unit.letters ? word.big! : word.en[0].toUpperCase();
  const others = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(letter => letter !== target);
  const wrong = shuffle(others, rng).slice(0, unit.letters ? 3 : 4);
  return {
    kind: "bubble", target, options: shuffle([target, ...wrong], rng),
    prompt: unit.letters ? `Find ${target}!` : `Pop the first letter of… ${word.en}!`,
    say: unit.letters ? `Find ${word.say ?? target}!` : `Pop the first letter of… ${word.say ?? word.en}!`,
  };
}

// Reserve dialogue and finale slots before drawing words. Each pattern has
// at most two consecutive questions of a kind, even without bubbles.
function skillOrder(unit: Unit, stage: StageNo, big: boolean): Question["kind"][] {
  const letters = !!unit.letters;
  if (stage === 1) return ["listen", "speak", "listen", letters ? "bubble" : "listen", "speak", "listen"];
  const bubbles = letters || big;
  if (stage === 2) return ["listen", "talk", "speak", "listen", bubbles ? "bubble" : "speak", "talk", "listen"];
  if (!bubbles) return [
    "listen", "speak", "talk", "listen", "speak",
    "listen", "talk", "speak", "listen", "listen",
  ];
  return [
    "listen", "speak", "talk", "bubble", "listen",
    "speak", "talk", "bubble", "listen", big ? "speak" : "listen",
  ];
}

export function buildSession(
  unit: Unit, stage: StageNo, save: SaveV3,
  difficulty: Difficulty = save.profile.difficulty, rng: Rng = Math.random, now?: Now,
): Session {
  const half = Math.ceil(unit.words.length / 2);
  const words = stage === 1 ? unit.words.slice(0, half) : stage === 2 ? unit.words.slice(half) : unit.words;
  const cards: LearnCard[] = words.map(word => ({ kind: "word", word }));
  if (stage === 2) cards.push({ kind: "pattern", pattern: unit.patterns[0] });

  const big = difficulty === "big";
  const order = skillOrder(unit, stage, big);
  const dialogs = stage === 1 ? [] : shuffle(buildDialogs(unit), rng);
  const targets: (string | undefined)[] = [];
  const talks = new Map<number, Dialog>();
  let n = 0;
  for (const [i, skill] of order.entries()) {
    if (skill !== "talk" || !dialogs.length) continue;
    const dialog = dialogs[n++ % dialogs.length];
    talks.set(i, dialog);
    const answer = unit.words.find(w => (w.big ?? w.emoji) === dialog.answer.emoji);
    if (answer) targets[i] = answer.en;
  }

  // Cycle through a shuffled deck so the same few words cannot dominate a round.
  const deck = shuffle(stage === 1 ? words : unit.words, rng);
  const questions: Question[] = order.map((kind, i) => {
    const dialog = talks.get(i);
    if (dialog) {
      const wrong = shuffle(dialog.wrong, rng).slice(0, big ? 2 : 1);
      return { kind: "talk", dialog, options: shuffle([dialog.answer, ...wrong], rng) };
    }
    const index = deck.findIndex(w => w.en !== targets[i - 1] && w.en !== targets[i + 1]);
    const [word] = deck.splice(index, 1);
    deck.push(word);
    targets[i] = word.en;
    if (kind === "bubble") return bubble(word, unit, rng);
    if (kind === "speak") {
      if (stage === 3 && i === order.length - 1) return { kind, word, sentence: unit.patterns[0].en };
      return { kind, word };
    }
    return listen(word, unit, difficulty, rng);
  });

  // Insert overdue words without displacing the final Boss question.
  for (const word of dueWords(save, localDate(now), unit.id)) {
    if (questions.length === order.length + 2) break;
    const slots = questions.map((_, i) => i).filter(i => {
      if (targets[i - 1] === word.en || targets[i] === word.en) return false;
      const left = questions[i - 1]?.kind === "listen";
      const right = questions[i].kind === "listen";
      return !(left && right || left && questions[i - 2]?.kind === "listen" ||
        right && questions[i + 1]?.kind === "listen");
    });
    if (!slots.length) continue;
    const index = shuffle(slots, rng)[0];
    const source = findUnit(word.id.split(".")[0])!.unit;
    questions.splice(index, 0, listen(word, source, difficulty, rng));
    targets.splice(index, 0, word.en);
  }
  return { cards, questions };
}
