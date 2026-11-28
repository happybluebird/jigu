// Tiny DOM helpers and access to the page config that the build embeds.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
  return e;
}

let conf;
export const cfg = () => conf || (conf = JSON.parse(document.getElementById('cfg').textContent));

// Translate a UI key. Unknown keys fall back to the key itself.
export function t(key, vars) {
  let s = cfg().ui[key] ?? key;
  if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
  return s;
}

// Absolute-ish URL helpers. `root` is the relative path from this page to the site root.
export const url = (path = '') => cfg().root + path;
// Link to a page of the current language. `idx` is 'index.html' on hosts without directory indexes.
export const localUrl = (path = '') => cfg().root + cfg().ldir + path + cfg().idx;
