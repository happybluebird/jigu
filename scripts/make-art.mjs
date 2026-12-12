// One-off tool: draws the app icons and the social card into src/static/.
// Needs `rsvg-convert` (librsvg) on the PATH:  node scripts/make-art.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { LAND } from '../src/js/data/land.js';

const out = new URL('../src/static/', import.meta.url).pathname;
mkdirSync(out + 'icons', { recursive: true });
import { itinerary } from '../src/js/core/cities.js';

// Brand colours (design decision v2.0): midnight navy, deep blue, sunshine yellow, cyan land.
const NIGHT = '#0b1937', DEEP = '#203f68', SUN = '#fcc419', LANDC = '#66d9e8', DIM = '#2c4a72';
const bits = LAND.hex.map((row) => [...row].map((h) => parseInt(h, 16).toString(2).padStart(4, '0')).join(''));
const isLand = (lat, lon) => {
  const r = Math.floor((LAND.lat0 - lat) / LAND.step);
  const c = Math.floor((((lon + 180) % 360) + 360) % 360 / LAND.step);
  return r >= 0 && r < LAND.rows && bits[r][c] === '1';
};
const D = Math.PI / 180;

// The mark: a pixel globe seen over East Asia, with one city lit in yellow (Seoul).
// N cells across; each cell samples the land mask through an orthographic projection.
function globe(cx, cy, size, N = 15) {
  const lat0 = 22 * D, lon0 = 118 * D, cell = size / N, R = N / 2;
  const at = (lat, lon) => {
    const cosc = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(lon - lon0);
    const x = Math.cos(lat) * Math.sin(lon - lon0);
    const y = Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * Math.cos(lat) * Math.cos(lon - lon0);
    return cosc > 0 ? [Math.floor(R + x * R), Math.floor(R - y * R)] : null;
  };
  const light = at(37.6 * D, 127 * D);
  let s = '';
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5 - R) / R, y = (R - j - 0.5) / R, rr = x * x + y * y;
    if (rr > 1) continue;
    const z = Math.sqrt(1 - rr);
    const lat = Math.asin(y * Math.cos(lat0) + z * Math.sin(lat0));
    const lon = lon0 + Math.atan2(x, z * Math.cos(lat0) - y * Math.sin(lat0));
    let fill = isLand(lat / D, lon / D) ? LANDC : DEEP;
    if (light && light[0] === i && light[1] === j) fill = SUN;
    s += `<rect x="${(cx - size / 2 + i * cell).toFixed(2)}" y="${(cy - size / 2 + j * cell).toFixed(2)}" width="${(cell + 0.4).toFixed(2)}" height="${(cell + 0.4).toFixed(2)}" fill="${fill}"/>`;
  }
  if (light) {
    const lx = cx - size / 2 + (light[0] + 0.5) * cell, ly = cy - size / 2 + (light[1] + 0.5) * cell;
    s += `<circle cx="${lx}" cy="${ly}" r="${cell * 2.4}" fill="url(#glow)"/>`;
  }
  return s;
}
// Home-screen icon: the pixel globe on midnight navy. rx = 0 for platforms that round the corners themselves.
const icon = (scale, rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" shape-rendering="crispEdges"><defs>
<radialGradient id="glow"><stop offset="0" stop-color="${SUN}" stop-opacity=".75"/><stop offset="1" stop-color="${SUN}" stop-opacity="0"/></radialGradient>
<clipPath id="clip"><rect width="512" height="512" rx="${rx}"/></clipPath></defs>
<g clip-path="url(#clip)"><rect width="512" height="512" fill="${NIGHT}"/>${globe(256, 256, 512 * scale)}</g></svg>`;
const wordmark = (x, y, scale, ink) => `<g transform="translate(${x} ${y}) scale(${scale})"><g fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 26v38q0 14-12 14"/><path d="M38 26v36"/><circle cx="74" cy="44" r="18"/><path d="M92 26v38q0 14-16 14h-8"/><path d="M112 26v20a16 16 0 0 0 32 0V26"/><path d="M144 26v36"/></g><circle cx="16" cy="9" r="6" fill="${ink}"/><circle cx="38" cy="9" r="6" fill="${SUN}"/></g>`;

// Social card: the dot map in cyan on navy, the 24 city lights, wordmark and the main line.
const cell = 1080 / LAND.cols;
let dots = '';
for (let r = 0; r < LAND.rows; r++) for (let c = 0; c < LAND.cols; c++) {
  if (bits[r][c] !== '1') continue;
  const lon = -180 + (c + 0.5) * LAND.step;
  dots += `<circle cx="${(60 + (c + 0.5) * cell).toFixed(1)}" cy="${(50 + (r + 0.5) * cell).toFixed(1)}" r="${(cell * 0.37).toFixed(1)}" fill="${lon > -30 && lon < 150 ? LANDC : DIM}"/>`;
}
for (const { lat, lon } of itinerary('2026-12-12', 'en')) {
  const x = 60 + ((lon + 180) / LAND.step) * cell, y = 50 + ((LAND.lat0 - lat) / LAND.step) * cell;
  dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(cell * 2.2).toFixed(1)}" fill="url(#glow)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(cell * 0.6).toFixed(1)}" fill="${SUN}"/>`;
}
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><defs><radialGradient id="glow"><stop offset="0" stop-color="${SUN}" stop-opacity=".55"/><stop offset="1" stop-color="${SUN}" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="630" fill="${NIGHT}"/>${dots}<rect x="0" y="470" width="1200" height="160" fill="${NIGHT}"/>${wordmark(60, 486, 1.5, '#f8f9fa')}<text x="330" y="560" fill="#f8f9fa" font-family="DM Sans, Helvetica, Arial, sans-serif" font-size="40" font-weight="600">Light up the world, one puzzle at a time.</text><text x="330" y="600" fill="#ced4da" font-family="DM Sans, Helvetica, Arial, sans-serif" font-size="26">24 daily logic puzzles. The same for everyone on Earth.</text></svg>`;

const render = (svg, file, size) => {
  const tmp = out + file.replace(/\.png$/, '.tmp.svg');
  writeFileSync(tmp, svg);
  execFileSync('rsvg-convert', ['-w', String(size), tmp, '-o', out + file]);
  execFileSync('rm', [tmp]);
};
writeFileSync(out + 'icons/icon.svg', icon(0.68, 112));
render(icon(0.68, 112), 'icons/icon-512.png', 512);
render(icon(0.68, 112), 'icons/icon-192.png', 192);
render(icon(0.72, 0), 'icons/apple-touch-icon.png', 180);
render(icon(0.58, 0), 'icons/icon-maskable.png', 512);
render(og, 'og.png', 1200);
console.log('art written to src/static/');
