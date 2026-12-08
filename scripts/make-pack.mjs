// Builds the print pack: a puzzle book as one HTML file, and a PDF when Chrome is available.
// No dependencies. The puzzles come from the same generators as the site.
//
//   node scripts/make-pack.mjs
//
// Environment:
//   PACK_SEED=any-text     which puzzles go in. Keep the seed of a book you sell to yourself.
//   PACK_LANG=en           any language in src/locales (rules and labels)
//   PAPER=a4               a4 or letter
//   PACK_VOL=1             volume number on the cover
//   PACK_EDITION=standard  standard (100 puzzles, two per page) or large (60 easier puzzles,
//                          one per page with its rules, for classrooms and large-print readers)
//   OUT=pack               output folder
//   CHROME=/path/to/chrome also write the PDF (Chrome or Chromium, headless)

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import config from '../site.config.mjs';
import { makeRng } from '../src/js/core/rng.js';
import { PAPER_GAMES, drawPuzzle, paperRules } from '../src/js/core/paper.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEED = process.env.PACK_SEED || 'jigu-open-pack';
const LANG = process.env.PACK_LANG || 'en';
const PAPER = (process.env.PAPER || 'a4').toLowerCase() === 'letter' ? 'letter' : 'a4';
const VOL = process.env.PACK_VOL || '1';
const LARGE = process.env.PACK_EDITION === 'large';
const OUT = resolve(ROOT, process.env.OUT || 'pack');
const SITE = (process.env.SITE_URL || config.siteUrl || '').replace(/\/+$/, '');

// How many puzzles of each size go in the book: 100 in the standard edition,
// 60 easier ones in the large edition.
const PLAN = LARGE
  ? {
      sudoku: { easy: 12, medium: 6, hard: 0 },
      binary: { easy: 8, medium: 4, hard: 0 },
      nonogram: { easy: 8, medium: 4, hard: 0 },
      stars: { easy: 8, medium: 0, hard: 0 },
      path: { easy: 8, medium: 2, hard: 0 },
    }
  : {
      sudoku: { easy: 8, medium: 8, hard: 8 },
      binary: { easy: 6, medium: 7, hard: 7 },
      nonogram: { easy: 4, medium: 8, hard: 8 },
      stars: { easy: 6, medium: 6, hard: 6 },
      path: { easy: 6, medium: 6, hard: 6 },
    };
const LEVELS = ['easy', 'medium', 'hard'];

// The few sentences the site does not already have.
const TEXT = {
  en: {
    title: 'Print Pack',
    titleLarge: 'Large Print Pack',
    vol: 'Volume {n}',
    line: 'logic puzzles for a pencil',
    lineLarge: 'large-print logic puzzles, one to a page',
    promise: 'Every puzzle has exactly one solution, checked by a solver. The solutions are at the back.',
    how: 'How to solve',
    solutions: 'Solutions',
    more: 'A new set of puzzles every day, free',
    terms: 'For personal and classroom use. Please do not resell or repost this file.',
  },
  ko: {
    title: '프린트 팩',
    titleLarge: '큰글씨 팩',
    vol: '{n}권',
    line: '연필로 푸는 로직 퍼즐',
    lineLarge: '한 장에 하나씩 푸는 큰글씨 로직 퍼즐',
    promise: '모든 퍼즐의 정답은 하나뿐이며, 풀이 프로그램으로 확인했습니다. 정답은 책 뒤쪽에 있습니다.',
    how: '푸는 법',
    solutions: '정답',
    more: '매일 새 퍼즐이 무료로 올라옵니다',
    terms: '개인과 교실에서 자유롭게 쓰세요. 파일 재판매와 재배포는 삼가 주세요.',
  },
};

const en = JSON.parse(readFileSync(join(ROOT, 'src/locales/en.json'), 'utf8'));
let tr = en;
if (LANG !== 'en') {
  const raw = JSON.parse(readFileSync(join(ROOT, 'src/locales', LANG + '.json'), 'utf8'));
  tr = { ...en, ...raw, ui: { ...en.ui, ...raw.ui }, games: { ...en.games, ...raw.games }, print: { ...en.print, ...raw.print } };
}
const tx = { ...(TEXT[LANG] || TEXT.en) };
if (LARGE) Object.assign(tx, { title: tx.titleLarge, line: tx.lineLarge });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fill = (s, vars) => Object.entries(vars).reduce((a, [k, v]) => a.split(`{${k}}`).join(v), s);

// ---------- puzzles ----------
const mods = {};
for (const g of PAPER_GAMES) mods[g] = await import(pathToFileURL(join(ROOT, 'src/js/games', g + '.js')).href);

const puzzles = [];
const seen = new Set();
for (const g of PAPER_GAMES) {
  for (const lv of LEVELS) {
    for (let i = 0; i < PLAN[g][lv]; i++) {
      let p;
      let key;
      let salt = 0;
      do {
        p = mods[g].generate(makeRng(`${g}|${lv}|pack:${SEED}:${i}:${salt++}`), lv);
        key = g + JSON.stringify(p);
      } while (seen.has(key));
      seen.add(key);
      puzzles.push({ no: puzzles.length + 1, game: g, level: lv, p });
    }
  }
}

// ---------- pages ----------
const LOGO = '<svg class="logo" viewBox="-2 0 152 84" aria-label="Jigu"><g fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 26v38q0 14-12 14"/><path d="M38 26v36"/><circle cx="74" cy="44" r="18"/><path d="M92 26v38q0 14-16 14h-8"/><path d="M112 26v20a16 16 0 0 0 32 0V26"/><path d="M144 26v36"/></g><circle cx="16" cy="9" r="6" fill="currentColor"/><circle cx="38" cy="9" r="6" fill="currentColor"/></svg>';
const shown = SITE.replace(/^https?:\/\//, '');
const pips = (lv) => `<span class="pips">${LEVELS.map((x, i) => `<i${i <= LEVELS.indexOf(lv) ? ' class="on"' : ''}></i>`).join('')}</span>`;
let pageNo = 0;
const page = (cls, body, label = '') => {
  pageNo++;
  return `<section class="page ${cls}">${body}<footer><span>${esc(label)}</span><span>${pageNo > 1 ? pageNo : ''}</span></footer></section>`;
};

const total = puzzles.length;
const counts = PAPER_GAMES.map((g) => `<li><b>${LEVELS.reduce((a, lv) => a + PLAN[g][lv], 0)}</b><span>${esc(tr.games[g].name)}</span></li>`).join('');
const pick = (g, lv) => (puzzles.find((x) => x.game === g && x.level === lv) || puzzles.find((x) => x.game === g)).p;
const sample = PAPER_GAMES.map((g) => drawPuzzle(g, pick(g, 'medium')).svg);
const html = [];

html.push(page('cover', `<div class="cover-top">${LOGO}<span>${esc(fill(tx.vol, { n: VOL }))}</span></div>
<h1><span>${esc(tx.title)}</span><b>${total}</b>${esc(tx.line)}</h1>
<div class="cover-art">${sample.map((s) => `<div>${s}</div>`).join('')}</div>
<div><ul class="cover-counts">${counts}</ul>
<p class="cover-note">${esc(tx.promise)}</p></div>`));

html.push(page('how', `<h2>${esc(tx.how)}</h2>
<div class="how-list">${PAPER_GAMES.map((g) => `<article><div class="how-art">${drawPuzzle(g, pick(g, 'easy'), true).svg}</div><div><h3>${esc(tr.games[g].name)}</h3><ul>${paperRules(g, tr.games[g].rules).map((r) => `<li>${esc(r)}</li>`).join('')}</ul><p><b>${esc(tr.ui.tipLabel)}.</b> ${esc(tr.games[g].tip)}</p></div></article>`).join('')}</div>`, tx.how));

// In the large edition every sheet carries its own rules, so it can be handed out alone.
const rulesOf = (g) => `<ul class="pz-rules">${paperRules(g, tr.games[g].rules).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`;
const block = (x) => `<article class="pz"><header><b>${x.no}</b><span>${esc(tr.games[x.game].name)}</span>${pips(x.level)}<span class="lv">${esc(tr.ui[x.level])}</span></header>${LARGE ? rulesOf(x.game) : ''}<div class="pz-art">${drawPuzzle(x.game, x.p).svg}</div></article>`;
for (const g of PAPER_GAMES) {
  const list = puzzles.filter((x) => x.game === g);
  for (let i = 0; i < list.length; ) {
    // A 15x15 nonogram needs the whole page; everything else shares a page.
    const big = LARGE || (g === 'nonogram' && list[i].level === 'hard');
    const take = big ? 1 : 2;
    const group = list.slice(i, i + take);
    i += take;
    html.push(page(big ? (LARGE ? 'one large' : 'one') : 'two', group.map(block).join(''), tr.games[g].name));
  }
}

for (let i = 0; i < puzzles.length; i += 20) {
  const group = puzzles.slice(i, i + 20);
  html.push(page('answers', `${i === 0 ? `<h2>${esc(tx.solutions)}</h2>` : ''}<div class="answer-grid">${group.map((x) => `<figure><div>${drawPuzzle(x.game, x.p, true).svg}</div><figcaption><b>${x.no}</b> ${esc(tr.games[x.game].name)}</figcaption></figure>`).join('')}</div>`, tx.solutions));
}

html.push(page('back', `<div class="back-body">${LOGO}<p class="back-more">${esc(tx.more)}</p>${shown ? `<p class="back-url">${esc(shown)}</p>` : ''}<p class="back-terms">${esc(tx.terms)}</p></div>`));

const size = PAPER === 'letter' ? ['8.5in', '11in'] : ['210mm', '297mm'];
const doc = `<!doctype html>
<html lang="${tr.meta.tag}" dir="${tr.meta.dir}">
<head>
<meta charset="utf-8">
<title>Jigu ${esc(tx.title)} ${esc(fill(tx.vol, { n: VOL }))}</title>
<style>
@page { size: ${size[0]} ${size[1]}; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font: 400 10.5pt/1.45 Inter, "Noto Sans CJK KR", "Noto Sans CJK JP", "Noto Sans", system-ui, sans-serif; color: #111; background: #fff; }
svg { display: block; }
:lang(ko) { word-break: keep-all; }
.page { position: relative; width: ${size[0]}; height: ${size[1]}; padding: 15mm 17mm 17mm; display: flex; flex-direction: column; break-after: page; overflow: hidden; }
.page:last-child { break-after: auto; }
.page > footer { position: absolute; inset-inline: 17mm; bottom: 9mm; display: flex; justify-content: space-between; font-size: 8.5pt; font-weight: 600; color: #555; }
h2 { font-size: 26pt; line-height: 1.1; letter-spacing: -0.01em; margin-bottom: 8mm; }
.logo { height: 13mm; width: auto; }
.pips { display: inline-flex; gap: 1.2mm; }
.pips i { width: 2.2mm; height: 2.2mm; border-radius: 50%; border: 0.35mm solid #111; }
.pips i.on { background: #111; }

.cover { justify-content: space-between; padding: 20mm 19mm 24mm; }
.cover-top { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 0.7mm solid #111; padding-bottom: 5mm; font-size: 13pt; font-weight: 700; }
.cover h1 { font-size: 30pt; line-height: 1.08; letter-spacing: -0.02em; font-weight: 700; }
.cover h1 span { display: block; font-size: 13pt; letter-spacing: 0; font-weight: 700; }
.cover h1 b { display: block; margin: 1mm 0 3mm -1.5mm; font-size: 150pt; line-height: 0.86; letter-spacing: -0.055em; font-weight: 800; }
.cover-art { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4mm; align-items: end; }
.cover-counts { list-style: none; display: grid; grid-template-columns: repeat(5, 1fr); gap: 4mm; }
.cover-counts li { display: grid; border-top: 0.5mm solid #111; padding-top: 2mm; }
.cover-counts b { font-size: 22pt; line-height: 1.1; font-weight: 800; }
.cover-counts span { font-size: 10pt; font-weight: 600; }
.cover-note { margin-top: 7mm; font-size: 11pt; max-width: 46ch; color: #333; }

.how-list { display: grid; gap: 6.5mm; }
.how-list article { display: grid; grid-template-columns: 34mm 1fr; gap: 7mm; align-items: start; }
.how-list h3 { font-size: 13pt; margin-bottom: 1.5mm; }
.how-list ul { padding-inline-start: 1.1em; display: grid; gap: 0.8mm; }
.how-list p { margin-top: 1.5mm; color: #333; }

.pz { display: flex; flex-direction: column; gap: 3.5mm; flex: 1 1 0; min-height: 0; }
.pz header { display: flex; align-items: center; gap: 3mm; font-size: 11pt; font-weight: 600; }
.pz header b { min-width: 9mm; font-size: 19pt; line-height: 1; font-weight: 800; }
.pz header .pips { margin-inline-start: auto; }
.pz header .lv { font-size: 9pt; color: #444; }
.pz-art { flex: 1 1 0; min-height: 0; display: flex; justify-content: center; }
.pz-art svg { height: 100%; width: auto; max-width: 100%; }
.two { gap: 9mm; padding-bottom: 20mm; }
.one { padding-bottom: 22mm; }
.one .pz-art { align-items: flex-start; }
.one .pz-art svg { width: 100%; height: auto; max-height: 100%; }
.large .pz header { font-size: 15pt; }
.large .pz header b { font-size: 26pt; min-width: 13mm; }
.large .pz header .lv { font-size: 11pt; }
.pz-rules { padding-inline-start: 1.1em; display: grid; gap: 1mm; font-size: 14pt; line-height: 1.4; margin-bottom: 3mm; }
.large .pz-art { justify-content: center; }
.large .pz-art svg { width: 100%; height: auto; max-height: 100%; }

.answer-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5mm 6mm; }
.answer-grid figure { display: grid; gap: 1.2mm; align-content: end; }
.answer-grid figure > div { display: flex; align-items: flex-end; height: 38mm; }
.answer-grid svg { max-height: 38mm; width: 100%; }
.answer-grid figcaption { font-size: 8pt; color: #444; }
.answer-grid figcaption b { color: #111; font-size: 9.5pt; }

.back { justify-content: center; }
.back-body { display: grid; gap: 5mm; justify-items: start; }
.back-more { font-size: 22pt; line-height: 1.15; font-weight: 800; letter-spacing: -0.015em; max-width: 22ch; }
.back-url { font-size: 13pt; font-weight: 700; }
.back-terms { margin-top: 10mm; font-size: 9pt; color: #555; max-width: 52ch; }
</style>
</head>
<body>
${html.join('\n')}
</body>
</html>
`;

mkdirSync(OUT, { recursive: true });
const base = `jigu-${LARGE ? 'large-' : ''}print-pack-vol${VOL}-${LANG}-${PAPER}`;
const file = join(OUT, base + '.html');
writeFileSync(file, doc);
console.log(`${total} puzzles on ${pageNo} pages -> ${file}`);

if (process.env.CHROME) {
  const pdf = join(OUT, base + '.pdf');
  const r = spawnSync(process.env.CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, pathToFileURL(file).href], { stdio: 'pipe' });
  if (r.status === 0) console.log(`PDF -> ${pdf}`);
  else console.log('Chrome could not write the PDF:\n' + String(r.stderr).slice(-400));
} else {
  console.log('Set CHROME=/path/to/chrome to write the PDF, or open the HTML file and print it.');
}
