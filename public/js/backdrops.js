// backdrops.js
// The sky and the skyline behind the road, one painting per leg.
// The drive starts in late-afternoon light at Bondi and ends after dark at
// Barangaroo, so the sky does some of the storytelling.

import { LEGS } from './content.js';

const TAU = Math.PI * 2;
const INK = '#14213d';

// Screen-print effects. Skies are printed in flat bands, not smooth fades;
// a dot screen ("halftone") lightens the sky towards the horizon.
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
let dots = null, dotsFor = 0;
function halftone(ctx, V) {
  const size = Math.round(7 * V.DPR);
  if (!dots || dotsFor !== size) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'); x.fillStyle = '#fff';
    x.beginPath(); x.arc(size / 2, size / 2, size * 0.24, 0, TAU); x.fill();
    dots = ctx.createPattern(c, 'repeat'); dotsFor = size;
  }
  const base = ctx.globalAlpha;
  ctx.fillStyle = dots;
  ctx.globalAlpha = base * 0.16; ctx.fillRect(0, V.HZ * 0.45, V.W, V.HZ * 0.3);
  ctx.globalAlpha = base * 0.32; ctx.fillRect(0, V.HZ * 0.75, V.W, V.HZ * 0.25 + 2);
  ctx.globalAlpha = base;
}
// A flat sun with slots cut out of its lower half, as on a surf poster.
function sun(ctx, x, y, r, color, sky) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, r * 0.05); ctx.stroke();
  ctx.fillStyle = sky;
  for (let i = 0; i < 4; i++) {
    const yy = y + r * (0.18 + i * 0.2), half = Math.sqrt(Math.max(0, r * r - (yy - y) ** 2)) + r * 0.06;
    ctx.fillRect(x - half, yy, half * 2, r * (0.045 + i * 0.022));
  }
}
function inked(ctx, HZ) { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, HZ * 0.007); ctx.lineJoin = 'round'; ctx.stroke(); }

function skyline(ctx, W, HZ, ox, seed, color, lit, scale) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let x = -W * 0.1 + ox;
  while (x < W * 1.1 + ox) {
    const w = W * (0.025 + r() * 0.04), h = HZ * (0.08 + r() * 0.3) * scale;
    ctx.fillStyle = color; ctx.fillRect(x, HZ - h, w, h + 2);
    if (lit) {
      ctx.fillStyle = lit;
      const cols = Math.max(2, Math.floor(w / (W * 0.009))), rows = Math.floor(h / (HZ * 0.03));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        if (r() < 0.45) ctx.fillRect(x + (i + 0.3) * (w / cols), HZ - h + (j + 0.3) * (h / rows), (w / cols) * 0.4, (h / rows) * 0.4);
      }
    }
    x += w + W * r() * 0.012;
  }
}

function stars(ctx, W, HZ, n, alpha) {
  ctx.fillStyle = `rgba(244,239,230,${alpha})`;
  let s = 99;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) ctx.fillRect(r() * W, r() * HZ * 0.7, 1.5, 1.5);
}

const PAINT = {
  bondi(ctx, W, HZ, ox, t, L) {
    const m = Math.min(W, HZ);
    sun(ctx, W * 0.74 + ox * 0.3, HZ * 0.5, m * 0.2, '#ffc94d', mix(L.look.sky[1], L.look.sky[2], 0.3));
    ctx.fillStyle = '#1aa6a0'; ctx.fillRect(0, HZ * 0.9, W, HZ * 0.1 + 2);
    ctx.fillStyle = INK; ctx.fillRect(0, HZ * 0.9 - HZ * 0.006, W, HZ * 0.006);
    ctx.fillStyle = '#fbf1dc'; ctx.fillRect(0, HZ * 0.93, W, HZ * 0.008);
    ctx.fillStyle = '#2fbf71'; ctx.beginPath();
    ctx.moveTo(-W * 0.1 + ox, HZ); ctx.lineTo(-W * 0.1 + ox, HZ * 0.8); ctx.quadraticCurveTo(W * 0.12 + ox, HZ * 0.7, W * 0.34 + ox, HZ * 0.91); ctx.lineTo(W * 0.36 + ox, HZ); ctx.closePath(); ctx.fill(); inked(ctx, HZ);
    ctx.fillStyle = '#e9e2d3';
    for (let i = 0; i < 7; i++) ctx.fillRect(W * (0.02 + i * 0.04) + ox, HZ * (0.83 - (i % 3) * 0.015), W * 0.03, HZ * 0.05);
  },
  opera(ctx, W, HZ, ox, t, L) {
    sun(ctx, W * 0.24 + ox * 0.3, HZ * 0.6, Math.min(W, HZ) * 0.24, '#ffe08a', mix(L.look.sky[1], L.look.sky[2], 0.5));
    skyline(ctx, W, HZ, ox * 0.5, 11, '#c96a57', null, 1);
    ctx.fillStyle = '#1aa6a0'; ctx.fillRect(0, HZ * 0.95, W, HZ * 0.05 + 2);
    // the sails, catching the last of the sun
    const bx = W * 0.62 + ox, s = Math.min(W, HZ * 1.6) * 0.5;
    ctx.fillStyle = '#b8563f'; ctx.fillRect(bx - s * 0.62, HZ * 0.93, s * 1.3, HZ * 0.07);
    const sail = (x, w, h, dir, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(x, HZ * 0.94);
      ctx.quadraticCurveTo(x + dir * w * 0.1, HZ * 0.94 - h * 0.75, x + dir * w * 0.62, HZ * 0.94 - h);
      ctx.quadraticCurveTo(x + dir * w * 0.85, HZ * 0.94 - h * 0.45, x + dir * w, HZ * 0.94);
      ctx.closePath(); ctx.fill(); inked(ctx, HZ);
    };
    sail(bx - s * 0.55, s * 0.5, s * 0.52, 1, '#fbf1dc'); sail(bx - s * 0.3, s * 0.46, s * 0.66, 1, '#ffe2b0');
    sail(bx - s * 0.02, s * 0.42, s * 0.5, 1, '#fbf1dc'); sail(bx + s * 0.6, s * 0.4, s * 0.42, -1, '#ffe2b0');
    sail(bx + s * 0.36, s * 0.3, s * 0.3, -1, '#fbf1dc');
  },
  bridge(ctx, W, HZ, ox, t, L) {
    sun(ctx, W * 0.5 + ox * 0.3, HZ * 0.74, Math.min(W, HZ) * 0.3, '#ffc94d', mix(L.look.sky[1], L.look.sky[2], 0.6));
    skyline(ctx, W, HZ, ox * 0.5, 23, '#9c3f5c', '#ffd28a', 0.8);
    const x0 = W * 0.08 + ox, x1 = W * 0.92 + ox, mid = (x0 + x1) / 2, base = HZ * 0.9;
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.5, HZ * 0.022);
    ctx.beginPath(); ctx.moveTo(x0, base); ctx.quadraticCurveTo(mid, HZ * 0.05, x1, base); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, HZ * 0.012);
    ctx.beginPath(); ctx.moveTo(x0, base); ctx.quadraticCurveTo(mid, HZ * 0.3, x1, base); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 - W * 0.05, base); ctx.lineTo(x1 + W * 0.05, base); ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 1; i < 16; i++) {
      const p = i / 16, x = x0 + (x1 - x0) * p, top = base - (base - HZ * 0.05) * 2 * p * (1 - p) * 1.0, low = base - (base - HZ * 0.3) * 2 * p * (1 - p);
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, base); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + (x1 - x0) / 16, low); ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.fillRect(x0 - W * 0.035, HZ * 0.62, W * 0.035, HZ * 0.38); ctx.fillRect(x1, HZ * 0.62, W * 0.035, HZ * 0.38);
  },
  luna(ctx, W, HZ, ox, t) {
    stars(ctx, W, HZ, 40, 0.5);
    sun(ctx, W * 0.7 + ox * 0.3, HZ * 0.98, Math.min(W, HZ) * 0.26, '#ff6b5a', '#ff8f6b');
    skyline(ctx, W, HZ, ox * 0.5, 37, '#2a2460', '#ffc94d', 0.6);
    const cx = W * 0.3 + ox, r = Math.min(W * 0.2, HZ * 0.34), cy = HZ * 0.95 - r * 1.05;
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(4, r * 0.075);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#fbf1dc'; ctx.lineWidth = Math.max(2, r * 0.035); ctx.stroke();
    ctx.lineWidth = Math.max(1, r * 0.012);
    const cols = ['#ff6b5a', '#ffc94d', '#1aa6a0', '#fbf1dc'];
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + t * 0.15;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
      ctx.fillStyle = cols[i % 4]; ctx.fillRect(cx + Math.cos(a) * r - r * 0.05, cy + Math.sin(a) * r, r * 0.1, r * 0.1);
    }
    ctx.fillStyle = '#fbf1dc'; ctx.beginPath(); ctx.moveTo(cx - r * 0.4, HZ); ctx.lineTo(cx, cy); ctx.lineTo(cx + r * 0.4, HZ); ctx.lineTo(cx + r * 0.32, HZ); ctx.lineTo(cx, cy + r * 0.15); ctx.lineTo(cx - r * 0.32, HZ); ctx.closePath(); ctx.fill(); inked(ctx, HZ);
    // a string of fairground lights across the sky
    for (let i = 0; i < 26; i++) {
      const p = i / 25, x = W * (0.45 + p * 0.55) + ox, y = HZ * (0.5 + Math.sin(p * Math.PI) * 0.12);
      ctx.fillStyle = Math.floor(t * 3 + i) % 4 ? cols[i % 4] : 'rgba(244,239,230,.3)';
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, HZ * 0.008), 0, TAU); ctx.fill();
    }
  },
  tunnel(ctx, W, HZ, ox) {
    stars(ctx, W, HZ, 70, 0.7);
    skyline(ctx, W, HZ, ox * 0.5, 51, '#0e1730', '#ffc94d', 1.1);
    ctx.fillStyle = '#1b2748'; ctx.beginPath();
    ctx.moveTo(0, HZ); ctx.quadraticCurveTo(W * 0.5 + ox, HZ * 0.6, W, HZ); ctx.closePath(); ctx.fill(); inked(ctx, HZ);
  },
  fish(ctx, W, HZ, ox) {
    stars(ctx, W, HZ, 90, 0.8);
    const m = Math.min(W, HZ);
    ctx.fillStyle = '#fbf1dc'; ctx.beginPath(); ctx.arc(W * 0.2 + ox * 0.3, HZ * 0.25, m * 0.07, 0, TAU); ctx.fill(); inked(ctx, HZ);
    skyline(ctx, W, HZ, ox * 0.5, 67, '#0b1430', '#ffc94d', 1.0);
    // the towers at Barangaroo, where the drive ends
    const bx = W * 0.6 + ox;
    const tower = (x, w, h) => {
      ctx.fillStyle = '#243a7a'; ctx.beginPath(); ctx.rect(x, HZ - h, w, h + 2); ctx.fill(); inked(ctx, HZ);
      ctx.fillStyle = '#ffc94d';
      for (let j = 0; j < h / (HZ * 0.03); j++) for (let i = 0; i < 4; i++) if ((i * 7 + j * 3) % 5 < 3) ctx.fillRect(x + w * (0.12 + i * 0.22), HZ - h + j * HZ * 0.03 + 2, w * 0.1, HZ * 0.012);
    };
    tower(bx, W * 0.045, HZ * 0.62); tower(bx + W * 0.06, W * 0.045, HZ * 0.7); tower(bx + W * 0.12, W * 0.045, HZ * 0.56);
    ctx.fillStyle = '#1aa6a0'; ctx.beginPath();
    ctx.moveTo(bx - W * 0.09, HZ); ctx.quadraticCurveTo(bx - W * 0.1, HZ * 0.4, bx - W * 0.055, HZ * 0.14);
    ctx.quadraticCurveTo(bx - W * 0.03, HZ * 0.5, bx - W * 0.03, HZ); ctx.closePath(); ctx.fill(); inked(ctx, HZ);
    ctx.fillStyle = '#ff6b5a'; ctx.fillRect(bx - W * 0.057, HZ * 0.13, 3, 3);
  },
};

function one(ctx, V, leg, sway, t) {
  const { W, H, HZ } = V;
  const L = LEGS[leg], sky = L.look.sky, BANDS = 7;
  for (let i = 0; i < BANDS; i++) {
    const p = i / (BANDS - 1);
    ctx.fillStyle = p < 0.6 ? mix(sky[0], sky[1], p / 0.6) : mix(sky[1], sky[2], (p - 0.6) / 0.4);
    ctx.fillRect(0, Math.floor((HZ * i) / BANDS), W, Math.ceil(HZ / BANDS) + 2);
  }
  halftone(ctx, V);
  PAINT[L.id](ctx, W, HZ, sway, t, L);
  ctx.fillStyle = INK; ctx.fillRect(0, HZ - 1, W, Math.max(2, HZ * 0.006));
  ctx.fillStyle = L.look.ground[0]; ctx.fillRect(0, HZ + 1, W, H - HZ);
}

export function drawBackdrop(ctx, V, leg, prevLeg, blend, sway, t) {
  if (blend < 1 && prevLeg >= 0 && prevLeg !== leg) {
    one(ctx, V, prevLeg, sway, t);
    ctx.globalAlpha = blend; one(ctx, V, leg, sway, t); ctx.globalAlpha = 1;
  } else one(ctx, V, leg, sway, t);
}
