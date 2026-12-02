// render.js — all of BLOOMKEEPER's drawing, in code, on one canvas.
// Signature look: a saturated storybook garden — striped lawn, dark
// soil beds with chunky flowers you can read from across the room,
// a white-and-teal gardener robot, and a chunky HUD where the beds
// stay the hero. Top centre is the SCORE, top right the Hearts,
// top left the season calendar, and the bottom bar is the seed and
// harvest inventory with the watering-can water tank.

import { FLOWER_TYPES, bedRect } from './flowers.js';
import { calendarLabel, dayWithinSeason, seasonForDay, DAYS_PER_SEASON } from './days.js';
import { isBossPest } from './pests.js';

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 640;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-13, -4, -6, -13, 0, -6);
  ctx.bezierCurveTo(6, -13, 13, -4, 0, 7);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4757' : 'rgba(255,255,255,0.22)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#7a1220';
  ctx.stroke();
  ctx.restore();
}

function drawFlowerInBed(ctx, bed, nowSeconds) {
  const rect = bedRect(bed.index);
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 18;
  const flower = bed.flower;
  if (!flower) return;
  const type = FLOWER_TYPES[flower.typeKey];
  const sway = Math.sin(nowSeconds * 1.6 + flower.swayPhase) * 3;
  if (flower.stage === 0) {
    ctx.fillStyle = '#3d2b16';
    for (const [ox, oy] of [[-26, 0], [0, 6], [26, 0], [-12, 12], [14, 13]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox, baseY - 8 + oy * 0.3, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SEEDS', cx, baseY - 26);
    return;
  }
  // Stem and leaves for every stage past seed.
  ctx.strokeStyle = type.stem;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway * 0.4, baseY - 26, cx + sway, baseY - 48);
  ctx.stroke();
  ctx.fillStyle = '#37b24d';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 13, baseY - 16, 13, 6, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const headX = cx + sway;
  const headY = baseY - 58;
  if (flower.stage === 1) {
    ctx.fillStyle = '#51cf66';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(headX + side * 9, headY + 8, 11, 5.5, side * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.arc(headX, headY, 7, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (flower.stage === 2) {
    ctx.fillStyle = type.petal;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 24);
    ctx.bezierCurveTo(headX + 15, headY - 8, headX + 11, headY + 10, headX, headY + 14);
    ctx.bezierCurveTo(headX - 11, headY + 10, headX - 15, headY - 8, headX, headY - 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#69db7c';
    ctx.beginPath();
    ctx.ellipse(headX - 10, headY + 12, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(headX + 10, headY + 12, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // BLOOM: big open petals, impossible to miss.
  const wilt = Math.max(0, Math.min(1, flower.wiltSecondsLeft / 6));
  const droop = (1 - wilt) * 7;
  ctx.save();
  ctx.translate(headX, headY + droop);
  ctx.fillStyle = type.petal;
  const petalCount = flower.typeKey === 'rose' ? 8 : 7;
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2 + flower.swayPhase * 0.1;
    ctx.beginPath();
    ctx.ellipse(Math.cos(angle) * 17, Math.sin(angle) * 17, 14, 10, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = type.centre;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  if (flower.wiltSecondsLeft < 6) {
    ctx.fillStyle = '#fff3bf';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PICK ME!', cx, rect.y + 20);
  }
}

function drawBed(ctx, bed, nowSeconds) {
  const rect = bedRect(bed.index);
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, rect.x - 5, rect.y - 5, rect.w + 10, rect.h + 10, 12);
  ctx.fill();
  const damp = bed.soilMoisture > 0.45;
  ctx.fillStyle = damp ? '#5d3d1e' : '#77512a';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let rowLine = 1; rowLine <= 2; rowLine++) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + (rect.h / 3) * rowLine);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h / 3) * rowLine);
    ctx.stroke();
  }
  if (!bed.flower) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMPTY BED', rect.x + rect.w / 2, rect.y + rect.h / 2 - 2);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('click to plant', rect.x + rect.w / 2, rect.y + rect.h / 2 + 16);
    return;
  }
  drawFlowerInBed(ctx, bed, nowSeconds);
  // Health + water pips under a chewed or thirsty flower.
  const flower = bed.flower;
  if (flower.health < 99 || flower.waterLevel < 0.3) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, rect.x + 14, rect.y + rect.h - 16, rect.w - 28, 8, 4);
    ctx.fill();
    ctx.fillStyle = flower.health < 40 ? '#ff6b6b' : '#ffd43b';
    roundRect(ctx, rect.x + 15, rect.y + rect.h - 15, (rect.w - 30) * Math.max(0, flower.health / 100), 6, 3);
    ctx.fill();
  }
}

function drawPest(ctx, pest, nowSeconds) {
  const wobble = Math.sin(pest.wobblePhase) * 2;
  ctx.save();
  ctx.translate(pest.x, pest.y + wobble * 0.3);
  const flash = pest.flashSeconds > 0;
  if (pest.kindKey === 'aphid') {
    ctx.fillStyle = flash ? '#ffffff' : '#7ed321';
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#417505';
    ctx.beginPath(); ctx.arc(8, -3, 5, 0, Math.PI * 2); ctx.fill();
  } else if (pest.kindKey === 'caterpillar') {
    ctx.fillStyle = flash ? '#ffffff' : '#a3d653';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-18 + i * 12, Math.sin(pest.wobblePhase + i) * 2.5, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5b8c1e';
    ctx.beginPath(); ctx.arc(24, -2, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    const boss = isBossPest(pest);
    ctx.fillStyle = flash ? '#ffffff' : (boss ? '#5f27cd' : '#8d5524');
    ctx.beginPath(); ctx.ellipse(0, 0, pest.radius, pest.radius * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = flash ? '#ffe3e3' : (boss ? '#9775fa' : '#c68a4a');
    ctx.beginPath(); ctx.ellipse(0, -pest.radius * 0.32, pest.radius * 0.62, pest.radius * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b1a08';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * pest.radius * 0.5, pest.radius * 0.4);
      ctx.lineTo(side * pest.radius * 0.95, pest.radius * 0.85 + wobble);
      ctx.stroke();
    }
    if (boss) {
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(-16, -pest.radius - 2); ctx.lineTo(-8, -pest.radius - 16); ctx.lineTo(0, -pest.radius - 4);
      ctx.lineTo(8, -pest.radius - 16); ctx.lineTo(16, -pest.radius - 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOSS', 0, -pest.radius - 22);
    }
  }
  // Eyes: two angry dots aimed at the flowers.
  ctx.fillStyle = '#111111';
  ctx.beginPath(); ctx.arc(4, -3, 2.2, 0, Math.PI * 2); ctx.arc(10, -3, 2.2, 0, Math.PI * 2); ctx.fill();
  if (pest.chewing) {
    ctx.fillStyle = '#fff3bf';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHOMP!', 0, -pest.radius - 10);
  }
  ctx.restore();
  if (pest.maxHitPoints > 1 && pest.hitPoints < pest.maxHitPoints) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, pest.x - 20, pest.y - pest.radius - 16, 40, 6, 3); ctx.fill();
    ctx.fillStyle = '#ff8787';
    roundRect(ctx, pest.x - 19, pest.y - pest.radius - 15, 38 * (pest.hitPoints / pest.maxHitPoints), 4, 2); ctx.fill();
  }
}

export function drawGardenerRobot(ctx, gardener, nowSeconds) {
  const bob = gardener.moving ? Math.sin(gardener.walkPhase) * 2.4 : Math.sin(nowSeconds * 2) * 1.1;
  ctx.save();
  ctx.translate(gardener.x, gardener.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 20 - bob, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs and body.
  ctx.fillStyle = '#495057';
  roundRect(ctx, -13, 8, 9, 13, 3); ctx.fill();
  roundRect(ctx, 4, 8, 9, 13, 3); ctx.fill();
  ctx.fillStyle = '#f1f3f5';
  roundRect(ctx, -18, -16, 36, 28, 10); ctx.fill();
  ctx.strokeStyle = '#0ca678';
  ctx.lineWidth = 3;
  roundRect(ctx, -18, -16, 36, 28, 10); ctx.stroke();
  ctx.fillStyle = '#0ca678';
  roundRect(ctx, -10, -8, 20, 11, 4); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BLOOM', 0, 1);
  // Head dome with one friendly eye.
  ctx.fillStyle = '#e7f5ff';
  ctx.beginPath(); ctx.arc(0, -27, 14, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0ca678'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#1864ab';
  ctx.beginPath(); ctx.arc(gardener.facing * 4, -29, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(gardener.facing * 4 + 1.6, -30.5, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0ca678'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -41); ctx.lineTo(0, -47); ctx.stroke();
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath(); ctx.arc(0, -49, 3.4, 0, Math.PI * 2); ctx.fill();
  // The watering can, always in her right hand.
  const canX = gardener.facing * 25;
  ctx.save();
  ctx.translate(canX, 2);
  ctx.scale(gardener.facing, 1);
  ctx.fillStyle = '#12b5a5';
  roundRect(ctx, -4, -8, 20, 15, 4); ctx.fill();
  ctx.strokeStyle = '#087f73'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(15, -4); ctx.lineTo(25, 2); ctx.stroke();
  ctx.fillStyle = '#087f73';
  ctx.beginPath(); ctx.ellipse(26, 3, 4.5, 3, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(2, -8); ctx.quadraticCurveTo(6, -15, 12, -9); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawSprayJet(ctx, gardener, particles) {
  if (!gardener.spraying) return;
  const angle = gardener.sprayAngle;
  ctx.strokeStyle = 'rgba(116, 200, 255, 0.55)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gardener.x + Math.cos(angle) * 26, gardener.y + Math.sin(angle) * 26);
  ctx.lineTo(gardener.x + Math.cos(angle) * 190, gardener.y + Math.sin(angle) * 190);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.8)';
  ctx.lineWidth = 5;
  ctx.stroke();
  for (const drop of particles) {
    ctx.fillStyle = 'rgba(165, 225, 255, 0.9)';
    ctx.beginPath(); ctx.arc(drop.x, drop.y, drop.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHudBar(ctx, state) {
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, VIEW_WIDTH, 60);
  ctx.fillStyle = '#1d6a3c';
  ctx.fillRect(0, 60, VIEW_WIDTH, 5);
  // Season calendar, top left.
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, 10, 8, 238, 44, 8); ctx.fill();
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`📅 ${calendarLabel(state.day)}`, 20, 30);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('SEASON CALENDAR', 20, 47);
  for (let dot = 0; dot < DAYS_PER_SEASON; dot++) {
    ctx.fillStyle = dot < dayWithinSeason(state.day) ? '#e8590c' : '#ced4da';
    ctx.beginPath(); ctx.arc(168 + dot * 15, 42, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Score, top centre, the biggest number on the screen.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('S C O R E', 480, 21);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = '#ffe066';
  ctx.fillText(String(state.score), 480, 53);
  // Day clock arc beside the score.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(592, 32, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd43b';
  ctx.beginPath(); ctx.arc(592, 32, 15, -Math.PI / 2, -Math.PI / 2 + state.dayProgress * Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText('DAY', 592, 35);
  // Garden Hearts, top right.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('GARDEN HEARTS', 948, 20);
  for (let heart = 0; heart < state.maxHearts; heart++) {
    drawHeart(ctx, 862 + heart * 22, 40, 21, heart < state.hearts);
  }
}

function drawInventoryBar(ctx, state) {
  ctx.fillStyle = '#7c4a16';
  ctx.fillRect(0, 552, VIEW_WIDTH, 88);
  ctx.fillStyle = '#96661f';
  ctx.fillRect(0, 552, VIEW_WIDTH, 6);
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 SEED INVENTORY  (keys 1-3, click a bed)', 14, 574);
  const seedKeys = ['daisy', 'tulip', 'rose'];
  seedKeys.forEach((key, i) => {
    const x = 14 + i * 148;
    const selected = state.selectedSeedIndex === i;
    ctx.fillStyle = selected ? '#ffe066' : '#e9d8a6';
    roundRect(ctx, x, 582, 138, 46, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 3; roundRect(ctx, x, 582, 138, 46, 8); ctx.stroke(); }
    ctx.fillStyle = FLOWER_TYPES[key].petal;
    ctx.beginPath(); ctx.arc(x + 20, 605, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d2b16';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(FLOWER_TYPES[key].name, x + 36, 601);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`× ${state.inventory.seeds[key]} seeds`, x + 36, 620);
  });
  // Harvest basket.
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('🧺 HARVEST', 472, 574);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`🌼 ${state.inventory.harvested.daisy}   🌷 ${state.inventory.harvested.tulip}   🌹 ${state.inventory.harvested.rose}`, 472, 606);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`BLOOMS PICKED: ${state.inventory.totalHarvested}`, 472, 626);
  // Watering can tank.
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('💧 WATERING CAN IN HAND', 742, 574);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, 742, 584, 204, 20, 9); ctx.fill();
  ctx.fillStyle = '#4dabf7';
  roundRect(ctx, 744, 586, 200 * (state.gardener.waterTank / 100), 16, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(state.demoMode ? 'DEMO — click to take over' : 'WASD move · Click bed · Hold: spray', 742, 626);
}

function drawBanner(ctx, text, subText, colour) {
  ctx.fillStyle = 'rgba(10, 40, 20, 0.82)';
  roundRect(ctx, 230, 238, 500, 118, 18); ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 4;
  roundRect(ctx, 230, 238, 500, 118, 18); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 480, 292);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffe066';
  ctx.fillText(subText, 480, 326);
}

export function drawWholeGarden(ctx, state, nowSeconds) {
  // Striped lawn.
  for (let stripe = 0; stripe < 12; stripe++) {
    ctx.fillStyle = stripe % 2 === 0 ? '#69b455' : '#5da34a';
    ctx.fillRect(stripe * 80, 60, 80, 492);
  }
  ctx.fillStyle = '#c9a15c';
  ctx.fillRect(0, 536, VIEW_WIDTH, 16);
  for (const bed of state.beds) drawBed(ctx, bed, nowSeconds);
  for (const pest of state.pests) drawPest(ctx, pest, nowSeconds);
  drawSprayJet(ctx, state.gardener, state.sprayParticles);
  drawGardenerRobot(ctx, state.gardener, nowSeconds);
  drawHudBar(ctx, state);
  drawInventoryBar(ctx, state);
  if (state.bannerSeconds > 0 && state.bannerText) {
    drawBanner(ctx, state.bannerText, state.bannerSubText, '#ffd43b');
  }
}

export function drawTitleScreen(ctx, state, nowSeconds) {
  drawWholeGarden(ctx, state, nowSeconds);
  ctx.fillStyle = 'rgba(8, 35, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BLOOMKEEPER', 480, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillText('花 园 守 卫 · GARDEN DEFENSE', 480, 208);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Plant flowers. Water them awake. Pick them before they wilt.', 480, 262);
  ctx.fillText('Wash the aphids, beetles and caterpillars off with your watering can!', 480, 292);
  ctx.fillStyle = '#d3f9d8';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('WASD / Arrows — walk      Mouse click a bed — plant · water · pick', 480, 348);
  ctx.fillText('Hold mouse / Space — spray pests      1 · 2 · 3 — choose seeds      P — pause', 480, 378);
  ctx.fillText('A pest that eats a BLOOM costs 1 Garden Heart. Boss beetle every Day 5!', 480, 408);
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(state.demoMode ? '— DEMO PLAYING · PRESS ENTER OR CLICK TO PLAY —' : '— PRESS ENTER OR CLICK TO START —', 480, 472);
}

export function drawPausedOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(8, 35, 16, 0.66)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 480, 300);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe066';
  ctx.fillText('Press P to keep gardening', 480, 342);
}

export function drawGameOverScreen(ctx, state, nowSeconds) {
  drawWholeGarden(ctx, state, nowSeconds);
  ctx.fillStyle = 'rgba(30, 8, 12, 0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ff8787';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GAME OVER', 480, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('The pests ate the last blooming flower…', 480, 232);
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${state.score}`, 480, 310);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`You reached ${calendarLabel(state.day)}`, 480, 356);
  ctx.fillText(`Blooms picked: ${state.inventory.totalHarvested} · Pests washed away: ${state.pestsWashed}`, 480, 390);
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('— PRESS ENTER OR CLICK TO GARDEN AGAIN —', 480, 466);
}
