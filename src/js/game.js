// The game page: picks today's puzzle (or an archive day, or a practice
// seed), runs the timer, saves progress, and handles sharing and the
// handoff to the next puzzle.

import { $, $$, h, cfg, t, localUrl } from './core/dom.js';
import { icon } from './core/icons.js';
import { makeRng, GEN } from './core/rng.js';
import { store, ymd, isYmd, addDays, dayDiff, dayLabel, fmtTime, untilMidnight } from './core/util.js';
import * as P from './core/progress.js';
import { itinerary } from './core/cities.js';
import { scene } from './core/skyline.js';
import { dotText } from './core/dots.js';
import { showStreak, track } from './site.js';

const c = cfg();
const game = c.game;
const LEVELS = c.levels;
const loaders = {
  sudoku: () => import('./games/sudoku.js'),
  stars: () => import('./games/stars.js'),
  binary: () => import('./games/binary.js'),
  nonogram: () => import('./games/nonogram.js'),
  mines: () => import('./games/mines.js'),
  merge: () => import('./games/merge.js'),
  path: () => import('./games/path.js'),
  lights: () => import('./games/lights.js'),
};

const board = $('#board');
const controls = $('#controls');
const timerEl = $('#timer');
const statEl = $('#stat');
const resultEl = $('#result');
const dlg = $('#winDlg');
const today = ymd();
const route = itinerary(today, c.locale);
const sky = h('div', { class: 'game-sky' });
const wide = matchMedia('(min-width: 1000px)');
function placeSky() {
  if (wide.matches) $('.side').prepend(sky);
  else $('#controls').after(sky);
}
placeSky();
wide.addEventListener('change', placeSky);

function completed() {
  return Object.values(P.statusFor(today, c.games, LEVELS)).flat().filter(v => v === 2).length;
}
function updateSky() {
  sky.hidden = !!practice || date !== today || ymd() !== today;
  if (sky.hidden) return;
  const done = completed();
  const index = rec.done ? rec.cityIndex ?? Math.max(0,done-1) : done;
  const city = route[index] || route[route.length-1];
  sky.replaceChildren(scene(city,c.locale,rec.done));
}
window.addEventListener('pageshow', e => { if (e.persisted && rec) updateSky(); });
window.addEventListener('storage', e => {
  if (rec && e.key?.includes('p:' + today)) updateSky();
});
const firstDay = dayDiff(today, c.epoch) >= 0 ? c.epoch : today;

let mod;
let api = null;
let rec = null;
let recKey = null; // [ref, level] the current record belongs to
let level = LEVELS[0];
let date = today;
let practice = null;
let running = false;
let t0 = 0;
let loadId = 0;
let saveT = 0;

const ref = () => (practice ? 'x' + practice : date);
const seedOf = () => `${game}|${level}|${ref()}|${GEN}`;
const isDone = (lv, d = today) => {
  const r = P.loadP(d, game, lv);
  return !!(r && r.done);
};
const newSeed = () => Math.floor(Math.random() * 36 ** 6).toString(36).padStart(6, '0');

// ---------- persistence and timer ----------
function persist() {
  clearTimeout(saveT);
  saveT = 0;
  if (!rec || !recKey) return;
  rec.at = Date.now();
  P.saveP(recKey[0], game, recKey[1], rec);
}
const persistSoon = () => {
  if (!saveT) saveT = setTimeout(persist, 400);
};
function tick() {
  if (running) {
    const now = performance.now();
    rec.ms += now - t0;
    t0 = now;
  }
  if (rec) timerEl.textContent = fmtTime(rec.ms);
}
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    tick();
    running = false;
    persist();
  } else if (ymd() !== today) location.reload(); // a new day started while the tab was open
});
addEventListener('pagehide', () => {
  tick();
  persist();
});

// ---------- loading a puzzle ----------
async function load() {
  const id = ++loadId;
  tick();
  running = false;
  persist();
  if (api && api.destroy) api.destroy();
  api = null;
  board.textContent = '';
  controls.textContent = '';
  controls.hidden = false;
  statEl.textContent = '';
  resultEl.hidden = true;
  rec = P.loadP(ref(), game, level) || { ms: 0, mv: 0, hints: 0, fails: 0, done: false, st: null };
  recKey = [ref(), level];
  syncUi();

  const seed = seedOf();
  const ck = `c:${today}:${seed}`;
  let puzzle = store.get(ck);
  if (!puzzle) {
    board.append(h('p', { class: 'building' }, t('building')));
    await new Promise((r) => setTimeout(r, 30));
    if (id !== loadId) return;
    puzzle = mod.generate(makeRng(seed), level);
    store.set(ck, puzzle);
    board.textContent = '';
  }
  const mine = rec;
  api = mod.mount({
    el: board,
    controls,
    puzzle,
    state: rec.st,
    level,
    name: c.names[game],
    t,
    done: () => mine.done,
    save: (st, sum) => {
      mine.st = st;
      if (sum && mine.done) mine.sum = sum;
      persistSoon();
    },
    move: () => {
      if (mine.done) return;
      mine.mv++;
      if (!running) {
        running = true;
        t0 = performance.now();
      }
    },
    hinted: () => {
      mine.hints++;
    },
    fail: () => {
      mine.fails++;
      tick();
      running = false;
      persist();
    },
    stat: (html) => {
      statEl.innerHTML = html;
    },
    win: (sum) => {
      if (mine.done) return;
      tick();
      running = false;
      if (!practice && date === today) mine.cityIndex = Math.min(completed(), route.length - 1);
      mine.done = true;
      mine.sum = sum || {};
      persist();
      if (!practice) P.recordWin(game, level, date, mine.ms, today);
      track('solve', { game, level, mode: practice ? 'practice' : date === today ? 'daily' : 'archive' });
      syncUi();
      showResult(true);
    },
  });
  $('#undoBtn').hidden = !api.undo;
  $('#hintBtn').hidden = !api.hint;
  if (rec.done) showResult(false);
}

// ---------- chrome around the board ----------
function syncUi() {
  updateSky();
  timerEl.textContent = fmtTime(rec ? rec.ms : 0);
  for (const b of $$('#levels button')) {
    const lv = b.dataset.level;
    b.setAttribute('aria-pressed', String(lv === level));
    b.classList.toggle('done', !practice && isDone(lv, date));
  }
  $('#modeDaily').setAttribute('aria-pressed', String(!practice));
  $('#modePractice').setAttribute('aria-pressed', String(!!practice));
  $('#dayNav').hidden = !!practice;
  $('#practiceBar').hidden = !practice;
  $('#dayNum').innerHTML = dotText(dayLabel(date, c.epoch));
  const [y, m, d] = date.split('-').map(Number);
  let label = date;
  try {
    label = new Intl.DateTimeFormat(c.tag, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(y, m - 1, d));
  } catch {}
  $('#dayDate').textContent = date === today ? t('today') : label;
  $('#dayDate').setAttribute('datetime', date);
  $('#prevDay').disabled = date <= firstDay;
  $('#nextDay').disabled = date >= today;
  // Keep the address shareable. Fails quietly inside sandboxed frames.
  try {
    const q = practice ? '?p=' + practice : date !== today ? '?d=' + date : '';
    history.replaceState(null, '', location.pathname + q + '#' + level);
  } catch {}
}

function shareUrl() {
  const base = c.siteUrl ? `${c.siteUrl}/${c.ldir}${game}/` : location.origin + location.pathname;
  return base + (practice ? '?p=' + practice : date !== today ? '?d=' + date : '') + '#' + level;
}
function dailyLights() {
  if (practice || date !== ymd() || !rec.done) return null;
  const done = completed();
  if (!done) return null;
  return { ...route[rec.cityIndex ?? done - 1], done, total: route.length };
}

function shareText() {
  const i = LEVELS.indexOf(level);
  const pips = '●'.repeat(i + 1) + '○'.repeat(LEVELS.length - 1 - i);
  const head = practice ? `${c.name} ∞` : `${c.name} ${dayLabel(date, c.epoch)}`;
  let line = `⏱ ${fmtTime(rec.ms)}`;
  if (rec.sum && rec.sum.share) line += `  ${rec.sum.share}`;
  if (rec.hints) line += `  💡${rec.hints}`;
  if (rec.fails) line += `  💥${rec.fails}`;
  const city = dailyLights();
  if (city) line += `\n🌍 ${city.name} · ${city.done}/${city.total}`;
  return `${head} ${mod.emoji} ${c.names[game]} ${pips}\n${rec.done ? line + '\n' : ''}${shareUrl()}`;
}
async function share(btn) {
  const text = shareText();
  track('share', { game, level });
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    // Clipboard blocked: show the text so it can be copied by hand.
    const ta = h('textarea', { class: 'sharebox', readonly: true, rows: '4', 'aria-label': t('share') });
    ta.value = text;
    (btn.closest('.actions') || btn.parentNode).after(ta);
    ta.select();
  }
  if (ok) {
    const label = btn.querySelector('span');
    const old = label.textContent;
    label.textContent = t('copied');
    setTimeout(() => {
      label.textContent = old;
    }, 1600);
  }
}

// The next unsolved daily puzzle after this one, across all games.
function nextTarget() {
  const order = [];
  for (const g of c.games) for (const lv of LEVELS) order.push([g, lv]);
  const at = order.findIndex(([g, lv]) => g === game && lv === level);
  for (let k = 1; k < order.length; k++) {
    const [g, lv] = order[(at + k) % order.length];
    const r = P.loadP(today, g, lv);
    if (!r || !r.done) return { g, lv };
  }
  return null;
}

function actions(inDialog) {
  const box = h('div', { class: 'actions' });
  const shareBtn = h('button', { class: 'btn primary', type: 'button', autofocus: inDialog, html: icon('share') + `<span>${t(practice ? 'challenge' : 'share')}</span>` });
  shareBtn.addEventListener('click', () => share(shareBtn));
  box.append(shareBtn);
  if (practice) {
    box.append(h('button', { class: 'btn', type: 'button', onclick: () => { closeDlg(); startPractice(newSeed()); } }, t('newPuzzle')));
  } else {
    const nx = nextTarget();
    if (nx && nx.g === game) {
      box.append(h('button', { class: 'btn', type: 'button', onclick: () => { closeDlg(); setLevel(nx.lv); } }, `${t('next')}: ${t(nx.lv)}`));
    } else if (nx) {
      box.append(h('a', { class: 'btn', href: localUrl(nx.g + '/') + '#' + nx.lv }, `${t('next')}: ${c.names[nx.g]}`));
    } else {
      box.append(h('a', { class: 'btn', href: localUrl('') }, t('allDone')));
    }
  }
  return box;
}

function showResult(fresh) {
  resultEl.textContent = '';
  resultEl.append(
    h('div', { class: 'result-main' }, h('span', { class: 'dotnum', html: dotText(fmtTime(rec.ms)) }), h('b', {}, t('solved'))),
    actions(false),
  );
  resultEl.hidden = false;
  controls.hidden = game !== 'merge'; // a solved board needs no keypad
  if (!fresh) return;
  const n = showStreak();
  const body = $('.win-body', dlg);
  body.textContent = '';
  const best = practice ? 0 : P.results(game, level).best;
  const meta = h('p', { class: 'win-meta' });
  if (n > 0 && !practice) meta.append(h('span', { html: icon('flame') + t('streak', { n }) }));
  if (best) meta.append(h('span', {}, `${t('best')} ${fmtTime(best)}`));
  body.append(
    h('div', { class: 'burst', 'aria-hidden': 'true' }, Array.from({ length: 12 }, (_, k) => h('i', { style: `--a:${k * 30}deg` }))),
    h('h2', { id: 'winT' }, t('solved')),
    h('div', { class: 'win-time dotnum', html: dotText(fmtTime(rec.ms), { ghost: true }) }),
    meta,
    actions(true),
  );
  if (!practice && date === today) {
    const count = h('span', { class: 'dotnum', id: 'winCount' });
    body.append(h('p', { class: 'win-next' }, t('nextIn') + ' ', count));
    countdown(count);
  }
  const city = dailyLights();
  if (city) {
    const link = h('a', { class: 'city-reward', href: localUrl('') + '#map', title: t('lightCity') },
      h('bdi', {}, city.name), h('span', {}, t('solvedOf', city)), h('i', { html: icon('home') }));
    const reward = h('div', { class: 'lit-postcard' }, scene(city, c.locale, true, true), link);
    body.insertBefore(reward, $('.actions', body));
  }
  const sup = (c.mon.support || [])[0];
  if (sup && !document.documentElement.classList.contains('embed')) {
    body.append(h('a', { class: 'win-support', href: sup.url, target: '_blank', rel: 'noopener', html: icon('heart') + `<span>${t('support')}</span>` }));
  }
  try {
    dlg.showModal();
  } catch {
    dlg.setAttribute('open', '');
  }
}
function closeDlg() {
  try {
    dlg.close();
  } catch {
    dlg.removeAttribute('open');
  }
}
function countdown(el) {
  const draw = () => {
    if (!el.isConnected) return;
    el.innerHTML = dotText(untilMidnight());
    setTimeout(draw, 1000);
  };
  draw();
}
dlg.addEventListener('click', (ev) => {
  if (ev.target === dlg) closeDlg();
});
$('.win-close', dlg).addEventListener('click', closeDlg);

// ---------- controls ----------
function setLevel(lv) {
  level = lv;
  store.set('lv:' + game, lv);
  load();
}
function setDate(d) {
  practice = null;
  date = d;
  load();
}
function startPractice(seed) {
  practice = seed;
  load();
}
for (const b of $$('#levels button')) b.addEventListener('click', () => setLevel(b.dataset.level));
$('#prevDay').addEventListener('click', () => date > firstDay && setDate(addDays(date, -1)));
$('#nextDay').addEventListener('click', () => date < today && setDate(addDays(date, 1)));
$('#modeDaily').addEventListener('click', () => practice && setDate(today));
$('#modePractice').addEventListener('click', () => !practice && startPractice(newSeed()));
$('#newPuzzle').addEventListener('click', () => startPractice(newSeed()));
$('#challenge').addEventListener('click', (ev) => share(ev.currentTarget));
$('#undoBtn').addEventListener('click', () => api && api.undo && api.undo());
$('#hintBtn').addEventListener('click', () => api && api.hint && api.hint());
$('#restartBtn').addEventListener('click', () => {
  if (!api || (rec.done && game !== 'merge')) return;
  api.restart();
});
addEventListener('keydown', (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && api && api.undo) {
    ev.preventDefault();
    api.undo();
  }
});
addEventListener('hashchange', () => {
  const lv = location.hash.slice(1);
  if (LEVELS.includes(lv) && lv !== level) setLevel(lv);
});

// ---------- start ----------
(async () => {
  let q = new URLSearchParams();
  try {
    q = new URLSearchParams(location.search);
  } catch {}
  const d = q.get('d');
  const p = q.get('p');
  if (p && /^[a-z0-9]{4,12}$/.test(p)) practice = p;
  else if (isYmd(d) && d >= firstDay && d <= today) date = d;
  const fromHash = location.hash.slice(1);
  if (LEVELS.includes(fromHash)) level = fromHash;
  else {
    const open = LEVELS.find((lv) => !isDone(lv));
    level = open || store.get('lv:' + game) || LEVELS[0];
  }
  mod = await loaders[game]();
  await load();
})();
