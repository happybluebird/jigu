import test from 'node:test';
import assert from 'node:assert/strict';
import { itinerary } from '../src/js/core/cities.js';
import { LAND } from '../src/js/data/land.js';

test('one distinct, visible city per daily puzzle, same order across languages', () => {
  const date = '2026-12-12';
  const route = itinerary(date, 'en');
  assert.equal(route.length, 24);
  assert.equal(new Set(route.map(c => c.name)).size, route.length);
  const coords = cities => cities.map(({ lat, lon }) => [lat, lon]);
  assert.deepEqual(coords(route), coords(itinerary(date, 'ko')));
  assert.notDeepEqual(route, itinerary('2026-12-13', 'en'));
  for (const { lat, lon } of route) {
    assert.ok(lat < LAND.lat0 && lat > LAND.lat0 - LAND.rows * LAND.step);
    assert.ok(Math.abs(lon) < 180);
  }
});
