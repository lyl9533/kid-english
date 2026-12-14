import { ISLANDS, WORD_INDEX, findUnit } from "../curriculum.ts";
import { addDays, isoWeek, localDate, type Now } from "./daily.ts";

export type Difficulty = "little" | "big";
export type StageNo = 1 | 2 | 3;

export interface SaveV3 {
  version: 3;
  profile: {
    onboarded: boolean;
    childName: string;
    buddyName: string;
    hasPhoto: boolean;
    difficulty: Difficulty;
    dailyMinutes: 5 | 10 | 15;
    sound: boolean;
    speechRate: number;
    speechConsent: boolean;
    unlockAll: boolean;
    startIsland: string;
  };
  buddy: {
    level: number;
    xp: number;
    equipped: string | null;
    owned: string[];
  };
  coins: number;
  stages: Record<
    string,
    { stars: 0 | 1 | 2 | 3; plays: number; lastAt: string }
  >;
  words: Record<
    string,
    {
      box: 0 | 1 | 2 | 3 | 4 | 5;
      due: string;
      correct: number;
      wrong: number;
      spoken: number;
      learnedAt: string;
    }
  >;
  days: Record<
    string,
    {
      battles: number;
      newWords: number;
      speaks: number;
      activeSec: number;
      claimed: boolean;
      questions?: number;
      hits?: number;
    }
  >;
  streak: { current: number; best: number; lastDay: string | null };
  weekChest: { weekKey: string; opened: boolean };
  seenAreas: Record<string, number>;
}

export const SAVE_KEY = "qiqi-english:save:v3";
const oldKeys = ["speaking-island:progress:v1", "speaking-island:progress:v2"];
type StorageAccess = Pick<Storage, "getItem" | "setItem">;

export function createSave(now?: Now): SaveV3 {
  return {
    version: 3,
    profile: {
      onboarded: false,
      childName: "",
      buddyName: "Mimi",
      hasPhoto: false,
      difficulty: "little",
      dailyMinutes: 10,
      sound: true,
      speechRate: 0.85,
      speechConsent: false,
      unlockAll: false,
      startIsland: ISLANDS[0].id,
    },
    buddy: { level: 1, xp: 0, equipped: null, owned: [] },
    coins: 0,
    stages: {},
    words: {},
    days: {},
    seenAreas: {},
    streak: { current: 0, best: 0, lastDay: null },
    weekChest: { weekKey: isoWeek(localDate(now)), opened: false },
  };
}

function check(valid: unknown): asserts valid {
  if (!valid) throw new Error("Invalid save data");
}

function isDate(value: string) {
  return /^\d{4}-\d\d-\d\d$/.test(value) && addDays(value, 0) === value;
}

function counts(...values: number[]) {
  return values.every((n) => Number.isSafeInteger(n) && n >= 0);
}

// Reject unexpected fields (including embedded photos) at every object boundary.
function fields(value: unknown, keys: string) {
  check(value && typeof value === "object" && !Array.isArray(value));
  const allowed = keys.split(" ");
  check(Object.keys(value).every((k) => allowed.includes(k)));
}

function validate(save: SaveV3) {
  fields(
    save,
    "version profile buddy coins stages words days streak weekChest seenAreas",
  );
  check(save.version === 3 && counts(save.coins));
  const { profile: p, buddy, streak, weekChest } = save;
  fields(
    p,
    "onboarded childName buddyName hasPhoto difficulty dailyMinutes sound speechRate speechConsent unlockAll startIsland",
  );
  if (p.startIsland === undefined) p.startIsland = ISLANDS[0].id;
  check(ISLANDS.some((i) => i.id === p.startIsland));
  check(typeof p.childName === "string" && typeof p.buddyName === "string");
  check(
    [p.onboarded, p.hasPhoto, p.sound, p.speechConsent, p.unlockAll].every(
      (v) => typeof v === "boolean",
    ),
  );
  check(
    ["little", "big"].includes(p.difficulty) &&
      [5, 10, 15].includes(p.dailyMinutes),
  );
  check(
    typeof p.speechRate === "number" &&
      p.speechRate >= 0.7 &&
      p.speechRate <= 1,
  );

  fields(buddy, "level xp equipped owned");
  check(
    counts(buddy.level, buddy.xp) &&
      buddy.level >= 1 &&
      buddy.xp < buddy.level * 100,
  );
  check(
    Array.isArray(buddy.owned) &&
      buddy.owned.every((item) => typeof item === "string"),
  );
  check(buddy.equipped === null || buddy.owned.includes(buddy.equipped));
  fields(streak, "current best lastDay");
  check(counts(streak.current, streak.best) && streak.best >= streak.current);
  check(streak.lastDay === null || isDate(streak.lastDay));
  fields(weekChest, "weekKey opened");
  check(
    typeof weekChest.opened === "boolean" &&
      typeof weekChest.weekKey === "string",
  );
  check(/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(weekChest.weekKey));

  for (const map of [save.stages, save.words, save.days, save.seenAreas]) {
    check(map && typeof map === "object" && !Array.isArray(map));
  }
  for (const [key, stage] of Object.entries(save.stages)) {
    fields(stage, "stars plays lastAt");
    check(/^[^:]+:[123]$/.test(key) && findUnit(key.split(":")[0]));
    check(
      counts(stage.stars, stage.plays) &&
        stage.stars <= 3 &&
        isDate(stage.lastAt),
    );
  }
  for (const [key, word] of Object.entries(save.words)) {
    fields(word, "box due correct wrong spoken learnedAt");
    check(
      WORD_INDEX.has(key) &&
        counts(word.box, word.correct, word.wrong, word.spoken),
    );
    check(word.box <= 5 && isDate(word.due) && isDate(word.learnedAt));
  }
  for (const [key, day] of Object.entries(save.days)) {
    fields(day, "battles newWords speaks activeSec claimed questions hits");
    if (day.questions !== undefined || day.hits !== undefined)
      check(counts(day.questions!, day.hits!) && day.hits! <= day.questions!);
    check(
      isDate(key) &&
        counts(day.battles, day.newWords, day.speaks, day.activeSec),
    );
    check(typeof day.claimed === "boolean");
  }
  for (const [key, value] of Object.entries(save.seenAreas)) {
    check(
      ISLANDS.some((i) => i.homeArea === key) &&
        Number.isFinite(value) &&
        value >= 0 &&
        value <= 1,
    );
  }
}

export function parseSave(json: string): SaveV3 | null {
  try {
    const save = JSON.parse(json);
    validate(save);
    return save;
  } catch {
    return null;
  }
}

export function loadSave(now?: Now, storage?: StorageAccess) {
  const fallback = createSave(now);
  try {
    const local = storage ?? window.localStorage;
    const raw = local.getItem(SAVE_KEY);
    const save = raw === null ? fallback : parseSave(raw);
    const legacy = oldKeys.some((key) => local.getItem(key) !== null);
    return { save: save ?? fallback, legacy, storageError: !save };
  } catch {
    return { save: fallback, legacy: false, storageError: true };
  }
}

export function createWriter(
  onResult: (ok: boolean) => void,
  storage?: StorageAccess,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: SaveV3 | undefined;
  function flush() {
    if (!pending) return;
    clearTimeout(timer);
    try {
      (storage ?? window.localStorage).setItem(
        SAVE_KEY,
        JSON.stringify(pending),
      );
    } catch {
      onResult(false);
      return;
    }
    pending = undefined;
    onResult(true);
  }
  function schedule(save: SaveV3) {
    pending = save;
    clearTimeout(timer);
    timer = setTimeout(flush, 300);
  }
  function clear() {
    clearTimeout(timer);
    pending = undefined;
    const local = window.localStorage;
    for (const key of [SAVE_KEY, ...oldKeys]) local.removeItem(key);
  }
  return { schedule, flush, clear };
}
