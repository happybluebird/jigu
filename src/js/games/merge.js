// Merge (the 2048 family). The daily twist: new tiles come from the date
// seed, so the same moves give the same game for every player.

import { h } from '../core/dom.js';
import { makeRng } from '../core/rng.js';

export const levels = ['easy', 'medium', 'hard'];
export const emoji = '🟨';
const GOAL = { easy: 7, medium: 9, hard: 11 }; // exponents: 128, 512, 2048

// ---------- engine ----------
export function generate(rand, level) {
  return { seed: rand.int(2147483647), goal: GOAL[level] };
}

// Where the next tile appears, given the board before it and the turn number.
export function spawnAt(tiles, seed, turn) {
  const taken = new Set(tiles.map((t) => t.r * 4 + t.c));
  const empty = [];
  for (let i = 0; i < 16; i++) if (!taken.has(i)) empty.push(i);
  if (!empty.length) return null;
  const r = makeRng((seed ^ Math.imul(turn + 1, 0x9e3779b1)) >>> 0);
  const i = empty[r.int(empty.length)];
  return { r: (i / 4) | 0, c: i % 4, e: r() < 0.9 ? 1 : 2 };
}

// dir: 0 up, 1 right, 2 down, 3 left. Mutates tiles in place: sets new r/c,
// marks absorbed tiles with `gone` and bumps the survivor's exponent.
export function slide(tiles, dir) {
  const vert = dir % 2 === 0;
  const rev = dir === 1 || dir === 2;
  let moved = false;
  let gain = 0;
  for (let line = 0; line < 4; line++) {
    const ts = tiles
      .filter((t) => !t.gone && (vert ? t.c : t.r) === line)
      .sort((a, b) => ((vert ? a.r - b.r : a.c - b.c) * (rev ? -1 : 1)));
    let pos = rev ? 3 : 0;
    let prev = null;
    for (const t of ts) {
      const cur = vert ? t.r : t.c;
      if (prev && prev.e === t.e && !prev.grew) {
        const at = vert ? prev.r : prev.c;
        if (vert) t.r = at;
        else t.c = at;
        t.gone = true;
        prev.e++;
        prev.grew = true;
        gain += 2 ** prev.e;
        moved = true;
      } else {
        if (cur !== pos) moved = true;
        if (vert) t.r = pos;
        else t.c = pos;
        pos += rev ? -1 : 1;
        prev = t;
      }
    }
  }
  for (const t of tiles) delete t.grew;
  return { moved, gain };
}

export function canMove(tiles) {
  if (tiles.length < 16) return true;
  const at = new Map(tiles.map((t) => [t.r * 4 + t.c, t.e]));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const e = at.get(r * 4 + c);
      if ((c < 3 && at.get(r * 4 + c + 1) === e) || (r < 3 && at.get(r * 4 + 4 + c) === e)) return true;
    }
  }
  return false;
}

// ---------- interface ----------
export function mount(ctx) {
  const { seed, goal } = ctx.puzzle;
  let tiles = [];
  let score = 0;
  let turn = 0;
  let won = false;
  let over = false;
  let nextId = 1;
  const els = new Map();

  const board = h('div', { class: 'merge', tabindex: '0', role: 'application', 'aria-label': ctx.name });
  for (let i = 0; i < 16; i++) board.append(h('i', { class: 'slot' }));
  const layer = h('div', { class: 'tiles' });
  board.append(layer);
  ctx.el.append(board);
  const note = h('p', { class: 'note', hidden: true });
  const retryBtn = h('button', { class: 'btn', type: 'button', hidden: true, onclick: () => api.restart() }, ctx.t('tryAgain'));
  ctx.controls.append(h('div', { class: 'tools' }, note, retryBtn));

  const face = (el, e) => {
    el.dataset.e = Math.min(e, 12);
    el.dataset.x = e;
    el.firstChild.textContent = 2 ** e;
    el.classList.toggle('sm', e >= 7 && e < 10);
    el.classList.toggle('xs', e >= 10);
  };
  const place = (el, t) => {
    el.style.setProperty('--r', t.r);
    el.style.setProperty('--c', t.c);
  };
  function add(t, fresh) {
    t.id = nextId++;
    const el = h('div', { class: 'tile' + (fresh ? ' new' : '') }, h('b', {}));
    face(el, t.e);
    place(el, t);
    layer.append(el);
    els.set(t.id, el);
    tiles.push(t);
  }
  function spawn() {
    const s = spawnAt(tiles, seed, turn);
    turn++;
    if (s) add(s, true);
  }
  const save = () => ctx.save({ t: tiles.map((t) => [t.r, t.c, t.e]), sc: score, tn: turn, won, over }, { share: share() });
  const share = () => `${2 ** Math.max(0, ...tiles.map((t) => t.e))} (${score})`;
  function status() {
    ctx.stat(`<span class="goal">${2 ** goal}</span> ${score}`);
    note.hidden = !over;
    note.textContent = over ? ctx.t('noMoves') : '';
    retryBtn.hidden = !over;
  }

  function move(dir) {
    if (over) return;
    const res = slide(tiles, dir);
    if (!res.moved) return;
    ctx.move();
    score += res.gain;
    const gone = tiles.filter((t) => t.gone);
    tiles = tiles.filter((t) => !t.gone);
    for (const t of tiles) place(els.get(t.id), t);
    for (const t of gone) {
      const el = els.get(t.id);
      place(el, t);
      el.classList.add('gone');
      els.delete(t.id);
      setTimeout(() => el.remove(), 130);
    }
    const snapshot = tiles.map((t) => [t.id, t.e]);
    setTimeout(() => {
      for (const [id, e] of snapshot) {
        const el = els.get(id);
        if (el && +el.dataset.x !== e) {
          face(el, e);
          el.classList.remove('pop');
          void el.offsetWidth;
          el.classList.add('pop');
        }
      }
    }, 90);
    spawn();
    if (!won && tiles.some((t) => t.e >= goal)) {
      won = true;
      save();
      status();
      ctx.win({ share: share() });
      return;
    }
    if (!canMove(tiles)) {
      over = true;
      if (!won) ctx.fail();
    }
    save();
    status();
  }

  // Keyboard: arrows and WASD while the board is on screen.
  const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
  const onKey = (ev) => {
    const dir = KEYS[ev.key];
    if (dir == null || ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector('dialog[open]')) return;
    const r = board.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    ev.preventDefault();
    move(dir);
  };
  window.addEventListener('keydown', onKey);
  let sx = 0;
  let sy = 0;
  let pid = null;
  board.addEventListener('pointerdown', (ev) => {
    pid = ev.pointerId;
    sx = ev.clientX;
    sy = ev.clientY;
    try {
      board.setPointerCapture(pid);
    } catch {}
  });
  board.addEventListener('pointerup', (ev) => {
    if (ev.pointerId !== pid) return;
    pid = null;
    const dx = ev.clientX - sx;
    const dy = ev.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
  });

  function load(st) {
    layer.innerHTML = '';
    els.clear();
    tiles = [];
    if (st && Array.isArray(st.t) && st.t.length) {
      for (const [r, c, e] of st.t) add({ r, c, e }, false);
      score = st.sc || 0;
      turn = st.tn || 0;
      won = !!st.won;
      over = !!st.over;
    } else {
      score = 0;
      turn = 0;
      won = false;
      over = false;
      spawn();
      spawn();
    }
    status();
  }
  load(ctx.state);

  const api = {
    restart() {
      load(null);
      save();
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
    },
  };
  return api;
}
