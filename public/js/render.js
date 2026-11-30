// render.js
// Draws one frame. The road is not real 3D: it is a stack of flat strips,
// each drawn a little smaller and higher than the one in front of it, the
// trick 1980s arcade racers used. It is cheap enough to run on any phone.
//
// Strips are painted from the far distance towards the player, so nearer
// things naturally cover farther things (the "painter's algorithm").

import { SEG, ROAD, CAM_H, CAM_D, PZ } from './track.js';
import { LEGS, PASSWORDS } from './content.js';
import { SPR, drawCar } from './sprites.js';
import { drawBackdrop } from './backdrops.js';

const DRAW = 190;      // how many segments ahead are drawn
const CEIL = 3400;     // tunnel ceiling height
const WALL = 1.32;     // tunnel wall position, in road half-widths
const rx = new Float32Array(DRAW + 2), ry = new Float32Array(DRAW + 2);
const rw = new Float32Array(DRAW + 2), rc = new Float32Array(DRAW + 2);
const ok = new Uint8Array(DRAW + 2);
const SURF = [null, '#bfe6f5', '#d9b77a', '#26262c'];
const INK = '#14213d';
const MONO = '"Courier Prime", "Courier New", monospace';

function quad(ctx, x1, y1, w1, x2, y2, w2, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1 - w1, y1); ctx.lineTo(x2 - w2, y2); ctx.lineTo(x2 + w2, y2); ctx.lineTo(x1 + w1, y1);
  ctx.closePath(); ctx.fill();
}
function poly(ctx, color, ...p) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.closePath(); ctx.fill();
}

const view = { prevLeg: -1, leg: 0, blend: 1, sway: 0 };

export function render(ctx, V, game, track, t, dt) {
  const s = game.s, segs = track.segs;
  const { W, H, HZ, SX, SY } = V;
  const base = Math.floor(s.pos / SEG), pct = (s.pos % SEG) / SEG;
  const pseg = track.seg(s.pos + PZ), ppct = ((s.pos + PZ) % SEG) / SEG;
  const camY = CAM_H + pseg.y1 + (pseg.y2 - pseg.y1) * ppct;
  const camX = s.x * ROAD;

  const sh = s.shake > 0 ? s.shake * 14 * V.DPR : 0;
  const ox = sh ? (Math.random() - 0.5) * sh : 0, oy = sh ? (Math.random() - 0.5) * sh : 0;
  ctx.setTransform(1, 0, 0, 1, ox, oy);

  // Backdrop, cross-fading as the car moves from one leg to the next.
  const leg = Math.min(pseg.leg, LEGS.length - 1);
  if (leg !== view.leg) { view.prevLeg = view.leg; view.leg = leg; view.blend = 0; }
  view.blend = Math.min(1, view.blend + dt / 1.2);
  view.sway += (-pseg.curve * W * 0.012 - view.sway) * Math.min(1, dt * 2);
  const exitInView = pseg.tun && segs[Math.min(segs.length - 1, base + DRAW - 2)].tun === false;
  if (pseg.tun && !exitInView) { ctx.fillStyle = '#07070c'; ctx.fillRect(-20, -20, W + 40, H + 40); }
  else drawBackdrop(ctx, V, view.leg, view.prevLeg, view.blend, view.sway, t);

  // Work out where each segment boundary lands on screen, near to far.
  let x = 0, dx = -(segs[base].curve * pct), maxK = 0;
  for (let k = 0; k <= DRAW; k++) {
    const i = base + k;
    if (i >= segs.length) break;
    const sg = segs[i], cz = i * SEG - s.pos;
    if (cz < 90) ok[k] = 0;
    else {
      const sc = CAM_D / cz;
      rx[k] = W / 2 + sc * (x - camX) * SX;
      ry[k] = HZ - sc * (sg.y1 - camY) * SY;
      rc[k] = HZ - sc * (sg.y1 + CEIL - camY) * SY;
      rw[k] = sc * ROAD * SX;
      ok[k] = 1;
    }
    x += dx; dx += sg.curve; maxK = k;
  }

  // Paint far to near.
  for (let k = maxK - 1; k >= 0; k--) {
    if (!ok[k] || !ok[k + 1]) continue;
    const sg = segs[base + k];
    const x1 = rx[k], y1 = ry[k], w1 = rw[k], x2 = rx[k + 1], y2 = ry[k + 1], w2 = rw[k + 1];
    const L = LEGS[Math.min(sg.leg, LEGS.length - 1)].look;
    const alt = Math.floor(sg.i / 3) & 1;

    if (y2 < y1) {
      if (sg.tun) {
        const c1 = rc[k], c2 = rc[k + 1], a = w1 * WALL, b = w2 * WALL;
        const wallC = (Math.floor(sg.i / 2) & 1) ? '#1b1c27' : '#22232f';
        poly(ctx, '#101016', x1 - a, y1, x2 - b, y2, x2 + b, y2, x1 + a, y1);        // floor
        poly(ctx, wallC, x1 - a, y1, x2 - b, y2, x2 - b, c2, x1 - a, c1);             // left wall
        poly(ctx, wallC, x1 + a, y1, x2 + b, y2, x2 + b, c2, x1 + a, c1);             // right wall
        poly(ctx, '#0c0c12', x1 - a, c1, x2 - b, c2, x2 + b, c2, x1 + a, c1);         // ceiling
        const s1 = (y1 - c1) * 0.18, s2 = (y2 - c2) * 0.18;                             // safety stripe
        poly(ctx, '#1aa6a0', x1 - a, y1 - s1, x2 - b, y2 - s2, x2 - b, y2 - s2 * 1.25, x1 - a, y1 - s1 * 1.25);
        poly(ctx, '#1aa6a0', x1 + a, y1 - s1, x2 + b, y2 - s2, x2 + b, y2 - s2 * 1.25, x1 + a, y1 - s1 * 1.25);
        if (sg.i % 4 === 0) poly(ctx, '#ffe9b0', x1 - w1 * 0.16, c1, x2 - w2 * 0.16, c2, x2 + w2 * 0.16, c2, x1 + w1 * 0.16, c1);
      } else {
        ctx.fillStyle = L.ground[alt]; ctx.fillRect(-20, y2, W + 40, y1 - y2 + 1);
      }
      if (!sg.gap) {
        // The -1 overlaps each strip with the one behind it, hiding hairline seams.
        quad(ctx, x1, y1, w1 * 1.13, x2, y2 - 1, w2 * 1.13, L.rumble[alt]);
        quad(ctx, x1, y1, w1, x2, y2 - 1, w2, sg.surf ? SURF[sg.surf] : L.road[alt]);
        const e1 = Math.max(1, w1 * 0.022), e2 = Math.max(0.6, w2 * 0.022);
        for (const f of [-1.13, -1, 1, 1.13]) quad(ctx, x1 + w1 * f, y1, e1, x2 + w2 * f, y2 - 1, e2, INK);
        if (sg.disc) poly(ctx, 'rgba(57,217,138,.5)', x1 - w1, y1, x2 - w2, y2, x2 - w2 * 0.12, y2, x1 - w1 * 0.12, y1);
        if (alt) {
          const l1 = w1 / 45, l2 = w2 / 45;
          for (const f of [-1 / 3, 1 / 3]) quad(ctx, x1 + w1 * f, y1, l1, x2 + w2 * f, y2, l2, L.lane);
        }
      }
    }

    // Tunnel mouth: a concrete face around the opening.
    if (sg.portal) {
      const a = w1 * WALL, top = rc[k], lint = w1 * 0.5;
      ctx.fillStyle = '#2f3140';
      ctx.fillRect(x1 - a - w1 * 9, top - lint, w1 * 9, y1 - top + lint);
      ctx.fillRect(x1 + a, top - lint, w1 * 9, y1 - top + lint);
      ctx.fillRect(x1 - a, top - lint, a * 2, lint);
      ctx.fillStyle = '#ffc94d'; ctx.fillRect(x1 - a, top - lint * 0.12, a * 2, lint * 0.12);
    }

    // Passwords along the tunnel walls. Cryptography is over; these are everyone's now.
    if (sg.tun && sg.i % 12 === 0 && k + 6 <= maxK && ok[k + 6] && w1 < W * 1.5) {
      const xn = x1 - w1 * WALL, xf = rx[k + 6] - rw[k + 6] * WALL;
      const xn2 = x1 + w1 * WALL, xf2 = rx[k + 6] + rw[k + 6] * WALL;
      const mn = (y1 + rc[k]) / 2, mf = (ry[k + 6] + rc[k + 6]) / 2;
      const hAvg = ((y1 - rc[k]) + (ry[k + 6] - rc[k + 6])) / 2;
      const word = PASSWORDS[(sg.i / 12) % PASSWORDS.length | 0];
      ctx.font = `700 40px ${MONO}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      const len = ctx.measureText(word).width + 30;
      ctx.fillStyle = 'rgba(255,201,77,.9)';
      if (xf - xn > 24) { ctx.setTransform((xf - xn) / len, (mf - mn) / len, 0, hAvg / 150, xn + ox, mn + oy); ctx.fillText(word, 15, 0); }
      if (xn2 - xf2 > 24) { ctx.setTransform((xn2 - xf2) / len, (mn - mf) / len, 0, hAvg / 150, xf2 + ox, mf + oy); ctx.fillText(word, 15, 0); }
      ctx.setTransform(1, 0, 0, 1, ox, oy);
    }

    // Things standing on this segment.
    if (w1 > 5 && w1 < W * 2.5) {
      for (const d of sg.deco) SPR[d.type](ctx, x1 + w1 * d.x, y1, w1, d, t, track);
      for (const o of sg.objs) if (!o.hit) SPR[o.type](ctx, x1 + w1 * o.x, y1, w1, o, t);
    }
  }

  // Speed lines once the car has upgraded itself well past sensible.
  const m = game.mult();
  if (s.mode === 'drive' && m > 1.5) {
    ctx.strokeStyle = `rgba(20,33,61,${Math.min(0.5, (m - 1.5) * 0.45)})`; ctx.lineWidth = 2 * V.DPR;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + t * 3, r0 = Math.max(W, H) * (0.35 + ((i * 37 + (t * 9 | 0)) % 10) * 0.02);
      ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, HZ + Math.sin(a) * r0);
      ctx.lineTo(W / 2 + Math.cos(a) * r0 * 1.25, HZ + Math.sin(a) * r0 * 1.25); ctx.stroke();
    }
  }

  // The car.
  const size = Math.min(W * 0.36, SY * 0.52);
  const tier = s.u >= 16 ? 3 : s.u >= 10 ? 2 : s.u >= 4 ? 1 : 0;
  const lift = s.air ? Math.sin(Math.PI * s.airP) * SY * 0.3 : 0;
  drawCar(ctx, W / 2, H - SY * 0.05, size, s.steerVis || 0, tier, lift, t, leg >= 3);

  if (s.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, s.flash * 2.4)})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
