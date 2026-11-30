// game.js
// The rules of the game, with no drawing in it. Given "the player is steering
// left" and "this much time has passed", it works out where the car is now.
// Keeping rules apart from drawing means the rules can be tested without a screen
// (see scripts/sim.mjs, which plays thousands of frames in a second).

import { TUNING as T, LINES, LEGS } from './content.js';
import { SEG, PZ } from './track.js';

const UP_MAX = Math.ceil(Math.log(T.MULT_CAP) / Math.log(T.MULT_STEP));

export function createGame(track, emit) {
  const s = {};

  function reset(mode) {
    Object.assign(s, {
      mode,                 // 'attract' (title screen), 'drive', or 'done'
      t: 0, pos: 0, v: 0, x: 0, vx: 0, input: 0, assist: false,
      u: 0, upT: T.UP_INTERVAL, gpus: 0,
      boostT: 0, slowT: 0, twitchT: 0,
      air: false, airFrom: 0, airTo: 1, airP: 0,
      auto: false, autoSaid: false, leg: -1, surf: 0,
      cracked: null, badge: 0, pen: 0, hits: 0, finalMs: 0,
      shake: 0, flash: 0, steerVis: 0,
    });
    track.reset();
  }

  const mult = () => Math.min(Math.pow(T.MULT_STEP, s.u), T.MULT_CAP);
  const interval = () => Math.max(T.UP_MIN, T.UP_INTERVAL * Math.pow(T.UP_SHRINK, s.gpus));
  const version = () => (s.u >= UP_MAX ? 'v∞' : 'v' + (1 + s.u / 10).toFixed(1));

  function collide(o) {
    switch (o.type) {
      case 'gpu':
        s.gpus++;
        s.upT = Math.min(s.upT, interval());
        emit('pickup', LINES.gpu);
        return;
      case 'lr':
        s.boostT = 3; s.twitchT = 3;
        emit('toast', LINES.lr); emit('sfx', 'boost');
        return;
      case 'r2':
        s.slowT = 1.6; s.v = Math.min(s.v, T.V0 * 0.45); s.shake = 0.45; break;
      case 'tube':
        s.v *= 0.55; s.shake = 0.3; break;
      case 'wave':
        s.v *= 0.7; s.vx += (s.x >= o.x ? 1 : -1) * 1.6; s.shake = 0.2; break;
      case 'shell':
        s.v *= 0.86; s.shake = 0.12; break;
    }
    s.hits++;
    emit('toast', LINES[o.type]); emit('sfx', 'hit');
  }

  function trigger(tr) {
    switch (tr.k) {
      case 'nav': {
        const said = tr.wrong ? -tr.dir : tr.dir;
        emit('nav', { text: said > 0 ? LINES.navRight : LINES.navLeft, wrong: tr.wrong });
        break;
      }
      case 'gateDecide':
        s.cracked = s.u >= T.GATE_UPGRADES;
        track.gate.open = s.cracked;
        emit('toast', s.cracked ? LINES.cracked : LINES.queued);
        emit('sfx', s.cracked ? 'crack' : 'hit');
        break;
      case 'gate':
        if (s.cracked) s.boostT = Math.max(s.boostT, 1.5);
        else { s.slowT = 2.4; s.v = Math.min(s.v, T.V0 * 0.5); }
        break;
      case 'discHint':
        if (s.cracked) emit('nav', { text: LINES.discloseHint, hold: 4.5, cirg: true });
        break;
      case 'discLine':
        if (!s.cracked) break;
        if (s.x < -0.12) { s.badge = 1; s.pen += T.DISCLOSE_COST; emit('toast', LINES.disclosed); emit('sfx', 'pickup'); }
        else { s.badge = 2; emit('toast', LINES.drove); }
        break;
      case 'jumpStart':
        s.air = true; s.airFrom = s.pos + PZ; s.airTo = tr.to; emit('sfx', 'jump');
        break;
      case 'jumpEnd':
        s.air = false; s.airP = 0;
        if (Math.abs(s.x) < 0.55) { s.boostT = Math.max(s.boostT, 2); emit('toast', LINES.jumpGood); emit('sfx', 'pickup'); }
        else { s.slowT = 1; s.shake = 0.4; emit('toast', LINES.jumpBad); emit('sfx', 'hit'); }
        break;
      case 'cam': {
        s.flash = 0.35;
        const real = Math.round((s.v / T.V0) * 120);
        emit('toast', tr.n === 1 ? LINES.cam1((real * 4 + 137).toLocaleString('en-AU')) : LINES.cam2(Math.max(12, Math.round(real / 3))));
        emit('sfx', 'cam');
        break;
      }
      case 'finish':
        s.mode = 'done';
        s.finalMs = Math.round((s.t + s.pen) * 1000);
        emit('finish', { ms: s.finalMs, raw: s.t, pen: s.pen, badge: s.badge, version: version(), gpus: s.gpus, hits: s.hits });
        break;
    }
  }

  function cross(seg) {
    if (seg.leg !== s.leg) { s.leg = seg.leg; emit('leg', seg.leg); }
    if (seg.surf !== s.surf) { s.surf = seg.surf; if (seg.surf) emit('toast', LINES.surf[seg.surf]); }
    if (seg.trig) for (const tr of seg.trig) trigger(tr);
    if (s.air || s.mode !== 'drive') return;
    for (const o of seg.objs) {
      if (!o.hit && Math.abs(s.x - o.x) < 0.17 + o.w / 2) { o.hit = true; collide(o); }
    }
  }

  function update(dt) {
    if (s.mode === 'attract') {
      // Title screen: a slow cruise through the first few legs, on a loop.
      s.t += dt; s.v = 5200; s.pos += s.v * dt; s.x = Math.sin(s.t * 0.4) * 0.25;
      if (s.pos > track.legStart[2] * SEG - 4000) s.pos = 0;
      s.leg = track.seg(s.pos + PZ).leg;
      return;
    }
    if (s.mode === 'done') {
      // Past the finish line: roll to a stop in front of the venue.
      s.v = Math.max(0, s.v - 9000 * dt);
      s.pos = Math.min(s.pos + s.v * dt, (track.segs.length - 220) * SEG);
      s.x += (0 - s.x) * Math.min(1, dt * 2);
      s.shake = Math.max(0, s.shake - dt); s.flash = Math.max(0, s.flash - dt);
      return;
    }

    s.t += dt;
    s.shake = Math.max(0, s.shake - dt);
    s.flash = Math.max(0, s.flash - dt);

    // The self-improvement loop: the car upgrades itself on a timer, and GPUs shorten the timer.
    s.upT -= dt;
    if (s.upT <= 0 && s.u < UP_MAX) {
      s.u++; s.upT += interval();
      emit('upgrade', { version: version(), first: s.u === 1 });
    }

    const m = mult();
    const seg = track.seg(s.pos + PZ);
    let vmax = T.V0 * m;
    if (seg.surf === 2) vmax *= 0.8;
    if (seg.surf === 3) vmax *= 1.12;
    if (s.boostT > 0) { s.boostT -= dt; vmax += T.V0 * 0.45; }
    if (s.slowT > 0) { s.slowT -= dt; vmax = Math.min(vmax, T.V0 * 0.5); }
    const off = Math.abs(s.x) > 1 && !s.air;
    if (off) vmax = Math.min(vmax, T.V0 * m * 0.6);

    if (s.v < vmax) s.v = Math.min(vmax, s.v + T.ACCEL * m * dt);
    else s.v = Math.max(vmax, s.v - (off ? 9000 : 6000) * dt);

    // Safety net: nobody takes longer than two minutes. If the player falls behind
    // a generous pace line, the car takes over and carries them along it.
    const p = Math.max(0, s.t / T.PACE_T);
    const paceZ = track.finishZ * Math.pow(p, T.PACE_P);
    const paceV = (track.finishZ * T.PACE_P / T.PACE_T) * Math.pow(p, T.PACE_P - 1);
    if (s.pos + PZ < paceZ) {
      if (!s.auto) { s.auto = true; if (!s.autoSaid) { s.autoSaid = true; emit('toast', LINES.auto); } }
      s.v = Math.max(s.v, paceV * 1.12);
    } else if (s.auto && s.pos + PZ > paceZ + 5000) s.auto = false;

    // Steering.
    const sp = Math.max(0.4, Math.min(1.5, s.v / T.V0));
    let steer = s.air ? 0 : s.input;
    if (s.auto && steer === 0) steer = Math.max(-1, Math.min(1, -s.x * 1.5));
    // Touch screens get help: holding a side of a phone is a blunt control, so the
    // steering is gentler, bends push less, and the kerb acts as a wall.
    const A = s.assist;
    let rate = A ? T.TOUCH_STEER : 1.9, grip = seg.surf === 1 ? (A ? 4.5 : 2.2) : 12;
    if (s.twitchT > 0) { s.twitchT -= dt; rate = A ? 2.4 : 3.3; steer += Math.sin(s.t * 31) * (A ? 0.15 : 0.3); }
    s.vx += (steer * rate - s.vx) * Math.min(1, grip * dt);
    s.x += s.vx * dt;
    if (!s.air) s.x -= dt * sp * seg.curve * 0.19 * (A ? T.TOUCH_DRIFT : 1) * (seg.surf === 1 ? 1.35 : 1);
    const edge = A ? 0.98 : 1.9;
    if (Math.abs(s.x) > edge) { s.x = Math.sign(s.x) * edge; if (A) s.vx = 0; }
    s.steerVis += (s.vx / 1.9 - s.steerVis) * Math.min(1, dt * 10);

    // Move forward, and deal with everything on each segment passed.
    const before = Math.floor((s.pos + PZ) / SEG);
    s.pos += s.v * dt;
    const after = Math.floor((s.pos + PZ) / SEG);
    for (let i = before + 1; i <= after && s.mode === 'drive'; i++) cross(track.segs[i]);
    if (s.air) s.airP = Math.max(0, Math.min(1, (s.pos + PZ - s.airFrom) / (s.airTo - s.airFrom)));

    // Poster tubes roll from kerb to kerb.
    for (const o of track.tubes) {
      if (o.hit || o.seg < after - 2 || o.seg > after + 260) continue;
      o.x += o.vx * dt;
      if (o.x > 0.9) { o.x = 0.9; o.vx = -Math.abs(o.vx); }
      if (o.x < -0.9) { o.x = -0.9; o.vx = Math.abs(o.vx); }
    }
  }

  reset('attract');
  return {
    s, update, reset, version, mult, interval,
    legCount: LEGS.length,
    upgradeProgress: () => (s.u >= UP_MAX ? 1 : 1 - Math.max(0, s.upT) / interval()),
    kmh: () => Math.round((s.v / T.V0) * 120),
    maxed: () => s.u >= UP_MAX,
  };
}
