// Checks the leaderboard service end to end, using the in-memory store.
// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import scores from '../api/scores.js';
import { resetStoreForTests } from '../lib/store.js';
import { cleanHandle, validateScore, LIMITS } from '../lib/validate.js';
import { TUNING } from '../public/js/content.js';

const call = (method, body, headers = {}, query = '') =>
  scores.fetch(new Request('http://local/api/scores' + query, {
    method, headers: { 'content-type': 'application/json', 'x-forwarded-for': headers.ip || '1.1.1.1', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  }));
const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const good = (n, ms, handle = 'driver' + n) => ({ id: id(n), handle, ms, badge: 1, ver: 'v2.4', gpus: 20 });

test('server and game agree on the fastest possible time', () => {
  assert.equal(LIMITS.MIN_MS, TUNING.MIN_MS);
});

test('names are cleaned and rude ones refused', () => {
  assert.equal(cleanHandle('  @jackie  v '), '@jackie v');
  assert.equal(cleanHandle('x'), null);
  assert.equal(cleanHandle('<script>'), null);
  assert.equal(cleanHandle('sh1t happens'), null);
  assert.equal(cleanHandle('a'.repeat(17)), null);
});

test('impossible times and malformed scores are refused', () => {
  assert.ok(validateScore(good(1, 30000)).error);
  assert.ok(validateScore(good(1, 80000.5)).error);
  assert.ok(validateScore({ ...good(1, 80000), id: 'nope' }).error);
  assert.ok(validateScore({ ...good(1, 80000), badge: 7 }).error);
  assert.ok(validateScore(good(1, 80000)).value);
});

test('post, rank, keep the best time, and list', async () => {
  resetStoreForTests();
  let r = await (await call('POST', good(1, 90000))).json();
  assert.deepEqual([r.ok, r.rank, r.improved], [true, 1, true]);
  r = await (await call('POST', good(2, 80000))).json();
  assert.equal(r.rank, 1);
  r = await (await call('POST', good(1, 95000))).json();          // slower: best stands
  assert.deepEqual([r.improved, r.best, r.rank], [false, 90000, 2]);
  r = await (await call('POST', good(1, 75000, 'faster'))).json(); // faster: replaces
  assert.deepEqual([r.improved, r.rank], [true, 1]);
  const list = await (await call('GET', null, {}, `?id=${id(1)}`)).json();
  assert.equal(list.scores.length, 2);
  assert.deepEqual(list.scores.map((s) => [s.handle, s.ms, s.you]), [['faster', 75000, true], ['driver2', 80000, false]]);
  assert.equal(JSON.stringify(list).includes(id(1)), false, 'player ids are never sent back out');
});

test('bad requests get a clear answer', async () => {
  resetStoreForTests();
  assert.equal((await call('POST', good(1, 1000))).status, 400);
  assert.equal((await call('PUT', good(1, 80000))).status, 405);
  assert.equal((await call('DELETE', { handle: 'x' })).status, 404, 'no admin password set: endpoint hidden');
});

test('posting is rate limited per visitor', async () => {
  resetStoreForTests();
  let last;
  for (let i = 0; i < 14; i++) last = await call('POST', good(i, 80000 + i), { ip: '9.9.9.9' });
  assert.equal(last.status, 429);
  assert.equal((await call('POST', good(50, 80000), { ip: '8.8.8.8' })).status, 200);
});

test('the organiser can remove a name, with the admin password', async () => {
  resetStoreForTests();
  process.env.ADMIN_TOKEN = 'test-only-value';
  await call('POST', good(1, 80000, 'rude one'));
  await call('POST', good(2, 81000, 'fine'));
  assert.equal((await call('DELETE', { handle: 'rude one' }, { authorization: 'Bearer wrong' })).status, 404);
  const r = await (await call('DELETE', { handle: 'rude one' }, { authorization: 'Bearer test-only-value' })).json();
  assert.equal(r.removed, 1);
  const list = await (await call('GET')).json();
  assert.deepEqual(list.scores.map((s) => s.handle), ['fine']);
  delete process.env.ADMIN_TOKEN;
});

test('the board can be closed at a set time', async () => {
  resetStoreForTests();
  process.env.BOARD_CLOSES_AT = '2020-01-01T00:00:00Z';
  assert.equal((await call('POST', good(1, 80000))).status, 403);
  delete process.env.BOARD_CLOSES_AT;
});
