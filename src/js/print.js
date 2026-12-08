// Print page: today's five pencil puzzles on three sheets, with solutions.
// The grids are the same ones the play pages show today, so a puzzle started
// on paper can be checked on screen.

import { $, $$, h, cfg, t } from './core/dom.js';
import { makeRng, dailySeed } from './core/rng.js';
import { ymd, dayLabel, store } from './core/util.js';
import { PAPER_GAMES, drawPuzzle, paperRules } from './core/paper.js';
import { track } from './site.js';

const c = cfg();
const today = ymd();
const papers = $('#papers');
const logo = $('#logoT').innerHTML;
let dateText = today;
try {
  dateText = new Intl.DateTimeFormat(c.tag, { dateStyle: 'long' }).format(new Date());
} catch {}

let level = store.get('printLevel');
if (!c.levels.includes(level)) level = 'medium';
// Large print: one puzzle to a sheet, for classrooms and for readers who want bigger cells.
let big = store.get('printBig') === true;
let mods = null;

function block(game, puzzle) {
  return h(
    'article',
    { class: 'pz', 'data-game': game },
    h(
      'div',
      { class: 'pz-text' },
      h('h2', {}, c.names[game]),
      h('p', { class: 'pz-level' }, t(level)),
      h('ul', {}, paperRules(game, c.paper.rules[game]).map((r) => h('li', {}, r))),
    ),
    h('div', { class: 'pz-art', html: drawPuzzle(game, puzzle).svg }),
  );
}

function sheet(...kids) {
  return h(
    'section',
    { class: 'paper' },
    h('header', { class: 'paper-head' }, h('span', { class: 'paper-logo', html: logo }), h('span', {}, `${dateText}  ${dayLabel(today, c.epoch)}`)),
    ...kids,
    h('footer', { class: 'paper-foot' }, h('span', {}, c.paper.url)),
  );
}

function render() {
  const puzzles = PAPER_GAMES.map((g) => mods[g].generate(makeRng(dailySeed(g, level, today)), level));
  const blocks = PAPER_GAMES.map((g, i) => block(g, puzzles[i]));
  const solutions = h(
    'article',
    { class: 'pz sol' },
    h('div', { class: 'pz-text' }, h('h2', {}, c.paper.solutions)),
    h('div', { class: 'sol-row' }, PAPER_GAMES.map((g, i) => h('figure', {}, h('div', { html: drawPuzzle(g, puzzles[i], true).svg }), h('figcaption', {}, c.names[g])))),
  );
  papers.classList.toggle('one', big);
  $('#plede').textContent = c.paper.lead.split('{pages}').join(big ? 6 : 3);
  if (big) papers.replaceChildren(...blocks.map((b) => sheet(b)), sheet(solutions));
  else papers.replaceChildren(sheet(blocks[0], blocks[1]), sheet(blocks[2], blocks[3]), sheet(blocks[4], solutions));
  $('#printBtn').disabled = false;
}

function setLevel(next) {
  level = next;
  store.set('printLevel', level);
  for (const b of $$('#plevels button')) b.setAttribute('aria-pressed', String(b.dataset.level === level));
  // Let the pressed state paint before the generators run.
  setTimeout(render, 0);
}

for (const b of $$('#plevels button')) b.addEventListener('click', () => setLevel(b.dataset.level));
const bigBtn = $('#bigBtn');
bigBtn.setAttribute('aria-pressed', String(big));
bigBtn.addEventListener('click', () => {
  big = !big;
  store.set('printBig', big);
  bigBtn.setAttribute('aria-pressed', String(big));
  if (mods) render();
});
$('#printBtn').addEventListener('click', () => {
  track('print', { level, large: big });
  window.print();
});
for (const a of $$('[data-pack]')) a.addEventListener('click', () => track('pack', { level }));

Promise.all(PAPER_GAMES.map((g) => import(`./games/${g}.js`))).then((list) => {
  mods = Object.fromEntries(PAPER_GAMES.map((g, i) => [g, list[i]]));
  setLevel(level);
});
