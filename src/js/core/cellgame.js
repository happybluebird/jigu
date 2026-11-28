// Shared engine for puzzles where every cell holds a small integer
// (Stars, Binary, Nonogram): state, undo history, tap/drag painting,
// conflict display and win detection.
//
// o = { rows, cols, label, cls, init(), locked(i), next(v, mode, back), alt(v),
//       paint(v0, mode), check(vals) -> { bad:Set|null, won }, draw(cell, v, i, bad, vals),
//       after(vals, res), hint(vals) -> [i, v] | null, summary(vals) }

import { makeGrid } from './grid.js';

export function cellGame(ctx, o) {
  const N = o.rows * o.cols;
  const saved = ctx.state && typeof ctx.state.v === 'string' && ctx.state.v.length === N;
  let vals = saved ? [...ctx.state.v].map(Number) : o.init();
  let mode = 0;
  let stroke = null;
  const hist = [];
  const locked = (i) => ctx.done() || (o.locked ? o.locked(i) : false);

  const grid = makeGrid(ctx.el, o.rows, o.cols, {
    label: o.label,
    cls: o.cls,
    tap: (i, ev) => {
      if (!locked(i)) commit([[i, o.next(vals[i], mode, !!(ev && ev.shiftKey))]]);
    },
    alt: o.alt
      ? (i) => {
          if (!locked(i)) commit([[i, o.alt(vals[i])]]);
        }
      : null,
    drag: o.paint
      ? {
          start: (i) => {
            stroke = locked(i) ? null : { v0: vals[i], p: o.paint(vals[i], mode), from: i, ch: [] };
          },
          move: (i) => {
            if (!stroke || stroke.p == null) return;
            for (const j of stroke.ch.length ? [i] : [stroke.from, i]) {
              if (vals[j] === stroke.v0 && !locked(j)) {
                stroke.ch.push([j, vals[j]]);
                vals[j] = stroke.p;
              }
            }
            paint();
          },
          end: () => {
            if (stroke && stroke.ch.length) {
              hist.push(stroke.ch);
              after();
            }
            stroke = null;
          },
        }
      : null,
  });

  function paint() {
    const res = o.check(vals);
    grid.cells.forEach((c, i) => o.draw(c, vals[i], i, !!(res.bad && res.bad.has(i)), vals));
    if (o.after) o.after(vals, res);
    return res;
  }
  function after() {
    ctx.move();
    const res = paint();
    ctx.save({ v: vals.join('') });
    if (res.won) ctx.win(o.summary ? o.summary(vals) : {});
  }
  function commit(changes) {
    hist.push(changes.map(([i]) => [i, vals[i]]));
    for (const [i, v] of changes) vals[i] = v;
    after();
  }

  paint();

  return {
    grid,
    setMode: (m) => {
      mode = m;
    },
    undo() {
      const ch = hist.pop();
      if (!ch || ctx.done()) return;
      for (const [i, v] of ch) vals[i] = v;
      ctx.save({ v: vals.join('') });
      paint();
    },
    restart() {
      vals = o.init();
      hist.length = 0;
      ctx.save({ v: vals.join('') });
      paint();
    },
    hint() {
      if (ctx.done() || !o.hint) return;
      const x = o.hint(vals);
      if (!x) return;
      ctx.hinted();
      commit([x]);
      const c = grid.cells[x[0]];
      c.classList.add('hinted');
      setTimeout(() => c.classList.remove('hinted'), 900);
    },
  };
}
