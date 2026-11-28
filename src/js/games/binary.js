// Binary (also known as Takuzu): fill the grid with two colours. No three of
// the same colour in a line, and every row and column is half and half.

import { cellGame } from '../core/cellgame.js';
import { range } from '../core/util.js';

export const levels = ['easy', 'medium', 'hard'];
export const emoji = '🟡';
const SPEC = {
  easy: { n: 6, lvl: 1, keep: 0.4 },
  medium: { n: 8, lvl: 1, keep: 0 },
  hard: { n: 10, lvl: 2, keep: 0 },
};

// ---------- engine ----------
function validRows(n) {
  const out = [];
  for (let m = 0; m < 1 << n; m++) {
    let ones = 0;
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      const b = (m >> i) & 1;
      ones += b;
      if (i >= 2 && ((m >> (i - 1)) & 1) === b && ((m >> (i - 2)) & 1) === b) ok = false;
    }
    if (ok && ones === n / 2) out.push(m);
  }
  return out;
}

function fullGrid(rand, n) {
  const rows = validRows(n);
  const half = n / 2;
  for (;;) {
    const pick = [];
    const colOnes = new Array(n).fill(0);
    let nodes = 0;
    const go = (r) => {
      if (r === n) {
        const cols = new Set();
        for (let c = 0; c < n; c++) {
          let m = 0;
          for (let i = 0; i < n; i++) m |= ((pick[i] >> c) & 1) << i;
          cols.add(m);
        }
        return cols.size === n;
      }
      for (const m of rand.shuffle(rows.slice())) {
        if (++nodes > 20000) return false;
        if (pick.includes(m)) continue;
        let ok = true;
        for (let c = 0; c < n && ok; c++) {
          const b = (m >> c) & 1;
          const ones = colOnes[c] + b;
          if (ones > half || r + 1 - ones > half) ok = false;
          else if (r >= 2 && ((pick[r - 1] >> c) & 1) === b && ((pick[r - 2] >> c) & 1) === b) ok = false;
        }
        if (!ok) continue;
        pick.push(m);
        for (let c = 0; c < n; c++) colOnes[c] += (m >> c) & 1;
        if (go(r + 1)) return true;
        pick.pop();
        for (let c = 0; c < n; c++) colOnes[c] -= (m >> c) & 1;
      }
      return false;
    };
    if (go(0)) {
      const g = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) g.push((pick[r] >> c) & 1);
      return g;
    }
  }
}

// Logic solver. grid holds -1 (empty), 0 or 1 and is filled in place.
// Level 1: pairs, gaps and full counts. Level 2 adds "last one of a colour".
export function solveBinary(n, grid, lvl) {
  const half = n / 2;
  const line = (get, set) => {
    let changed = false;
    let c0 = 0;
    let c1 = 0;
    for (let i = 0; i < n; i++) {
      const v = get(i);
      if (v === 0) c0++;
      else if (v === 1) c1++;
    }
    if (c0 + c1 === n) return false;
    for (let i = 0; i + 2 < n; i++) {
      const a = get(i);
      const b = get(i + 1);
      const c = get(i + 2);
      if (a >= 0 && a === b && c < 0) {
        set(i + 2, 1 - a);
        changed = true;
      } else if (b >= 0 && b === c && a < 0) {
        set(i, 1 - b);
        changed = true;
      } else if (a >= 0 && a === c && b < 0) {
        set(i + 1, 1 - a);
        changed = true;
      }
    }
    if (changed) return true;
    if (c0 === half || c1 === half) {
      const fill = c0 === half ? 1 : 0;
      for (let i = 0; i < n; i++) if (get(i) < 0) set(i, fill);
      return true;
    }
    if (lvl < 2) return false;
    for (const v of [0, 1]) {
      if (half - (v ? c1 : c0) !== 1) continue;
      for (let p = 0; p < n; p++) {
        if (get(p) >= 0) continue;
        // Would placing the last v here force three of the other colour somewhere?
        let run = 0;
        let last = -2;
        let bad = false;
        for (let i = 0; i < n && !bad; i++) {
          let x = get(i);
          if (x < 0) x = i === p ? v : 1 - v;
          if (x === last) {
            if (++run >= 3) bad = true;
          } else {
            last = x;
            run = 1;
          }
        }
        if (bad) {
          set(p, 1 - v);
          changed = true;
        }
      }
      if (changed) return true;
    }
    return false;
  };
  for (let changed = true; changed; ) {
    changed = false;
    for (let r = 0; r < n; r++) {
      if (line((i) => grid[r * n + i], (i, v) => { grid[r * n + i] = v; })) changed = true;
    }
    for (let c = 0; c < n; c++) {
      if (line((i) => grid[i * n + c], (i, v) => { grid[i * n + c] = v; })) changed = true;
    }
  }
  return !grid.includes(-1);
}

export function generate(rand, level) {
  const { n, lvl, keep } = SPEC[level];
  const sol = fullGrid(rand, n);
  const g = sol.slice();
  let filled = n * n;
  for (const i of rand.shuffle(range(n * n))) {
    if (filled <= keep * n * n) break;
    const v = g[i];
    g[i] = -1;
    if (solveBinary(n, g.slice(), lvl)) filled--;
    else g[i] = v;
  }
  return { n, g: g.map((v) => (v < 0 ? '.' : v)).join(''), s: sol.join('') };
}

// ---------- interface ----------
// Cell values: 0 empty, 1 first colour, 2 second colour.
export function mount(ctx) {
  const { n } = ctx.puzzle;
  const given = [...ctx.puzzle.g].map((ch) => (ch === '.' ? 0 : +ch + 1));
  const sol = [...ctx.puzzle.s].map((ch) => +ch + 1);
  return cellGame(ctx, {
    rows: n,
    cols: n,
    label: ctx.name,
    cls: 'binary',
    init: () => given.slice(),
    locked: (i) => given[i] > 0,
    next: (v, mode, back) => (v + (back ? 2 : 1)) % 3,
    alt: (v) => (v + 2) % 3,
    check(vals) {
      const bad = new Set();
      const line = (at) => {
        const cnt = [0, 0, 0];
        for (let k = 0; k < n; k++) {
          const v = vals[at(k)];
          cnt[v]++;
          if (k >= 2 && v && v === vals[at(k - 1)] && v === vals[at(k - 2)]) {
            bad.add(at(k));
            bad.add(at(k - 1));
            bad.add(at(k - 2));
          }
        }
        for (const v of [1, 2]) {
          if (cnt[v] > n / 2) for (let k = 0; k < n; k++) if (vals[at(k)] === v) bad.add(at(k));
        }
      };
      for (let r = 0; r < n; r++) line((k) => r * n + k);
      for (let c = 0; c < n; c++) line((k) => k * n + c);
      return { bad, won: !vals.includes(0) && !bad.size };
    },
    draw(c, v, i, bad) {
      c.className = 'cell' + (given[i] ? ' given' : '') + (bad ? ' bad' : '');
      c.innerHTML = v ? `<i class="d${v}"></i>` : '';
    },
    hint(vals) {
      let i = vals.findIndex((v, k) => v && v !== sol[k]);
      if (i < 0) i = vals.indexOf(0);
      return i < 0 ? null : [i, sol[i]];
    },
  });
}
