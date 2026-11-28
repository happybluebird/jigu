// Mines. Every board can be cleared by logic alone from the marked start
// cell: the generator replays the board with a rule-based solver and only
// keeps boards the solver finishes without guessing.

import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { makeGrid } from '../core/grid.js';
import { nb8, range } from '../core/util.js';

export const levels = ['easy', 'medium', 'hard'];
export const emoji = '💣';
const SPEC = {
  easy: { w: 8, h: 8, mines: 10 },
  medium: { w: 10, h: 10, mines: 18 },
  hard: { w: 12, h: 12, mines: 30 },
};

// ---------- engine ----------
export function solvable(w, hh, mine, start) {
  const N = w * hh;
  const nbs = range(N).map((i) => nb8(i, w, hh));
  const num = nbs.map((l) => l.reduce((a, j) => a + mine[j], 0));
  const total = mine.reduce((a, b) => a + b, 0);
  const open = new Uint8Array(N);
  const flag = new Uint8Array(N);
  let opened = 0;
  let flags = 0;
  const reveal = (i0) => {
    const stack = [i0];
    while (stack.length) {
      const i = stack.pop();
      if (open[i] || flag[i]) continue;
      open[i] = 1;
      opened++;
      if (!num[i]) for (const j of nbs[i]) if (!open[j]) stack.push(j);
    }
  };
  const mark = (i) => {
    if (!flag[i]) {
      flag[i] = 1;
      flags++;
    }
  };
  if (mine[start]) return false;
  reveal(start);
  for (let changed = true; changed; ) {
    changed = false;
    const front = [];
    for (let i = 0; i < N; i++) {
      if (!open[i] || !num[i]) continue;
      const u = [];
      let f = 0;
      for (const j of nbs[i]) {
        if (flag[j]) f++;
        else if (!open[j]) u.push(j);
      }
      if (!u.length) continue;
      const rem = num[i] - f;
      if (rem === 0) {
        u.forEach(reveal);
        changed = true;
      } else if (rem === u.length) {
        u.forEach(mark);
        changed = true;
      } else front.push({ i, u, rem });
    }
    if (changed) continue;
    // Subset rule: if A's unknowns are all inside B's, the rest of B holds B.rem - A.rem mines.
    outer: for (const a of front) {
      for (const b of front) {
        if (a === b || a.u.length >= b.u.length) continue;
        if (Math.abs((a.i % w) - (b.i % w)) > 2 || Math.abs(((a.i / w) | 0) - ((b.i / w) | 0)) > 2) continue;
        if (!a.u.every((x) => b.u.includes(x))) continue;
        const rest = b.u.filter((x) => !a.u.includes(x));
        const d = b.rem - a.rem;
        if (d === 0) rest.forEach(reveal);
        else if (d === rest.length) rest.forEach(mark);
        else continue;
        changed = true;
        break outer;
      }
    }
    if (changed) continue;
    const unknown = [];
    for (let i = 0; i < N; i++) if (!open[i] && !flag[i]) unknown.push(i);
    if (unknown.length && total - flags === 0) {
      unknown.forEach(reveal);
      changed = true;
    } else if (unknown.length && unknown.length === total - flags) {
      unknown.forEach(mark);
      changed = true;
    }
  }
  return opened === N - total;
}

export function generate(rand, level) {
  const { w, h: hh, mines } = SPEC[level];
  const N = w * hh;
  for (;;) {
    const start = (1 + rand.int(hh - 2)) * w + 1 + rand.int(w - 2);
    const safe = new Set([start, ...nb8(start, w, hh)]);
    const mine = new Array(N).fill(0);
    const spots = rand.shuffle(range(N).filter((i) => !safe.has(i)));
    for (let k = 0; k < mines; k++) mine[spots[k]] = 1;
    if (solvable(w, hh, mine, start)) return { w, h: hh, m: mine.join(''), start };
  }
}

// ---------- interface ----------
export function mount(ctx) {
  const { w, start } = ctx.puzzle;
  const hh = ctx.puzzle.h;
  const N = w * hh;
  const mine = [...ctx.puzzle.m].map(Number);
  const total = mine.reduce((a, b) => a + b, 0);
  const nbs = range(N).map((i) => nb8(i, w, hh));
  const num = nbs.map((l) => l.reduce((a, j) => a + mine[j], 0));
  const st = ctx.state;
  let cell = st && typeof st.c === 'string' && st.c.length === N ? [...st.c] : new Array(N).fill('c'); // c closed, o open, f flag
  let dead = st ? st.dead ?? -1 : -1;
  let flagMode = false;

  const grid = makeGrid(ctx.el, hh, w, { label: ctx.name, cls: 'mines', tap: (i) => (flagMode ? flag(i) : open(i)), alt: (i) => flag(i) });
  const flagBtn = h('button', {
    class: 'tool',
    type: 'button',
    'aria-pressed': 'false',
    html: icon('flag') + `<span>${ctx.t('flag')}</span>`,
    onclick: () => {
      flagMode = !flagMode;
      flagBtn.setAttribute('aria-pressed', String(flagMode));
    },
  });
  const retryBtn = h('button', { class: 'btn', type: 'button', hidden: true, onclick: () => api.restart() }, ctx.t('tryAgain'));
  ctx.controls.append(h('div', { class: 'tools' }, flagBtn, retryBtn));

  const save = () => ctx.save({ c: cell.join(''), dead });
  function reveal(i0) {
    const stack = [i0];
    while (stack.length) {
      const i = stack.pop();
      if (cell[i] !== 'c') continue;
      cell[i] = 'o';
      if (!num[i]) for (const j of nbs[i]) if (cell[j] === 'c') stack.push(j);
    }
  }
  function open(i) {
    if (ctx.done() || dead >= 0 || cell[i] === 'f') return;
    let targets = [i];
    if (cell[i] === 'o') {
      // Chord: a satisfied number opens the rest of its neighbours.
      if (!num[i] || nbs[i].filter((j) => cell[j] === 'f').length !== num[i]) return;
      targets = nbs[i].filter((j) => cell[j] === 'c');
      if (!targets.length) return;
    }
    ctx.move();
    const hit = targets.find((j) => mine[j]);
    if (hit != null) {
      dead = hit;
      ctx.fail();
      save();
      draw();
      return;
    }
    targets.forEach(reveal);
    finish();
  }
  function finish() {
    const won = cell.filter((c) => c === 'o').length === N - total;
    if (won) cell = cell.map((c, i) => (mine[i] ? 'f' : c));
    save();
    draw();
    if (won) ctx.win({});
  }
  function flag(i) {
    if (ctx.done() || dead >= 0 || cell[i] === 'o') return;
    cell[i] = cell[i] === 'f' ? 'c' : 'f';
    ctx.move();
    save();
    draw();
  }
  function draw() {
    const fresh = !cell.includes('o');
    grid.cells.forEach((c, i) => {
      const s = cell[i];
      const showMine = dead >= 0 && mine[i];
      c.className =
        'cell ' +
        (showMine ? 'mine' + (i === dead ? ' boom' : '') : s === 'o' ? 'open n' + num[i] : s === 'f' ? 'flagged' : 'closed') +
        (dead >= 0 && s === 'f' && !mine[i] ? ' wrong' : '') +
        (fresh && i === start && dead < 0 ? ' start' : '');
      c.innerHTML = showMine ? '<i class="m"></i>' : s === 'o' ? (num[i] ? num[i] : '') : s === 'f' ? icon('flag') : '';
    });
    retryBtn.hidden = dead < 0;
    flagBtn.hidden = dead >= 0;
    ctx.stat(icon('flag') + ' ' + (total - cell.filter((c) => c === 'f').length));
  }
  draw();

  const api = {
    restart() {
      cell = new Array(N).fill('c');
      dead = -1;
      save();
      draw();
    },
    hint() {
      if (ctx.done() || dead >= 0) return;
      let i = range(N).find((k) => cell[k] === 'c' && !mine[k] && nbs[k].some((j) => cell[j] === 'o'));
      if (i == null) i = cell[start] === 'c' ? start : range(N).find((k) => cell[k] === 'c' && !mine[k]);
      if (i == null) return;
      ctx.hinted();
      ctx.move();
      reveal(i);
      finish();
      grid.cells[i].classList.add('hinted');
      setTimeout(() => grid.cells[i].classList.remove('hinted'), 900);
    },
  };
  return api;
}
