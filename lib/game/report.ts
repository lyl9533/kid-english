import { WORD_INDEX } from "../curriculum.ts";
import { isoWeek } from "./daily.ts";
import type { SaveV3 } from "./save.ts";
export function report(save: SaveV3, today: string) {
  let total = 0,
    hits = 0;
  for (const [date, d] of Object.entries(save.days)) {
    if (date <= today && isoWeek(date) === isoWeek(today)) {
      total += d.questions ?? 0;
      hits += d.hits ?? 0;
    }
  }
  const practice = Object.entries(save.words)
    .filter(([, w]) => w.wrong > 0)
    .map(([id, w]) => ({
      word: WORD_INDEX.get(id)!,
      rate: w.wrong / (w.correct + w.wrong),
    }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 5);
  return {
    accuracy: total ? Math.round((hits * 100) / total) : null,
    practice,
  };
}
