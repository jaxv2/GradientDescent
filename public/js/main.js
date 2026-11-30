// main.js
// The conductor. It builds the road, starts the rules engine, and then runs
// the loop every game has at its heart, about 60 times a second:
//   1. read the controls   2. advance the rules   3. draw the result

import { buildTrack } from './track.js';
import { createGame } from './game.js';
import { render } from './render.js';
import { createUI } from './ui.js';

const canvas = document.getElementById('road');
const ctx = canvas.getContext('2d', { alpha: false });
const V = { W: 0, H: 0, HZ: 0, SX: 0, SY: 0, DPR: 1 };

function resize() {
  const r = canvas.getBoundingClientRect();
  V.DPR = Math.min(window.devicePixelRatio || 1, 2);
  V.W = canvas.width = Math.max(320, Math.round(r.width * V.DPR));
  V.H = canvas.height = Math.max(320, Math.round(r.height * V.DPR));
  V.HZ = Math.round(V.H * (V.H > V.W ? 0.44 : 0.47));   // where the horizon sits
  V.SY = V.H - V.HZ;
  V.SX = Math.max(V.W / 2, V.SY * 0.62);                // keeps the road a sensible width on tall phones
}
window.addEventListener('resize', resize);
resize();

// ---------- sound: a few synthesised blips, no audio files ----------
let audio = null, muted = false;
const NOTES = {
  pickup: [[880, 0.07, 'square'], [1320, 0.09, 'square']],
  upgrade: [[520, 0.06, 'triangle'], [780, 0.06, 'triangle'], [1040, 0.1, 'triangle']],
  hit: [[140, 0.18, 'sawtooth']],
  boost: [[300, 0.25, 'sawtooth', 900]],
  jump: [[400, 0.3, 'sine', 500]],
  crack: [[1200, 0.05, 'square'], [900, 0.05, 'square'], [1500, 0.12, 'square']],
  cam: [[2000, 0.04, 'square']],
  finish: [[523, 0.12, 'square'], [659, 0.12, 'square'], [784, 0.12, 'square'], [1047, 0.3, 'square']],
};
function sfx(name) {
  if (!audio || muted || !NOTES[name]) return;
  let at = audio.currentTime;
  for (const [freq, dur, type, slide] of NOTES[name]) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq + slide, at + dur);
    g.gain.setValueAtTime(0.05, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(audio.destination); o.start(at); o.stop(at + dur + 0.02);
    at += dur;
  }
}
const muteBtn = document.getElementById('mute');
muteBtn.addEventListener('click', () => {
  muted = !muted; muteBtn.textContent = muted ? 'Sound off' : 'Sound on'; muteBtn.setAttribute('aria-pressed', String(muted));
});

// ---------- the game ----------
const track = buildTrack();
let ui;
const game = createGame(track, (type, data) => ui && ui.handle(type, data));
ui = createUI({
  game, sfx,
  onDrive() {
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; } }
    game.reset('drive');
  },
});

// ---------- controls ----------
const keys = new Set();
const pointers = new Map();
const LEFT = ['ArrowLeft', 'a', 'A'], RIGHT = ['ArrowRight', 'd', 'D'];
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (LEFT.includes(e.key) || RIGHT.includes(e.key)) { keys.add(e.key); assist = false; e.preventDefault(); }
  if ((e.key === 'Enter' || e.key === ' ') && ui.isTitle() && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); ui.startDrive(); }
});
window.addEventListener('keyup', (e) => keys.delete(e.key));
window.addEventListener('blur', () => { keys.clear(); pointers.clear(); });
// Touch steering is graded: near the middle of the screen is a gentle turn,
// out towards the edge is a full one.
const side = (e) => {
  const half = window.innerWidth / 2, d = (e.clientX - half) / half;
  return Math.sign(d || 1) * Math.min(1, 0.45 + Math.abs(d) * 0.9);
};
// Steering help is on for fingers (and mice), off for keyboards.
let assist = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
canvas.addEventListener('pointerdown', (e) => { assist = true; pointers.set(e.pointerId, side(e)); e.preventDefault(); });
canvas.addEventListener('pointermove', (e) => { if (pointers.has(e.pointerId)) pointers.set(e.pointerId, side(e)); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(ev, (e) => pointers.delete(e.pointerId));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function readInput() {
  let v = 0;
  if (LEFT.some((k) => keys.has(k))) v -= 1;
  if (RIGHT.some((k) => keys.has(k))) v += 1;
  if (pointers.size) v = [...pointers.values()].pop();   // the most recent finger wins
  return v;
}

// ---------- the loop ----------
// The rules advance in fixed 1/120-second steps no matter how fast the screen
// refreshes, so the car handles the same on every device.
const STEP = 1 / 120;
let last = performance.now(), acc = 0, clock = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now; acc += dt; clock += dt;
  game.s.input = readInput();
  game.s.assist = assist;
  while (acc >= STEP) { game.update(STEP); acc -= STEP; }
  render(ctx, V, game, track, clock, dt);
  if (game.s.mode === 'drive') ui.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Signs on the road are drawn with the display fonts; make sure they are loaded.
if (document.fonts) for (const f of ['400 20px "Shrikhand"', '700 20px "Barlow Condensed"', '700 20px "Courier Prime"']) document.fonts.load(f);

// A small window onto the game's state, used by automated browser checks.
window.__gd = { game, track, V };
