// The paper renderers: every pencil puzzle draws, and its solved drawing matches the solution.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { makeRng, dailySeed } from '../src/js/core/rng.js';
import { PAPER_GAMES, drawPuzzle, paperRules } from '../src/js/core/paper.js';

const LEVELS = ['easy', 'medium', 'hard'];
const count = (s, re) => (s.match(re) || []).length;

for (const g of PAPER_GAMES) {
  test(`paper ${g}`, async () => {
    const mod = await import(`../src/js/games/${g}.js`);
    for (const lv of LEVELS) {
      const p = mod.generate(makeRng(dailySeed(g, lv, '2026-12-09')), lv);
      const open = drawPuzzle(g, p).svg;
      const done = drawPuzzle(g, p, true).svg;
      assert.match(open, /^<svg [^>]*viewBox=/);
      assert.ok(done.length > open.length, `${g} ${lv}: the solved drawing adds nothing`);
      assert.ok(!/NaN|undefined/.test(open + done), `${g} ${lv}: broken number in the drawing`);
      if (g === 'sudoku') {
        assert.equal(count(open, /<text /g), [...p.g].filter((c) => c !== '0').length);
        assert.equal(count(done, /<text /g), 81);
      }
      if (g === 'binary') assert.equal(count(done, /<circle /g), p.n * p.n);
      if (g === 'nonogram') assert.equal(count(done, /<rect [^>]*fill="#111"/g), [...p.s].filter((c) => c === '1').length);
      if (g === 'stars') assert.equal(count(done, /z" fill="#111"/g), p.n);
      if (g === 'path') assert.equal(count(open, /<circle /g), p.cp.length);
    }
  });
}

test('paper rules exist in every language', () => {
  const dir = new URL('../src/locales/', import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const tr = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
    for (const g of PAPER_GAMES) {
      const rules = paperRules(g, tr.games[g].rules);
      assert.equal(rules.length, g === 'path' ? 3 : 2, `${f} ${g}`);
      for (const r of rules) assert.ok(r.trim().length > 4, `${f} ${g}: empty rule`);
    }
  }
});
