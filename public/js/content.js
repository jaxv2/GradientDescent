// content.js
// Everything a non-programmer might want to change lives in this file:
// the route, the signs, the jokes and the difficulty numbers.
// The rest of the code is machinery that reads this list.

export const SITE = {
  name: 'Gradient Descent',
  city: 'Sydney',
  tagline: 'Bondi to Barangaroo in under two minutes. The car improves itself. You may not.',
  event: {
    name: 'Off the record',
    blurb: 'A NeurIPS after-hours social, presented by Airtree',
    venue: 'Rekodo Vinyl Bar, Barangaroo House',
    details: 'Drinks and food from 6 pm, short talks from 7 pm.',
    url: 'https://luma.com/a9fnug18',
  },
  disclaimer:
    'A parody made for fun. Not affiliated with or endorsed by the NeurIPS Foundation. ' +
    'Workshop titles come from the public NeurIPS 2026 Sydney workshop list. ' +
    'The Cryptography Incident Review Group is a real, independent group and has nothing to do with this game.',
};

// Difficulty and pacing. Change these, then run `npm run sim` to see the effect on run times.
export const TUNING = {
  V0: 6500,            // starting top speed (world units per second)
  ACCEL: 4200,         // how quickly the car reaches top speed
  MULT_STEP: 1.05,     // each self-upgrade multiplies top speed by this
  MULT_CAP: 2.4,       // the car cannot get faster than this multiple
  UP_INTERVAL: 10,     // seconds between self-upgrades with no GPUs
  UP_SHRINK: 0.9,      // each GPU multiplies that wait by this
  UP_MIN: 2,           // the wait never drops below this
  GATE_UPGRADES: 12,   // upgrades needed to crack the tunnel toll gate (12 = car v2.2)
  PACE_T: 110,         // a player who never steers is carried home in this many seconds
  PACE_P: 1.6,         // shape of that safety-net curve (higher = slower start, faster end)
  TOUCH_DRIFT: 0.35,   // on touch screens, bends push the car outwards only this much (1 = same as keyboard)
  TOUCH_STEER: 1.6,    // steering speed on touch screens (keyboard is 1.9); lower is gentler
  DISCLOSE_COST: 0.5,  // seconds added for disclosing responsibly
  MIN_MS: 62000,       // nothing faster than this is physically possible; the server rejects it
};

// Each row in `road` is one stretch: [length in segments, curve (+ is right), hill].
// `things` is how many of each object to scatter along the leg.
export const LEGS = [
  {
    id: 'bondi',
    place: 'Bondi',
    theme: 'Robotics and world models',
    workshop: 'Robot Learning with World Models: Capabilities, Frontiers, and Challenges',
    sign: 'Robot Learning with World Models',
    where: 'Dec 11 · Parkside 2',
    gag: 'The waves are simulated. Mind the sim-to-real gap.',
    road: [[50, 0, 0], [110, 2, 0], [40, 0, 4], [120, -3, -4], [40, 0, 0], [100, 2.5, 0]],
    things: { gpu: 5, r2: 2, tube: 1, wave: 5 },
    deco: { every: 9, kinds: ['palm', 'palm', 'surfer'] },
    boards: [{ at: 0.45, side: 1, lines: ['WORLD MODEL SAYS', 'surf is up'] }],
    look: {
      sky: ['#35b5c4', '#a5e3d6', '#fff0c4'],
      ground: ['#f3dca0', '#ecd08e'], rumble: ['#fbf1dc', '#ff6b5a'],
      road: ['#6d7180', '#676b7a'], lane: '#fbf1dc',
    },
  },
  {
    id: 'opera',
    place: 'Opera House',
    theme: 'AI for materials science',
    workshop: 'AI4Mat-NeurIPS-2026: Workshop on AI for Accelerated Materials Design',
    sign: 'AI for Accelerated Materials Design',
    where: 'Dec 12 · Hall 2',
    gag: 'The road surface is being redesigned as you drive on it.',
    road: [[40, 0, 0], [120, -3, 3], [60, 0, -3], [130, 3.5, 0], [50, 0, 0], [140, -2.5, 2]],
    things: { gpu: 5, r2: 3, tube: 2, lr: 1 },
    deco: { every: 10, kinds: ['jac', 'lamp', 'jac'] },
    boards: [{ at: 0.3, side: -1, lines: ['NEW MATERIAL', 'discovered 4 s ago'] }],
    look: {
      sky: ['#f08a5d', '#ffbf6e', '#ffe7ad'],
      ground: ['#e9b99a', '#e2ae8d'], rumble: ['#fbf1dc', '#1aa6a0'],
      road: ['#666a79', '#606473'], lane: '#fbf1dc',
    },
  },
  {
    id: 'bridge',
    place: 'Harbour Bridge',
    theme: 'AI for drug design',
    workshop: 'AI for Drug Discovery: Bridging the Translation Gap',
    sign: 'Bridging the Translation Gap',
    where: 'Dec 11 · C3.3',
    gag: 'There is a gap. Keep to the centre and jump it.',
    road: [[80, 2, 0], [60, 0, 6], [160, 1, 0], [160, -1, 0], [60, 0, -6], [100, -3, 0]],
    things: { gpu: 5, r2: 3, tube: 4 },
    deco: { every: 12, kinds: ['lamp'] },
    boards: [],
    look: {
      sky: ['#d9546b', '#f58c62', '#ffd28a'],
      ground: ['#1f8fa8', '#1b859d'], rumble: ['#fbf1dc', '#14213d'],
      road: ['#5d6170', '#575b6a'], lane: '#fbf1dc',
    },
  },
  {
    id: 'luna',
    place: 'Luna Park',
    theme: 'Evals and benchmarks',
    workshop: 'Can We Trust AI Evaluation? Robustness, Causality, and Risk in Modern AI Assessment',
    sign: 'Can We Trust AI Evaluation?',
    where: 'Dec 12 · C2.2 – C2.3',
    gag: 'The speed cameras here report whatever flatters you.',
    road: [[60, 0, 0], [140, 3, 3], [60, 0, -3], [150, -3.5, 0], [80, 0, 0], [130, 3, 0], [80, 0, 0]],
    things: { gpu: 6, r2: 6, tube: 2, lr: 1 },
    deco: { every: 9, kinds: ['bulbs', 'jac', 'bulbs', 'tester'] },
    boards: [{ at: 0.62, side: 1, lines: ['BENCHMARK', 'saturated since 2024'] }],
    look: {
      sky: ['#4a3382', '#b9477f', '#ff8f6b'],
      ground: ['#2a8f78', '#24836d'], rumble: ['#ff6b5a', '#fbf1dc'],
      road: ['#525566', '#4c4f60'], lane: '#fbf1dc',
    },
  },
  {
    id: 'tunnel',
    place: 'Harbour Tunnel',
    theme: 'The end of cryptography',
    workshop: 'Cryptography Incident Review Group',
    sign: 'Incident under review',
    where: 'Statement: forthcoming',
    gag: `Reach car v${(1 + TUNING.GATE_UPGRADES / 10).toFixed(1)} before the toll gate and it cracks the lock for you.`,
    road: [[80, -2, -5], [40, 0, 0], [200, 2, 0], [100, 0, 0], [180, -2, 0], [100, 0, 0], [60, 0, 5]],
    things: { gpu: 5, r2: 2, tube: 1 },
    deco: { every: 11, kinds: ['lamp'] },
    boards: [],
    look: {
      sky: ['#14213d', '#2b2f6e', '#5a3a8a'],
      ground: ['#27335a', '#222d51'], rumble: ['#ffc94d', '#14213d'],
      road: ['#454859', '#3f4253'], lane: '#fbf1dc',
    },
  },
  {
    id: 'fish',
    place: 'Sydney Fish Market',
    theme: 'Dexterity in robotics',
    workshop: '8th Robot Learning Workshop: Is Physical AI Going Zero-Shot?',
    sign: 'Is Physical AI Going Zero-Shot?',
    where: 'Dec 12 · Grand Ballroom B2 – B3',
    gag: 'Robot arms are shucking oysters. Most of the shells are on the road.',
    road: [[60, 0, 0], [160, -2.5, 0], [80, 0, 2], [180, 2.5, -2], [100, 0, 0], [160, -2, 0], [80, 0, 0]],
    things: { gpu: 5, r2: 3, tube: 2, lr: 1, shells: 5 },
    deco: { every: 10, kinds: ['arm', 'lamp', 'crate', 'arm'] },
    boards: [{ at: 0.8, side: -1, lines: ['WAITLIST', 'this way, slowly'] }],
    look: {
      sky: ['#0f1a33', '#1d2b60', '#3d3384'],
      ground: ['#14506b', '#114861'], rumble: ['#ffc94d', '#14213d'],
      road: ['#3f4253', '#393c4d'], lane: '#fbf1dc',
    },
  },
];

// Short lines shown during the drive.
export const LINES = {
  r2: 'Reviewer 2: major revisions.',
  tube: 'Poster tube. Should have gone digital.',
  wave: 'Sim-to-real gap.',
  shell: 'Dropped oyster.',
  gpu: '+1 GPU',
  lr: 'Learning rate too high.',
  surf: [null, 'Surface: ice. Novel, unstable.', 'Surface: sand. Low mobility.', 'Surface: rubber. Finally.'],
  jumpGood: 'Translated to the clinic.',
  jumpBad: 'Failed Phase II.',
  cracked: 'Encryption broken. Express lane.',
  queued: 'Toll gate holds. Queue with everyone else.',
  disclosed: 'Disclosed responsibly. +0.5 s',
  drove: 'Just drove. CIRG has opened a file.',
  discloseHint: 'Keep LEFT to disclose responsibly (costs 0.5 s). Stay right to just drive.',
  auto: 'The car has stopped waiting for you.',
  cam1: (n) => `Speed camera: ${n} km/h. New state of the art.`,
  cam2: (n) => `Same car, same road: ${n} km/h. Unclear.`,
  navRight: 'In 200 m, turn RIGHT.',
  navLeft: 'In 200 m, turn LEFT.',
  navSorry: 'Recalculating. I stand by it.',
  upgradeFirst: 'The car has upgraded itself. Nobody asked it to.',
};

export const BADGES = ['Nothing to disclose', 'Responsibly disclosed', 'Under review by CIRG'];

// The verdict printed on the share card, by finishing time in seconds.
export const VERDICTS = [
  [74, 'Accepted (oral)'],
  [80, 'Accepted (spotlight)'],
  [88, 'Accepted with minor revisions'],
  [96, 'Major revisions'],
  [104, 'Borderline. See Reviewer 2.'],
  [Infinity, 'Desk reject. Resubmit in 2027.'],
];

export const PASSWORDS = [
  'password123', 'qwerty', 'letmein', 'admin / admin', 'Summer2026!', 'ilovegpus',
  'P@ssw0rd', '0000', 'neurips2026', 'changeme', 'reviewer2', 'iloveyou', 'sydney1',
];

export function verdictFor(seconds) {
  for (const [limit, text] of VERDICTS) if (seconds < limit) return text;
  return VERDICTS[VERDICTS.length - 1][1];
}

export function formatTime(ms) {
  const total = Math.max(0, ms) / 1000;
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
