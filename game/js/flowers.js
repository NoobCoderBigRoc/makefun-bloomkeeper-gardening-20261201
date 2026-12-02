// flowers.js — the twelve soil beds and everything growing in them.
// A flower lives through four stages the player can tell apart at a
// glance: SEED (dark dots in the soil), SPROUT (two green leaves),
// BUD (a closed coloured teardrop) and BLOOM (big open petals).
// A BLOOM left unpicked wilts; a wilted bloom is lost for no score.

export const BED_COLUMNS = 4;
export const BED_ROWS = 3;
export const BED_WIDTH = 204;
export const BED_HEIGHT = 138;
export const BED_GAP_X = 20;
export const BED_GAP_Y = 16;
export const BED_ORIGIN_X = 32;
export const BED_ORIGIN_Y = 78;

export const FLOWER_TYPES = {
  daisy: { name: 'Sun Daisy', petal: '#ffd93b', centre: '#ff8c1a', stem: '#2f9e44', secondsToBloom: 9, score: 50, seedCost: 1 },
  tulip: { name: 'Coral Tulip', petal: '#ff6b6b', centre: '#ffe3e3', stem: '#2b8a3e', secondsToBloom: 15, score: 90, seedCost: 1 },
  rose: { name: 'Moon Rose', petal: '#e649f5', centre: '#fff0f6', stem: '#237032', secondsToBloom: 23, score: 160, seedCost: 1 },
};
export const FLOWER_TYPE_KEYS = Object.keys(FLOWER_TYPES);
export const STAGE_NAMES = ['SEED', 'SPROUT', 'BUD', 'BLOOM'];
export const BLOOM_WILT_SECONDS = 16;

export function bedRect(index) {
  const column = index % BED_COLUMNS;
  const row = Math.floor(index / BED_COLUMNS);
  return {
    x: BED_ORIGIN_X + column * (BED_WIDTH + BED_GAP_X),
    y: BED_ORIGIN_Y + row * (BED_HEIGHT + BED_GAP_Y),
    w: BED_WIDTH,
    h: BED_HEIGHT,
  };
}

export function bedIndexAtPoint(px, py) {
  for (let index = 0; index < BED_COLUMNS * BED_ROWS; index++) {
    const rect = bedRect(index);
    if (px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h) return index;
  }
  return -1;
}

export function bedCentre(index) {
  const rect = bedRect(index);
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

export function makeEmptyBeds() {
  const beds = [];
  for (let index = 0; index < BED_COLUMNS * BED_ROWS; index++) {
    beds.push({ index, flower: null, soilMoisture: 0.35 });
  }
  return beds;
}

export function plantSeedInBed(bed, typeKey) {
  bed.flower = {
    typeKey,
    stage: 0,
    growthSeconds: 0,
    waterLevel: 0.45,
    health: 100,
    wiltSecondsLeft: BLOOM_WILT_SECONDS,
    swayPhase: Math.random() * Math.PI * 2,
  };
  return bed.flower;
}

// Growth only happens in damp soil: watering is what pushes a flower
// from one stage to the next, and each type blooms on its own clock,
// so the player chooses quick daisies or slow, valuable roses.
export function updateFlowerGrowth(bed, deltaSeconds) {
  const flower = bed.flower;
  if (!flower) {
    bed.soilMoisture = Math.max(0.12, bed.soilMoisture - deltaSeconds * 0.004);
    return;
  }
  const type = FLOWER_TYPES[flower.typeKey];
  const stageSeconds = type.secondsToBloom / 3;
  flower.waterLevel = Math.max(0, flower.waterLevel - deltaSeconds * 0.028);
  bed.soilMoisture = Math.max(0.08, Math.min(1, flower.waterLevel));
  if (flower.stage < 3 && flower.waterLevel > 0.12) {
    flower.growthSeconds += deltaSeconds * (0.55 + flower.waterLevel * 0.8);
    while (flower.stage < 3 && flower.growthSeconds >= stageSeconds) {
      flower.growthSeconds -= stageSeconds;
      flower.stage += 1;
      if (flower.stage === 3) flower.wiltSecondsLeft = BLOOM_WILT_SECONDS;
    }
  }
  if (flower.stage === 3) {
    flower.wiltSecondsLeft -= deltaSeconds;
  }
}

export function waterFlowerInBed(bed, amount) {
  if (!bed.flower) {
    bed.soilMoisture = Math.min(1, bed.soilMoisture + amount * 0.7);
    return false;
  }
  bed.flower.waterLevel = Math.min(1, bed.flower.waterLevel + amount);
  bed.soilMoisture = bed.flower.waterLevel;
  return true;
}

export function isFlowerBlooming(flower) {
  return Boolean(flower) && flower.stage === 3;
}

export function isFlowerWilted(flower) {
  return isFlowerBlooming(flower) && flower.wiltSecondsLeft <= 0;
}

export function harvestScoreFor(flower, seasonName) {
  const base = FLOWER_TYPES[flower.typeKey].score;
  const freshness = Math.max(0, Math.min(1, flower.wiltSecondsLeft / BLOOM_WILT_SECONDS));
  return Math.round(base * (0.7 + freshness * 0.5));
}
