import type { Word } from "../curriculum.ts";

export function normalize(text: string): string {
  return text.toLowerCase()
    .replace(/[’‘']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Two pointers suffice for the single allowed insertion, deletion or substitution.
function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let edited = false;
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      if (edited) return false;
      edited = true;
      if (a.length >= b.length) i++;
      if (b.length >= a.length) j++;
    }
  }
  return true;
}

export function matchWord(alts: readonly string[], word: Pick<Word, "en" | "accept">): boolean {
  const terms = [word.en, ...(word.accept ?? [])].map(normalize).filter(Boolean);
  const target = normalize(word.en).replaceAll(" ", "");
  return alts.some(alt => {
    const heard = normalize(alt);
    if (!heard) return false;
    const tokens = heard.split(" ");
    const compact = heard.replaceAll(" ", "");
    if (terms.some(term => term.length === 1
      ? tokens.includes(term)
      : compact.includes(term.replaceAll(" ", "")))) return true;

    if (target.length < 4) return false;
    for (let i = 0; i < tokens.length; i++) {
      let phrase = "";
      for (let j = i; j < tokens.length; j++) {
        phrase += tokens[j];
        if (phrase.length > target.length + 1) break;
        if (withinOneEdit(target, phrase)) return true;
      }
    }
    return false;
  });
}

const stopWords = new Set(["a", "an", "the", "is", "it", "its", "i", "im", "my", "please"]);

export function matchSentence(alts: readonly string[], sentence: string): boolean {
  const expected = normalize(sentence);
  if (!expected) return false;
  const content = expected.split(" ").filter(word => !stopWords.has(word));
  return alts.some(alt => {
    const heard = normalize(alt);
    if (!content.length) return heard === expected;
    const tokens = heard.split(" ");
    let hits = 0;
    for (const word of content) {
      const index = tokens.indexOf(word);
      if (index !== -1) {
        hits++;
        tokens.splice(index, 1);
      }
    }
    return hits / content.length >= 0.6;
  });
}
