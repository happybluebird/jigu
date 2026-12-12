// Static site generator. No dependencies: `node scripts/build.mjs`.
// Reads site.config.mjs and src/, writes a complete site to dist/.
//
// Environment:
//   SITE_URL=https://example.com   public address (enables canonical, hreflang, sitemap)
//   LOCALES=en,ko                  build a subset of languages
//   LINK_INDEX=1                   link to ".../index.html" for hosts without directory indexes
//   OUT=dist                       output folder
//   ASSET_VERSION=abc123           pin the asset folder name instead of hashing the sources

import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import config from '../site.config.mjs';
import { icon } from '../src/js/core/icons.js';
import { PAPER_GAMES } from '../src/js/core/paper.js';
import { dotText } from '../src/js/core/dots.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const OUT = resolve(ROOT, process.env.OUT || 'dist');
const IDX = process.env.LINK_INDEX ? 'index.html' : '';
const SITE = (config.siteUrl || '').replace(/\/+$/, '');
const GAMES = ['sudoku', 'stars', 'binary', 'nonogram', 'mines', 'merge', 'path', 'lights'];
const LEVELS = ['easy', 'medium', 'hard'];
const DEF = config.defaultLocale;
const warnings = [];
// Support links may be limited to some languages: { label, url, locales: ['ko'] }.
const supportFor = (L) => (config.monetization.support || []).filter((x) => x && x.url && (!x.locales || x.locales.includes(L)));
// The paid print pack: one offer, or a list with `locales` like the support links.
const packFor = (L) => [].concat(config.monetization.pack || []).filter((x) => x && x.url && (!x.locales || x.locales.includes(L)))[0];

// ---------- helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const fill = (s, vars) => Object.entries(vars).reduce((a, [k, v]) => a.split(`{${k}}`).join(v), s);
function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}
function write(path, content) {
  const p = join(OUT, path);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}
function merge(base, over) {
  if (Array.isArray(base)) return Array.isArray(over) && over.length ? over : base;
  if (base && typeof base === 'object') {
    const out = {};
    for (const k of Object.keys(base)) out[k] = over && k in over ? merge(base[k], over[k]) : base[k];
    return out;
  }
  return over == null || over === '' ? base : over;
}

// ---------- strings ----------
const en = JSON.parse(readFileSync(join(SRC, 'locales', 'en.json'), 'utf8'));
const wanted = (process.env.LOCALES ? process.env.LOCALES.split(',') : config.locales).filter(Boolean);
const LOCALES = [];
const T = {};
for (const code of wanted) {
  const file = join(SRC, 'locales', code + '.json');
  if (!existsSync(file)) {
    warnings.push(`locale "${code}" has no file in src/locales and was skipped`);
    continue;
  }
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  T[code] = code === 'en' ? en : merge(en, raw);
  // Strategy guides are optional per language: no English fallback inside a translated page.
  if (code !== 'en') for (const g of GAMES) if (!raw.games?.[g]?.guide) delete T[code].games[g].guide;
  LOCALES.push(code);
}
if (!LOCALES.includes(DEF)) throw new Error(`default locale "${DEF}" is not being built`);

// ---------- assets: copied into a folder named after their content hash ----------
const assetFiles = [...walk(join(SRC, 'js')), ...walk(join(SRC, 'css'))];
const hash = createHash('sha1');
for (const f of assetFiles) hash.update(relative(SRC, f)).update(readFileSync(f));
const V = process.env.ASSET_VERSION || hash.digest('hex').slice(0, 10);
const A = `a/${V}/`;

rmSync(OUT, { recursive: true, force: true });
for (const f of assetFiles) {
  const to = join(OUT, A, relative(SRC, f));
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(f, to);
}
for (const f of walk(join(SRC, 'static'))) {
  const to = join(OUT, relative(join(SRC, 'static'), f));
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(f, to);
}

// ---------- artwork ----------
const LOGO = `<svg class="logo" viewBox="-2 0 152 84" role="img" aria-label="${esc(config.name)}"><g fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 26v38q0 14-12 14"/><path d="M38 26v36"/><circle cx="74" cy="44" r="18"/><path d="M92 26v38q0 14-16 14h-8"/><path d="M112 26v20a16 16 0 0 0 32 0V26"/><path d="M144 26v36"/></g><circle cx="16" cy="9" r="6" fill="currentColor"/><circle class="sun" cx="38" cy="9" r="6"/></svg>`;
const star = (cx, cy, r) => {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = (Math.PI / 5) * k - Math.PI / 2;
    const rr = k % 2 ? r * 0.45 : r;
    d += `${k ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }
  return `<path class="s" d="${d}z"/>`;
};
const frame = '<rect class="l" x="5" y="5" width="38" height="38" rx="4"/>';
const GLYPH = {
  sudoku: `${frame}<path class="l" d="M17.7 5v38M30.3 5v38M5 17.7h38M5 30.3h38"/><rect class="s" x="19.6" y="19.6" width="8.8" height="8.8" rx="1"/><text x="11.3" y="15.3">5</text><text x="36.7" y="15.3">3</text><text x="11.3" y="40.6">9</text>`,
  stars: `${frame}<path class="l" d="M5 22h14v-9h11v18h13"/>${star(13, 13.5, 5.5)}${star(35.5, 37, 5.5)}`,
  binary: [[1, 2, 1], [2, 1, 2], [1, 1, 2]].map((row, y) => row.map((v, x) => (v === 1 ? `<circle class="s" cx="${12 + x * 12}" cy="${12 + y * 12}" r="5"/>` : `<circle class="l" cx="${12 + x * 12}" cy="${12 + y * 12}" r="3.8"/>`)).join('')).join(''),
  nonogram: ['01110', '11111', '10101', '11111', '01010'].map((row, y) => [...row].map((v, x) => (v === '1' ? `<rect class="f" x="${6.5 + x * 7}" y="${6.5 + y * 7}" width="6.4" height="6.4" rx="1"/>` : '')).join('')).join(''),
  mines: `<path class="l" d="M24 9v32M8 25h32M12.7 13.7l22.6 22.6M35.3 13.7 12.7 36.3"/><circle class="f" cx="24" cy="25" r="10.5"/><circle class="s" cx="20.2" cy="21.2" r="3"/>`,
  merge: `<rect class="l" x="5" y="15" width="17" height="17" rx="3.5"/><rect class="s" x="26" y="15" width="17" height="17" rx="3.5"/><text x="13.5" y="27.6">2</text><text x="34.5" y="27.6" style="fill:#0c1b33">4</text>`,
  path: `<path class="p" d="M10 38V10h14v28h14V10"/><circle class="f" cx="10" cy="38" r="4.6"/><circle class="f" cx="38" cy="10" r="4.6"/>`,
  lights: [0, 1, 2].map((y) => [0, 1, 2].map((x) => (x === 1 || y === 1 ? `<circle class="s" cx="${12 + x * 12}" cy="${12 + y * 12}" r="5"/>` : `<circle class="l" cx="${12 + x * 12}" cy="${12 + y * 12}" r="3.8"/>`)).join('')).join(''),
};
const glyph = (g) => `<svg class="glyph" viewBox="0 0 48 48" aria-hidden="true">${GLYPH[g]}</svg>`;

// ---------- page shell ----------
const ldir = (L) => (L === DEF ? '' : L + '/');
function shell(p) {
  // p: { L, path, page, game, title, desc, body, scripts, alt (page exists in every language), ld }
  const tr = T[p.L];
  const depth = (p.L === DEF ? 0 : 1) + (p.path ? p.path.split('/').filter(Boolean).length : 0);
  const root = depth ? '../'.repeat(depth) : './';
  const to = (L, path = '') => root + ldir(L) + path + IDX;
  const abs = (L, path = '') => `${SITE}/${ldir(L)}${path}`;
  const mon = config.monetization;
  const cfg = {
    v: V, name: config.name, siteUrl: SITE, root, ldir: ldir(p.L), path: p.path, idx: IDX, page: p.page, game: p.game || null,
    locale: p.L, tag: tr.meta.tag, defaultLocale: DEF, epoch: config.epoch, games: GAMES, levels: LEVELS,
    names: Object.fromEntries(GAMES.map((g) => [g, tr.games[g].name])),
    locales: LOCALES.map((L) => [L, T[L].meta.name, T[L].meta.tag, T[L].meta.hint]),
    ui: tr.ui,
    mon: { adsense: mon.adsense, sponsor: mon.sponsor, openSlot: mon.openSlot, support: supportFor(p.L) },
    analytics: config.analytics,
    ...(p.extra || {}),
  };
  const head = [];
  if (SITE) {
    head.push(`<link rel="canonical" href="${abs(p.L, p.path)}">`);
    if (p.alt) {
      for (const L of LOCALES) head.push(`<link rel="alternate" hreflang="${T[L].meta.tag}" href="${abs(L, p.path)}">`);
      head.push(`<link rel="alternate" hreflang="x-default" href="${abs(DEF, p.path)}">`);
    }
    head.push(`<meta property="og:url" content="${abs(p.L, p.path)}">`, `<meta property="og:image" content="${SITE}/og.png">`, `<meta name="twitter:image" content="${SITE}/og.png">`);
  }
  const v = config.verification || {};
  if (v.google) head.push(`<meta name="google-site-verification" content="${esc(v.google)}">`);
  if (v.bing) head.push(`<meta name="msvalidate.01" content="${esc(v.bing)}">`);
  if (v.naver) head.push(`<meta name="naver-site-verification" content="${esc(v.naver)}">`);
  if (p.ld) head.push(`<script type="application/ld+json">${json(p.ld)}</script>`);
  if (p.noindex) head.push('<meta name="robots" content="noindex">');

  const langMenu = LOCALES.map((L) => `<a href="${to(L, p.alt ? p.path : '')}" lang="${T[L].meta.tag}" hreflang="${T[L].meta.tag}" data-lang="${L}"${L === p.L ? ' aria-current="true"' : ''}>${esc(T[L].meta.name)}</a>`).join('');
  const support = supportFor(p.L)[0];
  const foot = [
    `<a href="${to(p.L, 'about/')}">${esc(tr.ui.about)}</a>`,
    `<a href="${to(p.L, 'print/')}">${esc(tr.print.h1)}</a>`,
    `<a href="${to(DEF, 'sponsor/')}">${esc(tr.ui.sponsor)}</a>`,
    `<a href="${to(DEF, 'privacy/')}">${esc(tr.ui.privacy)}</a>`,
    config.repo ? `<a href="${esc(config.repo)}" rel="noopener">${esc(tr.ui.source)}</a>` : '',
    config.repo && p.L !== 'en' ? `<a href="${esc(config.repo)}/blob/main/src/locales/${p.L}.json" rel="noopener">${esc(tr.ui.translate)}</a>` : '',
    support ? `<a href="${esc(support.url)}" rel="noopener">${esc(tr.ui.support)}</a>` : '',
  ].filter(Boolean).join('');

  return `<!doctype html>
<html lang="${tr.meta.tag}" dir="${tr.meta.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(config.name)}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f8f9fa" media="(prefers-color-scheme: light)">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="${esc(config.name)}">
<meta name="theme-color" content="#0b1937" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${root}icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="${root}icons/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="${root}icons/apple-touch-icon.png">
<link rel="manifest" href="${root}${ldir(p.L)}manifest.webmanifest">
${head.join('\n')}
<script>try{var m=JSON.parse(localStorage.getItem("jigu:theme"));if(m)document.documentElement.dataset.theme=m}catch(e){}</script>
<link rel="stylesheet" href="${root}${A}css/app.css">
<link rel="modulepreload" href="${root}${A}js/site.js">
</head>
<body>
<a class="skip" href="#main">${esc(tr.ui.skip)}</a>
<header class="top wrap">
<a class="brand" href="${to(p.L)}">${LOGO}</a>
<nav class="top-nav" aria-label="${esc(config.name)}">
<span class="streak" id="streak" hidden>${icon('flame')}<b>0</b></span>
<button class="iconbtn" id="installBtn" type="button" data-install hidden aria-label="${esc(tr.ui.install)}" title="${esc(tr.ui.install)}">${icon('install')}</button>
<button class="iconbtn" id="themeBtn" type="button" aria-label="${esc(tr.ui.theme)}">${icon('theme')}</button>
<details class="menu"><summary class="iconbtn" aria-label="${esc(tr.ui.language)}">${icon('globe')}<span>${esc(tr.meta.name)}</span></summary><div class="menu-list">${langMenu}</div></details>
</nav>
</header>
<div class="lang-hint" id="langHint" hidden></div>
<main id="main" class="wrap">
${p.body}
</main>
<footer class="foot wrap">
<nav aria-label="${esc(tr.ui.about)}">${foot}</nav>
<nav class="langs" aria-label="${esc(tr.ui.language)}">${langMenu}</nav>
<small>© ${config.epoch.slice(0, 4)} ${esc(config.name)}. ${esc(tr.ui.license)}</small>
</footer>
<nav class="dock" aria-label="${esc(tr.ui.more)}"><a href="${to(p.L)}"${p.page === 'home' ? ' aria-current="page"' : ''} aria-label="${esc(tr.ui.home)}">${icon('home')}</a>${GAMES.map((g) => `<a href="${to(p.L, g + '/')}"${p.game === g ? ' aria-current="page"' : ''} aria-label="${esc(tr.games[g].name)}">${glyph(g)}</a>`).join('')}</nav>
<div class="sheet" id="iosHint" role="status" hidden><span>${icon('share')}</span><p>${esc(tr.ui.installIos)}</p><button class="iconbtn" type="button" aria-label="${esc(tr.ui.close)}">×</button></div>
<p class="embed-bar"><a href="${SITE ? abs(p.L) : to(p.L)}" target="_blank" rel="noopener">${esc(tr.ui.embedMore)}</a></p>
<script id="cfg" type="application/json">${json(cfg)}</script>
<script type="module" src="${root}${A}js/site.js"></script>
${(p.scripts || []).map((s) => `<script type="module" src="${root}${A}js/${s}"></script>`).join('\n')}
</body>
</html>
`;
}

const card = (L, g, to, withPips) => {
  const gm = T[L].games[g];
  return `<li><a class="gcard" href="${to(L, g + '/')}" data-game="${g}">${glyph(g)}<b>${esc(gm.name)}</b><small>${esc(gm.tag)}</small>${withPips ? '<span class="pips" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</a></li>`;
};
const linker = (L, path) => {
  const depth = (L === DEF ? 0 : 1) + (path ? 1 : 0);
  const root = depth ? '../'.repeat(depth) : './';
  return (L2, p2 = '') => root + ldir(L2) + p2 + IDX;
};

// ---------- pages ----------
function home(L) {
  const tr = T[L];
  const to = linker(L, '');
  const body = `<section class="hero">
<div class="hero-map" id="map">
<div class="city-strip" hidden><span id="cityName" dir="auto"></span><bdi id="cityCount" dir="ltr"></bdi></div>
<div class="map-stage" aria-hidden="true"><canvas></canvas><div class="map-line" id="mapLine" hidden><span class="dotnum old"></span><span class="dotnum new"></span></div></div>
<div class="readout" aria-hidden="true"><span class="dotnum dayno" id="dayNo"></span><span class="count"><span>${esc(tr.ui.nextIn)}</span><span class="dotnum" id="countdown"></span></span></div>
<p class="map-note">${esc(tr.site.mapNote)}</p>
</div>
<div class="hero-text">
<h1>${esc(tr.site.h1)}</h1>
<p class="lede">${esc(tr.site.sub)}</p>
<div class="city-album" hidden>
<div id="postcard" aria-live="polite" aria-atomic="true"></div>
<div class="city-nav" dir="ltr">
<button id="cityPrev" type="button" class="iconbtn" aria-label="${esc(tr.ui.prevCity)}">${icon('left')}</button>
<span id="cityIndex"></span>
<button id="previewLight" type="button" aria-pressed="false">${icon('theme')} ${esc(tr.ui.previewLight)}</button>
<button id="cityNext" type="button" class="iconbtn" aria-label="${esc(tr.ui.nextCity)}">${icon('right')}</button>
</div></div>
<div class="hero-actions"><a class="btn primary" id="cta" href="#today">${esc(tr.site.cta)}</a><span id="nextStop" hidden></span><button class="btn" type="button" data-install hidden>${icon('install')}<span>${esc(tr.ui.install)}</span></button></div>

</div>
</section>
<section class="today" id="today">
<div class="today-head"><h2>${esc(tr.site.today)}</h2><p id="progressText"></p></div>
<div class="dial" id="dial" aria-hidden="true">${'<i></i>'.repeat(GAMES.length * LEVELS.length)}</div>
<ul class="cards">${GAMES.map((g) => card(L, g, to, true)).join('')}</ul>
<p class="print-link"><a href="${to(L, 'print/')}">${icon('print')}<span>${esc(tr.print.h1)}</span></a></p>
</section>
<section class="facts">
<h2>${esc(tr.site.factsTitle)}</h2>
<div class="facts-list">${[1, 2, 3].map((n) => `<div><h3>${esc(tr.site['f' + n + 't'])}</h3><p>${esc(tr.site['f' + n])}</p></div>`).join('')}</div>
</section>
<aside class="sponsor" data-sponsor hidden></aside>
<div class="ad" data-ad="home" hidden></div>`;
  return shell({
    L, path: '', page: 'home', alt: true, title: tr.site.title, desc: tr.site.desc, body, scripts: ['home.js'],
    ld: { '@context': 'https://schema.org', '@type': 'WebSite', name: config.name, description: tr.site.desc, inLanguage: tr.meta.tag, ...(SITE ? { url: `${SITE}/${ldir(L)}` } : {}) },
  });
}

function gamePage(L, g) {
  const tr = T[L];
  const gm = tr.games[g];
  const to = linker(L, g + '/');
  const title = `${fill(tr.ui.gameTitle, { name: gm.name })} | ${config.name}`;
  const desc = `${gm.tag} ${tr.ui.gameDesc}`;
  const levels = LEVELS.map((lv, i) => `<button type="button" data-level="${lv}" aria-pressed="false"><span class="pips" aria-hidden="true">${[0, 1, 2].map((k) => `<i${k <= i ? ' class="on"' : ''}></i>`).join('')}</span><span>${esc(tr.ui[lv])}</span></button>`).join('');
  const guide = gm.guide ? `<section class="guide"><h2>${esc(fill(tr.ui.guideTitle, { name: gm.name }))}</h2>${gm.guide.map(([h, t]) => `<h3>${esc(h)}</h3><p>${esc(t)}</p>`).join('')}</section>` : '';
  const body = `<div class="gamepage">
<section class="play" id="play">
<div class="play-head"><h1>${esc(gm.name)}</h1><div class="seg modes"><button type="button" id="modeDaily" aria-pressed="true">${esc(tr.ui.daily)}</button><button type="button" id="modePractice" aria-pressed="false">${icon('loop')}${esc(tr.ui.practice)}</button></div></div>
<div class="play-bar">
<div class="daynav" id="dayNav"><button class="iconbtn" type="button" id="prevDay" aria-label="${esc(tr.ui.prevDay)}">${icon('left')}</button><div class="daylabel"><span class="dotnum" id="dayNum"></span><time id="dayDate"></time></div><button class="iconbtn" type="button" id="nextDay" aria-label="${esc(tr.ui.nextDay)}">${icon('right')}</button></div>
<div class="practice-bar" id="practiceBar" hidden><button class="btn" type="button" id="newPuzzle">${esc(tr.ui.newPuzzle)}</button><button class="btn" type="button" id="challenge">${icon('share')}<span>${esc(tr.ui.challenge)}</span></button></div>
<div class="seg" id="levels">${levels}</div>
</div>
<div class="hud"><span class="timer" id="timer">0:00</span><span class="stat" id="stat"></span><span class="hud-btns"><button class="iconbtn" type="button" id="undoBtn" aria-label="${esc(tr.ui.undo)}" title="${esc(tr.ui.undo)}">${icon('undo')}</button><button class="iconbtn" type="button" id="hintBtn" aria-label="${esc(tr.ui.hint)}" title="${esc(tr.ui.hint)}">${icon('hint')}</button><button class="iconbtn" type="button" id="restartBtn" aria-label="${esc(tr.ui.restart)}" title="${esc(tr.ui.restart)}">${icon('restart')}</button><a class="iconbtn" href="#howto" aria-label="${esc(tr.ui.howTo)}" title="${esc(tr.ui.howTo)}">${icon('help')}</a></span></div>
<div class="board" id="board"><p class="building">${esc(tr.ui.building)}</p></div>
<div class="controls" id="controls"></div>
<div class="result" id="result" hidden></div>
<noscript><p>JavaScript is needed to play.</p></noscript>
</section>
<div class="side">
<section class="howto" id="howto"><h2>${esc(tr.ui.howTo)}</h2><ul class="rules">${gm.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><p class="tip"><b>${esc(tr.ui.tipLabel)}.</b> ${esc(gm.tip)}</p></section>
${guide}
<aside class="sponsor" data-sponsor hidden></aside>
<section class="more"><h2>${esc(tr.ui.more)}</h2><ul class="cards">${GAMES.filter((x) => x !== g).map((x) => card(L, x, to, false)).join('')}</ul></section>
</div>
<div class="ad" data-ad="game" hidden></div>
</div>
<dialog id="winDlg" class="win" aria-labelledby="winT"><button class="iconbtn win-close" type="button" aria-label="${esc(tr.ui.close)}">×</button><div class="win-body"></div></dialog>`;
  return shell({
    L, path: g + '/', page: 'game', game: g, alt: true, title, desc, body, scripts: ['game.js'],
    ld: {
      '@context': 'https://schema.org', '@type': 'WebApplication', name: `${gm.name} | ${config.name}`, description: desc, applicationCategory: 'GameApplication',
      operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, inLanguage: tr.meta.tag,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, ...(SITE ? { url: `${SITE}/${ldir(L)}${g}/` } : {}),
    },
  });
}

function printPage(L) {
  const tr = T[L];
  const sup = supportFor(L)[0];
  const names = PAPER_GAMES.map((g) => tr.games[g].name).join(', ');
  const levels = LEVELS.map((lv, i) => `<button type="button" data-level="${lv}" aria-pressed="false"><span class="pips" aria-hidden="true">${[0, 1, 2].map((k) => `<i${k <= i ? ' class="on"' : ''}></i>`).join('')}</span><span>${esc(tr.ui[lv])}</span></button>`).join('');
  const offer = packFor(L);
  const pack = offer ? `<p><a class="btn" href="${esc(offer.url)}" target="_blank" rel="noopener" data-pack>${icon('grid')}<span>${esc(tr.print.pack)}</span>${offer.price ? `<b>${esc(offer.price)}</b>` : ''}</a></p>` : '';
  const body = `<div class="printpage">
<section class="print-ui">
<h1>${esc(tr.print.h1)}</h1>
<p class="lede" id="plede">${esc(fill(tr.print.lead, { pages: 3 }))}</p>
<div class="print-actions"><div class="seg" id="plevels">${levels}</div><button class="btn" type="button" id="bigBtn" aria-pressed="false">${icon('zoom')}<span>${esc(tr.ui.large)}</span></button><button class="btn primary" type="button" id="printBtn" disabled>${icon('print')}<span>${esc(tr.ui.print)}</span></button></div>
${pack}${sup ? `<p><a class="win-support" href="${esc(sup.url)}" target="_blank" rel="noopener">${icon('heart')}<span>${esc(tr.ui.support)}</span></a></p>` : ''}
</section>
<div class="papers" id="papers"><p class="building">${esc(tr.ui.building)}</p></div>
<template id="logoT">${LOGO}</template>
<noscript><p>JavaScript is needed to build the puzzles.</p></noscript>
</div>`;
  const shown = (SITE || '').replace(/^https?:\/\//, '') + (SITE ? '/' + ldir(L) : '');
  return shell({
    L, path: 'print/', page: 'print', alt: true, title: `${tr.print.title} | ${config.name}`, desc: fill(tr.print.desc, { games: names }), body, scripts: ['print.js'],
    extra: { paper: { rules: Object.fromEntries(PAPER_GAMES.map((g) => [g, tr.games[g].rules])), solutions: tr.print.solutions, lead: tr.print.lead, url: shown.replace(/\/$/, '') || config.name } },
  });
}

function about(L) {
  const tr = T[L];
  const to = linker(L, 'about/');
  const body = `<article class="page prose"><h1>${esc(tr.about.title)}</h1>${tr.about.p.map((x) => `<p>${esc(x)}</p>`).join('')}<p><a class="btn primary" href="${to(L)}">${esc(tr.site.cta)}</a></p></article>`;
  return shell({ L, path: 'about/', page: 'about', alt: true, title: `${tr.about.title} | ${config.name}`, desc: tr.about.p[0], body });
}

function privacy() {
  const an = config.analytics || {};
  const tool = an.cloudflare ? 'Cloudflare Web Analytics' : an.plausible ? 'Plausible Analytics' : an.goatcounter ? 'GoatCounter' : an.ga4 ? 'Google Analytics' : '';
  const ads = config.monetization.adsense.client;
  const body = `<article class="page prose"><h1>Privacy</h1>
<p>${esc(config.name)} is built to work without knowing who you are.</p>
<h2>What is stored</h2>
<p>Your progress, times, streak, theme and language are saved in your browser's local storage. This data stays on your device. Clearing the site data in your browser deletes it.</p>
<h2>Accounts</h2>
<p>There are none. ${esc(config.name)} does not ask for your name, email address or any other personal details.</p>
<h2>Visitor statistics</h2>
<p>${tool ? `${esc(config.name)} counts page views with ${tool}${an.ga4 ? ', which sets cookies and processes data as described in Google\'s privacy policy' : ', which works without cookies and does not build visitor profiles'}.` : `${esc(config.name)} does not run visitor analytics.`}</p>
<h2>Advertising</h2>
<p>${ads ? `${esc(config.name)} shows ads served by Google AdSense. Google and its partners use cookies to serve ads based on your visits to this and other websites. You can switch off personalised advertising in <a href="https://adssettings.google.com/">Google's Ads Settings</a> and read <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites that use its services</a>. Visitors in the European Economic Area, the United Kingdom and Switzerland are asked for consent before personalised ads are shown.` : `${esc(config.name)} currently shows no third-party ads.`}</p>
<h2>Sponsors and outside links</h2>
<p>Sponsor and support links lead to other websites, which have their own privacy policies.</p>
<h2>Hosting</h2>
<p>The site is delivered as static files. Like any web host, the hosting provider processes technical data such as your IP address in order to send you the pages.</p>
<h2>Contact</h2>
<p>${config.contactEmail ? `Questions about this policy: <a href="mailto:${esc(config.contactEmail)}">${esc(config.contactEmail)}</a>.` : config.repo ? `Questions about this policy can be raised on <a href="${esc(config.repo)}/issues">GitHub</a>.` : 'Questions about this policy can be sent to the site owner.'}</p>
</article>`;
  return shell({ L: DEF, path: 'privacy/', page: 'privacy', title: `Privacy | ${config.name}`, desc: `How ${config.name} handles data: progress stays in your browser, and there are no accounts.`, body });
}

function sponsor() {
  const names = LOCALES.map((L) => T[L].meta.name).join(', ');
  const site = SITE || 'https://YOUR-SITE';
  const contact = config.contactEmail
    ? `<p>Write to <a href="mailto:${esc(config.contactEmail)}?subject=${encodeURIComponent(config.name + ' sponsorship')}">${esc(config.contactEmail)}</a> (${esc(config.contactEmail)}). Offers in any language are welcome; replies come in English or Korean.</p>`
    : config.repo
      ? `<p>Open an issue or a discussion on <a href="${esc(config.repo)}">GitHub</a>.</p>`
      : '<p>Contact details will be added here.</p>';
  const body = `<article class="page prose"><h1>Sponsor ${esc(config.name)}</h1>
<p>${esc(config.name)} is a free daily puzzle site in ${LOCALES.length} languages. Its puzzles use digits, colours and shapes, so the same 24 puzzles reach players in every country. One sponsor at a time appears beside them, worldwide.</p>
<h2>What a sponsor gets</h2>
<ul>
<li>Your name, link and one line of text on the home page and on all eight puzzle pages, in every language edition.</li>
<li>A plain text placement. No tracking scripts, no pop-ups, nothing on top of the board.</li>
<li>Your logo and link in the project README on GitHub for the sponsored period.</li>
</ul>
<h2>Who plays</h2>
<p>People who solve a logic puzzle every day: students, engineers, teachers and commuters. Editions: ${esc(names)}. Current visitor figures are shared on request.</p>
<h2>Other ways to work together</h2>
<ul>
<li><b>Embed a puzzle.</b> Any page works inside a frame, free of charge: <code>&lt;iframe src="${esc(site)}/sudoku/?embed=1" width="420" height="640"&gt;&lt;/iframe&gt;</code></li>
<li><b>Game portals and publishers.</b> We are open to distribution and revenue-share agreements for the eight games.</li>
<li><b>Custom builds.</b> The code is MIT licensed. For branded editions or exclusive puzzle sets, get in touch.</li>
</ul>
<h2>Contact</h2>
${contact}
</article>`;
  return shell({ L: DEF, path: 'sponsor/', page: 'sponsor', title: `Sponsor ${config.name}: reach daily puzzle solvers worldwide`, desc: `Sponsor ${config.name}, a free daily logic puzzle site in ${LOCALES.length} languages. One sponsor at a time, shown beside every puzzle.`, body });
}

// ---------- write everything ----------
let pages = 0;
const urls = [];
for (const L of LOCALES) {
  write(`${ldir(L)}index.html`, home(L));
  urls.push(['', true, L]);
  for (const g of GAMES) {
    write(`${ldir(L)}${g}/index.html`, gamePage(L, g));
    urls.push([g + '/', true, L]);
  }
  write(`${ldir(L)}about/index.html`, about(L));
  urls.push(['about/', true, L]);
  write(`${ldir(L)}print/index.html`, printPage(L));
  urls.push(['print/', true, L]);
  pages += GAMES.length + 3;
  const tr = T[L];
  const up = L === DEF ? '' : '../';
  write(`${ldir(L)}manifest.webmanifest`, JSON.stringify({
    name: config.name, short_name: config.name, description: tr.site.desc, lang: tr.meta.tag, dir: tr.meta.dir,
    id: './', start_url: './' + IDX, scope: L === DEF ? './' : '../', display: 'standalone', orientation: 'portrait', categories: ['games', 'puzzle'], background_color: '#0b1937', theme_color: '#0b1937',
    shortcuts: GAMES.slice(0, 4).map((g) => ({ name: tr.games[g].name, url: `./${g}/${IDX}`, icons: [{ src: `${up}icons/icon-192.png`, sizes: '192x192' }] })),
    icons: [
      { src: `${up}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${up}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${up}icons/icon-maskable.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }));
}
write('privacy/index.html', privacy());
write('sponsor/index.html', sponsor());
urls.push(['privacy/', false, DEF], ['sponsor/', false, DEF]);
pages += 2;

const homeUrl = SITE ? SITE + '/' : '/';
// 404: one page for every language. GitHub Pages serves it for any missing path, so it
// reads the language from the path (or the browser) and swaps the text in place.
{
  const lost = Object.fromEntries(LOCALES.map((L) => [L, { t: T[L].ui.lostTitle, d: T[L].ui.lostText, c: T[L].ui.lostCta, dir: T[L].meta.dir, tag: T[L].meta.tag, home: (SITE ? SITE + '/' : '/') + ldir(L) }]));
  const base = SITE ? new URL(SITE).pathname.replace(/\/+$/, '') : '';
  const en404 = lost[DEF];
  write('404.html', `<!doctype html><html lang="${en404.tag}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404 | ${esc(config.name)}</title><meta name="robots" content="noindex"><meta name="theme-color" content="#0b1937"><style>
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;background:#0b1937;color:#f8f9fa;font:17px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Apple SD Gothic Neo","Malgun Gothic","Hiragino Sans","PingFang SC","Microsoft YaHei",sans-serif;text-align:center;padding:24px}
main{display:grid;gap:14px;justify-items:center;max-width:32ch}
.dots{width:min(220px,56vw);height:auto;fill:#fcc419}.dots .off{fill:#203f68}
h1{margin:10px 0 0;font-size:1.6rem;line-height:1.2}p{margin:0;color:#ced4da}
a{margin-top:10px;display:inline-block;padding:12px 22px;border-radius:999px;background:#fcc419;color:#0b1937;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #f8f9fa;outline-offset:3px}
</style></head><body><main>${dotText('404', { ghost: true })}<h1 id="t">${esc(en404.t)}</h1><p id="d">${esc(en404.d)}</p><a id="c" href="${en404.home}">${esc(en404.c)}</a></main>
<script>(function(){var S=${JSON.stringify(lost).replace(/</g, '\\u003c')},B=${JSON.stringify(base)};
var p=location.pathname;if(B&&p.indexOf(B)===0)p=p.slice(B.length);var seg=p.split('/')[1]||'',L=S[seg]&&seg!==${JSON.stringify(DEF)}?seg:'';
if(!L){var ls=navigator.languages||[navigator.language||''];for(var i=0;i<ls.length&&!L;i++){var x=String(ls[i]).toLowerCase();
if(x.indexOf('zh')===0)L=/tw|hk|mo|hant/.test(x)?'zh-hant':'zh-hans';else if(S[x.split('-')[0]])L=x.split('-')[0];}}
var s=S[L]||S[${JSON.stringify(DEF)}],r=document.documentElement;r.lang=s.tag;r.dir=s.dir;
document.getElementById('t').textContent=s.t;document.getElementById('d').textContent=s.d;var c=document.getElementById('c');c.textContent=s.c;c.href=s.home;})();</script>
</body></html>`);
}

if (SITE) {
  const entries = urls.map(([path, alt, L]) => {
    const links = alt ? LOCALES.map((x) => `<xhtml:link rel="alternate" hreflang="${T[x].meta.tag}" href="${SITE}/${ldir(x)}${path}"/>`).join('') : '';
    return `<url><loc>${SITE}/${ldir(L)}${path}</loc>${links}<changefreq>${path === 'privacy/' || path === 'sponsor/' || path === 'about/' ? 'monthly' : 'daily'}</changefreq></url>`;
  });
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  // IndexNow: the key file proves ownership, and the workflow posts indexnow.json after each deploy.
  const inKey = String(config.indexNow || '');
  if (/^[A-Za-z0-9-]{8,128}$/.test(inKey)) {
    write(`${inKey}.txt`, inKey);
    write('indexnow.json', JSON.stringify({ host: new URL(SITE).host, key: inKey, keyLocation: `${SITE}/${inKey}.txt`, urlList: urls.map(([path, , L]) => `${SITE}/${ldir(L)}${path}`) }));
  } else if (inKey) warnings.push('indexNow must be 8 to 128 letters, digits or dashes: it was ignored');
} else {
  write('robots.txt', 'User-agent: *\nAllow: /\n');
  warnings.push('SITE_URL is not set: canonical links, hreflang tags and sitemap.xml were left out');
}

const core = assetFiles.map((f) => A + relative(SRC, f).split('\\').join('/'));
write('sw.js', `// Offline support. Assets are cached by content hash; pages are network-first.
const V = 'jigu-${V}';
const CORE = ${JSON.stringify(core)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r)
        .then((res) => {
          const copy = res.clone();
          caches.open(V).then((c) => c.put(r, copy));
          return res;
        })
        .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('./'))),
    );
    return;
  }
  e.respondWith(
    caches.match(r).then(
      (m) =>
        m ||
        fetch(r).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(V).then((c) => c.put(r, copy));
          }
          return res;
        }),
    ),
  );
});
`);
write('.nojekyll', '');
if (config.customDomain) write('CNAME', config.customDomain + '\n');
const client = config.monetization.adsense.client;
if (client) write('ads.txt', `google.com, ${client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);

if (!config.contactEmail) warnings.push('contactEmail is empty: the sponsor page has no address for offers');
if (!config.repo) warnings.push('repo is empty: the footer has no "Source code" link');
if (!client) warnings.push('adsense.client is empty: ad slots stay hidden');
if (!(config.monetization.support || []).length) warnings.push('support is empty: no "Support" link is shown');
if (!packFor(DEF)) warnings.push('pack.url is empty: the print page does not offer the paid puzzle pack');
console.log(`Built ${pages} pages in ${LOCALES.length} languages -> ${relative(ROOT, OUT)}/ (assets ${V})`);
for (const w of warnings) console.log('  note: ' + w);
