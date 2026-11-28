// Nonogram (picture logic). The numbers beside each row and column give the
// lengths of the filled runs. Every puzzle is solvable line by line.

import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { cellGame } from '../core/cellgame.js';

export const levels = ['easy', 'medium', 'hard'];
export const emoji = '🖼️';
// size, smoothing passes, fill density range, and the minimum number of solver
// sweeps (a rough measure of how much back-and-forth the puzzle needs).
const SPEC = {
  easy: { n: 5, passes: 0, d0: 0.62, d1: 0.62, sweeps: 0 },
  medium: { n: 10, passes: 1, d0: 0.5, d1: 0.62, sweeps: 4 },
  hard: { n: 15, passes: 1, d0: 0.46, d1: 0.58, sweeps: 6 },
};

// ---------- engine ----------
export function clueOf(line) {
  const out = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) run++;
    else if (run) {
      out.push(run);
      run = 0;
    }
  }
  if (run) out.push(run);
  return out;
}

// line: -1 unknown, 0 empty, 1 filled. Fills in every cell that is the same in
// all arrangements. Returns false on contradiction, else the number of cells fixed.
function solveLine(clue, line) {
  const L = line.length;
  const k = clue.length;
  const z = new Int16Array(L + 1);
  for (let i = 0; i < L; i++) z[i + 1] = z[i] + (line[i] === 0 ? 1 : 0);
  const noZero = (a, b) => z[b] === z[a];
  // f[i][j]: the first i cells can hold the first j runs.
  const f = [];
  for (let i = 0; i <= L; i++) f.push(new Uint8Array(k + 1));
  f[0][0] = 1;
  for (let i = 1; i <= L; i++) {
    for (let j = 0; j <= k; j++) {
      let ok = line[i - 1] !== 1 && f[i - 1][j] === 1;
      if (!ok && j > 0) {
        const s = i - clue[j - 1];
        if (s >= 0 && noZero(s, i)) ok = s === 0 ? j === 1 : line[s - 1] !== 1 && f[s - 1][j - 1] === 1;
      }
      f[i][j] = ok ? 1 : 0;
    }
  }
  if (!f[L][k]) return false;
  // g[i][j]: cells i.. can hold runs j..
  const g = [];
  for (let i = 0; i <= L; i++) g.push(new Uint8Array(k + 1));
  g[L][k] = 1;
  for (let i = L - 1; i >= 0; i--) {
    for (let j = 0; j <= k; j++) {
      let ok = line[i] !== 1 && g[i + 1][j] === 1;
      if (!ok && j < k) {
        const e = i + clue[j];
        if (e <= L && noZero(i, e)) ok = e === L ? j === k - 1 : line[e] !== 1 && g[e + 1][j + 1] === 1;
      }
      g[i][j] = ok ? 1 : 0;
    }
  }
  const canFill = new Int16Array(L + 1);
  for (let j = 0; j < k; j++) {
    const len = clue[j];
    for (let s = 0; s + len <= L; s++) {
      const e = s + len;
      if (!noZero(s, e)) continue;
      const left = s === 0 ? j === 0 : line[s - 1] !== 1 && f[s - 1][j] === 1;
      if (!left) continue;
      const right = e === L ? j === k - 1 : line[e] !== 1 && g[e + 1][j + 1] === 1;
      if (!right) continue;
      canFill[s]++;
      canFill[e]--;
    }
  }
  let fixed = 0;
  let depth = 0;
  for (let c = 0; c < L; c++) {
    depth += canFill[c];
    if (line[c] !== -1) continue;
    let canEmpty = false;
    for (let j = 0; j <= k && !canEmpty; j++) canEmpty = f[c][j] === 1 && g[c + 1][j] === 1;
    if (depth > 0 && !canEmpty) {
      line[c] = 1;
      fixed++;
    } else if (depth <= 0 && canEmpty) {
      line[c] = 0;
      fixed++;
    } else if (depth <= 0 && !canEmpty) return false;
  }
  return fixed;
}

export function solveNono(w, hh, rows, cols, stats) {
  const grid = new Int8Array(w * hh).fill(-1);
  for (let changed = true; changed; ) {
    changed = false;
    if (stats) stats.sweeps++;
    for (let y = 0; y < hh; y++) {
      const line = Array.from(grid.subarray(y * w, y * w + w));
      const r = solveLine(rows[y], line);
      if (r === false) return null;
      if (r) {
        changed = true;
        for (let x = 0; x < w; x++) grid[y * w + x] = line[x];
      }
    }
    for (let x = 0; x < w; x++) {
      const line = [];
      for (let y = 0; y < hh; y++) line.push(grid[y * w + x]);
      const r = solveLine(cols[x], line);
      if (r === false) return null;
      if (r) {
        changed = true;
        for (let y = 0; y < hh; y++) grid[y * w + x] = line[y];
      }
    }
  }
  return grid.includes(-1) ? null : grid;
}

export function cluesOf(g, w, hh) {
  const rows = [];
  const cols = [];
  for (let y = 0; y < hh; y++) rows.push(clueOf(Array.from(g.slice(y * w, y * w + w))));
  for (let x = 0; x < w; x++) {
    const line = [];
    for (let y = 0; y < hh; y++) line.push(g[y * w + x]);
    cols.push(clueOf(line));
  }
  return { rows, cols };
}

// Mirror-symmetric blobs: they read as little creatures and solve cleanly.
export function generate(rand, level) {
  const { n, passes, d0, d1, sweeps } = SPEC[level];
  const half = Math.ceil(n / 2);
  for (;;) {
    const dens = d0 + rand() * (d1 - d0);
    let a = new Uint8Array(n * half);
    for (let i = 0; i < a.length; i++) a[i] = rand() < dens ? 1 : 0;
    for (let p = 0; p < passes; p++) {
      const b = a.slice();
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < half; x++) {
          let c = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (!dx && !dy) continue;
              const yy = y + dy;
              let xx = x + dx;
              if (xx >= half) xx = n % 2 ? half - 2 : half - 1;
              if (yy >= 0 && yy < n && xx >= 0) c += a[yy * half + xx];
            }
          }
          if (c >= 5) b[y * half + x] = 1;
          else if (c <= 2) b[y * half + x] = 0;
        }
      }
      a = b;
    }
    const g = new Uint8Array(n * n);
    let fill = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < half; x++) {
        const v = a[y * half + x];
        g[y * n + x] = v;
        g[y * n + n - 1 - x] = v;
      }
    }
    for (const v of g) fill += v;
    if (fill < n * n * 0.36 || fill > n * n * 0.74) continue;
    const { rows, cols } = cluesOf(g, n, n);
    if (rows.some((c) => !c.length) || cols.some((c) => !c.length)) continue;
    const stats = { sweeps: 0 };
    if (!solveNono(n, n, rows, cols, stats) || stats.sweeps < sweeps) continue;
    return { w: n, h: n, rows, cols, s: g.join('') };
  }
}

// ---------- interface ----------
// Cell values: 0 unknown, 1 filled, 2 crossed out.
export function mount(ctx) {
  const { w, rows, cols } = ctx.puzzle;
  const hh = ctx.puzzle.h;
  const sol = [...ctx.puzzle.s].map(Number);
  const wrap = h('div', { class: 'nono', style: `--cols:${w};--rows:${hh}` });
  const top = h('div', { class: 'nono-top' });
  const left = h('div', { class: 'nono-left' });
  const colEls = cols.map((cl) => h('div', { class: 'clue' }, cl.map((x) => h('span', {}, String(x)))));
  const rowEls = rows.map((cl) => h('div', { class: 'clue' }, cl.map((x) => h('span', {}, String(x)))));
  top.append(...colEls);
  left.append(...rowEls);
  wrap.append(h('div', { class: 'nono-corner' }), top, left);
  ctx.el.append(wrap);

  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const toggle = (v, cross) => (cross ? (v === 2 ? 0 : 2) : v === 1 ? 0 : 1);
  const game = cellGame(
    { ...ctx, el: wrap },
    {
      rows: hh,
      cols: w,
      label: ctx.name,
      cls: 'nonogrid',
      init: () => new Array(w * hh).fill(0),
      next: (v, mode, back) => toggle(v, mode === 1 || back),
      alt: (v) => toggle(v, true),
      paint: (v0, mode) => toggle(v0, mode === 1),
      check(vals) {
        const filled = vals.map((v) => (v === 1 ? 1 : 0));
        const c = cluesOf(filled, w, hh);
        const rowOk = c.rows.map((r, i) => same(r, rows[i]));
        const colOk = c.cols.map((r, i) => same(r, cols[i]));
        return { bad: null, won: rowOk.every(Boolean) && colOk.every(Boolean), rowOk, colOk };
      },
      after(vals, res) {
        rowEls.forEach((e, i) => e.classList.toggle('ok', res.rowOk[i]));
        colEls.forEach((e, i) => e.classList.toggle('ok', res.colOk[i]));
      },
      draw(c, v, i) {
        const x = i % w;
        const y = (i / w) | 0;
        c.className = 'cell' + (v === 1 ? ' on' : '') + (x % 5 === 4 && x < w - 1 ? ' er' : '') + (y % 5 === 4 && y < hh - 1 ? ' eb' : '');
        c.innerHTML = v === 2 ? '<i class="x"></i>' : '';
      },
      hint(vals) {
        const i = vals.findIndex((v, k) => (v === 1) !== (sol[k] === 1) && !(v === 2 && !sol[k]));
        return i < 0 ? null : [i, sol[i] ? 1 : 2];
      },
    },
  );

  const fillBtn = h('button', { class: 'tool', type: 'button', 'aria-pressed': 'true', html: icon('fill') + `<span>${ctx.t('fill')}</span>` });
  const markBtn = h('button', { class: 'tool', type: 'button', 'aria-pressed': 'false', html: icon('close') + `<span>${ctx.t('mark')}</span>` });
  const setMode = (m) => {
    game.setMode(m);
    fillBtn.setAttribute('aria-pressed', String(m === 0));
    markBtn.setAttribute('aria-pressed', String(m === 1));
  };
  fillBtn.addEventListener('click', () => setMode(0));
  markBtn.addEventListener('click', () => setMode(1));
  ctx.controls.append(h('div', { class: 'tools' }, fillBtn, markBtn));
  return game;
}
