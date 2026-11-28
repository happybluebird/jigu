// Shared helpers: dates, time formatting, grid neighbours, storage.
// No DOM access at import time, so tests and the build script can import it.

export const pad2 = (n) => String(n).padStart(2, '0');
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const utc = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
export const isYmd = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(utc(s));
export const dayDiff = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
export const addDays = (s, n) => {
  const d = new Date(utc(s) + n * 864e5);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
};
// Puzzle number: 1 on the epoch date. Before the epoch we show the date instead.
export const dayNo = (s, epoch) => dayDiff(s, epoch) + 1;
export const dayLabel = (s, epoch) => {
  const n = dayNo(s, epoch);
  return n >= 1 ? '#' + n : s.slice(5).replace('-', '/');
};
export const fmtTime = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  return (hh ? hh + ':' + pad2(mm) : String(mm)) + ':' + pad2(s % 60);
};
// Time left until the next local midnight, as HH:MM:SS.
export const untilMidnight = (now = new Date()) => {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const s = Math.max(0, Math.floor((end - now) / 1000));
  return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;
};
export const range = (n) => Array.from({ length: n }, (_, i) => i);

export function nb4(i, w, h = w) {
  const x = i % w;
  const y = (i / w) | 0;
  const out = [];
  if (y) out.push(i - w);
  if (x < w - 1) out.push(i + 1);
  if (y < h - 1) out.push(i + w);
  if (x) out.push(i - 1);
  return out;
}

export function nb8(i, w, h = w) {
  const x = i % w;
  const y = (i / w) | 0;
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx;
      const yy = y + dy;
      if (xx >= 0 && xx < w && yy >= 0 && yy < h) out.push(yy * w + xx);
    }
  }
  return out;
}

// localStorage with an in-memory fallback (private mode, sandboxed frames, Node).
const PRE = 'jigu:';
const mem = new Map();
let ls = null;
try {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(PRE + '_', '1');
    localStorage.removeItem(PRE + '_');
    ls = localStorage;
  }
} catch {
  ls = null;
}

export const store = {
  get(k, d = null) {
    try {
      const s = mem.has(k) ? mem.get(k) : ls ? ls.getItem(PRE + k) : null;
      return s == null ? d : JSON.parse(s);
    } catch {
      return d;
    }
  },
  set(k, v) {
    const s = JSON.stringify(v);
    try {
      if (!ls) throw 0;
      ls.setItem(PRE + k, s);
      mem.delete(k);
    } catch {
      mem.set(k, s);
    }
  },
  del(k) {
    mem.delete(k);
    try {
      if (ls) ls.removeItem(PRE + k);
    } catch {}
  },
  keys(prefix = '') {
    const out = new Set();
    try {
      if (ls) {
        for (let i = 0; i < ls.length; i++) {
          const k = ls.key(i);
          if (k && k.startsWith(PRE + prefix)) out.add(k.slice(PRE.length));
        }
      }
    } catch {}
    for (const k of mem.keys()) if (k.startsWith(prefix)) out.add(k);
    return [...out];
  },
};
