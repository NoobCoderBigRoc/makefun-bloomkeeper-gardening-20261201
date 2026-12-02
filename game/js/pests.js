// pests.js — the three garden pests and the Day-5 Boss.
// Aphids are small and slow, beetles are quick and tougher, and
// caterpillars are slow tanks. Every pest walks to the tastiest
// flower it can smell — a BLOOM first — and chews it. If a pest
// finishes a BLOOM, the garden loses one Heart.

import { bedCentre, isFlowerBlooming } from './flowers.js';

export const PEST_KINDS = {
  aphid: { name: 'Aphid', hitPoints: 1, speed: 34, chewPerSecond: 9, radius: 11, score: 10 },
  beetle: { name: 'Beetle', hitPoints: 2, speed: 52, chewPerSecond: 13, radius: 14, score: 20 },
  caterpillar: { name: 'Caterpillar', hitPoints: 3, speed: 24, chewPerSecond: 17, radius: 16, score: 30 },
  boss: { name: 'KING BEETLE', hitPoints: 16, speed: 30, chewPerSecond: 22, radius: 34, score: 300 },
};
const REGULAR_KINDS = ['aphid', 'beetle', 'caterpillar'];

export function makePest(kindKey, side, speedScale) {
  const kind = PEST_KINDS[kindKey];
  const fromLeft = side === 'left';
  return {
    kindKey,
    x: fromLeft ? -40 : 1000,
    y: 130 + Math.random() * 360,
    hitPoints: kind.hitPoints,
    maxHitPoints: kind.hitPoints,
    speed: kind.speed * speedScale * (0.85 + Math.random() * 0.3),
    radius: kind.radius,
    targetBedIndex: -1,
    chewing: false,
    wobblePhase: Math.random() * Math.PI * 2,
    flashSeconds: 0,
  };
}

export function pickPestKindForSpawn(day) {
  const roll = Math.random();
  if (day >= 3 && roll < 0.3) return 'caterpillar';
  if (roll < 0.58) return 'beetle';
  return 'aphid';
}

function chooseTargetBed(pest, beds) {
  let bestIndex = -1;
  let bestRank = -1;
  for (const bed of beds) {
    if (!bed.flower) continue;
    const centre = bedCentre(bed.index);
    const distance = Math.hypot(centre.x - pest.x, centre.y - pest.y);
    const rank = (isFlowerBlooming(bed.flower) ? 3000 : bed.flower.stage * 900) - distance;
    if (rank > bestRank) {
      bestRank = rank;
      bestIndex = bed.index;
    }
  }
  return bestIndex;
}

// Moves one pest for a frame. Returns 'ate-bloom' when it destroys a
// blooming flower, so the caller can take a Heart from the garden.
export function updatePestMovement(pest, beds, deltaSeconds) {
  pest.flashSeconds = Math.max(0, pest.flashSeconds - deltaSeconds);
  pest.wobblePhase += deltaSeconds * 6;
  if (pest.targetBedIndex < 0 || !beds[pest.targetBedIndex].flower) {
    pest.targetBedIndex = chooseTargetBed(pest, beds);
  }
  if (pest.targetBedIndex < 0) {
    // Nothing planted: drift across the garden and leave.
    pest.x += (pest.x < 480 ? 1 : -1) * pest.speed * deltaSeconds;
    pest.chewing = false;
    return 'wandering';
  }
  const bed = beds[pest.targetBedIndex];
  const centre = bedCentre(bed.index);
  const dx = centre.x - pest.x;
  const dy = centre.y - pest.y;
  const distance = Math.hypot(dx, dy);
  const reach = pest.radius + 26;
  if (distance > reach) {
    pest.x += (dx / distance) * pest.speed * deltaSeconds;
    pest.y += (dy / distance) * pest.speed * deltaSeconds;
    pest.chewing = false;
    return 'hunting';
  }
  pest.chewing = true;
  const flower = bed.flower;
  flower.health -= PEST_KINDS[pest.kindKey].chewPerSecond * deltaSeconds;
  if (flower.health <= 0) {
    const wasBlooming = isFlowerBlooming(flower);
    bed.flower = null;
    pest.targetBedIndex = -1;
    return wasBlooming ? 'ate-bloom' : 'ate-plant';
  }
  return 'chewing';
}

export function damagePest(pest, amount) {
  pest.hitPoints -= amount;
  pest.flashSeconds = 0.12;
  return pest.hitPoints <= 0;
}

export function isBossPest(pest) {
  return pest.kindKey === 'boss';
}
