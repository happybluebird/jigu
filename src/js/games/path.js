// Path: draw one line that visits the numbers in order and covers every
// cell. Walls block movement. Each puzzle has exactly one solution.

import { h } from '../core/dom.js';
import { makeGrid } from '../core/grid.js';
import { nb4, range } from '../core/util.js';

export const levels = ['easy', 'medium', 'hard'];
export const emoji = '🧵';
const SPEC = {
  easy: { n: 5, k: 5, walls: 3 },
  medium: { n: 6, k: 6, walls: 5 },
  hard: { n: 7, k: 7, walls: 8 },
};

// ---------- engine ----------
// Random Hamiltonian path on an n x n grid ("backbite" moves on a snake).
function hamPath(rand, n) {
  const N = n * n;
  const p = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) p.push(r * n + (r % 2 ? n - 1 - c : c));
  for (let it = 0; it < N * 30; it++) {
    if (rand() < 0.5) p.reverse();
    const opts = nb4(p[N - 1], n).filter((x) => x !== p[N - 2]);
    const j = p.indexOf(rand.pick(opts));
    for (let a = j + 1, b = N - 1; a < b; a++, b--) {
      const t = p[a];
      p[a] = p[b];
      p[b] = t;
    }
  }
  return p;
}

const blocked = (n, wr, wd, a, b) => {
  const lo = Math.min(a, b);
  return Math.abs(a - b) === 1 ? wr[lo] === 1 : wd[lo] === 1;
};

// Search for a valid path other than `sol`. Returns the path, null if `sol`
// is the only one, or 0 if the search budget ran out.
export function findAlt(n, cp, wr, wd, sol, budget = 400000) {
  const N = n * n;
  const adj = range(N).map((i) => nb4(i, n).filter((j) => !blocked(n, wr, wd, i, j)));
  const cpIdx = new Int8Array(N).fill(-1);
  cp.forEach((c, k) => {
    cpIdx[c] = k;
  });
  const last = cp[cp.length - 1];
  const vis = new Uint8Array(N);
  const mark = new Uint8Array(N);
  const path = [cp[0]];
  let nodes = 0;
  let out = null;
  const feasible = (head, left) => {
    if (!left) return true;
    mark.fill(0);
    let seen = 0;
    const stack = [head];
    while (stack.length) {
      for (const y of adj[stack.pop()]) {
        if (!vis[y] && !mark[y]) {
          mark[y] = 1;
          seen++;
          stack.push(y);
        }
      }
    }
    if (seen !== left) return false;
    for (let x = 0; x < N; x++) {
      if (vis[x]) continue;
      let d = 0;
      for (const y of adj[x]) if (!vis[y] || y === head) d++;
      if (d < (x === last ? 1 : 2)) return false;
    }
    return true;
  };
  const go = (x, k, left) => {
    if (out || nodes > budget) return;
    nodes++;
    if (!left) {
      if (x === last && path.some((c, i) => c !== sol[i])) out = path.slice();
      return;
    }
    for (const y of adj[x]) {
      if (vis[y]) continue;
      const ci = cpIdx[y];
      if (ci >= 0 && ci !== k) continue;
      if (y === last && left !== 1) continue;
      vis[y] = 1;
      path.push(y);
      if (feasible(y, left - 1)) go(y, ci >= 0 ? k + 1 : k, left - 1);
      path.pop();
      vis[y] = 0;
      if (out) return;
    }
  };
  vis[cp[0]] = 1;
  go(cp[0], 1, N - 1);
  return out || (nodes > budget ? 0 : null);
}

export function generate(rand, level) {
  const { n, k, walls } = SPEC[level];
  const N = n * n;
  const key = (a, b) => Math.min(a, b) * 64 + Math.max(a, b);
  for (;;) {
    const sol = hamPath(rand, n);
    const pos = new Set([0, N - 1]);
    while (pos.size < k) pos.add(1 + rand.int(N - 2));
    const wr = new Uint8Array(N);
    const wd = new Uint8Array(N);
    const solEdges = new Set();
    for (let i = 1; i < N; i++) solEdges.add(key(sol[i - 1], sol[i]));
    let nw = 0;
    let unique = false;
    for (let it = 0; it < 60; it++) {
      const cp = [...pos].sort((a, b) => a - b).map((i) => sol[i]);
      const alt = findAlt(n, cp, wr, wd, sol);
      if (alt === 0) break;
      if (!alt) {
        unique = true;
        break;
      }
      if (nw < walls) {
        // Wall off one edge the other solution uses and ours does not.
        const cand = [];
        for (let i = 1; i < N; i++) if (!solEdges.has(key(alt[i - 1], alt[i]))) cand.push([alt[i - 1], alt[i]]);
        const [a, b] = rand.pick(cand);
        const lo = Math.min(a, b);
        if (Math.abs(a - b) === 1) wr[lo] = 1;
        else wd[lo] = 1;
        nw++;
      } else {
        const opts = [];
        for (let i = 1; i < N - 1; i++) if (!pos.has(i) && alt[i] !== sol[i]) opts.push(i);
        if (!opts.length || pos.size >= k + 3) break;
        pos.add(rand.pick(opts));
      }
    }
    if (!unique) continue;
    const cp = [...pos].sort((a, b) => a - b).map((i) => sol[i]);
    return { n, cp, wr: Array.from(wr).join(''), wd: Array.from(wd).join(''), s: sol };
  }
}

// ---------- interface ----------
export function mount(ctx) {
  const { n, cp, s: sol } = ctx.puzzle;
  const N = n * n;
  const wr = [...ctx.puzzle.wr].map(Number);
  const wd = [...ctx.puzzle.wd].map(Number);
  const cpIdx = new Map(cp.map((c, k) => [c, k]));
  const last = cp[cp.length - 1];
  const st = ctx.state;
  let p = st && Array.isArray(st.p) && st.p.length ? st.p.slice() : [cp[0]];

  const wrap = h('div', { class: 'pathwrap' });
  ctx.el.append(wrap);
  const grid = makeGrid(wrap, n, n, {
    label: ctx.name,
    cls: 'path',
    keys: false,
    tap: (i, ev) => {
      if (ev && ev.type === 'click') go(i, true);
    },
    drag: { start: (i) => go(i, true), move: (i) => go(i, false), end: () => {} },
  });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
  svg.setAttribute('class', 'pathline');
  svg.setAttribute('aria-hidden', 'true');
  const NS = 'http://www.w3.org/2000/svg';
  const line = document.createElementNS(NS, 'polyline');
  svg.append(line);
  // The numbers sit above the line, so they stay readable once the line passes through.
  cp.forEach((c, k) => {
    const x = (c % n) + 0.5;
    const y = ((c / n) | 0) + 0.5;
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    dot.setAttribute('r', 0.3);
    const num = document.createElementNS(NS, 'text');
    num.setAttribute('x', x);
    num.setAttribute('y', y);
    num.textContent = k + 1;
    svg.append(dot, num);
  });
  wrap.append(svg);

  const nextCp = () => p.reduce((a, c) => a + (cpIdx.has(c) ? 1 : 0), 0);
  function step(i) {
    const head = p[p.length - 1];
    if (!nb4(head, n).includes(i) || blocked(n, wr, wd, head, i)) return false;
    const ci = cpIdx.get(i);
    if (ci != null && ci !== nextCp()) return false;
    p.push(i);
    return true;
  }
  function go(i, jump) {
    if (ctx.done()) return;
    const at = p.indexOf(i);
    const len = p.length;
    if (at >= 0) {
      if (at === len - 1 || !(jump || at === len - 2)) return;
      p.length = at + 1;
    } else {
      // Step to an adjacent cell, or slide along a straight line of free cells.
      const head = p[len - 1];
      const dx = (i % n) - (head % n);
      const dy = ((i / n) | 0) - ((head / n) | 0);
      if (dx && dy) return;
      const d = dx ? Math.sign(dx) : Math.sign(dy) * n;
      for (let c = head + d; ; c += d) {
        if (p.includes(c) || !step(c)) break;
        if (c === i) break;
      }
      if (p.length === len) return;
    }
    changed();
  }
  function changed() {
    ctx.move();
    draw();
    ctx.save({ p });
    if (p.length === N && p[N - 1] === last) ctx.win({});
  }
  function draw() {
    const on = new Set(p);
    const head = p[p.length - 1];
    grid.cells.forEach((c, i) => {
      const k = cpIdx.get(i);
      c.className =
        'cell' + (on.has(i) ? ' on' : '') + (i === head ? ' head' : '') + (wr[i] ? ' wr' : '') + (wd[i] ? ' wd' : '') + (k != null ? ' cp' : '');
      if (k != null) c.setAttribute('aria-label', String(k + 1));
    });
    line.setAttribute('points', p.map((c) => `${(c % n) + 0.5},${((c / n) | 0) + 0.5}`).join(' '));
    ctx.stat(`${p.length} / ${N}`);
  }
  const DIRS = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 };
  grid.el.addEventListener('keydown', (ev) => {
    const d = DIRS[ev.key];
    if (d == null) return;
    ev.preventDefault();
    const head = p[p.length - 1];
    const to = head + d;
    if (to < 0 || to >= N || (Math.abs(d) === 1 && ((to / n) | 0) !== ((head / n) | 0))) return;
    go(to, false);
    grid.focus(p[p.length - 1]);
  });
  draw();

  return {
    undo() {
      if (ctx.done() || p.length < 2) return;
      p.pop();
      draw();
      ctx.save({ p });
    },
    restart() {
      p = [cp[0]];
      draw();
      ctx.save({ p });
    },
    hint() {
      if (ctx.done()) return;
      let k = 0;
      while (k < p.length && p[k] === sol[k]) k++;
      ctx.hinted();
      p = sol.slice(0, Math.min(N, k + 1));
      changed();
    },
  };
}
