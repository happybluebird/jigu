// Puzzles as plain SVG for paper. Pure string builders with no DOM access,
// so the print page (browser) and scripts/make-pack.mjs (Node) share them.
// One cell is 10 units. Black ink only: every sheet prints on any printer.

const INK = '#111';
const SOFT = '#8a8f98';
const THIN = 0.3;
const THICK = 1.1;
const FONT = 'font-family="Inter, system-ui, -apple-system, \'Segoe UI\', Roboto, \'Helvetica Neue\', Arial, sans-serif"';

const line = (x1, y1, x2, y2, w, c = INK) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="square"/>`;
const text = (x, y, s, size, o = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${o.w || 600}" fill="${o.fill || INK}" text-anchor="${o.anchor || 'middle'}" dominant-baseline="central">${s}</text>`;
const wrap = (w, h, body, pad = 1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}" ${FONT} role="img">${body}</svg>`;

function lattice(n, m, every) {
  let s = '';
  for (let i = 1; i < n; i++) if (!every || i % every) s += line(i * 10, 0, i * 10, m * 10, THIN);
  for (let j = 1; j < m; j++) if (!every || j % every) s += line(0, j * 10, n * 10, j * 10, THIN);
  if (every) {
    for (let i = every; i < n; i += every) s += line(i * 10, 0, i * 10, m * 10, THICK);
    for (let j = every; j < m; j += every) s += line(0, j * 10, n * 10, j * 10, THICK);
  }
  return s + `<rect x="0" y="0" width="${n * 10}" height="${m * 10}" fill="none" stroke="${INK}" stroke-width="${THICK}"/>`;
}

function starPath(cx, cy, r) {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = (Math.PI / 5) * k - Math.PI / 2;
    const rr = k % 2 ? r * 0.45 : r;
    d += `${k ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }
  return `<path d="${d}z" fill="${INK}"/>`;
}

// ---------- one renderer per puzzle ----------
function sudoku(p, solved) {
  let s = '';
  for (let i = 0; i < 81; i++) {
    const x = (i % 9) * 10 + 5;
    const y = Math.floor(i / 9) * 10 + 5.2;
    if (p.g[i] !== '0') s += text(x, y, p.g[i], 6.2, { w: 700 });
    else if (solved) s += text(x, y, p.s[i], 5.4, { w: 500, fill: SOFT });
  }
  return { svg: wrap(90, 90, s + lattice(9, 9, 3)), cells: 9 };
}

function nonogram(p, solved) {
  const n = p.w;
  const step = 5.2;
  const left = Math.max(...p.rows.map((r) => r.length)) * step + 1.5;
  const top = Math.max(...p.cols.map((c) => c.length)) * step + 1.5;
  let s = '';
  p.rows.forEach((r, y) => r.forEach((v, k) => {
    s += text(left - 1.2 - (r.length - 1 - k) * step - step / 2 + 0.6, top + y * 10 + 5.2, v, 4.4);
  }));
  p.cols.forEach((c, x) => c.forEach((v, k) => {
    s += text(left + x * 10 + 5, top - 1.2 - (c.length - 1 - k) * step - step / 2 + 0.8, v, 4.4);
  }));
  let g = '';
  if (solved) for (let i = 0; i < n * n; i++) if (p.s[i] === '1') g += `<rect x="${(i % n) * 10}" y="${Math.floor(i / n) * 10}" width="10" height="10" fill="${INK}"/>`;
  let grid = lattice(n, n, n > 5 ? 5 : 0);
  if (solved) grid = grid.split(`stroke="${INK}" stroke-width="${THIN}"`).join(`stroke="#fff" stroke-width="${THIN}"`);
  return { svg: wrap(left + n * 10, top + n * 10, `${s}<g transform="translate(${left} ${top})">${g}${grid}</g>`), cells: n + left / 10 };
}

function binary(p, solved) {
  const n = p.n;
  let s = '';
  for (let i = 0; i < n * n; i++) {
    const given = p.g[i] !== '.';
    if (!given && !solved) continue;
    const v = given ? p.g[i] : p.s[i];
    const cx = (i % n) * 10 + 5;
    const cy = Math.floor(i / n) * 10 + 5;
    const ink = given ? INK : SOFT;
    s += v === '1' ? `<circle cx="${cx}" cy="${cy}" r="3.3" fill="${ink}"/>` : `<circle cx="${cx}" cy="${cy}" r="2.95" fill="none" stroke="${ink}" stroke-width="0.75"/>`;
  }
  return { svg: wrap(n * 10, n * 10, s + lattice(n, n, 0)), cells: n };
}

const TINTS = ['#ffffff', '#e9ebee', '#d6d9de', '#f4f5f7', '#c6cad1'];
function stars(p, solved) {
  const n = p.n;
  const reg = [...p.r].map(Number);
  // Give touching regions different tints, so regions read at a glance without colour.
  const adj = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < n * n; i++) {
    if (i % n < n - 1 && reg[i] !== reg[i + 1]) { adj[reg[i]].add(reg[i + 1]); adj[reg[i + 1]].add(reg[i]); }
    if (i + n < n * n && reg[i] !== reg[i + n]) { adj[reg[i]].add(reg[i + n]); adj[reg[i + n]].add(reg[i]); }
  }
  const tint = new Array(n).fill(-1);
  for (let r = 0; r < n; r++) {
    const used = new Set([...adj[r]].map((q) => tint[q]));
    let k = 0;
    while (used.has(k) && k < TINTS.length - 1) k++;
    tint[r] = k;
  }
  let s = '';
  for (let i = 0; i < n * n; i++) s += `<rect x="${(i % n) * 10}" y="${Math.floor(i / n) * 10}" width="10" height="10" fill="${TINTS[tint[reg[i]]]}"/>`;
  for (let i = 0; i < n * n; i++) {
    const x = i % n;
    const y = Math.floor(i / n);
    if (x < n - 1) s += line((x + 1) * 10, y * 10, (x + 1) * 10, (y + 1) * 10, reg[i] !== reg[i + 1] ? THICK : THIN, reg[i] !== reg[i + 1] ? INK : SOFT);
    if (y < n - 1) s += line(x * 10, (y + 1) * 10, (x + 1) * 10, (y + 1) * 10, reg[i] !== reg[i + n] ? THICK : THIN, reg[i] !== reg[i + n] ? INK : SOFT);
  }
  s += `<rect x="0" y="0" width="${n * 10}" height="${n * 10}" fill="none" stroke="${INK}" stroke-width="${THICK}"/>`;
  if (solved) p.s.forEach((c, r) => { s += starPath(c * 10 + 5, r * 10 + 5.3, 3.6); });
  return { svg: wrap(n * 10, n * 10, s), cells: n };
}

function path(p, solved) {
  const n = p.n;
  const at = (c) => [(c % n) * 10 + 5, Math.floor(c / n) * 10 + 5];
  let s = '';
  if (solved) s += `<path d="${p.s.map((c, i) => (i ? 'L' : 'M') + at(c).join(' ')).join('')}" fill="none" stroke="${SOFT}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += lattice(n, n, 0);
  for (let i = 0; i < n * n; i++) {
    const x = i % n;
    const y = Math.floor(i / n);
    if (p.wr[i] === '1') s += line((x + 1) * 10, y * 10, (x + 1) * 10, (y + 1) * 10, 1.9);
    if (p.wd[i] === '1') s += line(x * 10, (y + 1) * 10, (x + 1) * 10, (y + 1) * 10, 1.9);
  }
  p.cp.forEach((c, k) => {
    const [x, y] = at(c);
    s += `<circle cx="${x}" cy="${y}" r="3.3" fill="${INK}"/>` + text(x, y + 0.2, k + 1, 4.2, { w: 700, fill: '#fff' });
  });
  return { svg: wrap(n * 10, n * 10, s), cells: n };
}

const DRAW = { sudoku, nonogram, binary, stars, path };

// The puzzles that work with a pencil, in the order they are printed.
export const PAPER_GAMES = ['sudoku', 'binary', 'nonogram', 'stars', 'path'];

// Returns { svg, cells }. `cells` is the width in cells, for sizing on the page.
export function drawPuzzle(game, puzzle, solved = false) {
  return DRAW[game](puzzle, solved);
}

// The rules that still make sense without a screen: the first two lines,
// plus the wall rule for Path (the first sentence of its third line).
export function paperRules(game, rules) {
  const out = rules.slice(0, 2);
  if (game === 'path' && rules[2]) {
    const m = rules[2].match(/^.*?[.。।]/);
    if (m) out.push(m[0].trim());
  }
  return out;
}
