// A grid of buttons with unified pointer, touch and keyboard handling.
//   tap(i, ev)        primary action on one cell
//   alt(i)            secondary action: right click or long press
//   drag.{start,move,end}  painting across cells
// Arrow keys move focus (roving tabindex) unless keys === false.

import { h } from './dom.js';

export function makeGrid(parent, rows, cols, o = {}) {
  const el = h('div', {
    class: 'grid ' + (o.cls || ''),
    role: 'grid',
    'aria-label': o.label || '',
    style: `--cols:${cols};--rows:${rows}`,
  });
  const cells = [];
  for (let i = 0; i < rows * cols; i++) {
    const c = h('button', {
      class: 'cell',
      type: 'button',
      'data-i': i,
      tabindex: i ? '-1' : '0',
      'aria-label': `${((i / cols) | 0) + 1}:${(i % cols) + 1}`,
    });
    cells.push(c);
    el.append(c);
  }
  parent.append(el);

  const at = (ev) => {
    const n = document.elementFromPoint(ev.clientX, ev.clientY);
    const c = n && n.closest ? n.closest('.cell') : null;
    return c && c.parentNode === el ? +c.dataset.i : -1;
  };
  const focus = (i) => {
    for (const c of cells) c.tabIndex = -1;
    cells[i].tabIndex = 0;
    cells[i].focus({ preventScroll: true });
  };

  let pid = null;
  let from = -1;
  let cur = -1;
  let moved = false;
  let longT = 0;
  let longDone = false;
  let upAt = 0;

  el.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0) return;
    const i = at(ev);
    if (i < 0) return;
    el.classList.add('ptr'); // pointer in use: hide the keyboard focus ring
    pid = ev.pointerId;
    from = cur = i;
    moved = false;
    longDone = false;
    try {
      el.setPointerCapture(pid);
    } catch {}
    focus(i);
    if (o.alt) {
      longT = setTimeout(() => {
        if (!moved && pid != null) {
          longDone = true;
          o.alt(i);
        }
      }, 430);
    }
    if (o.drag) o.drag.start(i);
    ev.preventDefault();
  });
  el.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== pid) return;
    const i = at(ev);
    if (i < 0 || i === cur) return;
    cur = i;
    moved = true;
    clearTimeout(longT);
    if (!longDone && o.drag) o.drag.move(i);
  });
  const end = (ev, cancelled) => {
    if (ev.pointerId !== pid) return;
    clearTimeout(longT);
    pid = null;
    upAt = performance.now();
    if (o.drag) o.drag.end();
    if (!moved && !cancelled && !longDone && o.tap) o.tap(from, ev);
  };
  el.addEventListener('pointerup', (ev) => end(ev, false));
  el.addEventListener('pointercancel', (ev) => end(ev, true));
  // Keyboard (Enter/Space) and assistive tech arrive as click events.
  el.addEventListener('click', (ev) => {
    if (performance.now() - upAt < 500) return;
    const c = ev.target.closest('.cell');
    if (c && o.tap) o.tap(+c.dataset.i, ev);
  });
  el.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    const c = ev.target.closest('.cell');
    if (c && o.alt && !longDone) o.alt(+c.dataset.i);
  });
  el.addEventListener('keydown', () => el.classList.remove('ptr'), true);
  if (o.keys !== false) {
    el.addEventListener('keydown', (ev) => {
      const c = ev.target.closest ? ev.target.closest('.cell') : null;
      if (!c) return;
      const i = +c.dataset.i;
      let r = (i / cols) | 0;
      let k = i % cols;
      if (ev.key === 'ArrowUp') r--;
      else if (ev.key === 'ArrowDown') r++;
      else if (ev.key === 'ArrowLeft') k--;
      else if (ev.key === 'ArrowRight') k++;
      else return;
      ev.preventDefault();
      if (r < 0 || r >= rows || k < 0 || k >= cols) return;
      focus(r * cols + k);
      if (o.nav) o.nav(r * cols + k);
    });
  }
  return { el, cells, focus };
}
