// Progress, results and streaks. Everything lives in the player's browser.
//   p:<ref>:<game>:<level>   one puzzle's progress (ref = date, or "x"+seed for practice)
//   r:<game>:<level>         wins and best time
//   days                     dates on which at least one daily puzzle was solved that day

import { store, addDays, dayDiff, isYmd } from './util.js';

const key = (ref, game, level) => `p:${ref}:${game}:${level}`;
export const loadP = (ref, game, level) => store.get(key(ref, game, level));
export const saveP = (ref, game, level, rec) => store.set(key(ref, game, level), rec);

export function recordWin(game, level, date, ms, today) {
  const k = `r:${game}:${level}`;
  const r = store.get(k, { n: 0, best: 0 });
  r.n++;
  if (!r.best || ms < r.best) r.best = ms;
  store.set(k, r);
  if (date === today) {
    const days = store.get('days', []);
    if (!days.includes(today)) {
      days.push(today);
      store.set('days', days.slice(-800));
    }
  }
  return r;
}

export const results = (game, level) => store.get(`r:${game}:${level}`, { n: 0, best: 0 });

export function streak(today) {
  const days = new Set(store.get('days', []));
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

// 0 untouched, 1 in progress, 2 solved, for each level of each game on a date.
export function statusFor(date, games, levels) {
  const out = {};
  for (const g of games) {
    out[g] = levels.map((l) => {
      const r = loadP(date, g, l);
      return r ? (r.done ? 2 : r.mv ? 1 : 0) : 0;
    });
  }
  return out;
}

// Keep storage small: drop daily progress after 60 days, practice after 3 days,
// and cached puzzles from earlier days.
export function prune(today) {
  for (const k of store.keys('p:')) {
    const ref = k.split(':')[1];
    if (isYmd(ref)) {
      if (dayDiff(today, ref) > 60) store.del(k);
    } else {
      const r = store.get(k);
      if (!r || !r.at || Date.now() - r.at > 3 * 864e5) store.del(k);
    }
  }
  for (const k of store.keys('c:')) if (!k.startsWith('c:' + today + ':')) store.del(k);
}
