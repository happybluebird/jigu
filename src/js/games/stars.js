// Stars (the classic "Star Battle" with one star): one star in every row,
// column and colour region, and no two stars touching, even diagonally.

import { cellGame } from '../core/cellgame.js';
import { STAR } from '../core/icons.js';
import { nb4, range } from '../core/util.js';

export const levels = ['easy', 'medium', 'hard'];
export const emoji = '⭐';
const SIZE = { easy: 6, medium: 8, hard: 10 };

// ---------- engine ----------
function randomSolution(rand, n) {
  const sol = new Array(n).fill(-1);
  const used = new Array(n).fill(false);
  const go = (r) => {
    if (r === n) return true;
    for (const c of rand.shuffle(range(n))) {
      if (used[c] || (r && Math.abs(c - sol[r - 1]) < 2)) continue;
      used[c] = true;
      sol[r] = c;
      if (go(r + 1)) return true;
      used[c] = false;
    }
    return false;
  };
  go(0);
  return sol;
}

function grow(rand, n, sol) {
  const reg = new Array(n * n).fill(-1);
  const weight = [];
  for (let r = 0; r < n; r++) {
    reg[r * n + sol[r]] = r;
    weight.push(0.25 + rand() * rand() * 3);
  }
  for (let left = n * n - n; left > 0; left--) {
    const opts = [];
    let total = 0;
    for (let i = 0; i < n * n; i++) {
      if (reg[i] >= 0) continue;
      for (const j of nb4(i, n)) {
        if (reg[j] >= 0) {
          opts.push(i, reg[j]);
          total += weight[reg[j]];
        }
      }
    }
    let x = rand() * total;
    let k = 0;
    for (; k < opts.length - 2; k += 2) {
      x -= weight[opts[k + 1]];
      if (x <= 0) break;
    }
    reg[opts[k]] = opts[k + 1];
  }
  return reg;
}

// First solution that differs from `avoid` (or any solution when avoid is null).
export function findSolution(n, reg, avoid, off = 0) {
  const sol = new Array(n);
  const lastRow = new Array(n).fill(0);
  for (let i = 0; i < n * n; i++) lastRow[reg[i]] = (i / n) | 0;
  const dead = range(n + 1).map((r) => lastRow.reduce((m, lr, g) => (lr < r ? m | (1 << g) : m), 0));
  let found = null;
  const go = (r, cols, regs, prev) => {
    if (~regs & dead[r]) return false;
    if (r === n) {
      if (avoid && sol.every((c, i) => c === avoid[i])) return false;
      found = sol.slice();
      return true;
    }
    for (let k = 0; k < n; k++) {
      const c = (k + off) % n;
      if ((cols >> c) & 1) continue;
      if (prev >= 0 && Math.abs(c - prev) < 2) continue;
      const g = reg[r * n + c];
      if ((regs >> g) & 1) continue;
      sol[r] = c;
      if (go(r + 1, cols | (1 << c), regs | (1 << g), c)) return true;
    }
    return false;
  };
  go(0, 0, 0, -1);
  return found;
}

function staysConnected(reg, n, g, without) {
  let start = -1;
  let size = 0;
  for (let i = 0; i < n * n; i++) {
    if (reg[i] === g && i !== without) {
      size++;
      if (start < 0) start = i;
    }
  }
  if (!size) return false;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    for (const j of nb4(stack.pop(), n)) {
      if (j !== without && reg[j] === g && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === size;
}

export function generate(rand, level) {
  const n = SIZE[level];
  for (;;) {
    const sol = randomSolution(rand, n);
    const reg = grow(rand, n, sol);
    let unique = false;
    // Repair loop: while a second solution exists, move one of its cells into a
    // neighbouring region. That breaks the second solution and keeps ours.
    for (let it = 0; it < 500; it++) {
      const alt = findSolution(n, reg, sol, rand.int(n));
      if (!alt) {
        unique = true;
        break;
      }
      const moves = [];
      for (let r = 0; r < n; r++) {
        if (alt[r] === sol[r]) continue;
        const c = r * n + alt[r];
        const a = reg[c];
        if (!staysConnected(reg, n, a, c)) continue;
        for (const j of nb4(c, n)) if (reg[j] !== a) moves.push([c, reg[j]]);
      }
      if (!moves.length) break;
      const [c, g] = rand.pick(moves);
      reg[c] = g;
    }
    if (!unique) continue;
    const size = new Array(n).fill(0);
    for (const g of reg) size[g]++;
    if (size.filter((s) => s === 1).length > 1 || Math.max(...size) > n * n * 0.34) continue;
    return { n, r: reg.join(''), s: sol };
  }
}

// ---------- interface ----------
export function mount(ctx) {
  const { n, s: sol } = ctx.puzzle;
  const reg = [...ctx.puzzle.r].map(Number);
  const edges = reg.map((g, i) => {
    const x = i % n;
    const y = (i / n) | 0;
    // Each region border is drawn once: on the right and bottom edges.
    return (x < n - 1 && reg[i + 1] !== g ? ' er' : '') + (y < n - 1 && reg[i + n] !== g ? ' eb' : '');
  });
  return cellGame(ctx, {
    rows: n,
    cols: n,
    label: ctx.name,
    cls: 'stars',
    init: () => new Array(n * n).fill(0),
    next: (v) => (v + 1) % 3,
    alt: (v) => (v === 2 ? 0 : 2),
    paint: (v0) => (v0 === 0 ? 1 : v0 === 1 ? 0 : null),
    check(vals) {
      const stars = [];
      vals.forEach((v, i) => {
        if (v === 2) stars.push(i);
      });
      const bad = new Set();
      for (let a = 0; a < stars.length; a++) {
        for (let b = a + 1; b < stars.length; b++) {
          const i = stars[a];
          const j = stars[b];
          const dr = Math.abs(((i / n) | 0) - ((j / n) | 0));
          const dc = Math.abs((i % n) - (j % n));
          if (!dr || !dc || reg[i] === reg[j] || (dr < 2 && dc < 2)) {
            bad.add(i);
            bad.add(j);
          }
        }
      }
      return { bad, won: stars.length === n && !bad.size };
    },
    draw(c, v, i, bad) {
      c.className = `cell r${reg[i]}${edges[i]}${bad ? ' bad' : ''}`;
      c.innerHTML = v === 2 ? STAR : v === 1 ? '<i class="x"></i>' : '';
    },
    hint(vals) {
      for (let r = 0; r < n; r++) {
        const i = r * n + sol[r];
        if (vals[i] !== 2) return [i, 2];
      }
      return null;
    },
  });
}
