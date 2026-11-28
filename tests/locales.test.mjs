// Every translation must cover every English string and keep its placeholders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../src/locales/', import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const en = load('en.json');
const OPTIONAL = new Set(['ui.notFound', 'ui.goHome', 'ui.guideTitle']);
const flat = (o, pre = '', out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    if (k === 'guide') continue;
    const key = pre ? `${pre}.${k}` : k;
    if (Array.isArray(v)) v.forEach((x, i) => { out[`${key}.${i}`] = x; });
    else if (v && typeof v === 'object') flat(v, key, out);
    else out[key] = v;
  }
  return out;
};
const base = flat(en);
const vars = (s) => (String(s).match(/\{[a-z]+\}/g) || []).sort().join(',');

for (const file of readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'en.json')) {
  test(`locale ${file}`, () => {
    const loc = flat(load(file));
    for (const key of Object.keys(base)) {
      if (OPTIONAL.has(key)) continue;
      assert.ok(typeof loc[key] === 'string' && loc[key].trim(), `${file}: missing ${key}`);
      assert.equal(vars(loc[key]), vars(base[key]), `${file}: placeholders differ in ${key}`);
    }
    for (const key of Object.keys(loc)) assert.ok(key in base, `${file}: unknown key ${key}`);
    assert.match(loc['meta.dir'], /^(ltr|rtl)$/);
  });
}
