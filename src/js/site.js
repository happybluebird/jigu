// Runs on every page: theme, language, streak badge, offline support,
// and the revenue modules (ads, sponsor slot, support link, analytics).

import { $, $$, cfg, t, h } from './core/dom.js';
import { store, ymd } from './core/util.js';
import { streak, prune } from './core/progress.js';

const c = cfg();
const root = document.documentElement;
const today = ymd();
let embed = false;
try {
  embed = new URLSearchParams(location.search).get('embed') === '1';
} catch {}
if (embed) root.classList.add('embed');

// ---- theme: follows the system until the player picks one ----
const themeBtn = $('#themeBtn');
if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const next = dark ? 'light' : 'dark';
    root.dataset.theme = next;
    store.set('theme', next);
  });
}

// ---- language ----
function bestLocale() {
  const codes = c.locales.map((l) => l[0]);
  for (const raw of navigator.languages || [navigator.language || 'en']) {
    const l = String(raw).toLowerCase();
    if (l.startsWith('zh')) return /tw|hk|mo|hant/.test(l) ? 'zh-hant' : 'zh-hans';
    const base = l.split('-')[0];
    if (codes.includes(base)) return base;
  }
  return null;
}
const hrefFor = (code) => c.root + (code === c.defaultLocale ? '' : code + '/') + c.path + c.idx;
for (const a of $$('[data-lang]')) a.addEventListener('click', () => store.set('lang', a.dataset.lang));
const want = store.get('lang') ? null : bestLocale();
if (want && want !== c.locale && !embed) {
  const entry = c.locales.find((l) => l[0] === want);
  if (c.locale === c.defaultLocale && c.page === 'home') {
    // The root page doubles as the language router; deeper pages only suggest.
    location.replace(hrefFor(want) + location.hash);
  } else if (entry) {
    const bar = $('#langHint');
    bar.append(
      h('a', { href: hrefFor(want) + location.search + location.hash, lang: entry[2], onclick: () => store.set('lang', want) }, entry[3]),
      h('button', { class: 'iconbtn', type: 'button', 'aria-label': t('close'), onclick: () => { store.set('lang', c.locale); bar.hidden = true; } }, '×'),
    );
    bar.hidden = false;
  }
}

// ---- menus close on outside click or Escape ----
document.addEventListener('click', (ev) => {
  for (const d of $$('details.menu[open]')) if (!d.contains(ev.target)) d.open = false;
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') for (const d of $$('details.menu[open]')) d.open = false;
});

// ---- streak badge ----
export function showStreak() {
  const el = $('#streak');
  const n = streak(today);
  if (el && n > 0) {
    el.hidden = false;
    el.querySelector('b').textContent = n;
  }
  return n;
}
showStreak();
prune(today);

// ---- offline support ----
// Guarded: sandboxed frames may throw on any service worker access.
try {
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !embed) {
    navigator.serviceWorker.register(c.root + 'sw.js').catch(() => {});
  }
} catch {}

// ---- add to home screen ----
// Chrome and Android hand us an install prompt. iOS Safari has no prompt, so we show where the menu item is.
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
if (standalone) root.classList.add('app');
const installBtns = $$('[data-install]');
const iosHint = $('#iosHint');
let installEvent = null;
const ua = navigator.userAgent || '';
const isIos = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
const showInstall = (on) => {
  for (const b of installBtns) b.hidden = !on;
};
if (!standalone && !embed) {
  addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    installEvent = ev;
    showInstall(true);
  });
  addEventListener('appinstalled', () => showInstall(false));
  if (isIos) showInstall(true);
  for (const b of installBtns) {
    b.addEventListener('click', async () => {
      if (installEvent) {
        installEvent.prompt();
        try {
          await installEvent.userChoice;
        } catch {}
        installEvent = null;
        showInstall(false);
      } else if (iosHint) iosHint.hidden = false;
    });
  }
  if (iosHint) iosHint.querySelector('button').addEventListener('click', () => { iosHint.hidden = true; });
}

// ---- revenue modules: all optional, all driven by site.config.mjs ----
const mon = c.mon || {};
const addScript = (src, attrs = {}) => {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  for (const k in attrs) s.setAttribute(k, attrs[k]);
  document.head.append(s);
  return s;
};

// Sponsor slot: a sold placement, or an invitation to buy it.
for (const el of $$('[data-sponsor]')) {
  if (embed) continue;
  const sp = mon.sponsor;
  if (sp && sp.url) {
    const a = h('a', { href: sp.url, target: '_blank', rel: 'sponsored noopener' });
    if (sp.logo) a.append(h('img', { src: sp.logo, alt: '', height: '20' }));
    a.append(h('b', {}, sp.name), sp.text ? h('span', {}, sp.text) : null);
    el.append(h('small', {}, t('sponsoredBy')), a);
    el.hidden = false;
  } else if (mon.openSlot) {
    el.append(h('a', { class: 'open-slot', href: c.root + 'sponsor/' + c.idx }, t('sponsorCta')));
    el.hidden = false;
  }
}

// Display ads. Slots sit below the fold, well away from the board.
const ads = mon.adsense || {};
if (ads.client && !embed) {
  let any = false;
  for (const el of $$('[data-ad]')) {
    const slot = (ads.slots || {})[el.dataset.ad];
    if (!slot) continue;
    any = true;
    el.hidden = false;
    el.append(
      h('small', {}, t('ad')),
      h('ins', { class: 'adsbygoogle', style: 'display:block', 'data-ad-client': ads.client, 'data-ad-slot': slot, 'data-ad-format': 'auto', 'data-full-width-responsive': 'true' }),
    );
  }
  if (any || ads.auto) {
    addScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(ads.client), { crossorigin: 'anonymous' });
    for (const el of $$('[data-ad] ins')) (window.adsbygoogle = window.adsbygoogle || []).push({});
  }
}

// Analytics. Cookieless options need no consent banner in most regions.
const an = c.analytics || {};
if (!embed) {
  if (an.cloudflare) addScript('https://static.cloudflareinsights.com/beacon.min.js', { defer: '', 'data-cf-beacon': JSON.stringify({ token: an.cloudflare }) });
  if (an.plausible) addScript('https://plausible.io/js/script.js', { defer: '', 'data-domain': an.plausible });
  if (an.goatcounter) addScript('https://gc.zgo.at/count.js', { 'data-goatcounter': `https://${an.goatcounter}.goatcounter.com/count` });
  if (an.ga4) {
    addScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(an.ga4));
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', an.ga4);
  }
}
// One helper for the few events that matter: solve and share.
export function track(name, props = {}) {
  try {
    if (window.plausible) window.plausible(name, { props });
    if (window.gtag) window.gtag('event', name, props);
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'event/' + name, title: name, event: true });
  } catch {}
}
