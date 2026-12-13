import { ALL_UNITS, ISLANDS } from "../curriculum.ts";
import type { SaveV3, StageNo } from "./save.ts";

export function isUnlocked(save: SaveV3, unitId: string, stage: StageNo): boolean {
  const index = ALL_UNITS.findIndex(({ unit }) => unit.id === unitId);
  if (index < 0) return false;
  const start = ISLANDS.findIndex(island => island.id === save.profile.startIsland);
  const { island, unit } = ALL_UNITS[index];
  if (save.profile.unlockAll || ISLANDS.indexOf(island) < start) return true;
  if (stage > 1) return save.stages[`${unitId}:${stage - 1}`]?.stars >= 1;
  if (index === 0 || (island === ISLANDS[start] && unit === island.units[0])) return true;
  return save.stages[`${ALL_UNITS[index - 1].unit.id}:3`]?.stars >= 1;
}

export function battleRewards(errors: number, stage: StageNo) {
  const stars = errors <= 1 ? 3 : errors <= 3 ? 2 : 1;
  return {
    stars,
    coins: (10 + 5 * stars) * (stage === 3 ? 2 : 1),
    xp: 20 + 10 * stars + (stage === 3 ? 30 : 0),
  } as const;
}

export function hitDamage(total: number, answered: number, combo: number) {
  return {
    hp: 100 * Math.max(0, total - answered) / total,
    display: Math.round((100 / total) * (1 + 0.25 * (combo - 1))),
  };
}

const outfits = ["🎀", "🕶️", "🎩", "👑", "🌟", "🦸", "🌈"];

export function addXp(buddy: SaveV3["buddy"], gain: number): SaveV3["buddy"] {
  let { xp, level } = buddy;
  const owned = new Set(buddy.owned);
  xp += gain;
  while (xp >= level * 100) {
    xp -= level * 100;
    level++;
    const outfit = outfits[level - 2];
    if (outfit) owned.add(outfit);
  }
  return { ...buddy, level, xp, owned: [...owned] };
}

export function recommendedStage(save: SaveV3): { unitId: string; stage: StageNo } {
  const first = Math.max(0, ALL_UNITS.findIndex(({ island }) => island.id === save.profile.startIsland));
  for (const { unit } of [...ALL_UNITS.slice(first), ...ALL_UNITS.slice(0, first)]) {
    for (const stage of [1, 2, 3] as const) {
      if (!save.stages[`${unit.id}:${stage}`]?.stars && isUnlocked(save, unit.id, stage)) {
        return { unitId: unit.id, stage };
      }
    }
  }
  return { unitId: ALL_UNITS[first].unit.id, stage: 1 };
}
