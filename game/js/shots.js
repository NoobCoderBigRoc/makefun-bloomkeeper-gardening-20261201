// shots.js — deterministic garden scenes for the maker's screenshots
// and for the title-screen backdrop. Each scene is built with the
// game's own planting functions, then posed: the screenshots are
// real renders of this code, never edited pictures.

import { plantSeedInBed } from './flowers.js';
import { makePest } from './pests.js';

function poseFlower(state, bedIndex, typeKey, stage, waterLevel) {
  const bed = state.beds[bedIndex];
  const flower = plantSeedInBed(bed, typeKey);
  flower.stage = stage;
  flower.waterLevel = waterLevel;
  flower.health = 100;
  flower.wiltSecondsLeft = stage === 3 ? 13 : 16;
  bed.soilMoisture = waterLevel;
  return flower;
}

function posePest(state, kindKey, x, y, targetBedIndex) {
  const pest = makePest(kindKey, x < 480 ? 'left' : 'right', 1);
  pest.x = x;
  pest.y = y;
  pest.targetBedIndex = targetBedIndex;
  state.pests.push(pest);
  return pest;
}

export function populateDemoGarden(state) {
  const plan = [
    ['daisy', 3, 0.8], ['tulip', 2, 0.6], ['daisy', 1, 0.7], ['rose', 2, 0.5],
    ['tulip', 3, 0.9], ['daisy', 0, 0.5], ['rose', 3, 0.85], ['tulip', 1, 0.6],
    ['daisy', 2, 0.65], ['rose', 1, 0.55], ['tulip', 3, 0.8], ['daisy', 3, 0.9],
  ];
  plan.forEach(([typeKey, stage, water], index) => poseFlower(state, index, typeKey, stage, water));
}

export function setupCoverScene(state) {
  populateDemoGarden(state);
  state.day = 3;
  state.score = 1250;
  state.hearts = 5;
  state.dayProgress = 0.35;
  state.inventory.seeds = { daisy: 5, tulip: 3, rose: 2 };
  state.inventory.harvested = { daisy: 4, tulip: 2, rose: 1 };
  state.inventory.totalHarvested = 7;
  state.gardener.x = 480;
  state.gardener.y = 540;
  posePest(state, 'aphid', 872, 150, 3);
}

export function setupActionScene(state) {
  populateDemoGarden(state);
  state.day = 4;
  state.score = 1860;
  state.hearts = 4;
  state.dayProgress = 0.58;
  state.inventory.seeds = { daisy: 3, tulip: 2, rose: 1 };
  state.inventory.harvested = { daisy: 6, tulip: 3, rose: 2 };
  state.inventory.totalHarvested = 11;
  state.gardener.x = 428;
  state.gardener.y = 336;
  state.gardener.facing = 1;
  const chewer = posePest(state, 'aphid', 548, 288, 6);
  chewer.chewing = true;
  state.beds[6].flower.health = 62;
  posePest(state, 'beetle', 838, 128, 7);
  posePest(state, 'caterpillar', 140, 545, 8);
  state.gardener.spraying = true;
  state.gardener.sprayAngle = Math.atan2(288 - 336, 548 - 428);
  for (let i = 0; i < 14; i++) {
    const t = i / 14;
    state.sprayParticles.push({
      x: 428 + (548 - 428) * t + (i % 3) * 2,
      y: 336 + (288 - 336) * t + Math.sin(i * 1.7) * 6,
      r: 2.5 + (i % 4),
      life: 0.4,
    });
  }
}

export function setupBossScene(state) {
  populateDemoGarden(state);
  state.day = 5;
  state.score = 2340;
  state.hearts = 4;
  state.dayProgress = 0.45;
  state.inventory.seeds = { daisy: 4, tulip: 3, rose: 2 };
  state.inventory.harvested = { daisy: 7, tulip: 4, rose: 2 };
  state.inventory.totalHarvested = 13;
  state.gardener.x = 330;
  state.gardener.y = 345;
  state.gardener.facing = 1;
  const boss = posePest(state, 'boss', 585, 320, 6);
  boss.hitPoints = 11;
  posePest(state, 'aphid', 800, 180, 7);
  posePest(state, 'beetle', 150, 160, 0);
  state.gardener.spraying = true;
  state.gardener.sprayAngle = Math.atan2(320 - 345, 585 - 330);
  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    state.sprayParticles.push({
      x: 330 + (585 - 330) * t,
      y: 345 + (320 - 345) * t + Math.sin(i * 1.9) * 8,
      r: 2.5 + (i % 4),
      life: 0.4,
    });
  }
}

export function setupGameOverScene(state) {
  populateDemoGarden(state);
  state.beds[1].flower = null;
  state.beds[5].flower = null;
  state.beds[6].flower = null;
  state.beds[10].flower = null;
  state.day = 8;
  state.score = 3175;
  state.hearts = 0;
  state.dayProgress = 0.8;
  state.inventory.seeds = { daisy: 1, tulip: 0, rose: 0 };
  state.inventory.harvested = { daisy: 11, tulip: 6, rose: 4 };
  state.inventory.totalHarvested = 21;
  state.pestsWashed = 23;
  state.gardener.x = 480;
  state.gardener.y = 400;
  posePest(state, 'beetle', 620, 250, 4);
  posePest(state, 'caterpillar', 260, 470, 9);
}

export function applyShotSceneFromUrl(state) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  state.shotFrozen = true;
  state.demoMode = false;
  if (shot === 'cover') { setupCoverScene(state); state.mode = 'play'; }
  else if (shot === 'action') { setupActionScene(state); state.mode = 'play'; }
  else if (shot === 'boss') { setupBossScene(state); state.mode = 'play'; }
  else if (shot === 'over') { setupGameOverScene(state); state.mode = 'over'; }
  else { state.shotFrozen = false; return false; }
  return true;
}
