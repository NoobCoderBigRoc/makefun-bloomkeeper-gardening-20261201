// days.js — the season calendar and the daily pest-wave schedule.
// One day lasts DAY_LENGTH_SECONDS of play. Five days make a season
// quarter on the calendar strip: SPRING, SUMMER, AUTUMN, WINTER,
// then the year rolls over. Every fifth day a Boss beetle arrives.

export const DAY_LENGTH_SECONDS = 42;
export const DAYS_PER_SEASON = 5;
export const SEASON_NAMES = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
export const SEASON_FLOWER_BONUS = { SPRING: 'daisy', SUMMER: 'tulip', AUTUMN: 'rose', WINTER: 'tulip' };

export function seasonForDay(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASON_NAMES.length;
  return SEASON_NAMES[index];
}

export function dayWithinSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function yearForDay(day) {
  return Math.floor((day - 1) / (DAYS_PER_SEASON * SEASON_NAMES.length)) + 1;
}

export function isBossDay(day) {
  return day % 5 === 0;
}

export function calendarLabel(day) {
  return `${seasonForDay(day)} · DAY ${day} · YEAR ${yearForDay(day)}`;
}

// How many pests march in on a given day, and how fast they arrive.
export function wavePlanForDay(day) {
  const regularCount = Math.min(3 + day * 1, 14);
  return {
    regularCount,
    spawnIntervalSeconds: Math.max(2.2, 5.2 - day * 0.22),
    bossCount: isBossDay(day) ? 1 : 0,
    speedScale: 1 + Math.min(0.7, day * 0.03),
  };
}

// End-of-day restock: the seed merchant leaves fresh packets and the
// rain barrel is full again. Water and soil carry between days — a
// bed you soaked yesterday still starts today slightly damp.
export function endOfDayRewards(state) {
  state.inventory.seeds.daisy += 2;
  state.inventory.seeds.tulip += 2;
  state.inventory.seeds.rose += 1;
  state.gardener.waterTank = 100;
  state.dayBonus = 25 + state.day * 5;
  state.score += state.dayBonus;
}
