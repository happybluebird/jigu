import test from 'node:test';
import assert from 'node:assert/strict';
import { itinerary } from '../src/js/core/cities.js';
import { LAND } from '../src/js/data/land.js';

import { sites } from '../src/js/core/landmarks.js';
import { paint } from '../src/js/core/skyline.js';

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

// Record commands instead of requiring a native canvas in the Node test runner.
function render(id, lit) {
  const commands = [];
  const ctx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect(...args) {
      assert.ok(args.every(Number.isInteger));
      commands.push([this.fillStyle, ...args]);
    },
    drawImage(_canvas, ...args) { commands.push(args); },
  };
  paint({ getContext: () => ctx }, id, lit);
  return JSON.stringify(commands);
}

test('each city has a unique pixel scene with stable, distinct unlit and lit states', () => {
  const scenes = new Set();
  for (const { id } of itinerary('2026-12-12', 'ko')) {
    assert.ok(sites[id]?.[0] && sites[id]?.[1], id);
    const lit = render(id, true);
    assert.notEqual(render(id, false), lit);
    assert.equal(render(id, true), lit);
    scenes.add(lit);
  }
  assert.equal(scenes.size, 24);
});
