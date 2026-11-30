// sim.mjs
// Plays the game with three robot drivers and prints their times.
// Run with `npm run sim` after changing the numbers in public/js/content.js.
// The goal: a clean run near 75 s, a casual run near 90 s, and a player who
// never touches the controls still home in under 2 minutes.

import { buildTrack, SEG, PZ } from '../public/js/track.js';
import { createGame } from '../public/js/game.js';
import { TUNING, LEGS } from '../public/js/content.js';

function run(kind) {
  const track = buildTrack();
  const log = { legAt: [], finish: null, navWrong: 0, nav: 0, auto: false };
  const game = createGame(track, (type, data) => {
    if (type === 'leg') log.legAt[data] = game.s.t;
    if (type === 'finish') log.finish = data;
    if (type === 'nav' && data.wrong !== undefined) { log.nav++; if (data.wrong) log.navWrong++; }
  });
  const s = game.s;
  game.reset('drive');
  const touch = kind.endsWith('-touch');
  kind = kind.replace('-touch', '');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const dt = 1 / 120;
  let guard = 0;
  while (s.mode === 'drive' && guard++ < 120 * 200) {
    let input = 0;
    if (kind !== 'idle') {
      const here = Math.floor((s.pos + PZ) / SEG);
      const react = kind === 'clean' ? 0.75 : 0.45;
      const look = Math.max(12, Math.round((s.v / SEG) * react));
      let target = 0, gpuAt = Infinity, hazard = null;
      for (let i = here + 1; i <= here + look * 2 && i < track.segs.length; i++) {
        for (const o of track.segs[i].objs) {
          if (o.hit) continue;
          const good = o.type === 'gpu' || (o.type === 'lr' && kind === 'clean');
          const skip = kind === 'casual' && (o.seg * 7) % 10 < 4;
          if (good && !skip && i < gpuAt) { gpuAt = i; target = o.x; }
          if (!good && o.type !== 'lr' && i <= here + look && !hazard) hazard = o;
        }
        if (track.segs[i].disc && s.cracked && kind === 'clean') target = 0.5;
      }
      if (hazard && Math.abs(hazard.x - target) < 0.42) {
        if (kind === 'clean' || rnd() > 0.012) target = hazard.x + (s.x >= hazard.x ? 0.62 : -0.62);
        target = Math.max(-0.8, Math.min(0.8, target));
      }
      if (s.air) target = 0;
      const d = target - s.x;
      input = Math.abs(d) > 0.07 ? Math.sign(d) : 0;
      if (kind === 'casual' && rnd() < 0.08) input = 0;
    }
    s.input = input; s.assist = touch;
    game.update(dt);
    if (s.auto) log.auto = true;
  }
  return { kind, log, s, game };
}

const fmt = (n) => n.toFixed(1).padStart(6);
console.log(`Track: ${buildTrack().finish} segments to the finish. Legs: ${LEGS.map((l) => l.id).join(', ')}`);
for (const kind of ['clean', 'casual', 'idle', 'casual-touch', 'idle-touch']) {
  const { log, s, game } = run(kind);
  const f = log.finish;
  const legs = log.legAt.map((t, i) => `${LEGS[i].id}@${t.toFixed(0)}s`).join('  ');
  console.log(
    `${kind.padEnd(12)} time ${f ? fmt(f.ms / 1000) : '  DNF '}s  gpus ${String(s.gpus).padStart(2)}  hits ${String(s.hits).padStart(2)}` +
    `  car ${game.version()}  gate ${s.cracked ? 'cracked' : 'held   '}  autopilot ${log.auto ? 'yes' : 'no '}  sat-nav wrong ${log.navWrong}/${log.nav}`
  );
  console.log(`        ${legs}`);
}
console.log(`Fastest time the server accepts: ${TUNING.MIN_MS / 1000}s`);
