// gardener.js — BLOOM, the gardener robot, and her watering can.
// She walks the paths between the beds with the can always in hand:
// the same can waters young flowers with a gentle arc and, aimed at
// a pest, fires the jet that washes it off the leaves.

export const GARDENER_SPEED = 265;
export const GARDENER_RADIUS = 20;
export const SPRAY_RANGE = 250;
export const SPRAY_CONE_COS = 0.55;

export function makeGardener() {
  return {
    x: 480,
    y: 545,
    facing: 1,
    walkPhase: 0,
    moving: false,
    waterTank: 100,
    destination: null,
    pendingBedIndex: -1,
    spraying: false,
    sprayAngle: 0,
    wateringBedIndex: -1,
  };
}

export function moveGardenerWithKeys(gardener, keys, deltaSeconds) {
  let dx = 0;
  let dy = 0;
  if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
  if (keys.has('arrowright') || keys.has('d')) dx += 1;
  if (keys.has('arrowup') || keys.has('w')) dy -= 1;
  if (keys.has('arrowdown') || keys.has('s')) dy += 1;
  if (dx !== 0 || dy !== 0) {
    gardener.destination = null;
    gardener.pendingBedIndex = -1;
  }
  return { dx, dy };
}

export function stepGardenerMovement(gardener, move, deltaSeconds) {
  let dx = move.dx;
  let dy = move.dy;
  if (dx === 0 && dy === 0 && gardener.destination) {
    const tx = gardener.destination.x - gardener.x;
    const ty = gardener.destination.y - gardener.y;
    const distance = Math.hypot(tx, ty);
    if (distance < 6) {
      gardener.destination = null;
    } else {
      dx = tx / distance;
      dy = ty / distance;
    }
  }
  const length = Math.hypot(dx, dy);
  gardener.moving = length > 0;
  if (length > 0) {
    const stepDistance = GARDENER_SPEED * deltaSeconds;
    gardener.x += (dx / length) * stepDistance;
    gardener.y += (dy / length) * stepDistance;
    if (dx !== 0) gardener.facing = dx > 0 ? 1 : -1;
    gardener.walkPhase += deltaSeconds * 11;
  }
  gardener.x = Math.max(26, Math.min(934, gardener.x));
  gardener.y = Math.max(70, Math.min(548, gardener.y));
  return gardener.moving;
}

export function sendGardenerToBed(gardener, bedIndex, bedCentrePoint) {
  gardener.destination = { x: bedCentrePoint.x, y: bedCentrePoint.y + 58 };
  gardener.pendingBedIndex = bedIndex;
}

export function gardenerArrivedAtPendingBed(gardener) {
  return gardener.pendingBedIndex >= 0 && !gardener.destination;
}

export function trySpendWater(gardener, amount) {
  if (gardener.waterTank < amount) return false;
  gardener.waterTank -= amount;
  return true;
}

export function refillWaterSlowly(gardener, deltaSeconds) {
  // The rain barrel drips back in: a keeper is never fully dry.
  gardener.waterTank = Math.min(100, gardener.waterTank + deltaSeconds * 3.2);
}

export function pestsInSprayCone(gardener, pests, aimX, aimY) {
  const aimLength = Math.hypot(aimX - gardener.x, aimY - gardener.y) || 1;
  const aimDx = (aimX - gardener.x) / aimLength;
  const aimDy = (aimY - gardener.y) / aimLength;
  gardener.sprayAngle = Math.atan2(aimDy, aimDx);
  return pests.filter((pest) => {
    const px = pest.x - gardener.x;
    const py = pest.y - gardener.y;
    const distance = Math.hypot(px, py);
    if (distance > SPRAY_RANGE + pest.radius || distance < 1) return false;
    const dot = (px / distance) * aimDx + (py / distance) * aimDy;
    return dot >= SPRAY_CONE_COS;
  });
}
