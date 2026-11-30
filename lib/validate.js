// validate.js
// The server never trusts what a browser sends it. Every score is checked
// here before it is stored. (Rule of thumb: the browser is for convenience,
// the server is for truth.)

export const LIMITS = {
  MIN_MS: 62000,     // keep in step with TUNING.MIN_MS in public/js/content.js
  MAX_MS: 125000,
  HANDLE_MIN: 2,
  HANDLE_MAX: 16,
};

// A short list of roots. It will not catch everything, which is why the
// admin removal endpoint exists (see README).
const BLOCKED = [
  'fuck', 'shit', 'cunt', 'bitch', 'nigg', 'fag', 'rape', 'nazi', 'hitler',
  'penis', 'vagina', 'dick', 'cock', 'pussy', 'whore', 'slut', 'porn', 'wank', 'twat',
];

const plain = (s) =>
  s.toLowerCase()
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a')
    .replace(/5/g, 's').replace(/7/g, 't').replace(/\$/g, 's').replace(/@/g, 'a')
    .replace(/[^a-z]/g, '');

export function cleanHandle(raw) {
  if (typeof raw !== 'string') return null;
  const h = raw.trim().replace(/\s+/g, ' ');
  if (h.length < LIMITS.HANDLE_MIN || h.length > LIMITS.HANDLE_MAX) return null;
  if (!/^[A-Za-z0-9_ .@-]+$/.test(h)) return null;
  const p = plain(h);
  if (BLOCKED.some((w) => p.includes(w))) return null;
  return h;
}

export function validateScore(body) {
  if (!body || typeof body !== 'object') return { error: 'Send a JSON object.' };
  const { id, ms, badge, ver, gpus } = body;
  if (typeof id !== 'string' || !/^[a-f0-9-]{16,40}$/.test(id)) return { error: 'Missing player id.' };
  const handle = cleanHandle(body.handle);
  if (!handle) return { error: 'Pick a name of 2 to 16 letters, numbers, spaces, or _ . - @ (and keep it clean).' };
  if (!Number.isInteger(ms) || ms < LIMITS.MIN_MS || ms > LIMITS.MAX_MS) return { error: 'That time is not possible on this road.' };
  if (![0, 1, 2].includes(badge)) return { error: 'Unknown badge.' };
  if (typeof ver !== 'string' || !/^v(∞|\d\.\d)$/.test(ver)) return { error: 'Unknown car version.' };
  if (!Number.isInteger(gpus) || gpus < 0 || gpus > 60) return { error: 'Unknown GPU count.' };
  return { value: { id, handle, ms, badge, ver, gpus } };
}
