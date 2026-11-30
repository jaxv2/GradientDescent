// api/scores.js
// The leaderboard's front desk. Vercel turns this file into a small web
// service at /api/scores. Browsers ask it three things:
//   GET    - "show me the top 20"
//   POST   - "here is my time"
//   DELETE - "remove this name" (organiser only, needs the admin password)

import { createHash, timingSafeEqual } from 'node:crypto';
import { getStore } from '../lib/store.js';
import { validateScore } from '../lib/validate.js';

const TOP = 20;
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

function clientKey(request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
  // Stored only as a one-way hash, and only for a minute, to slow down spam.
  return createHash('sha256').update('gd:' + ip).digest('hex').slice(0, 24);
}

function isAdmin(request) {
  const secret = process.env.ADMIN_TOKEN;
  if (!secret) return false;
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

function closed() {
  const at = process.env.BOARD_CLOSES_AT;      // e.g. 2026-12-10T18:00:00+11:00
  const t = at ? Date.parse(at) : NaN;
  return Number.isFinite(t) && Date.now() > t;
}

export default {
  async fetch(request) {
    const store = getStore();
    if (!store) return json({ configured: false, scores: [], total: 0, error: 'The leaderboard database is not connected yet.' }, request.method === 'GET' ? 200 : 503);

    try {
      if (request.method === 'GET') {
        const me = new URL(request.url).searchParams.get('id') || '';
        const { rows, total } = await store.top(TOP);
        return json({
          configured: true, total, closed: closed(),
          scores: rows.map((r, i) => ({
            rank: i + 1, ms: r.ms,
            handle: String(r.meta.h || 'anonymous'), badge: Number(r.meta.b) || 0, ver: String(r.meta.v || ''),
            you: r.id === me,
          })),
        });
      }

      if (request.method === 'POST') {
        if (closed()) return json({ error: 'The board is closed. See you at Rekodo.' }, 403);
        if (!(await store.allow(clientKey(request), 12, 60))) return json({ error: 'Too many tries. Give it a minute.' }, 429);
        let body;
        try { body = await request.json(); } catch { return json({ error: 'Send a JSON object.' }, 400); }
        const { value, error } = validateScore(body);
        if (error) return json({ error }, 400);
        const result = await store.submit(value.id, value.ms, { h: value.handle, b: value.badge, v: value.ver, g: value.gpus, t: Date.now() });
        return json({ ok: true, ...result });
      }

      if (request.method === 'DELETE') {
        if (!isAdmin(request)) return json({ error: 'Not found.' }, 404);
        let body;
        try { body = await request.json(); } catch { return json({ error: 'Send {"handle": "name"}.' }, 400); }
        if (typeof body.handle !== 'string') return json({ error: 'Send {"handle": "name"}.' }, 400);
        return json({ ok: true, removed: await store.removeByHandle(body.handle) });
      }

      return json({ error: 'Method not allowed.' }, 405);
    } catch (err) {
      console.error('scores api:', err.message);
      return json({ error: 'The leaderboard is having a moment. Try again shortly.' }, 502);
    }
  },
};
