import { ISLANDS, WORD_INDEX, findUnit } from "../curriculum.ts";
import {
  checkIn,
  dailyReady,
  dayStats,
  localDate,
  weekProgress,
  type Now,
} from "./daily.ts";
import type { Rng } from "./random.ts";
import { addXp, battleRewards } from "./rules.ts";
import { createSave, parseSave, type SaveV3, type StageNo } from "./save.ts";
import { newWord, reviewWord } from "./srs.ts";

export type BattleResult = {
  unitId: string;
  stage: StageNo;
  errors: number;
  // One entry per scored word question, excluding guided retries.
  answers: { wordId: string; correct: boolean }[];
  activeSec: number;
  score?: { questions: number; hits: number };
};

export type GameState = { save: SaveV3; stickerId?: string };

export type GameAction =
  | { type: "seen"; area: string; progress: number }
  | { type: "load" | "reset"; save: SaveV3 }
  | { type: "import"; save: SaveV3 }
  | { type: "profile"; patch: Partial<SaveV3["profile"]> }
  | { type: "equip"; item: string | null }
  | { type: "learn"; day: string; ids: string[] }
  | { type: "speak"; day: string; wordId: string }
  | { type: "finish"; day: string; result: BattleResult }
  | { type: "daily"; day: string; roll: number }
  | { type: "week"; day: string };

export function gameReducer(state: GameState, action: GameAction): GameState {
  const { save } = state;
  switch (action.type) {
    case "seen":
      if (
        !ISLANDS.some((island) => island.homeArea === action.area) ||
        !Number.isFinite(action.progress) ||
        action.progress <= (save.seenAreas[action.area] ?? 0) ||
        action.progress > 1
      )
        return state;
      return {
        ...state,
        save: {
          ...save,
          seenAreas: { ...save.seenAreas, [action.area]: action.progress },
        },
      };
    case "load":
    case "reset":
      return { save: action.save };
    case "import":
      // Photos and microphone permission belong to this device.
      return {
        save: {
          ...action.save,
          profile: {
            ...action.save.profile,
            hasPhoto: save.profile.hasPhoto,
            speechConsent: false,
          },
        },
      };
    case "profile":
      return {
        save: { ...save, profile: { ...save.profile, ...action.patch } },
      };
    case "equip":
      if (action.item !== null && !save.buddy.owned.includes(action.item))
        return state;
      return {
        save: { ...save, buddy: { ...save.buddy, equipped: action.item } },
      };
    case "week": {
      const { weekKey, ready } = weekProgress(save, action.day);
      if (!ready) return state;
      return {
        save: {
          ...save,
          coins: save.coins + 50,
          weekChest: { weekKey, opened: true },
        },
      };
    }
    case "daily": {
      const stats = dayStats(save, action.day);
      const ids = Object.keys(save.words);
      if (!dailyReady(stats) || !ids.length) return state;
      return {
        stickerId: ids[Math.floor(action.roll * ids.length)],
        save: {
          ...save,
          coins: save.coins + 20,
          days: { ...save.days, [action.day]: { ...stats, claimed: true } },
        },
      };
    }
  }

  const { day } = action;
  const stats = { ...dayStats(save, day) };
  const words = { ...save.words };
  const next = { ...save, words, days: { ...save.days, [day]: stats } };
  function learn(id: string) {
    if (!WORD_INDEX.has(id)) return;
    if (!words[id]) {
      words[id] = newWord(day);
      stats.newWords++;
    }
    return words[id];
  }

  switch (action.type) {
    case "learn":
      action.ids.forEach(learn);
      break;
    case "speak": {
      const word = learn(action.wordId);
      if (!word) return state;
      words[action.wordId] = { ...word, spoken: word.spoken + 1 };
      stats.speaks++;
      break;
    }
    case "finish": {
      const { unitId, stage, errors, answers, activeSec } = action.result;
      if (!findUnit(unitId)) return state;
      const key = `${unitId}:${stage}`;
      const previous = save.stages[key];
      const reward = battleRewards(errors, stage);
      const stars =
        previous && previous.stars > reward.stars
          ? previous.stars
          : reward.stars;
      next.stages = {
        ...save.stages,
        [key]: { stars, plays: (previous?.plays ?? 0) + 1, lastAt: day },
      };
      next.coins += reward.coins;
      next.buddy = addXp(save.buddy, reward.xp);
      next.streak = checkIn(save.streak, day);
      stats.battles++;
      const score = action.result.score ?? {
        questions: answers.length,
        hits: answers.filter((a) => a.correct).length,
      };
      stats.questions = (stats.questions ?? 0) + score.questions;
      stats.hits = (stats.hits ?? 0) + score.hits;
      stats.activeSec += Math.max(0, Math.floor(activeSec));
      for (const { wordId, correct } of answers) {
        const word = learn(wordId);
        if (word) words[wordId] = reviewWord(word, correct, day);
      }
      break;
    }
  }
  return { save: next };
}

// Read the clock and RNG before dispatch so replaying a reducer is deterministic.
export function gameActions(
  dispatch: (action: GameAction) => void,
  now: Now,
  rng: Rng,
) {
  return {
    markAreaSeen: (area: string, progress: number) =>
      dispatch({ type: "seen", area, progress }),
    finishBattle: (result: BattleResult) =>
      dispatch({ type: "finish", day: localDate(now), result }),
    learnWords: (ids: string[]) =>
      dispatch({ type: "learn", day: localDate(now), ids }),
    recordSpeak: (wordId: string) =>
      dispatch({ type: "speak", day: localDate(now), wordId }),
    claimDaily: () =>
      dispatch({ type: "daily", day: localDate(now), roll: rng() }),
    openWeekChest: () => dispatch({ type: "week", day: localDate(now) }),
    equip: (item: string | null) => dispatch({ type: "equip", item }),
    updateProfile: (patch: Partial<SaveV3["profile"]>) =>
      dispatch({ type: "profile", patch }),
    resetAll: () => dispatch({ type: "reset", save: createSave(now) }),
    importSave(json: string) {
      const save = parseSave(json);
      if (!save) return false;
      dispatch({ type: "import", save });
      return true;
    },
  };
}
