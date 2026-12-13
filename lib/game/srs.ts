import { WORD_INDEX, type Word } from "../curriculum.ts";
import { addDays } from "./daily.ts";
import type { SaveV3 } from "./save.ts";

export type WordProgress = SaveV3["words"][string];
const intervals = [0, 1, 2, 4, 7, 15];

export function newWord(day: string): WordProgress {
  return { box: 0, due: day, learnedAt: day, correct: 0, wrong: 0, spoken: 0 };
}

// Record the first attempt only. A guided retry never cancels a mistake.
export function reviewWord(word: WordProgress, correct: boolean, day: string): WordProgress {
  const box = (correct ? Math.min(5, word.box + 1) : Math.max(0, word.box - 2)) as WordProgress["box"];
  return {
    ...word, box,
    due: addDays(day, correct ? intervals[box] : 1),
    correct: word.correct + Number(correct),
    wrong: word.wrong + Number(!correct),
  };
}

export function isMastered(word: WordProgress): boolean {
  return word.box >= 3;
}

export function dueWords(save: SaveV3, day: string, excludeUnit?: string): Word[] {
  return Object.entries(save.words)
    .filter(([id, progress]) => progress.due <= day && !id.startsWith(excludeUnit + "."))
    .sort(([, a], [, b]) => a.due.localeCompare(b.due))
    .map(([id]) => WORD_INDEX.get(id))
    .filter((word): word is Word => word !== undefined);
}
