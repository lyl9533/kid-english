import type { SaveV3 } from "./save.ts";

export type Now = () => Date;
export const systemNow: Now = () => new Date();
type Day = SaveV3["days"][string];

export function localDate(now: Now = systemNow): string {
  const d = now();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Once the local calendar day is known, use UTC arithmetic to avoid DST offsets.
export function addDays(day: string, count: number): string {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function isoWeek(day: string): string {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const year = date.getUTCFullYear();
  const week = 1 + Math.floor((date.getTime() - Date.UTC(year, 0, 1)) / 604800000);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export function dayStats(save: SaveV3, day: string): Day {
  return save.days[day] ?? { battles: 0, newWords: 0, speaks: 0, activeSec: 0, claimed: false };
}

export function dailyReady(stats: Day): boolean {
  return !stats.claimed && stats.battles >= 1 && stats.newWords >= 3 && stats.speaks >= 3;
}

export function checkIn(streak: SaveV3["streak"], day: string): SaveV3["streak"] {
  if (day === streak.lastDay) return streak;
  const current = streak.lastDay === addDays(day, -1) ? streak.current + 1 : 1;
  return { current, best: Math.max(current, streak.best), lastDay: day };
}

export function weekProgress(save: SaveV3, day: string) {
  const weekKey = isoWeek(day);
  const opened = save.weekChest.weekKey === weekKey && save.weekChest.opened;
  let days = 0;
  for (let offset = 0; offset < 7; offset++) {
    const date = addDays(day, -offset);
    if (isoWeek(date) !== weekKey) break;
    if (save.days[date]?.battles > 0) days++;
  }
  return { weekKey, days, opened, ready: !opened && days >= 5 };
}
