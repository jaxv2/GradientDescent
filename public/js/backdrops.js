// backdrops.js
// The sky and the skyline behind the road, one painting per leg.
// The drive starts in late-afternoon light at Bondi and ends after dark at
// Barangaroo, so the sky does some of the storytelling.

import { LEGS } from './content.js';

const TAU = Math.PI * 2;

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
  bondi(ctx, W, HZ, ox) {
    const m = Math.min(W, HZ);
    ctx.fillStyle = 'rgba(255,240,200,.55)'; ctx.beginPath(); ctx.arc(W * 0.74 + ox * 0.3, HZ * 0.52, m * 0.17, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(W * 0.74 + ox * 0.3, HZ * 0.52, m * 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1e9ac0'; ctx.fillRect(0, HZ * 0.9, W, HZ * 0.1 + 2);
    ctx.fillStyle = '#58c2dd'; ctx.fillRect(0, HZ * 0.9, W, HZ * 0.012);
    ctx.fillStyle = '#6b7f5a'; ctx.beginPath();
    ctx.moveTo(-W * 0.1 + ox, HZ); ctx.lineTo(-W * 0.1 + ox, HZ * 0.8); ctx.quadraticCurveTo(W * 0.12 + ox, HZ * 0.7, W * 0.34 + ox, HZ * 0.91); ctx.lineTo(W * 0.36 + ox, HZ); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e9e2d3';
    for (let i = 0; i < 7; i++) ctx.fillRect(W * (0.02 + i * 0.04) + ox, HZ * (0.83 - (i % 3) * 0.015), W * 0.03, HZ * 0.05);
  },
  opera(ctx, W, HZ, ox) {
    skyline(ctx, W, HZ, ox * 0.5, 11, 'rgba(70,45,95,.75)', null, 1);
    ctx.fillStyle = '#3b6ea5'; ctx.fillRect(0, HZ * 0.95, W, HZ * 0.05 + 2);
    // the sails, catching the last of the sun
    const bx = W * 0.62 + ox, s = Math.min(W, HZ * 1.6) * 0.5;
    ctx.fillStyle = '#8a6f86'; ctx.fillRect(bx - s * 0.62, HZ * 0.93, s * 1.3, HZ * 0.07);
    const sail = (x, w, h, dir, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(x, HZ * 0.94);
      ctx.quadraticCurveTo(x + dir * w * 0.1, HZ * 0.94 - h * 0.75, x + dir * w * 0.62, HZ * 0.94 - h);
      ctx.quadraticCurveTo(x + dir * w * 0.85, HZ * 0.94 - h * 0.45, x + dir * w, HZ * 0.94);
      ctx.closePath(); ctx.fill();
    };
    sail(bx - s * 0.55, s * 0.5, s * 0.52, 1, '#fff1dc'); sail(bx - s * 0.3, s * 0.46, s * 0.66, 1, '#f6dcc0');
    sail(bx - s * 0.02, s * 0.42, s * 0.5, 1, '#fff1dc'); sail(bx + s * 0.6, s * 0.4, s * 0.42, -1, '#f0cfae');
    sail(bx + s * 0.36, s * 0.3, s * 0.3, -1, '#fff1dc');
  },
  bridge(ctx, W, HZ, ox) {
    skyline(ctx, W, HZ, ox * 0.5, 23, 'rgba(45,30,90,.7)', 'rgba(255,200,120,.35)', 0.8);
    const x0 = W * 0.08 + ox, x1 = W * 0.92 + ox, mid = (x0 + x1) / 2, base = HZ * 0.9;
    ctx.strokeStyle = 'rgba(30,22,60,.9)'; ctx.lineWidth = Math.max(2, HZ * 0.018);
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
    ctx.fillStyle = 'rgba(30,22,60,.95)';
    ctx.fillRect(x0 - W * 0.035, HZ * 0.62, W * 0.035, HZ * 0.38); ctx.fillRect(x1, HZ * 0.62, W * 0.035, HZ * 0.38);
  },
  luna(ctx, W, HZ, ox, t) {
    stars(ctx, W, HZ, 40, 0.5);
    skyline(ctx, W, HZ, ox * 0.5, 37, 'rgba(25,20,60,.85)', 'rgba(255,190,120,.3)', 0.6);
    const cx = W * 0.3 + ox, r = Math.min(W * 0.2, HZ * 0.34), cy = HZ * 0.95 - r * 1.05;
    ctx.strokeStyle = '#f4efe6'; ctx.lineWidth = Math.max(1.5, r * 0.03);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1;
    const cols = ['#ff4d5e', '#ffb347', '#19b5a5', '#9b7fe6'];
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + t * 0.15;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
      ctx.fillStyle = cols[i % 4]; ctx.fillRect(cx + Math.cos(a) * r - r * 0.05, cy + Math.sin(a) * r, r * 0.1, r * 0.1);
    }
    ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.moveTo(cx - r * 0.4, HZ); ctx.lineTo(cx, cy); ctx.lineTo(cx + r * 0.4, HZ); ctx.lineTo(cx + r * 0.32, HZ); ctx.lineTo(cx, cy + r * 0.15); ctx.lineTo(cx - r * 0.32, HZ); ctx.closePath(); ctx.fill();
    // a string of fairground lights across the sky
    for (let i = 0; i < 26; i++) {
      const p = i / 25, x = W * (0.45 + p * 0.55) + ox, y = HZ * (0.5 + Math.sin(p * Math.PI) * 0.12);
      ctx.fillStyle = Math.floor(t * 3 + i) % 4 ? cols[i % 4] : 'rgba(244,239,230,.3)';
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, HZ * 0.008), 0, TAU); ctx.fill();
    }
  },
  tunnel(ctx, W, HZ, ox) {
    stars(ctx, W, HZ, 70, 0.7);
    skyline(ctx, W, HZ, ox * 0.5, 51, 'rgba(20,18,48,.95)', 'rgba(255,200,130,.4)', 1.1);
    ctx.fillStyle = '#15172b'; ctx.beginPath();
    ctx.moveTo(0, HZ); ctx.quadraticCurveTo(W * 0.5 + ox, HZ * 0.6, W, HZ); ctx.closePath(); ctx.fill();
  },
  fish(ctx, W, HZ, ox) {
    stars(ctx, W, HZ, 90, 0.8);
    const m = Math.min(W, HZ);
    ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.arc(W * 0.2 + ox * 0.3, HZ * 0.25, m * 0.05, 0, TAU); ctx.fill();
    skyline(ctx, W, HZ, ox * 0.5, 67, 'rgba(18,20,52,.95)', 'rgba(255,205,140,.5)', 1.0);
    // the towers at Barangaroo, where the drive ends
    const bx = W * 0.6 + ox;
    const tower = (x, w, h) => {
      ctx.fillStyle = '#1b2050'; ctx.fillRect(x, HZ - h, w, h + 2);
      ctx.fillStyle = 'rgba(255,210,150,.55)';
      for (let j = 0; j < h / (HZ * 0.03); j++) for (let i = 0; i < 4; i++) if ((i * 7 + j * 3) % 5 < 3) ctx.fillRect(x + w * (0.12 + i * 0.22), HZ - h + j * HZ * 0.03 + 2, w * 0.1, HZ * 0.012);
    };
    tower(bx, W * 0.045, HZ * 0.62); tower(bx + W * 0.06, W * 0.045, HZ * 0.7); tower(bx + W * 0.12, W * 0.045, HZ * 0.56);
    ctx.fillStyle = '#232a66'; ctx.beginPath();
    ctx.moveTo(bx - W * 0.09, HZ); ctx.quadraticCurveTo(bx - W * 0.1, HZ * 0.4, bx - W * 0.055, HZ * 0.14);
    ctx.quadraticCurveTo(bx - W * 0.03, HZ * 0.5, bx - W * 0.03, HZ); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff4d5e'; ctx.fillRect(bx - W * 0.057, HZ * 0.13, 3, 3);
  },
};

function one(ctx, V, leg, sway, t) {
  const { W, H, HZ } = V;
  const L = LEGS[leg];
  const g = ctx.createLinearGradient(0, 0, 0, HZ);
  g.addColorStop(0, L.look.sky[0]); g.addColorStop(0.62, L.look.sky[1]); g.addColorStop(1, L.look.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HZ + 2);
  PAINT[L.id](ctx, W, HZ, sway, t);
  ctx.fillStyle = L.look.ground[0]; ctx.fillRect(0, HZ, W, H - HZ);
}

export function drawBackdrop(ctx, V, leg, prevLeg, blend, sway, t) {
  if (blend < 1 && prevLeg >= 0 && prevLeg !== leg) {
    one(ctx, V, prevLeg, sway, t);
    ctx.globalAlpha = blend; one(ctx, V, leg, sway, t); ctx.globalAlpha = 1;
  } else one(ctx, V, leg, sway, t);
}
