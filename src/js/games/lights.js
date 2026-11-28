// Lights: pressing a lamp flips it and its four neighbours. Light them all.
// Par is the true minimum, found by solving the puzzle exactly.

import { makeGrid } from '../core/grid.js';
import { nb4, range } from '../core/util.js';

export const levels = ['easy', 'medium', 'hard'];
export const emoji = '🔆';
const SPEC = {
  easy: { n: 4, k: 4 },
  medium: { n: 5, k: 7 },
  hard: { n: 6, k: 11 },
};

// ---------- engine ----------
export function toggle(on, n, i) {
  on[i] ^= 1;
  for (const j of nb4(i, n)) on[j] ^= 1;
}

// Shortest set of presses that lights every lamp, or null if none exists.
// Try every first-row choice, then "chase" down: each later row is forced.
export function solveLights(n, on) {
  let best = null;
  for (let m = 0; m < 1 << n; m++) {
    const dark = on.map((v) => v ^ 1);
    const presses = [];
    const press = (i) => {
      presses.push(i);
      toggle(dark, n, i);
    };
    for (let c = 0; c < n; c++) if ((m >> c) & 1) press(c);
    for (let r = 1; r < n; r++) for (let c = 0; c < n; c++) if (dark[(r - 1) * n + c]) press(r * n + c);
    if (dark.slice(n * (n - 1)).every((v) => !v) && (!best || presses.length < best.length)) best = presses;
  }
  return best;
}

export function generate(rand, level) {
  const { n, k } = SPEC[level];
  for (;;) {
    const on = new Array(n * n).fill(1);
    for (const i of rand.shuffle(range(n * n)).slice(0, k)) toggle(on, n, i);
    const sol = solveLights(n, on);
    if (sol && sol.length >= Math.max(3, k - 2) && on.includes(0)) return { n, l: on.join(''), par: sol.length };
  }
}

// ---------- interface ----------
export function mount(ctx) {
  const { n, par } = ctx.puzzle;
  const st = ctx.state;
  const fresh = () => [...ctx.puzzle.l].map(Number);
  let on = st && typeof st.l === 'string' && st.l.length === n * n ? [...st.l].map(Number) : fresh();
  let moves = st ? st.mv || 0 : 0;
  const hist = [];
  const grid = makeGrid(ctx.el, n, n, { label: ctx.name, cls: 'lights', tap: (i) => press(i) });

  function draw() {
    grid.cells.forEach((c, i) => {
      c.className = 'cell' + (on[i] ? ' on' : '');
      c.setAttribute('aria-pressed', String(!!on[i]));
    });
    ctx.stat(`${moves} / ${par}`);
  }
  const save = () => ctx.save({ l: on.join(''), mv: moves });
  function press(i) {
    if (ctx.done()) return;
    toggle(on, n, i);
    moves++;
    hist.push(i);
    ctx.move();
    draw();
    save();
    if (!on.includes(0)) ctx.win({ share: `${moves}/${par}` });
  }
  draw();

  return {
    undo() {
      const i = hist.pop();
      if (i == null || ctx.done()) return;
      toggle(on, n, i);
      moves--;
      draw();
      save();
    },
    restart() {
      on = fresh();
      moves = 0;
      hist.length = 0;
      draw();
      save();
    },
    hint() {
      if (ctx.done()) return;
      const sol = solveLights(n, on);
      if (!sol || !sol.length) return;
      ctx.hinted();
      const c = grid.cells[sol[0]];
      c.classList.add('hinted');
      setTimeout(() => c.classList.remove('hinted'), 1400);
    },
  };
}
