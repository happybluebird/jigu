// Sudoku. Puzzles are dug out of a full grid while a human-style logic solver
// can still finish them, so every puzzle has one solution and needs no guessing.

import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { makeGrid } from '../core/grid.js';
import { range } from '../core/util.js';

export const levels = ['easy', 'medium', 'hard'];
export const emoji = '🔢';

// ---------- engine ----------
const UNITS = [];
for (let r = 0; r < 9; r++) UNITS.push(range(9).map((c) => r * 9 + c));
for (let c = 0; c < 9; c++) UNITS.push(range(9).map((r) => r * 9 + c));
for (let b = 0; b < 9; b++) UNITS.push(range(9).map((k) => (3 * ((b / 3) | 0) + ((k / 3) | 0)) * 9 + 3 * (b % 3) + (k % 3)));
export const PEERS = range(81).map((i) => {
  const s = new Set();
  for (const u of UNITS) if (u.includes(i)) for (const j of u) if (j !== i) s.add(j);
  return [...s];
});
const rowOf = (i) => (i / 9) | 0;
const colOf = (i) => i % 9;
const boxOf = (i) => 3 * ((rowOf(i) / 3) | 0) + ((colOf(i) / 3) | 0);
const bitCount = (m) => {
  let n = 0;
  while (m) {
    m &= m - 1;
    n++;
  }
  return n;
};

// Solve with human techniques. Level 1: naked and hidden singles.
// Level 2 adds locked candidates and naked pairs.
export function logicSolve(grid, maxLevel = 2) {
  const val = grid.slice();
  const cand = new Array(81).fill(0);
  let left = 0;
  for (let i = 0; i < 81; i++) {
    if (val[i]) continue;
    left++;
    let m = 0x3fe;
    for (const p of PEERS[i]) if (val[p]) m &= ~(1 << val[p]);
    cand[i] = m;
  }
  let used = 0;
  const put = (i, d) => {
    val[i] = d;
    cand[i] = 0;
    left--;
    for (const p of PEERS[i]) cand[p] &= ~(1 << d);
  };
  for (;;) {
    if (!left) return { solved: true, level: used, grid: val };
    let prog = false;
    for (let i = 0; i < 81; i++) {
      if (val[i]) continue;
      const m = cand[i];
      if (!m) return { solved: false, level: used };
      if ((m & (m - 1)) === 0) {
        put(i, 31 - Math.clz32(m));
        prog = true;
      }
    }
    for (const u of UNITS) {
      for (let d = 1; d <= 9; d++) {
        const b = 1 << d;
        let cnt = 0;
        let pos = -1;
        for (const i of u) {
          if (val[i] === d) {
            cnt = -1;
            break;
          }
          if (!val[i] && cand[i] & b) {
            cnt++;
            pos = i;
          }
        }
        if (cnt === 1) {
          put(pos, d);
          prog = true;
        }
      }
    }
    if (prog) {
      used = Math.max(used, 1);
      continue;
    }
    if (maxLevel < 2) return { solved: false, level: used };
    for (let ui = 0; ui < 27; ui++) {
      const u = UNITS[ui];
      for (let d = 1; d <= 9; d++) {
        const b = 1 << d;
        const cells = u.filter((i) => !val[i] && cand[i] & b);
        if (cells.length < 2) continue;
        const strip = (unit, keep) => {
          for (const i of unit) {
            if (!val[i] && !keep(i) && cand[i] & b) {
              cand[i] &= ~b;
              prog = true;
            }
          }
        };
        if (ui >= 18) {
          const bx = ui - 18;
          const r = rowOf(cells[0]);
          const c = colOf(cells[0]);
          if (cells.every((i) => rowOf(i) === r)) strip(UNITS[r], (i) => boxOf(i) === bx);
          if (cells.every((i) => colOf(i) === c)) strip(UNITS[9 + c], (i) => boxOf(i) === bx);
        } else {
          const bx = boxOf(cells[0]);
          if (cells.every((i) => boxOf(i) === bx)) strip(UNITS[18 + bx], (i) => u.includes(i));
        }
      }
    }
    for (const u of UNITS) {
      for (let x = 0; x < 9; x++) {
        const i = u[x];
        if (val[i] || bitCount(cand[i]) !== 2) continue;
        for (let y = x + 1; y < 9; y++) {
          const j = u[y];
          if (val[j] || cand[j] !== cand[i]) continue;
          for (const k of u) {
            if (k !== i && k !== j && !val[k] && cand[k] & cand[i]) {
              cand[k] &= ~cand[i];
              prog = true;
            }
          }
        }
      }
    }
    if (!prog) return { solved: false, level: used };
    used = 2;
  }
}

function solvedGrid(rand) {
  const tri = () => rand.shuffle([0, 1, 2]);
  const lines = () => {
    const out = [];
    for (const b of tri()) for (const k of tri()) out.push(b * 3 + k);
    return out;
  };
  const rows = lines();
  const cols = lines();
  const dig = rand.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const flip = rand() < 0.5;
  const g = new Array(81);
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const R = rows[r];
      const C = cols[c];
      g[flip ? c * 9 + r : r * 9 + c] = dig[(3 * (R % 3) + ((R / 3) | 0) + C) % 9];
    }
  }
  return g;
}

const SPEC = {
  easy: { keep: 40, lvl: 1, sym: true },
  medium: { keep: 31, lvl: 1, sym: true },
  hard: { keep: 24, lvl: 2, sym: false },
};

export function generate(rand, level) {
  const sp = SPEC[level];
  let out = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const sol = solvedGrid(rand);
    const g = sol.slice();
    let givens = 81;
    for (const i of rand.shuffle(range(81))) {
      if (givens <= sp.keep) break;
      if (!g[i]) continue;
      const j = sp.sym ? 80 - i : i;
      const a = g[i];
      const b = g[j];
      g[i] = 0;
      g[j] = 0;
      if (logicSolve(g, sp.lvl).solved) givens -= i === j || !b ? 1 : 2;
      else {
        g[i] = a;
        g[j] = b;
      }
    }
    out = { g: g.join(''), s: sol.join('') };
    // A hard puzzle should need more than singles.
    if (level !== 'hard' || !logicSolve(g, 1).solved) break;
  }
  return out;
}

// ---------- interface ----------
export function mount(ctx) {
  const given = [...ctx.puzzle.g].map(Number);
  const sol = [...ctx.puzzle.s].map(Number);
  const st = ctx.state;
  let v = st && typeof st.v === 'string' && st.v.length === 81 ? [...st.v].map(Number) : given.slice();
  let notes = st && Array.isArray(st.n) && st.n.length === 81 ? st.n.slice() : new Array(81).fill(0);
  let sel = -1;
  let noteMode = false;
  const hist = [];

  const grid = makeGrid(ctx.el, 9, 9, { label: ctx.name, cls: 'sudoku', tap: (i) => select(i), nav: (i) => select(i) });
  const pad = h('div', { class: 'pad' });
  const keys = range(9).map((k) => {
    const b = h('button', { class: 'key', type: 'button', 'aria-label': String(k + 1), onclick: () => input(k + 1) }, h('b', {}, String(k + 1)), h('small', {}));
    pad.append(b);
    return b;
  });
  const noteBtn = h('button', {
    class: 'tool',
    type: 'button',
    'aria-pressed': 'false',
    html: icon('pencil') + `<span>${ctx.t('notes')}</span>`,
    onclick: () => {
      noteMode = !noteMode;
      noteBtn.setAttribute('aria-pressed', String(noteMode));
    },
  });
  const eraseBtn = h('button', { class: 'tool', type: 'button', html: icon('erase') + `<span>${ctx.t('erase')}</span>`, onclick: () => input(0) });
  ctx.controls.append(pad, h('div', { class: 'tools' }, noteBtn, eraseBtn));

  const onKey = (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector('dialog[open]')) return;
    if (/^[1-9]$/.test(ev.key)) input(+ev.key);
    else if (ev.key === 'Backspace' || ev.key === 'Delete' || ev.key === '0') input(0);
    else if (ev.key === 'n' || ev.key === 'N') noteBtn.click();
    else return;
    ev.preventDefault();
  };
  window.addEventListener('keydown', onKey);

  function select(i) {
    sel = i;
    paint();
  }
  function snapshot() {
    hist.push([v.slice(), notes.slice()]);
    if (hist.length > 300) hist.shift();
  }
  function clearPeerNotes(i, d) {
    for (const p of PEERS[i]) notes[p] &= ~(1 << d);
  }
  function input(d) {
    if (ctx.done() || sel < 0 || given[sel]) return;
    if (d && noteMode && !v[sel]) {
      snapshot();
      notes[sel] ^= 1 << d;
    } else if (d) {
      if (v[sel] === d) return;
      snapshot();
      v[sel] = d;
      notes[sel] = 0;
      clearPeerNotes(sel, d);
    } else {
      if (!v[sel] && !notes[sel]) return;
      snapshot();
      v[sel] = 0;
      notes[sel] = 0;
    }
    after();
  }
  function after() {
    ctx.move();
    const bad = paint();
    ctx.save({ v: v.join(''), n: notes });
    if (!v.includes(0) && !bad) ctx.win({});
  }
  function paint() {
    let anyBad = false;
    const count = new Array(10).fill(0);
    const sv = sel >= 0 ? v[sel] : 0;
    const peers = sel >= 0 ? new Set(PEERS[sel]) : null;
    grid.cells.forEach((c, i) => {
      const d = v[i];
      count[d]++;
      let bad = false;
      if (d) {
        for (const p of PEERS[i]) {
          if (v[p] === d) {
            bad = true;
            break;
          }
        }
      }
      if (bad) anyBad = true;
      c.className =
        'cell' +
        (given[i] ? ' given' : '') +
        (i === sel ? ' sel' : peers && peers.has(i) ? ' peer' : '') +
        (d && d === sv && i !== sel ? ' same' : '') +
        (bad ? ' bad' : '');
      if (d) c.textContent = d;
      else if (notes[i]) c.innerHTML = '<span class="notes">' + range(9).map((k) => `<i>${(notes[i] >> (k + 1)) & 1 ? k + 1 : ''}</i>`).join('') + '</span>';
      else c.textContent = '';
    });
    keys.forEach((b, k) => {
      const left = 9 - count[k + 1];
      b.lastChild.textContent = left > 0 ? left : '';
      b.classList.toggle('full', left <= 0);
    });
    return anyBad;
  }
  paint();

  return {
    undo() {
      const s = hist.pop();
      if (!s || ctx.done()) return;
      [v, notes] = s;
      ctx.save({ v: v.join(''), n: notes });
      paint();
    },
    restart() {
      v = given.slice();
      notes = new Array(81).fill(0);
      hist.length = 0;
      sel = -1;
      ctx.save({ v: v.join(''), n: notes });
      paint();
    },
    hint() {
      if (ctx.done()) return;
      const i = sel >= 0 && !given[sel] && v[sel] !== sol[sel] ? sel : v.findIndex((d, k) => d !== sol[k]);
      if (i < 0) return;
      ctx.hinted();
      snapshot();
      sel = i;
      v[i] = sol[i];
      notes[i] = 0;
      clearPeerNotes(i, sol[i]);
      after();
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
    },
  };
}
