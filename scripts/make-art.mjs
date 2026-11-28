// One-off tool: draws the app icons and the social card into src/static/.
// Needs `rsvg-convert` (librsvg) on the PATH:  node scripts/make-art.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { LAND } from '../src/js/data/land.js';

const out = new URL('../src/static/', import.meta.url).pathname;
mkdirSync(out + 'icons', { recursive: true });
const NIGHT = '#081326', SUN = '#ffc247', DIM = '#9fb6e6';

// The mark: a planet of dots, half in daylight.
function planet(cx, cy, pitch, r) {
  let s = '';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    if ((x === 0 || x === 3) && (y === 0 || y === 3)) continue;
    s += `<circle cx="${cx + (x - 1.5) * pitch}" cy="${cy + (y - 1.5) * pitch}" r="${r}" fill="${x > 1 ? SUN : DIM}"/>`;
  }
  return s;
}
// Home-screen icon: a night sky with a sun glow, a frosted glass pane, and the dot planet on it.
const icon = (pitch, r, rx, pane = 0.66) => {
  const w = 512 * pane, o = (512 - w) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16397f"/><stop offset=".55" stop-color="#0b1c3f"/><stop offset="1" stop-color="#081326"/></linearGradient>
<radialGradient id="sun" cx=".86" cy=".1" r=".75"><stop offset="0" stop-color="#ffc247" stop-opacity=".95"/><stop offset=".45" stop-color="#ff9d4a" stop-opacity=".35"/><stop offset="1" stop-color="#ff9d4a" stop-opacity="0"/></radialGradient>
<radialGradient id="sea" cx=".08" cy=".95" r=".7"><stop offset="0" stop-color="#4f8dff" stop-opacity=".75"/><stop offset="1" stop-color="#4f8dff" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>
<clipPath id="clip"><rect width="512" height="512" rx="${rx}"/></clipPath></defs>
<g clip-path="url(#clip)"><rect width="512" height="512" fill="url(#bg)"/><rect width="512" height="512" fill="url(#sun)"/><rect width="512" height="512" fill="url(#sea)"/>
<rect x="${o + 6}" y="${o + 14}" width="${w}" height="${w}" rx="${w * 0.27}" fill="#040b1a" opacity=".28"/>
<rect x="${o}" y="${o}" width="${w}" height="${w}" rx="${w * 0.27}" fill="url(#glass)" stroke="url(#rim)" stroke-width="5"/>
${planet(256, 256, pitch, r)}</g></svg>`;
};
const wordmark = (x, y, scale, ink) => `<g transform="translate(${x} ${y}) scale(${scale})"><g fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 26v38q0 14-12 14"/><path d="M38 26v36"/><circle cx="74" cy="44" r="18"/><path d="M92 26v38q0 14-16 14h-8"/><path d="M112 26v20a16 16 0 0 0 32 0V26"/><path d="M144 26v36"/></g><circle cx="16" cy="9" r="6" fill="${ink}"/><circle cx="38" cy="9" r="6" fill="${SUN}"/></g>`;

// Social card: the dot map with the sun over the Atlantic, wordmark and one line.
const bits = LAND.hex.map((row) => [...row].map((h) => parseInt(h, 16).toString(2).padStart(4, '0')).join(''));
const cell = 1080 / LAND.cols;
let dots = '';
const D = Math.PI / 180, sunLat = 8, sunLon = -20;
for (let r = 0; r < LAND.rows; r++) for (let c = 0; c < LAND.cols; c++) {
  if (bits[r][c] !== '1') continue;
  const lat = (LAND.lat0 - (r + 0.5) * LAND.step) * D, lon = -180 + (c + 0.5) * LAND.step;
  const alt = Math.sin(lat) * Math.sin(sunLat * D) + Math.cos(lat) * Math.cos(sunLat * D) * Math.cos((lon - sunLon) * D);
  dots += `<circle cx="${(60 + (c + 0.5) * cell).toFixed(1)}" cy="${(50 + (r + 0.5) * cell).toFixed(1)}" r="${(cell * 0.37).toFixed(1)}" fill="${alt > 0.05 ? SUN : DIM}"/>`;
}
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${NIGHT}"/>${dots}<rect x="0" y="470" width="1200" height="160" fill="${NIGHT}"/>${wordmark(60, 486, 1.5, '#eaf0fa')}<text x="330" y="560" fill="#eaf0fa" font-family="DM Sans, Helvetica, Arial, sans-serif" font-size="40" font-weight="600">Daily logic puzzles for everyone on Earth</text><text x="330" y="600" fill="#8fa3c6" font-family="DM Sans, Helvetica, Arial, sans-serif" font-size="26">24 a day. The same for every player. No words needed.</text></svg>`;

const render = (svg, file, size) => {
  const tmp = out + file.replace(/\.png$/, '.tmp.svg');
  writeFileSync(tmp, svg);
  execFileSync('rsvg-convert', ['-w', String(size), tmp, '-o', out + file]);
  execFileSync('rm', [tmp]);
};
writeFileSync(out + 'icons/icon.svg', icon(62, 24, 112));
render(icon(62, 24, 112), 'icons/icon-512.png', 512);
render(icon(62, 24, 112), 'icons/icon-192.png', 192);
render(icon(66, 26, 0, 0.7), 'icons/apple-touch-icon.png', 180);
render(icon(52, 20, 0, 0.56), 'icons/icon-maskable.png', 512);
render(og, 'og.png', 1200);
console.log('art written to src/static/');
