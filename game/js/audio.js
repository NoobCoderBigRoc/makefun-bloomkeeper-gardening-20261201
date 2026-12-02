// audio.js — every sound is synthesised with WebAudio, no audio files.
// Short bright blips for gardening actions, a hiss for the spray jet,
// a low buzz when a Heart is lost and a little bell at dawn.

let audioContext = null;

export function ensureAudioContext() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return audioContext;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  } catch {
    audioContext = null;
  }
  return audioContext;
}

function playTone(frequency, durationSeconds, type, volume, slideTo) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + durationSeconds);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSeconds);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + durationSeconds);
}

function playNoiseBurst(durationSeconds, volume) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * durationSeconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2600;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export function playPlantSound() { playTone(320, 0.12, 'triangle', 0.16, 540); }
export function playWaterSound() { playNoiseBurst(0.22, 0.10); playTone(720, 0.18, 'sine', 0.05, 420); }
export function playSpraySound() { playNoiseBurst(0.09, 0.05); }
export function playHarvestSound() {
  playTone(660, 0.1, 'triangle', 0.14);
  setTimeout(() => playTone(880, 0.12, 'triangle', 0.14), 70);
  setTimeout(() => playTone(1320, 0.18, 'triangle', 0.12), 140);
}
export function playPestDownSound() { playTone(520, 0.14, 'square', 0.08, 130); }
export function playHeartLostSound() { playTone(196, 0.4, 'sawtooth', 0.14, 98); }
export function playDawnBellSound() {
  playTone(1046, 0.22, 'sine', 0.12);
  setTimeout(() => playTone(1568, 0.3, 'sine', 0.10), 120);
}
export function playBossAlarmSound() {
  playTone(220, 0.18, 'square', 0.12);
  setTimeout(() => playTone(220, 0.18, 'square', 0.12), 220);
  setTimeout(() => playTone(330, 0.3, 'square', 0.12), 440);
}
export function playGameOverSound() {
  playTone(523, 0.25, 'triangle', 0.13);
  setTimeout(() => playTone(392, 0.25, 'triangle', 0.13), 240);
  setTimeout(() => playTone(262, 0.55, 'triangle', 0.13), 480);
}
