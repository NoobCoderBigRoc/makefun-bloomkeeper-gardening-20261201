// main.js — BLOOMKEEPER's game loop and rule keeper.
// Owns the state, the clock, the day changes, planting / watering /
// harvesting, the spray jet, the demo gardener, and winning/losing.

import { makeEmptyBeds, bedIndexAtPoint, bedCentre, plantSeedInBed, updateFlowerGrowth, waterFlowerInBed, isFlowerBlooming, isFlowerWilted, harvestScoreFor, FLOWER_TYPE_KEYS } from './flowers.js';
import { makeGardener, moveGardenerWithKeys, stepGardenerMovement, sendGardenerToBed, gardenerArrivedAtPendingBed, trySpendWater, refillWaterSlowly, pestsInSprayCone } from './gardener.js';
import { makePest, pickPestKindForSpawn, updatePestMovement, damagePest } from './pests.js';
import { DAY_LENGTH_SECONDS, seasonForDay, wavePlanForDay, endOfDayRewards, isBossDay } from './days.js';
import { createInputState } from './input.js';
import { drawWholeGarden, drawTitleScreen, drawPausedOverlay, drawGameOverScreen } from './render.js';
import { ensureAudioContext, playPlantSound, playWaterSound, playSpraySound, playHarvestSound, playPestDownSound, playHeartLostSound, playDawnBellSound, playBossAlarmSound, playGameOverSound } from './audio.js';
import { populateDemoGarden, applyShotSceneFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

function createFreshState() {
  return {
    mode: 'title',
    demoMode: false,
    shotFrozen: false,
    score: 0,
    hearts: 5,
    maxHearts: 5,
    day: 1,
    dayProgress: 0,
    timeInDaySeconds: 0,
    beds: makeEmptyBeds(),
    pests: [],
    gardener: makeGardener(),
    inventory: {
      seeds: { daisy: 6, tulip: 4, rose: 3 },
      harvested: { daisy: 0, tulip: 0, rose: 0 },
      totalHarvested: 0,
    },
    selectedSeedIndex: 0,
    pestsWashed: 0,
    dayBonus: 0,
    sprayParticles: [],
    bannerText: '',
    bannerSubText: '',
    bannerSeconds: 0,
    pestsLeftToSpawn: 0,
    spawnTimerSeconds: 0,
    bossSpawnTimerSeconds: -1,
    waveSpeedScale: 1,
    spaceSprayHeld: false,
    mouseHoldSeconds: 0,
    demoThinkSeconds: 0,
    demoAim: null,
    titleIdleSeconds: 0,
  };
}

const state = createFreshState();
populateDemoGarden(state);
state.demoMode = true;
// A read handle for the maker's own play-tests in a headless browser.
window.__bloomkeeperState = state;

function announceStatus() {
  if (statusLine) {
    statusLine.textContent = `BLOOMKEEPER day ${state.day}, score ${state.score}, hearts ${state.hearts}, mode ${state.mode}`;
  }
}

function showBanner(text, subText, seconds) {
  state.bannerText = text;
  state.bannerSubText = subText;
  state.bannerSeconds = seconds;
}

function beginWaveForCurrentDay() {
  const plan = wavePlanForDay(state.day);
  state.pestsLeftToSpawn = plan.regularCount;
  state.spawnTimerSeconds = 1.2;
  state.waveSpeedScale = plan.speedScale;
  state.bossSpawnTimerSeconds = plan.bossCount > 0 ? 7 : -1;
}

function startNewGame() {
  const fresh = createFreshState();
  Object.assign(state, fresh);
  state.mode = 'play';
  state.demoMode = false;
  beginWaveForCurrentDay();
  showBanner('DAY 1 — SPRING', 'Plant a bed to get growing!', 2.6);
  announceStatus();
}

function advanceToNextDay() {
  state.day += 1;
  state.timeInDaySeconds = 0;
  endOfDayRewards(state);
  beginWaveForCurrentDay();
  if (isBossDay(state.day)) {
    showBanner(`DAY ${state.day} — BOSS DAY!`, 'The KING BEETLE comes at mid-morning!', 3.2);
    playBossAlarmSound();
  } else {
    showBanner(`DAY ${state.day} — ${seasonForDay(state.day)}`, `Dawn bonus +${state.dayBonus} · seeds restocked`, 2.6);
    playDawnBellSound();
  }
  announceStatus();
}

function performBedAction(bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return;
  if (!bed.flower) {
    const typeKey = FLOWER_TYPE_KEYS[state.selectedSeedIndex];
    if (state.inventory.seeds[typeKey] <= 0) {
      // Out of that packet: fall back to any seed still in the tin.
      const fallback = FLOWER_TYPE_KEYS.find((key) => state.inventory.seeds[key] > 0);
      if (!fallback) { showBanner('NO SEEDS LEFT', 'Harvest blooms to earn more seeds', 1.6); return; }
      state.selectedSeedIndex = FLOWER_TYPE_KEYS.indexOf(fallback);
      return performBedAction(bedIndex);
    }
    state.inventory.seeds[typeKey] -= 1;
    plantSeedInBed(bed, typeKey);
    playPlantSound();
    return;
  }
  if (isFlowerBlooming(bed.flower)) {
    const gained = harvestScoreFor(bed.flower, seasonForDay(state.day));
    state.score += gained;
    state.inventory.harvested[bed.flower.typeKey] += 1;
    state.inventory.totalHarvested += 1;
    if (Math.random() < 0.35) state.inventory.seeds[bed.flower.typeKey] += 1;
    bed.flower = null;
    playHarvestSound();
    announceStatus();
    return;
  }
  if (trySpendWater(state.gardener, 11)) {
    waterFlowerInBed(bed, 0.55);
    playWaterSound();
  }
}

function handleCanvasPress(x, y) {
  ensureAudioContext();
  state.titleIdleSeconds = 0;
  if (state.mode === 'title' || state.mode === 'over') {
    startNewGame();
    return;
  }
  if (state.mode !== 'play') return;
  if (state.demoMode) {
    state.demoMode = false;
    showBanner('YOU HAVE THE CAN!', 'Demo off — the garden is yours', 1.6);
    return;
  }
  const bedIndex = bedIndexAtPoint(x, y);
  if (bedIndex >= 0) {
    sendGardenerToBed(state.gardener, bedIndex, bedCentre(bedIndex));
  }
}

const input = createInputState(canvas, {
  onConfirmKey() {
    ensureAudioContext();
    if (state.mode === 'title' || state.mode === 'over') startNewGame();
    else if (state.demoMode) state.demoMode = false;
  },
  onPauseKey() {
    if (state.mode === 'play') state.mode = 'pause';
    else if (state.mode === 'pause') state.mode = 'play';
  },
  onSeedKey(index) { state.selectedSeedIndex = index; },
  onSprayHeld(held) { state.spaceSprayHeld = held; },
  onCanvasPress: handleCanvasPress,
});

function spawnDuePests(deltaSeconds) {
  if (state.pestsLeftToSpawn > 0) {
    state.spawnTimerSeconds -= deltaSeconds;
    if (state.spawnTimerSeconds <= 0) {
      const plan = wavePlanForDay(state.day);
      state.spawnTimerSeconds = plan.spawnIntervalSeconds;
      state.pestsLeftToSpawn -= 1;
      const side = Math.random() < 0.5 ? 'left' : 'right';
      state.pests.push(makePest(pickPestKindForSpawn(state.day), side, state.waveSpeedScale));
    }
  }
  if (state.bossSpawnTimerSeconds > 0) {
    state.bossSpawnTimerSeconds -= deltaSeconds;
    if (state.bossSpawnTimerSeconds <= 0) {
      state.bossSpawnTimerSeconds = -1;
      state.pests.push(makePest('boss', Math.random() < 0.5 ? 'left' : 'right', 1));
      showBanner('THE KING BEETLE IS HERE!', 'Wash him off the blooms!', 2.4);
      playBossAlarmSound();
    }
  }
}

function applySprayJet(deltaSeconds, aimX, aimY) {
  const gardener = state.gardener;
  const targets = pestsInSprayCone(gardener, state.pests, aimX, aimY);
  if (targets.length === 0 || gardener.waterTank <= 0.5) {
    gardener.spraying = false;
    return;
  }
  gardener.spraying = true;
  gardener.waterTank = Math.max(0, gardener.waterTank - deltaSeconds * 16);
  if (Math.random() < 0.3) playSpraySound();
  for (const pest of targets) {
    if (damagePest(pest, deltaSeconds * 3.1)) {
      state.score += pest.kindKey === 'boss' ? 300 : 15;
      state.pestsWashed += 1;
      playPestDownSound();
    }
  }
  state.pests = state.pests.filter((pest) => pest.hitPoints > 0);
  for (let i = 0; i < 3; i++) {
    const angle = gardener.sprayAngle + (Math.random() - 0.5) * 0.35;
    const distance = 60 + Math.random() * 130;
    state.sprayParticles.push({
      x: gardener.x + Math.cos(angle) * distance,
      y: gardener.y + Math.sin(angle) * distance,
      r: 2 + Math.random() * 3.4,
      life: 0.32,
    });
  }
}

// The demo gardener: a simple keeper who fights fires in order —
// a pest on a bloom first, then a ripe bloom, then a thirsty flower,
// then an empty bed. She plays behind the title screen and whenever
// the player leaves the garden alone in demo mode.
function runDemoGardener(deltaSeconds) {
  const gardener = state.gardener;
  state.demoThinkSeconds -= deltaSeconds;
  const chewing = state.pests.find((pest) => pest.chewing);
  if (chewing) {
    state.demoAim = { x: chewing.x, y: chewing.y };
    const distance = Math.hypot(chewing.x - gardener.x, chewing.y - gardener.y);
    if (distance > 130) {
      gardener.destination = { x: chewing.x - 110, y: chewing.y + 20 };
      gardener.spraying = false;
    } else {
      gardener.destination = null;
      applySprayJet(deltaSeconds, chewing.x, chewing.y);
    }
    return;
  }
  gardener.spraying = false;
  state.demoAim = null;
  if (state.demoThinkSeconds > 0) return;
  state.demoThinkSeconds = 0.35;
  const bloomBed = state.beds.find((bed) => isFlowerBlooming(bed.flower));
  const thirstyBed = state.beds.find((bed) => bed.flower && !isFlowerBlooming(bed.flower) && bed.flower.waterLevel < 0.4);
  const emptyBed = state.beds.find((bed) => !bed.flower);
  const target = bloomBed || thirstyBed || emptyBed;
  if (target) {
    if (emptyBed && target === emptyBed) {
      const richest = FLOWER_TYPE_KEYS.reduce((a, b) => (state.inventory.seeds[a] >= state.inventory.seeds[b] ? a : b));
      state.selectedSeedIndex = FLOWER_TYPE_KEYS.indexOf(richest);
    }
    sendGardenerToBed(gardener, target.index, bedCentre(target.index));
  }
}

function updateGame(deltaSeconds) {
  if (state.mode === 'title') {
    state.titleIdleSeconds += deltaSeconds;
    // The demo garden grows behind the title; pests stay polite.
    for (const bed of state.beds) updateFlowerGrowth(bed, deltaSeconds * 0.5);
    return;
  }
  if (state.mode !== 'play') return;

  state.bannerSeconds = Math.max(0, state.bannerSeconds - deltaSeconds);
  state.timeInDaySeconds += deltaSeconds;
  state.dayProgress = Math.min(1, state.timeInDaySeconds / DAY_LENGTH_SECONDS);
  if (state.timeInDaySeconds >= DAY_LENGTH_SECONDS) advanceToNextDay();

  for (const bed of state.beds) {
    updateFlowerGrowth(bed, deltaSeconds);
    if (bed.flower && isFlowerWilted(bed.flower)) {
      bed.flower = null;
      showBanner('A BLOOM WILTED…', 'Pick blooms before the petals fall', 1.5);
    }
  }

  spawnDuePests(deltaSeconds);

  const gardener = state.gardener;
  if (state.demoMode) {
    runDemoGardener(deltaSeconds);
    stepGardenerMovement(gardener, { dx: 0, dy: 0 }, deltaSeconds);
  } else {
    const move = moveGardenerWithKeys(gardener, input.keysDown, deltaSeconds);
    stepGardenerMovement(gardener, move, deltaSeconds);
    // Spraying: hold the mouse a moment, or hold Space, aimed by mouse.
    state.mouseHoldSeconds = input.mouseDown ? state.mouseHoldSeconds + deltaSeconds : 0;
    const wantSpray = state.spaceSprayHeld || state.mouseHoldSeconds > 0.18;
    if (wantSpray) applySprayJet(deltaSeconds, input.mouseX, input.mouseY);
    else gardener.spraying = false;
  }
  if (gardenerArrivedAtPendingBed(gardener)) {
    const bedIndex = gardener.pendingBedIndex;
    gardener.pendingBedIndex = -1;
    performBedAction(bedIndex);
  }
  refillWaterSlowly(gardener, deltaSeconds);

  for (const pest of [...state.pests]) {
    const outcome = updatePestMovement(pest, state.beds, deltaSeconds);
    if (outcome === 'ate-bloom') {
      state.hearts -= 1;
      playHeartLostSound();
      showBanner('A BLOOM WAS EATEN!', `${state.hearts} Garden Hearts left`, 1.8);
      announceStatus();
      if (state.hearts <= 0) {
        state.mode = 'over';
        playGameOverSound();
        announceStatus();
      }
    }
  }
  state.pests = state.pests.filter((pest) => pest.x > -90 && pest.x < 1050);
  for (const drop of state.sprayParticles) drop.life -= deltaSeconds;
  state.sprayParticles = state.sprayParticles.filter((drop) => drop.life > 0);
}

let lastTimestamp = performance.now();
function frame(timestamp) {
  const deltaSeconds = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  const nowSeconds = timestamp / 1000;
  if (!state.shotFrozen) updateGame(deltaSeconds);
  if (state.mode === 'title') drawTitleScreen(ctx, state, nowSeconds);
  else if (state.mode === 'over') drawGameOverScreen(ctx, state, nowSeconds);
  else {
    drawWholeGarden(ctx, state, nowSeconds);
    if (state.mode === 'pause') drawPausedOverlay(ctx, state);
  }
  requestAnimationFrame(frame);
}

// Screenshot scenes and ?demo=1 are how the maker photographs and
// play-tests the garden; normal visitors just get the title screen.
const shotApplied = applyShotSceneFromUrl(state);
if (!shotApplied && new URLSearchParams(window.location.search).get('demo') === '1') {
  state.mode = 'play';
  state.demoMode = true;
  beginWaveForCurrentDay();
}
announceStatus();
requestAnimationFrame(frame);
