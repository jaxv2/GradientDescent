// track.js
// Turns the list in content.js into the actual road: a long row of short
// segments, each knowing its curve, its height, and what is standing on it.
// The course is built from a fixed seed, so every player drives the same road.

import { LEGS } from './content.js';

export const SEG = 200;          // length of one road segment
export const ROAD = 2000;        // half the road's width
export const CAM_H = 1000;       // camera height above the road
export const CAM_D = 1 / Math.tan((100 / 2) * Math.PI / 180);
export const PZ = CAM_H * CAM_D; // how far ahead of the camera the car sits

const LANES = [-0.62, 0, 0.62];
const WIDTH = { gpu: 0.26, r2: 0.24, tube: 0.34, wave: 0.56, shell: 0.12, lr: 0.26 };

const easeIn = (a, b, p) => a + (b - a) * p * p;
const easeInOut = (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTrack() {
  const segs = [];
  const tubes = [];
  const legStart = [];
  const gate = { open: false, at: 0 };
  const R = rng(20261211);
  let navCount = 0;

  const lastY = () => (segs.length ? segs[segs.length - 1].y2 : 0);
  const addSeg = (curve, y, leg) => {
    segs.push({
      i: segs.length, y1: lastY(), y2: y, curve, leg,
      objs: [], deco: [], trig: null, surf: 0,
      gap: false, tun: false, portal: false, disc: false, deck: false,
    });
  };
  const piece = (len, curve, hill, leg) => {
    const e = Math.floor(len / 4), h = len - 2 * e;
    const y0 = lastY(), y1 = y0 + hill * SEG;
    for (let n = 0; n < e; n++) addSeg(easeIn(0, curve, n / e), easeInOut(y0, y1, n / len), leg);
    for (let n = 0; n < h; n++) addSeg(curve, easeInOut(y0, y1, (e + n) / len), leg);
    for (let n = 0; n < e; n++) addSeg(easeInOut(curve, 0, n / e), easeInOut(y0, y1, (e + h + n) / len), leg);
  };
  const trig = (i, t) => { (segs[i].trig ||= []).push(t); };
  const deco = (i, type, x, extra) => { segs[i].deco.push({ type, x, s: R() * 6, ...extra }); };
  const put = (i, type, x) => {
    const o = { type, x, x0: x, w: WIDTH[type], hit: false, s: R() * 6, seg: i };
    if (type === 'tube') { o.vx = (R() < 0.5 ? -1 : 1) * (0.45 + R() * 0.4); tubes.push(o); }
    segs[i].objs.push(o);
  };
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const scatter = (a, b, list, excl) => {
    const n = list.length, step = (b - a) / n;
    shuffle(list).forEach((type, k) => {
      let s = Math.floor(a + step * (k + 0.5) + (R() - 0.5) * step * 0.4);
      for (const [x0, x1] of excl) if (s >= x0 && s <= x1) s = x1 + 4 + Math.floor(R() * 6);
      s = Math.min(s, b - 4);
      if (type === 'shells') {
        const clear = Math.floor(R() * 3);
        for (let j = 0; j < 7; j++) {
          let lane = Math.floor(R() * 3); if (lane === clear) lane = (lane + 1) % 3;
          put(Math.min(s + j * 2, b - 2), 'shell', LANES[lane] + (R() - 0.5) * 0.3);
        }
      } else {
        put(s, type, LANES[Math.floor(R() * 3)]);
      }
    });
  };

  LEGS.forEach((L, li) => {
    const a = segs.length;
    legStart.push(a);
    for (const [len, curve, hill] of L.road) {
      const st = segs.length;
      piece(len, curve, hill, li);
      // The sat-nav announces most bends. Every fourth announcement is wrong.
      if (Math.abs(curve) >= 2 && st - 45 > 30) trig(st - 45, { k: 'nav', dir: Math.sign(curve), wrong: navCount++ % 4 === 2 });
    }
    const b = segs.length;
    const excl = [];

    deco(a + 10, 'gantry', 0, { lines: [L.theme.toUpperCase(), L.sign, L.where], style: li === 4 ? 'cirg' : 'leg' });

    if (L.id === 'opera') {
      // The materials leg: the surface changes every couple of seconds.
      const cycle = [1, 0, 2, 0, 3, 0];
      for (let k = 0, s = a + 50; s + 42 < b; k++, s += 42) {
        const kind = cycle[k % cycle.length];
        if (kind) for (let i = s; i < s + 42; i++) segs[i].surf = kind;
      }
    }

    if (L.id === 'bridge') {
      const d0 = a + 140, d1 = a + 460, g0 = a + 292, g1 = a + 306;
      for (let i = d0; i < d1; i++) {
        segs[i].deck = true;
        if ((i - d0) % 10 === 0 && (i < g0 - 14 || i > g1 + 14)) deco(i, 'frame', 0);
      }
      for (let i = g0; i < g1; i++) segs[i].gap = true;
      trig(g0 - 10, { k: 'jumpStart', to: (g1 + 10) * SEG });
      trig(g1 + 10, { k: 'jumpEnd' });
      deco(g0 - 46, 'gantry', 0, { lines: ['TRANSLATION GAP AHEAD', 'Keep to the centre'], style: 'warn' });
      excl.push([g0 - 24, g1 + 24]);
    }

    if (L.id === 'luna') {
      trig(a + 250, { k: 'cam', n: 1 });
      deco(a + 250, 'gantry', 0, { lines: ['SPEED CAMERA', 'Results may vary'], style: 'warn' });
      trig(a + 520, { k: 'cam', n: 2 });
      deco(a + 520, 'gantry', 0, { lines: ['SPEED CAMERA', 'Same test set'], style: 'warn' });
    }

    if (L.id === 'tunnel') {
      const t0 = a + 120, t1 = a + 700;
      for (let i = t0; i < t1; i++) segs[i].tun = true;
      segs[t0].portal = true;
      gate.at = a + 108;
      deco(a + 60, 'gantry', 0, { lines: ['TOLL · HARBOUR TUNNEL', 'STATEMENT: FORTHCOMING'], style: 'cirg' });
      deco(a + 96, 'bus', -1.6);
      deco(a + 108, 'gate', 0);
      trig(a + 68, { k: 'gateDecide' });
      trig(a + 108, { k: 'gate' });
      // The disclosure choice, on the straight in the middle of the tunnel.
      const z0 = a + 345, line = a + 405;
      for (let i = z0; i < line; i++) segs[i].disc = true;
      trig(a + 316, { k: 'discHint' });
      deco(a + 338, 'gantry', 0, { lines: ['← DISCLOSE RESPONSIBLY', 'JUST DRIVE →'], style: 'cirg' });
      trig(line, { k: 'discLine' });
      excl.push([a + 50, a + 130], [a + 308, a + 412]);
    }

    const list = [];
    for (const [k, n] of Object.entries(L.things)) for (let j = 0; j < n; j++) list.push(k);
    scatter(a + 30, b - 12, list, excl);

    let side = 0;
    for (let i = a + 5; i < b; i += L.deco.every) {
      if (segs[i].tun || segs[i].deck) continue;
      const kind = L.deco.kinds[Math.floor(R() * L.deco.kinds.length)];
      deco(i, kind, (side++ % 2 ? 1 : -1) * (1.4 + R() * 0.45));
    }
    for (const B of L.boards || []) deco(Math.floor(a + (b - a) * B.at), 'board', B.side * 1.85, { lines: B.lines });
  });

  // The last straight into Barangaroo, the finish line, and a run-off beyond it.
  const last = LEGS.length - 1;
  piece(40, 0, 0, last);
  const finish = segs.length;
  piece(320, 0, 0, last);
  trig(finish, { k: 'finish' });
  deco(finish, 'gantry', 0, { lines: ['REKODO', 'OFF THE RECORD'], style: 'finish' });
  for (let i = finish + 12; i < segs.length - 10; i += 14) deco(i, 'lamp', (i % 28 ? 1 : -1) * 1.5);

  return {
    segs, tubes, legStart, gate, finish,
    finishZ: finish * SEG,
    seg(z) { return segs[Math.max(0, Math.min(segs.length - 1, Math.floor(z / SEG)))]; },
    reset() {
      gate.open = false;
      for (const s of segs) for (const o of s.objs) { o.hit = false; o.x = o.x0; }
    },
  };
}
