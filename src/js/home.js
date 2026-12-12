// Home page: the live dot map of Earth, today's number, the countdown to
// the next set of puzzles, and what the player has solved today.

import { $, $$, cfg, t, localUrl } from './core/dom.js';
import { ymd, addDays, dayLabel, untilMidnight } from './core/util.js';
import * as P from './core/progress.js';
import { dotText } from './core/dots.js';
import { itinerary } from './core/cities.js';
import { scene } from './core/skyline.js';
import { LAND } from './data/land.js';

const c = cfg();
const today = ymd();

// ---- today's number and the countdown to local midnight ----
$('#dayNo').innerHTML = dotText(dayLabel(today, c.epoch), { ghost: true });
const cd = $('#countdown');
const tickCountdown = () => {
  cd.innerHTML = dotText(untilMidnight(), { ghost: true });
  if (ymd() !== today) location.reload();
};
tickCountdown();
setInterval(tickCountdown, 1000);

// ---- what is solved today ----
const status = P.statusFor(today, c.games, c.levels);
const total = c.games.length * c.levels.length;
let done = 0;
let firstOpen = null;
let resume = null;
for (const a of $$('.gcard[data-game]')) {
  const g = a.dataset.game;
  const pips = $$('.pips i', a);
  status[g].forEach((v, i) => {
    if (pips[i]) pips[i].className = v === 2 ? 'done' : v === 1 ? 'wip' : '';
    if (v === 2) done++;
  });
  const active = status[g].indexOf(1);
  const open = active >= 0 ? active : status[g].indexOf(0);
  const solved = status[g].filter(v => v === 2).length;
  a.setAttribute('aria-label', c.names[g] + ' · ' + t('solvedOf', { done: solved, total: c.levels.length }));
  if (open < 0) a.classList.add('complete');
  if (open >= 0) {
    a.href = localUrl(g + '/') + '#' + c.levels[open];
    if (active >= 0 && !resume) resume = a.href;
    if (!firstOpen) firstOpen = a.href;
  }
}
$('#progressText').textContent = t('solvedOf', { done, total });
const segs = $$('#dial i');
let k = 0;
for (const g of c.games) {
  for (const v of status[g]) {
    if (segs[k]) segs[k].className = v === 2 ? 'done' : v === 1 ? 'wip' : '';
    k++;
  }
}
const cta = $('#cta');
if (cta && firstOpen) cta.href = resume || firstOpen;
if (cta && !firstOpen) {
  $('.hero-text h1').textContent = t('allDone');
  $('.hero-text .lede').textContent = t('solvedOf', { done, total });
  cta.textContent = $('#today h2').textContent;
}

// Restore today's lights when returning via the browser back/forward cache.
window.addEventListener('pageshow', e => {
  if (e.persisted && (today !== ymd() || JSON.stringify(status) !== JSON.stringify(P.statusFor(today, c.games, c.levels)))) location.reload();
});

const route = itinerary(today, c.locale);
const cities = route.slice(0, done);
$('.city-strip').hidden = false;
$('#cityName').textContent = done ? cities.at(-1).name : t('next') + ' · ' + route[0].name;
$('#cityCount').textContent = done + ' / ' + total;
$('#map').classList.toggle('lit', done > 0);
$('#map').classList.toggle('complete', done === total);

// Browsing postcards never changes the daily order or awards a light.
const album = $('.city-album');
const preview = $('#previewLight');
const nextStop = $('#nextStop');
if (route[done]) nextStop.textContent = t('next') + ' · ' + route[done].name;
let selected = 0;
function showCity(i) {
  selected = (i + total) % total;
  const lit = selected < done;
  preview.hidden = lit;
  preview.setAttribute('aria-pressed', 'false');
  nextStop.hidden = !route[done] || selected === done;
  $('#postcard').replaceChildren(scene(route[selected], c.locale, lit));
  album.classList.toggle('lit', lit);
  $('#cityIndex').textContent = String(selected + 1).padStart(2, '0') + ' / ' + total;
}
preview.onclick = () => {
  const on = preview.getAttribute('aria-pressed') !== 'true';
  preview.setAttribute('aria-pressed', String(on));
  $('#postcard').replaceChildren(scene(route[selected], c.locale, on, on));
};
function startAlbum() {
  const id = new URLSearchParams(location.hash.slice(1)).get('city');
  const index = route.findIndex(city => city.id === id);
  const recent = location.hash === '#map' && done > 0;
  showCity(index < 0 ? (recent ? done - 1 : Math.min(done, total - 1)) : index);
}
album.hidden = false;
startAlbum();
$('#cityPrev').onclick = () => showCity(selected - 1);
$('#cityNext').onclick = () => showCity(selected + 1);
window.addEventListener('hashchange', startAlbum);

// ---- the dot map: daylight, the sun, and the midnight line ----
const D2R = Math.PI / 180;
// Where the sun is overhead right now (low-precision almanac formula, good to a fraction of a degree).
function sunPos(ms) {
  const n = ms / 864e5 - 10957.5; // days since 2000-01-01 12:00 UTC
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * D2R;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D2R;
  const eps = (23.439 - 4e-7 * n) * D2R;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / D2R;
  let lon = (ra - (280.46061837 + 360.98564736629 * n)) % 360;
  if (lon > 180) lon -= 360;
  if (lon < -180) lon += 360;
  return { lat: dec / D2R, lon };
}

const cv = $('#map canvas');
const lineEl = $('#mapLine');
const bits = LAND.hex.map((row) => [...row].map((x) => parseInt(x, 16).toString(2).padStart(4, '0')).join(''));
// Open Color: cyan daylight, grey twilight and warm city lights.
const DAY = '#66d9e8';
const DUSK = '#868e96';
const NIGHT = '#2c4a72';

function draw(reveal = 1) {
  const W = cv.clientWidth;
  if (!W) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cell = W / LAND.cols;
  const H = cell * LAND.rows;
  if (cv.width !== Math.round(W * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  const x = cv.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, W, H);
  const now = Date.now();
  const sun = sunPos(now);
  const sl = Math.sin(sun.lat * D2R);
  const cl = Math.cos(sun.lat * D2R);
  const upTo = LAND.cols * reveal;
  for (let r = 0; r < LAND.rows; r++) {
    const lat = (LAND.lat0 - (r + 0.5) * LAND.step) * D2R;
    const sp = Math.sin(lat);
    const cp = Math.cos(lat);
    for (let col = 0; col < LAND.cols; col++) {
      const lon = -180 + (col + 0.5) * LAND.step;
      const alt = sp * sl + cp * cl * Math.cos((lon - sun.lon) * D2R);
      const lit = col < upTo;
      const land = bits[r][col] === '1';
      x.fillStyle = land ? (!lit || alt < -0.06 ? NIGHT : alt < 0.08 ? DUSK : DAY) : lit && alt > 0 ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.08)';
      x.beginPath();
      x.arc((col + 0.5) * cell, (r + 0.5) * cell, cell * (land ? 0.37 : 0.11), 0, 6.2832);
      x.fill();
    }
  }
  // The sun, drawn where it is overhead.
  const sx = ((sun.lon + 180) / 360) * W;
  const sy = ((LAND.lat0 - sun.lat) / LAND.step) * cell;
  x.fillStyle = 'rgba(255,255,255,.18)';
  x.beginPath();
  x.arc(sx, sy, cell * 2.1, 0, 6.2832);
  x.fill();
  x.fillStyle = '#ffffff';
  x.beginPath();
  x.arc(sx, sy, cell * 0.9, 0, 6.2832);
  x.fill();
  // Project city coordinates onto the same equirectangular grid as the sun.
  cities.forEach(({ lon, lat }, i) => {
    const cx = ((lon + 180) / 360) * W;
    const cy = ((LAND.lat0 - lat) / LAND.step) * cell;
    if (cx > W * reveal) return;
    const radius = Math.max(2.4, cell * 0.65);
    const halo = radius * (3 + done / total);
    const light = x.createRadialGradient(cx, cy, 0, cx, cy, halo);
    light.addColorStop(0, '#ffd43bcc');
    light.addColorStop(1, '#ffd43b00');
    x.fillStyle = light;
    x.fillRect(cx - halo, cy - halo, halo * 2, halo * 2);
    x.beginPath();
    x.arc(cx, cy, radius, 0, 2 * Math.PI);
    x.fillStyle = '#ffd43b';
    x.fill();
    x.strokeStyle = '#0b1937';
    x.lineWidth = 1;
    x.stroke();
    if (i === cities.length - 1) {
      x.beginPath();
      x.arc(cx, cy, radius * 2, 0, 2 * Math.PI);
      x.strokeStyle = '#fff3bf';
      x.stroke();
    }
  });
  // The midnight line (mean solar time). East of it the calendar has already turned.
  let lm = -15 * ((now % 864e5) / 36e5);
  if (lm < -180) lm += 360;
  const pct = ((lm + 180) / 360) * 100;
  lineEl.style.left = pct + '%';
  const newer = new Date(now + 12 * 36e5).toISOString().slice(0, 10);
  const older = addDays(newer, -1);
  const [oldEl, newEl] = lineEl.children;
  oldEl.innerHTML = dotText(dayLabel(older, c.epoch));
  newEl.innerHTML = dotText(dayLabel(newer, c.epoch));
  oldEl.hidden = pct < 16;
  newEl.hidden = pct > 84;
  lineEl.hidden = false;
}

// One reveal on load: daylight sweeps across the map once. Then it just stays current.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (calm) draw(1);
else {
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / 900);
    draw(p);
    if (p < 1) requestAnimationFrame(step);
  };
  draw(0);
  requestAnimationFrame(step);
}
setInterval(() => draw(1), 60000);
if (window.ResizeObserver) new ResizeObserver(() => draw(1)).observe(cv);
