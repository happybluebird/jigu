// Engine tests: every generator must be deterministic, valid and uniquely solvable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/js/core/rng.js';
import { nb4, nb8, range } from '../src/js/core/util.js';
import * as sudoku from '../src/js/games/sudoku.js';
import * as stars from '../src/js/games/stars.js';
import * as binary from '../src/js/games/binary.js';
import * as nonogram from '../src/js/games/nonogram.js';
import * as mines from '../src/js/games/mines.js';
import * as merge from '../src/js/games/merge.js';
import * as path from '../src/js/games/path.js';
import * as lights from '../src/js/games/lights.js';

const RUNS = +(process.env.RUNS || 12);
const LEVELS = ['easy', 'medium', 'hard'];
const timing = {};
function each(name, mod, check) {
  for (const level of LEVELS) {
    test(`${name} ${level}`, () => {
      let worst = 0;
      for (let k = 0; k < RUNS; k++) {
        const seed = `${name}|${level}|2026-12-${String(k + 1).padStart(2, '0')}|1`;
        const t0 = performance.now();
        const pz = mod.generate(makeRng(seed), level);
        worst = Math.max(worst, performance.now() - t0);
        assert.deepEqual(mod.generate(makeRng(seed), level), pz, 'same seed, same puzzle');
        check(pz, level);
      }
      timing[`${name} ${level}`] = Math.round(worst);
    });
  }
}

function countSudoku(g, limit = 2) {
  const v = g.slice();
  let n = 0;
  const go = () => {
    let best = -1, bm = 0, bc = 10;
    for (let i = 0; i < 81; i++) {
      if (v[i]) continue;
      let m = 0x3fe;
      for (const p of sudoku.PEERS[i]) m &= ~(1 << v[p]);
      let c = 0;
      for (let d = 1; d <= 9; d++) if (m >> d & 1) c++;
      if (c < bc) { bc = c; best = i; bm = m; }
    }
    if (best < 0) { n++; return; }
    for (let d = 1; d <= 9 && n < limit; d++) if (bm >> d & 1) { v[best] = d; go(); v[best] = 0; }
  };
  go();
  return n;
}

each('sudoku', sudoku, (pz, level) => {
  const g = [...pz.g].map(Number), s = [...pz.s].map(Number);
  for (let i = 0; i < 81; i++) { assert.ok(s[i] >= 1 && s[i] <= 9); if (g[i]) assert.equal(g[i], s[i]); for (const p of sudoku.PEERS[i]) assert.notEqual(s[i], s[p]); }
  assert.equal(countSudoku(g), 1, 'unique solution');
  const r = sudoku.logicSolve(g, level === 'hard' ? 2 : 1);
  assert.ok(r.solved, 'solvable by logic');
  assert.deepEqual(r.grid, s);
});

each('stars', stars, (pz) => {
  const { n, s } = pz, reg = [...pz.r].map(Number);
  assert.equal(new Set(s).size, n);
  for (let r = 0; r < n; r++) { if (r) assert.ok(Math.abs(s[r] - s[r - 1]) > 1); }
  assert.equal(new Set(s.map((c, r) => reg[r * n + c])).size, n, 'one star per region');
  assert.equal(stars.findSolution(n, reg, s), null, 'unique solution');
  for (let g = 0; g < n; g++) {
    const cells = range(n * n).filter((i) => reg[i] === g);
    const seen = new Set([cells[0]]), st = [cells[0]];
    while (st.length) for (const j of nb4(st.pop(), n)) if (reg[j] === g && !seen.has(j)) { seen.add(j); st.push(j); }
    assert.equal(seen.size, cells.length, 'region connected');
  }
});

each('binary', binary, (pz, level) => {
  const { n } = pz, s = [...pz.s].map(Number);
  const g = [...pz.g].map((c) => (c === '.' ? -1 : +c));
  const line = (at) => { let ones = 0; for (let k = 0; k < n; k++) { ones += s[at(k)]; if (k > 1) assert.ok(!(s[at(k)] === s[at(k - 1)] && s[at(k)] === s[at(k - 2)])); } assert.equal(ones, n / 2); };
  for (let r = 0; r < n; r++) { line((k) => r * n + k); line((k) => k * n + r); }
  g.forEach((v, i) => { if (v >= 0) assert.equal(v, s[i]); });
  assert.ok(binary.solveBinary(n, g, level === 'hard' ? 2 : 1));
  assert.deepEqual(g, s);
});

each('nonogram', nonogram, (pz) => {
  const sol = nonogram.solveNono(pz.w, pz.h, pz.rows, pz.cols);
  assert.ok(sol, 'line solvable');
  assert.equal(Array.from(sol).join(''), pz.s);
});

each('mines', mines, (pz) => {
  const mine = [...pz.m].map(Number);
  assert.equal(mine[pz.start], 0);
  for (const j of nb8(pz.start, pz.w, pz.h)) assert.equal(mine[j], 0);
  assert.ok(mines.solvable(pz.w, pz.h, mine, pz.start), 'no guessing needed');
});

each('path', path, (pz) => {
  const { n, cp, s } = pz, N = n * n;
  const wr = [...pz.wr].map(Number), wd = [...pz.wd].map(Number);
  assert.equal(new Set(s).size, N);
  for (let i = 1; i < N; i++) { const a = s[i - 1], b = s[i]; assert.ok(nb4(a, n).includes(b)); const lo = Math.min(a, b); assert.ok(!(Math.abs(a - b) === 1 ? wr[lo] : wd[lo]), 'solution crosses no wall'); }
  assert.equal(cp[0], s[0]); assert.equal(cp[cp.length - 1], s[N - 1]);
  let prev = -1; for (const c of cp) { const at = s.indexOf(c); assert.ok(at > prev); prev = at; }
  assert.equal(path.findAlt(n, cp, wr, wd, s, 5e6), null, 'unique solution');
});

each('lights', lights, (pz) => {
  const on = [...pz.l].map(Number);
  const sol = lights.solveLights(pz.n, on);
  assert.equal(sol.length, pz.par);
  for (const i of sol) lights.toggle(on, pz.n, i);
  assert.ok(on.every((v) => v === 1));
});

test('merge engine', () => {
  const t = [{ r: 0, c: 0, e: 1 }, { r: 0, c: 1, e: 1 }, { r: 0, c: 2, e: 2 }, { r: 0, c: 3, e: 2 }];
  const res = merge.slide(t, 3);
  assert.ok(res.moved); assert.equal(res.gain, 4 + 8);
  const left = t.filter((x) => !x.gone).sort((a, b) => a.c - b.c);
  assert.deepEqual(left.map((x) => [x.c, x.e]), [[0, 2], [1, 3]]);
  const t2 = [{ r: 0, c: 0, e: 1 }, { r: 0, c: 1, e: 1 }, { r: 0, c: 2, e: 1 }];
  merge.slide(t2, 1);
  assert.deepEqual(t2.filter((x) => !x.gone).sort((a, b) => a.c - b.c).map((x) => [x.c, x.e]), [[2, 1], [3, 2]]);
  assert.deepEqual(merge.spawnAt([], 42, 0), merge.spawnAt([], 42, 0));
  const full = range(16).map((i) => ({ r: (i / 4) | 0, c: i % 4, e: 1 + ((i + ((i / 4) | 0)) % 2) }));
  assert.equal(merge.canMove(full), false);
  const pz = merge.generate(makeRng('merge|hard|2026-12-01|1'), 'hard');
  assert.equal(pz.goal, 11);
});

test('timing report', () => { console.log('worst generation ms:', JSON.stringify(timing)); });
