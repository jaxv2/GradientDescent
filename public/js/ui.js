// ui.js
// Everything on screen that is not the road: the heads-up display, the title
// and finish screens, the leaderboard, and the share card.
// The game tells this file what happened ("the player hit Reviewer 2");
// this file decides how to show it.

import { SITE, LEGS, LINES, BADGES, TUNING, verdictFor, formatTime } from './content.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private browsing: carry on without */ } },
};

function playerId() {
  let id = store.get('gd.id');
  if (!id || !/^[a-f0-9-]{16,40}$/.test(id)) {
    id = crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    store.set('gd.id', id);
  }
  return id;
}

export function createUI({ game, onDrive, sfx }) {
  const s = game.s;
  const pid = playerId();
  let board = { state: 'loading', scores: [], total: 0, closed: false };
  let result = null, cardBlob = null, posted = false;
  let toastT = 0, navT = 0, navAfter = null, cardT = 0, hintT = 6;

  // ---------- static text ----------
  $('tagline').textContent = SITE.tagline;
  const gb = document.createElement('b');
  gb.textContent = `Reach car v${(1 + TUNING.GATE_UPGRADES / 10).toFixed(1)} by the Harbour Tunnel`;
  $('gateRule').append(gb, ' and it cracks the toll gate for you. Then decide whether to disclose.');
  for (const id of ['fineTitle', 'fineFinish']) $(id).textContent = SITE.disclaimer;
  $('eventHead').textContent = SITE.event.name;
  $('eventLink').href = SITE.event.url;
  $('eventPoster').href = SITE.event.url;
  $('eventBlurb').textContent = `${SITE.event.blurb}. ${SITE.event.venue}. ${SITE.event.details}`;
  for (const L of LEGS) {
    const li = document.createElement('li');
    const top = document.createElement('div'); top.className = 'r-top';
    const place = document.createElement('span'); place.textContent = ` · ${L.place}`;
    top.append(L.theme, place);
    const ws = document.createElement('div'); ws.className = 'r-ws';
    ws.textContent = `${L.workshop} · ${L.where}`;
    li.append(top, ws); $('route').append(li);
  }

  // ---------- leaderboard ----------
  function row(sc) {
    const li = document.createElement('li');
    if (sc.you) li.className = 'you';
    const r = document.createElement('span'); r.className = 'b-rank'; r.textContent = sc.rank;
    const n = document.createElement('span'); n.className = 'b-name'; n.textContent = sc.handle;
    const b = document.createElement('small'); b.textContent = BADGES[sc.badge] || ''; n.append(b);
    const t = document.createElement('span'); t.className = 'b-time'; t.textContent = formatTime(sc.ms);
    li.append(r, n, t);
    return li;
  }
  function renderBoard() {
    const notes = {
      loading: 'Loading times…',
      off: 'The leaderboard is not connected yet. Your time still makes a share card.',
      down: 'The leaderboard cannot be reached right now. Your time still makes a share card.',
      ok: board.scores.length ? (board.closed ? 'The board is closed. Final standings.' : `${board.total} driver${board.total === 1 ? '' : 's'} so far.`) : 'No times yet. Set the first one.',
    };
    for (const [listId, noteId, n] of [['boardMini', 'boardMiniNote', 5], ['boardFull', 'boardFullNote', 20]]) {
      $(listId).replaceChildren(...board.scores.slice(0, n).map(row));
      $(noteId).textContent = notes[board.state];
    }
    $('postForm').hidden = board.state === 'off' || board.closed;
  }
  async function loadBoard() {
    try {
      const res = await fetch(`/api/scores?id=${encodeURIComponent(pid)}`, { cache: 'no-store' });
      const j = await res.json();
      if (j.configured === false) board = { state: 'off', scores: [], total: 0, closed: false };
      else if (!res.ok) throw new Error('bad');
      else board = { state: 'ok', scores: Array.isArray(j.scores) ? j.scores : [], total: j.total || 0, closed: !!j.closed };
    } catch { if (board.state !== 'ok') board.state = 'down'; }
    renderBoard();
  }
  loadBoard();
  setInterval(() => { if (s.mode !== 'drive' && !document.hidden) loadBoard(); }, 20000);

  function say(text, kind) { $('postMsg').textContent = text; $('postMsg').className = 'post-msg ' + (kind || ''); }
  $('handle').value = store.get('gd.handle') || '';
  $('postForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!result || posted) return;
    const handle = $('handle').value.trim().replace(/\s+/g, ' ');
    if (handle.length < 2 || !/^[A-Za-z0-9_ .@-]+$/.test(handle)) { say('Use 2 to 16 letters, numbers, spaces, or _ . - @', 'bad'); return; }
    store.set('gd.handle', handle);
    $('postBtn').disabled = true; say('Posting…');
    try {
      const res = await fetch('/api/scores', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: pid, handle, ms: result.ms, badge: result.badge, ver: result.version, gpus: result.gpus }),
      });
      const j = await res.json();
      if (!res.ok) { say(j.error || 'That did not post. Try again.', 'bad'); $('postBtn').disabled = false; return; }
      posted = true;
      say(j.improved ? `Posted. You are #${j.rank} of ${j.total}.` : `Your best of ${formatTime(j.best)} stands. You are #${j.rank} of ${j.total}.`, 'good');
      result.rank = j.rank; result.handle = handle;
      drawCard(); loadBoard();
    } catch { say('Could not reach the leaderboard. Check your connection and try again.', 'bad'); $('postBtn').disabled = false; }
  });

  // ---------- share card ----------
  const caption = () =>
    `${formatTime(result.ms)} from Bondi to Barangaroo in Gradient Descent: Sydney. ${verdictFor(result.ms / 1000)}. ${BADGES[result.badge]}. Beat it: ${location.origin}`;

  function drawCard() {
    const INK = '#14213d', PAPER = '#fbf1dc', CORAL = '#ff6b5a', TEAL = '#1aa6a0', SUN = '#ffc94d';
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
    const x = c.getContext('2d');
    x.fillStyle = PAPER; x.fillRect(0, 0, 1200, 630);
    // right-hand side: a striped sun over the sea, printed in three flat colours
    x.save(); x.beginPath(); x.rect(760, 0, 440, 630); x.clip();
    x.fillStyle = '#a5e3d6'; x.fillRect(760, 0, 440, 630);
    x.fillStyle = SUN; x.beginPath(); x.arc(980, 300, 170, 0, Math.PI * 2); x.fill();
    x.strokeStyle = INK; x.lineWidth = 8; x.stroke();
    x.fillStyle = '#a5e3d6';
    for (let i = 0; i < 4; i++) { const yy = 330 + i * 34; x.fillRect(790, yy, 380, 8 + i * 4); }
    x.fillStyle = TEAL; x.fillRect(760, 430, 440, 200);
    x.fillStyle = INK; x.fillRect(760, 424, 440, 8);
    x.fillStyle = PAPER; for (let i = 0; i < 3; i++) x.fillRect(790 + i * 60, 470 + i * 44, 300 - i * 40, 8);
    x.restore();
    x.fillStyle = INK; x.fillRect(756, 0, 8, 630);
    x.strokeStyle = INK; x.lineWidth = 14; x.strokeRect(7, 7, 1186, 616);

    x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.fillStyle = '#0b6f6a'; x.font = '700 28px "Barlow Condensed", sans-serif';
    x.fillText('GRADIENT DESCENT: SYDNEY  ·  BONDI TO BARANGAROO', 56, 84);
    x.save(); x.translate(56, 262); x.rotate(-0.045);
    x.font = '178px "Shrikhand", Georgia, serif'; x.lineJoin = 'round';
    x.fillStyle = INK; x.fillText(formatTime(result.ms), 8, 8);
    x.strokeStyle = INK; x.lineWidth = 12; x.strokeText(formatTime(result.ms), 0, 0);
    x.fillStyle = CORAL; x.fillText(formatTime(result.ms), 0, 0);
    x.restore();
    x.fillStyle = INK; x.font = '700 54px "Barlow Condensed", sans-serif';
    x.fillText(verdictFor(result.ms / 1000), 56, 362);
    x.font = '700 28px "Courier Prime", "Courier New", monospace';
    const badge = BADGES[result.badge], bw = x.measureText(badge).width + 32;
    x.fillStyle = '#333333'; x.fillRect(56, 388, bw, 48); x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(56, 388, bw, 48);
    x.fillStyle = PAPER; x.fillText(badge, 72, 421);
    x.font = '600 34px "Barlow Condensed", sans-serif'; x.fillStyle = INK;
    const who = result.handle ? `${result.handle}${result.rank ? `  ·  #${result.rank} on the board` : ''}` : 'An anonymous driver';
    x.fillText(who, 56, 496);
    x.fillStyle = '#58627f';
    x.fillText(`Car reached ${result.version}  ·  ${result.gpus} GPUs  ·  ${result.hits} incident${result.hits === 1 ? '' : 's'}`, 56, 538);
    x.fillStyle = '#c2412f'; x.font = '700 28px "Barlow Condensed", sans-serif';
    x.fillText(`Beat it: ${location.host}`, 56, 590);
    x.textAlign = 'right'; x.fillStyle = PAPER; x.strokeStyle = INK; x.lineWidth = 6; x.lineJoin = 'round';
    x.strokeText('A NeurIPS-week game from Airtree', 1168, 596); x.fillText('A NeurIPS-week game from Airtree', 1168, 596);
    c.toBlob((blob) => {
      if (!blob) return;
      cardBlob = blob;
      const img = $('card'); if (img.src) URL.revokeObjectURL(img.src);
      img.src = URL.createObjectURL(blob);
      const file = new File([blob], 'gradient-descent-sydney.png', { type: 'image/png' });
      $('shareBtn').hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
    }, 'image/png');
    const text = encodeURIComponent(caption());
    $('xLink').href = `https://twitter.com/intent/tweet?text=${text}`;
    $('liLink').href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(location.origin)}`;
  }
  $('shareBtn').addEventListener('click', async () => {
    if (!cardBlob) return;
    const file = new File([cardBlob], 'gradient-descent-sydney.png', { type: 'image/png' });
    try { await navigator.share({ files: [file], text: caption() }); } catch { /* the person closed the share sheet */ }
  });
  $('saveBtn').addEventListener('click', () => {
    if (!cardBlob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(cardBlob); a.download = 'gradient-descent-sydney.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $('copyBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(caption()); $('copyBtn').textContent = 'Copied'; }
    catch { $('copyBtn').textContent = 'Copy failed'; }
    setTimeout(() => { $('copyBtn').textContent = 'Copy caption'; }, 1600);
  });

  // ---------- screens ----------
  function startDrive() {
    $('title').hidden = true; $('finish').hidden = true; $('hud').hidden = false; $('mute').hidden = false;
    $('toast').hidden = true; $('nav').hidden = true; $('legCard').hidden = true; $('auto').hidden = true;
    $('hint').classList.remove('gone'); hintT = 6; toastT = navT = cardT = 0; navAfter = null;
    result = null; posted = false; $('postBtn').disabled = false; say('');
    onDrive();
  }
  $('drive').addEventListener('click', startDrive);
  $('again').addEventListener('click', startDrive);

  function showFinish(r) {
    result = { ...r, handle: '', rank: null };
    $('hud').hidden = true; $('mute').hidden = true; $('finish').hidden = false; $('finish').scrollTop = 0;
    $('finalTime').textContent = formatTime(r.ms);
    $('verdict').textContent = verdictFor(r.ms / 1000);
    $('badge').textContent = BADGES[r.badge];
    $('stats').textContent = `Car reached ${r.version} · ${r.gpus} GPUs · ${r.hits} incident${r.hits === 1 ? '' : 's'}` + (r.pen ? ` · includes ${r.pen.toFixed(1)} s for disclosing` : '');
    const best = Number(store.get('gd.best')) || Infinity;
    if (r.ms < best) store.set('gd.best', String(r.ms));
    if (r.ms < TUNING.MIN_MS) $('postForm').hidden = true;
    // The card is drawn with the site's fonts, so wait until they have loaded.
    const fonts = ['178px "Shrikhand"', '700 56px "Barlow Condensed"', '600 34px "Barlow Condensed"', '700 30px "Courier Prime"'];
    Promise.all(document.fonts ? fonts.map((f) => document.fonts.load(f)) : []).catch(() => {}).then(drawCard);
    loadBoard();
  }

  // ---------- events from the game ----------
  function toast(text, secs = 1.7) { $('toast').textContent = text; $('toast').hidden = false; toastT = secs; }
  function pop(el) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 160); }

  function handle(type, data) {
    switch (type) {
      case 'toast': toast(data); break;
      case 'pickup': pop($('gpus').parentElement); sfx('pickup'); break;
      case 'sfx': sfx(data); break;
      case 'upgrade':
        pop($('ver')); sfx('upgrade');
        if (data.first) toast(LINES.upgradeFirst, 2.2);
        break;
      case 'nav':
        $('nav').classList.toggle('cirg', !!data.cirg);
        $('navTag').textContent = data.cirg ? 'Cryptography Incident Review Group' : 'Sat-nav · 99% confident';
        $('navText').textContent = data.text; $('nav').hidden = false;
        navT = data.hold || 2.4; navAfter = data.wrong ? LINES.navSorry : null;
        break;
      case 'leg': {
        const L = LEGS[data]; if (!L) break;
        $('legNo').textContent = `${data + 1}/${LEGS.length}`; $('legName').textContent = L.place;
        $('lcKicker').textContent = `Leg ${data + 1} of ${LEGS.length} · ${L.place}`;
        $('lcTheme').textContent = L.theme;
        $('lcWorkshop').textContent = `${L.workshop} · ${L.where}`;
        $('lcGag').textContent = L.gag;
        $('legCard').hidden = true; void $('legCard').offsetWidth; $('legCard').hidden = false;
        cardT = 3.4;
        break;
      }
      case 'finish':
        sfx('finish');
        setTimeout(() => showFinish(data), 1300);
        break;
    }
  }

  // Called once per frame while driving.
  function frame(dt) {
    $('time').textContent = formatTime(s.t * 1000);
    $('gpus').textContent = s.gpus;
    $('ver').textContent = 'CAR ' + game.version();
    $('upBar').style.transform = `scaleX(${game.upgradeProgress().toFixed(3)})`;
    $('auto').hidden = !s.auto;
    if (game.maxed()) { $('kmh').textContent = 'OVERFLOW'; $('kmhUnit').textContent = 'steering: advisory'; }
    else { $('kmh').textContent = game.kmh(); $('kmhUnit').textContent = 'km/h'; }
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true;
    if (cardT > 0 && (cardT -= dt) <= 0) $('legCard').hidden = true;
    if (navT > 0 && (navT -= dt) <= 0) {
      if (navAfter) { $('navText').textContent = navAfter; navAfter = null; navT = 1.6; }
      else $('nav').hidden = true;
    }
    if (hintT > 0) { hintT -= dt; if (hintT <= 0 || s.input !== 0 && hintT < 4.5) { hintT = 0; $('hint').classList.add('gone'); } }
  }

  return { handle, frame, startDrive, isTitle: () => !$('title').hidden };
}
