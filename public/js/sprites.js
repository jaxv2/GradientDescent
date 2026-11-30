// sprites.js
// Small drawings: everything that stands on or beside the road, plus the car.
// Nothing here is an image file. Each thing is drawn from simple shapes, which
// keeps the game to a few kilobytes and sharp on any screen.
//
// Every function gets: the canvas, where the thing touches the road (x, y),
// and `u`, the on-screen size of half the road's width at that distance.

const C = {
  ink: '#0d0b1a', paper: '#f4efe6', sodium: '#ffb347', teal: '#19b5a5',
  jac: '#9b7fe6', alarm: '#ff4d5e', steel: '#8a94a6', gpu: '#1fa35a',
};
const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function oval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, TAU); ctx.fill();
}
function fitText(ctx, str, x, y, size, maxW, color, font) {
  if (size < 5) return;
  ctx.font = `${size}px ${font}`;
  const w = ctx.measureText(str).width;
  if (w > maxW) ctx.font = `${Math.max(4, size * maxW / w)}px ${font}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
const DISPLAY = '"Bungee", "Arial Black", sans-serif';
const BODY = '"Barlow Condensed", "Arial Narrow", sans-serif';
const MONO = '"Courier Prime", "Courier New", monospace';

export const SPR = {
  // ---- things on the road ----
  gpu(ctx, x, y, u, o, t) {
    const w = u * 0.36, h = w * 0.52, by = y - u * 0.3 + Math.sin(t * 5 + o.s) * u * 0.035;
    oval(ctx, x, y, w * 0.45, w * 0.09, 'rgba(0,0,0,.28)');
    oval(ctx, x, by - h / 2, w * 0.85, h * 1.1, 'rgba(110,255,170,.18)');
    ctx.fillStyle = C.gpu; rr(ctx, x - w / 2, by - h, w, h, h * 0.14); ctx.fill();
    ctx.fillStyle = '#0c3b22'; rr(ctx, x - w * 0.44, by - h * 0.9, w * 0.88, h * 0.62, h * 0.1); ctx.fill();
    for (const dx of [-0.2, 0.2]) {
      oval(ctx, x + w * dx, by - h * 0.59, h * 0.25, h * 0.25, '#15171c');
      oval(ctx, x + w * dx, by - h * 0.59, h * 0.08, h * 0.08, C.steel);
    }
    ctx.fillStyle = '#f2c94c'; ctx.fillRect(x - w * 0.3, by - h * 0.12, w * 0.6, h * 0.12);
  },
  r2(ctx, x, y, u, o, t) {
    const h = u * 0.62, w = u * 0.24;
    oval(ctx, x, y, w * 0.7, w * 0.16, 'rgba(0,0,0,.3)');
    ctx.fillStyle = '#23232e'; ctx.fillRect(x - w * 0.3, y - h * 0.42, w * 0.25, h * 0.42); ctx.fillRect(x + w * 0.05, y - h * 0.42, w * 0.25, h * 0.42);
    ctx.fillStyle = C.alarm; rr(ctx, x - w / 2, y - h * 0.8, w, h * 0.44, w * 0.2); ctx.fill();
    ctx.fillStyle = '#b3323f'; ctx.fillRect(x - w * 0.5, y - h * 0.62, w, h * 0.09); // folded arms
    oval(ctx, x, y - h * 0.89, w * 0.3, w * 0.3, C.paper);
    ctx.fillStyle = '#23232e'; ctx.fillRect(x - w * 0.2, y - h * 0.91, w * 0.4, h * 0.02); // unimpressed brow
    ctx.fillStyle = C.paper; rr(ctx, x + w * 0.2, y - h * 0.7, w * 0.42, h * 0.26, w * 0.05); ctx.fill(); // clipboard
    if (u > 70) {
      ctx.fillStyle = C.ink; rr(ctx, x - w * 0.75, y - h * 1.2, w * 1.5, h * 0.18, h * 0.05); ctx.fill();
      fitText(ctx, 'REVIEWER 2', x, y - h * 1.11, h * 0.11, w * 1.4, C.alarm, DISPLAY);
    }
  },
  tube(ctx, x, y, u, o, t) {
    const len = u * 0.36, r = u * 0.05;
    oval(ctx, x, y, len * 0.5, r * 0.5, 'rgba(0,0,0,.3)');
    ctx.save(); ctx.translate(x, y - r * 1.2); ctx.rotate(Math.sin(t * 6 + o.s) * 0.12);
    ctx.fillStyle = '#e9e2d3'; rr(ctx, -len / 2, -r, len, r * 2, r); ctx.fill();
    ctx.fillStyle = '#23232e'; rr(ctx, -len / 2, -r, len * 0.12, r * 2, r * 0.6); ctx.fill();
    rr(ctx, len / 2 - len * 0.12, -r, len * 0.12, r * 2, r * 0.6); ctx.fill();
    ctx.fillStyle = C.jac; ctx.fillRect(-len * 0.12, -r, len * 0.24, r * 2);
    ctx.restore();
  },
  wave(ctx, x, y, u, o, t) {
    const w = u * 0.6, h = w * 0.16;
    oval(ctx, x, y, w / 2, h, '#2aa6d8');
    oval(ctx, x, y - h * 0.15, w * 0.4, h * 0.6, '#5fc6ea');
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, u * 0.012);
    ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 3 + o.s) * w * 0.05, y - h * 0.2, w * 0.3, h * 0.4, 0, Math.PI, TAU); ctx.stroke();
  },
  shell(ctx, x, y, u) {
    const r = u * 0.06;
    oval(ctx, x, y - r * 0.3, r, r * 0.55, '#cfc9bd');
    oval(ctx, x - r * 0.2, y - r * 0.45, r * 0.5, r * 0.25, '#f1ece2');
  },
  lr(ctx, x, y, u, o, t) {
    const r = u * 0.15, by = y - u * 0.3 + Math.sin(t * 7 + o.s) * u * 0.03;
    oval(ctx, x, y, r * 0.9, r * 0.2, 'rgba(0,0,0,.28)');
    oval(ctx, x, by, r * 1.5, r * 1.5, 'rgba(255,179,71,.2)');
    oval(ctx, x, by, r, r, C.sodium);
    oval(ctx, x, by, r * 0.8, r * 0.8, '#3a1d05');
    fitText(ctx, 'η↑', x, by, r * 1.05, r * 1.5, C.sodium, BODY);
  },

  // ---- roadside ----
  palm(ctx, x, y, u, o) {
    const h = u * 1.7, lean = (o.x > 0 ? 1 : -1) * u * 0.12;
    ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = Math.max(1.5, u * 0.07); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 2, y - h * 0.5, x + lean, y - h); ctx.stroke();
    ctx.strokeStyle = '#2f8f5b'; ctx.lineWidth = Math.max(1.5, u * 0.06);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * (0.05 + i * 0.18);
      ctx.beginPath(); ctx.moveTo(x + lean, y - h);
      ctx.quadraticCurveTo(x + lean + Math.cos(a) * u * 0.4, y - h + Math.sin(a) * u * 0.4, x + lean + Math.cos(a) * u * 0.62, y - h + Math.sin(a) * u * 0.2 + u * 0.14);
      ctx.stroke();
    }
  },
  surfer(ctx, x, y, u, o, t) {
    const bob = Math.sin(t * 3 + o.s) * u * 0.04;
    oval(ctx, x, y - u * 0.1, u * 0.5, u * 0.16, '#2aa6d8');
    oval(ctx, x, y - u * 0.2 + bob, u * 0.38, u * 0.05, C.sodium);
    ctx.fillStyle = C.steel; rr(ctx, x - u * 0.1, y - u * 0.55 + bob, u * 0.2, u * 0.3, u * 0.03); ctx.fill();
    ctx.fillStyle = '#c6ccd8'; rr(ctx, x - u * 0.09, y - u * 0.74 + bob, u * 0.18, u * 0.16, u * 0.03); ctx.fill();
    ctx.fillStyle = C.teal; ctx.fillRect(x - u * 0.06, y - u * 0.69 + bob, u * 0.12, u * 0.04);
    ctx.strokeStyle = C.steel; ctx.lineWidth = Math.max(1, u * 0.025);
    ctx.beginPath(); ctx.moveTo(x - u * 0.1, y - u * 0.48 + bob); ctx.lineTo(x - u * 0.28, y - u * 0.6 + bob);
    ctx.moveTo(x + u * 0.1, y - u * 0.48 + bob); ctx.lineTo(x + u * 0.28, y - u * 0.4 + bob); ctx.stroke();
  },
  jac(ctx, x, y, u, o) {
    const h = u * 1.5;
    oval(ctx, x, y, u * 0.5, u * 0.08, 'rgba(155,127,230,.45)'); // fallen petals
    ctx.strokeStyle = '#4b3a3a'; ctx.lineWidth = Math.max(1.5, u * 0.08); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * 0.55);
    ctx.moveTo(x, y - h * 0.45); ctx.lineTo(x - u * 0.22, y - h * 0.7);
    ctx.moveTo(x, y - h * 0.5); ctx.lineTo(x + u * 0.24, y - h * 0.72); ctx.stroke();
    oval(ctx, x - u * 0.28, y - h * 0.72, u * 0.36, u * 0.3, '#7d62cf');
    oval(ctx, x + u * 0.3, y - h * 0.75, u * 0.38, u * 0.3, C.jac);
    oval(ctx, x, y - h * 0.9, u * 0.42, u * 0.32, '#b79cf0');
  },
  lamp(ctx, x, y, u, o) {
    const h = u * 1.5, arm = (o.x > 0 ? -1 : 1) * u * 0.32;
    ctx.strokeStyle = '#3b3d4b'; ctx.lineWidth = Math.max(1, u * 0.035);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.lineTo(x + arm, y - h); ctx.stroke();
    oval(ctx, x + arm, y - h + u * 0.03, u * 0.28, u * 0.28, 'rgba(255,179,71,.16)');
    oval(ctx, x + arm, y - h + u * 0.03, u * 0.07, u * 0.05, '#ffe2b0');
  },
  bulbs(ctx, x, y, u, o, t) {
    const h = u * 1.25, cols = [C.alarm, C.sodium, C.teal, C.paper, C.jac];
    ctx.strokeStyle = '#2a2a35'; ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const on = Math.floor(t * 4 + i + o.s) % 3 !== 0;
      oval(ctx, x, y - h * (0.25 + i * 0.14), u * 0.055, u * 0.055, on ? cols[i % cols.length] : '#3a3a48');
    }
    oval(ctx, x, y - h - u * 0.08, u * 0.13, u * 0.13, C.sodium);
  },
  tester(ctx, x, y, u) {
    const h = u * 1.15, w = u * 0.24;
    ctx.fillStyle = '#2a2a35'; ctx.fillRect(x - w * 0.9, y - u * 0.1, w * 1.8, u * 0.1);
    ctx.fillStyle = C.alarm; rr(ctx, x - w / 2, y - h, w, h, w * 0.2); ctx.fill();
    ctx.fillStyle = C.paper; ctx.fillRect(x - w * 0.12, y - h * 0.92, w * 0.24, h * 0.84);
    ctx.fillStyle = C.sodium; ctx.fillRect(x - w * 0.12, y - h * 0.92, w * 0.24, h * 0.84); // always at the top
    oval(ctx, x, y - h - u * 0.07, u * 0.11, u * 0.11, '#f2c94c');
    if (u > 60) fitText(ctx, '100%', x, y - h * 0.5, w * 0.5, w * 0.9, C.ink, DISPLAY);
  },
  arm(ctx, x, y, u, o, t) {
    const a = Math.sin(t * 2.4 + o.s) * 0.5, dir = o.x > 0 ? -1 : 1;
    ctx.fillStyle = '#2a2a35'; rr(ctx, x - u * 0.18, y - u * 0.16, u * 0.36, u * 0.16, u * 0.03); ctx.fill();
    ctx.strokeStyle = C.sodium; ctx.lineWidth = Math.max(2, u * 0.08); ctx.lineCap = 'round';
    const ex = x + dir * Math.cos(1.1 + a * 0.3) * u * 0.45, ey = y - u * 0.16 - Math.sin(1.1 + a * 0.3) * u * 0.5;
    const hx = ex + dir * Math.cos(a - 0.2) * u * 0.42, hy = ey - Math.sin(a - 0.2) * u * 0.42;
    ctx.beginPath(); ctx.moveTo(x, y - u * 0.16); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    oval(ctx, ex, ey, u * 0.06, u * 0.06, '#2a2a35');
    ctx.strokeStyle = C.steel; ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dir * u * 0.1, hy - u * 0.07); ctx.moveTo(hx, hy); ctx.lineTo(hx + dir * u * 0.1, hy + u * 0.07); ctx.stroke();
    // the oyster it has just let go of
    const drop = ((t * 0.9 + o.s) % 1);
    oval(ctx, hx + dir * u * 0.12, hy + drop * (y - hy), u * 0.05, u * 0.03, '#cfc9bd');
  },
  crate(ctx, x, y, u) {
    ctx.fillStyle = '#2f6fb0'; rr(ctx, x - u * 0.22, y - u * 0.24, u * 0.44, u * 0.24, u * 0.02); ctx.fill();
    ctx.fillStyle = '#3d86cf'; ctx.fillRect(x - u * 0.22, y - u * 0.24, u * 0.44, u * 0.05);
    ctx.fillStyle = '#2f6fb0'; rr(ctx, x - u * 0.16, y - u * 0.46, u * 0.4, u * 0.22, u * 0.02); ctx.fill();
  },
  bus(ctx, x, y, u) {
    const w = u * 0.8, h = u * 0.62;
    oval(ctx, x, y, w * 0.6, w * 0.08, 'rgba(0,0,0,.35)');
    ctx.fillStyle = C.paper; rr(ctx, x - w / 2, y - h, w, h * 0.92, u * 0.05); ctx.fill();
    ctx.fillStyle = '#23232e'; rr(ctx, x - w * 0.42, y - h * 0.9, w * 0.84, h * 0.34, u * 0.03); ctx.fill();
    ctx.fillStyle = '#333333'; ctx.fillRect(x - w / 2, y - h * 0.45, w, h * 0.18);
    fitText(ctx, 'CIRG', x, y - h * 0.36, h * 0.15, w * 0.8, C.paper, MONO);
    oval(ctx, x - w * 0.36, y - h * 0.17, u * 0.035, u * 0.035, C.alarm);
    oval(ctx, x + w * 0.36, y - h * 0.17, u * 0.035, u * 0.035, C.alarm);
    ctx.fillStyle = '#15151c'; ctx.fillRect(x - w * 0.42, y - h * 0.1, w * 0.16, h * 0.1); ctx.fillRect(x + w * 0.26, y - h * 0.1, w * 0.16, h * 0.1);
    // incident tape, held up by two cones
    for (const dx of [0.75, 1.25]) {
      ctx.fillStyle = C.sodium; ctx.beginPath();
      ctx.moveTo(x + w * dx - u * 0.05, y); ctx.lineTo(x + w * dx + u * 0.05, y); ctx.lineTo(x + w * dx, y - u * 0.2); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = Math.max(1, u * 0.025);
    ctx.beginPath(); ctx.moveTo(x + w * 0.5, y - h * 0.3); ctx.lineTo(x + w * 0.75, y - u * 0.2); ctx.lineTo(x + w * 1.25, y - u * 0.2); ctx.stroke();
    if (u > 90) fitText(ctx, '21 cryptographers, calm', x, y - h - u * 0.07, u * 0.07, w * 1.4, C.paper, BODY);
  },
  frame(ctx, x, y, u) {
    const hw = u * 1.22, h = u * 1.9;
    ctx.strokeStyle = '#59627a'; ctx.lineWidth = Math.max(1.5, u * 0.09); ctx.lineJoin = 'miter';
    ctx.beginPath(); ctx.moveTo(x - hw, y); ctx.lineTo(x - hw, y - h); ctx.lineTo(x + hw, y - h); ctx.lineTo(x + hw, y); ctx.stroke();
    ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.beginPath(); ctx.moveTo(x - hw, y - h); ctx.lineTo(x, y - h * 1.12); ctx.lineTo(x + hw, y - h);
    ctx.moveTo(x - hw, y - h * 0.5); ctx.lineTo(x - hw * 0.72, y - h); ctx.moveTo(x + hw, y - h * 0.5); ctx.lineTo(x + hw * 0.72, y - h); ctx.stroke();
  },
  board(ctx, x, y, u, o) {
    const w = u * 1.5, h = u * 0.72, top = y - u * 1.45;
    ctx.fillStyle = '#2a2a35'; ctx.fillRect(x - w * 0.3, top + h, u * 0.05, y - top - h); ctx.fillRect(x + w * 0.3, top + h, u * 0.05, y - top - h);
    ctx.fillStyle = C.ink; rr(ctx, x - w / 2, top, w, h, u * 0.04); ctx.fill();
    ctx.strokeStyle = C.jac; ctx.lineWidth = Math.max(1, u * 0.025); ctx.stroke();
    fitText(ctx, o.lines[0], x, top + h * 0.36, h * 0.3, w * 0.88, C.sodium, DISPLAY);
    fitText(ctx, o.lines[1], x, top + h * 0.72, h * 0.2, w * 0.88, C.paper, BODY);
  },
  gantry(ctx, x, y, u, o) {
    const hw = u * 1.3, top = y - u * 1.52, h = u * 0.5;
    const look = {
      leg: { bg: '#0f5c4a', fg: C.paper, edge: C.paper, head: DISPLAY, small: BODY },
      warn: { bg: '#f2c94c', fg: C.ink, edge: C.ink, head: DISPLAY, small: BODY },
      cirg: { bg: '#333333', fg: C.paper, edge: '#8c8c8c', head: MONO, small: MONO },
      finish: { bg: C.ink, fg: C.sodium, edge: C.alarm, head: DISPLAY, small: BODY },
    }[o.style] || {};
    ctx.fillStyle = '#3b3d4b';
    ctx.fillRect(x - hw - u * 0.03, top, u * 0.06, y - top); ctx.fillRect(x + hw - u * 0.03, top, u * 0.06, y - top);
    if (o.style === 'finish') {
      // chequered strip under the sign, and a neon glow around it
      const n = 16, cw = (hw * 2) / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? C.paper : C.ink; ctx.fillRect(x - hw + i * cw, top + h + j * cw * 0.5, cw + 0.5, cw * 0.5 + 0.5);
      }
      ctx.fillStyle = 'rgba(255,77,94,.18)'; rr(ctx, x - hw - u * 0.08, top - u * 0.08, hw * 2 + u * 0.16, h + u * 0.16, u * 0.08); ctx.fill();
    }
    ctx.fillStyle = look.bg; rr(ctx, x - hw, top, hw * 2, h, u * 0.04); ctx.fill();
    ctx.strokeStyle = look.edge; ctx.lineWidth = Math.max(1, u * 0.02); ctx.stroke();
    const L = o.lines;
    if (L.length === 3) {
      fitText(ctx, L[0], x, top + h * 0.3, h * 0.3, hw * 1.85, look.fg, look.head);
      fitText(ctx, L[1], x, top + h * 0.62, h * 0.17, hw * 1.85, look.fg, look.small);
      fitText(ctx, L[2], x, top + h * 0.85, h * 0.14, hw * 1.85, look.fg, look.small);
    } else {
      fitText(ctx, L[0], x, top + h * 0.36, h * 0.34, hw * 1.85, look.fg, look.head);
      fitText(ctx, L[1], x, top + h * 0.74, h * 0.2, hw * 1.85, o.style === 'finish' ? C.paper : look.fg, look.small);
    }
  },
  gate(ctx, x, y, u, o, t, track) {
    const hw = u * 1.12;
    ctx.fillStyle = '#3b3d4b'; ctx.fillRect(x - hw - u * 0.06, y - u * 0.5, u * 0.12, u * 0.5); ctx.fillRect(x + hw - u * 0.06, y - u * 0.5, u * 0.12, u * 0.5);
    oval(ctx, x - hw, y - u * 0.56, u * 0.07, u * 0.07, track.gate.open ? '#39d98a' : C.alarm);
    ctx.save(); ctx.translate(x - hw, y - u * 0.36); ctx.rotate(track.gate.open ? -1.35 : 0);
    const n = 10, len = hw * 2, sw = len / n;
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? C.paper : C.alarm; ctx.fillRect(i * sw, -u * 0.04, sw + 0.5, u * 0.08); }
    ctx.restore();
  },
};

// The car, seen from behind. It visibly changes as it upgrades itself:
// tier 0 is a hatchback, tier 3 is no longer strictly a car.
export function drawCar(ctx, cx, by, size, steer, tier, lift, t, dark) {
  const w = size, h = size * 0.56;
  const y = by - lift;
  const sh = 1 - Math.min(0.6, lift / (size * 1.2));
  oval(ctx, cx, by, w * 0.52 * sh, h * 0.14 * sh, 'rgba(0,0,0,.4)');
  ctx.save();
  ctx.translate(cx, y); ctx.rotate(steer * 0.07); ctx.translate(steer * w * 0.04, Math.sin(t * 40) * size * 0.004);
  if (tier >= 3) { oval(ctx, 0, -h * 0.45, w * 0.8, h * 0.9, 'rgba(155,127,230,.22)'); }
  if (tier >= 2) {
    const f = h * (0.35 + Math.random() * 0.25);
    for (const dx of [-0.22, 0.22]) {
      ctx.fillStyle = tier >= 3 ? C.jac : C.sodium; ctx.beginPath();
      ctx.moveTo(dx * w - w * 0.05, -h * 0.08); ctx.lineTo(dx * w + w * 0.05, -h * 0.08); ctx.lineTo(dx * w, -h * 0.08 + f); ctx.closePath(); ctx.fill();
    }
  }
  ctx.fillStyle = '#15151c'; rr(ctx, -w * 0.5, -h * 0.34, w * 0.17, h * 0.34, h * 0.08); ctx.fill(); rr(ctx, w * 0.33, -h * 0.34, w * 0.17, h * 0.34, h * 0.08); ctx.fill();
  ctx.fillStyle = C.sodium; rr(ctx, -w * 0.46, -h * 0.62, w * 0.92, h * 0.5, h * 0.12); ctx.fill();
  ctx.fillStyle = '#e8963a'; rr(ctx, -w * 0.46, -h * 0.3, w * 0.92, h * 0.18, h * 0.08); ctx.fill();
  ctx.fillStyle = C.sodium; ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h * 0.6); ctx.lineTo(-w * 0.27, -h * 0.98); ctx.lineTo(w * 0.27, -h * 0.98); ctx.lineTo(w * 0.36, -h * 0.6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1c2540'; ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h * 0.63); ctx.lineTo(-w * 0.23, -h * 0.92); ctx.lineTo(w * 0.23, -h * 0.92); ctx.lineTo(w * 0.3, -h * 0.63); ctx.closePath(); ctx.fill();
  if (tier >= 1) { // spoiler
    ctx.fillStyle = '#23232e'; ctx.fillRect(-w * 0.44, -h * 1.08, w * 0.88, h * 0.07);
    ctx.fillRect(-w * 0.3, -h * 1.02, w * 0.04, h * 0.1); ctx.fillRect(w * 0.26, -h * 1.02, w * 0.04, h * 0.1);
  }
  if (tier >= 2) { ctx.fillStyle = C.ink; ctx.fillRect(-w * 0.06, -h * 0.62, w * 0.12, h * 0.5); }
  const glow = dark ? 0.5 : 0.25;
  for (const dx of [-0.34, 0.34]) {
    oval(ctx, dx * w, -h * 0.47, w * 0.16, h * 0.16, `rgba(255,77,94,${glow})`);
    ctx.fillStyle = C.alarm; rr(ctx, dx * w - w * 0.09, -h * 0.53, w * 0.18, h * 0.11, h * 0.04); ctx.fill();
  }
  ctx.fillStyle = C.paper; rr(ctx, -w * 0.13, -h * 0.25, w * 0.26, h * 0.1, h * 0.02); ctx.fill();
  fitText(ctx, 'GD·SYD', 0, -h * 0.2, h * 0.075, w * 0.24, C.ink, BODY);
  ctx.restore();
}
