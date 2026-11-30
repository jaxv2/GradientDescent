// store.js
// Where scores are kept. The rest of the code only ever calls four functions
// (submit, top, allow, removeByHandle) and does not care what is behind them.
// That is the "adapter" pattern: on Vercel the functions talk to a Redis
// database; on your own computer they use a simple in-memory list, so the game
// runs without any account or password.
//
// The database address and password come from environment variables, which
// Vercel fills in when you connect an Upstash Redis database to the project.
// They are never written into this file.

const KEY = 'gd:board';       // sorted set: player id -> best time in ms
const META = 'gd:meta';       // hash: player id -> JSON with name, badge, car version
const KEEP = 5000;            // the board keeps this many times

function redisStore(url, token) {
  const base = url.replace(/\/$/, '');
  async function pipeline(commands) {
    const res = await fetch(base + '/pipeline', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
    });
    if (!res.ok) throw new Error(`Score store answered ${res.status}`);
    const out = await res.json();
    return out.map((r) => { if (r.error) throw new Error(r.error); return r.result; });
  }
  return {
    kind: 'redis',
    async submit(id, ms, meta) {
      // "LT" means: only replace an existing time if the new one is lower.
      const [changed] = await pipeline([['ZADD', KEY, 'LT', 'CH', String(ms), id]]);
      const improved = Number(changed) > 0;
      const cmds = [['ZSCORE', KEY, id], ['ZRANK', KEY, id], ['ZCARD', KEY]];
      if (improved) cmds.unshift(['HSET', META, id, JSON.stringify(meta)], ['ZREMRANGEBYRANK', KEY, String(KEEP), '-1']);
      const r = await pipeline(cmds);
      const [best, rank, total] = r.slice(-3);
      return { improved, best: Number(best), rank: rank === null ? null : Number(rank) + 1, total: Number(total) };
    },
    async top(n) {
      const [flat, total] = await pipeline([['ZRANGE', KEY, '0', String(n - 1), 'WITHSCORES'], ['ZCARD', KEY]]);
      const rows = [];
      for (let i = 0; i < flat.length; i += 2) rows.push({ id: flat[i], ms: Number(flat[i + 1]) });
      if (!rows.length) return { rows, total: 0 };
      const [metas] = await pipeline([['HMGET', META, ...rows.map((r) => r.id)]]);
      rows.forEach((r, i) => { try { r.meta = JSON.parse(metas[i]) || {}; } catch { r.meta = {}; } });
      return { rows, total: Number(total) };
    },
    async allow(key, limit, windowSec) {
      const k = `gd:rl:${key}`;
      const [count] = await pipeline([['INCR', k]]);
      if (Number(count) === 1) await pipeline([['EXPIRE', k, String(windowSec)]]);
      return Number(count) <= limit;
    },
    async removeByHandle(handle) {
      const { rows } = await this.top(1000);
      const ids = rows.filter((r) => (r.meta.h || '').toLowerCase() === handle.toLowerCase()).map((r) => r.id);
      if (ids.length) await pipeline([['ZREM', KEY, ...ids], ['HDEL', META, ...ids]]);
      return ids.length;
    },
  };
}

function memoryStore() {
  const best = new Map(), metas = new Map(), hits = new Map();
  const sorted = () => [...best.entries()].sort((a, b) => a[1] - b[1]);
  return {
    kind: 'memory',
    async submit(id, ms, meta) {
      const improved = !best.has(id) || ms < best.get(id);
      if (improved) { best.set(id, ms); metas.set(id, meta); }
      const list = sorted();
      return { improved, best: best.get(id), rank: list.findIndex(([k]) => k === id) + 1, total: list.length };
    },
    async top(n) {
      const list = sorted();
      return { rows: list.slice(0, n).map(([id, ms]) => ({ id, ms, meta: metas.get(id) || {} })), total: list.length };
    },
    async allow(key, limit, windowSec) {
      const now = Date.now(), h = hits.get(key);
      if (!h || now > h.until) { hits.set(key, { n: 1, until: now + windowSec * 1000 }); return true; }
      return ++h.n <= limit;
    },
    async removeByHandle(handle) {
      let n = 0;
      for (const [id, m] of metas) if ((m.h || '').toLowerCase() === handle.toLowerCase()) { best.delete(id); metas.delete(id); n++; }
      return n;
    },
  };
}

let cached;
export function getStore() {
  if (cached !== undefined) return cached;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) cached = redisStore(url, token);
  // On Vercel with no database connected, say so rather than pretend:
  // memory there is wiped between visits, so a "saved" score would vanish.
  else if (process.env.VERCEL) cached = null;
  else cached = memoryStore();
  return cached;
}

export function resetStoreForTests() { cached = undefined; }
