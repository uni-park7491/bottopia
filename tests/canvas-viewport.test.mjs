import test from 'node:test';
import assert from 'node:assert/strict';
import { pinchViewport } from '../lib/canvas/viewport.ts';

test('two fingers pan and zoom around their original world anchor', () => {
  const view = { x: 20, y: -30, zoom: 0.5 };
  const next = pinchViewport(view, [{ x: 100, y: 100 }, { x: 200, y: 100 }], [{ x: 120, y: 140 }, { x: 320, y: 140 }]);
  assert.equal(next.zoom, 1);
  assert.equal((220 - next.x) / next.zoom, (150 - view.x) / view.zoom);
  assert.equal((140 - next.y) / next.zoom, (100 - view.y) / view.zoom);
});

test('pinch limits keep the anchor stable, including coincident fingers', () => {
  const start = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
  const expanded = pinchViewport({ x: 0, y: 0, zoom: 1 }, start, [{ x: 0, y: 0 }, { x: 1000, y: 0 }]);
  assert.equal(expanded.zoom, 3);
  assert.equal((500 - expanded.x) / expanded.zoom, 5);
  const collapsed = pinchViewport({ x: 0, y: 0, zoom: 0.1 }, start, [{ x: 5, y: 0 }, { x: 5, y: 0 }]);
  assert.equal(collapsed.zoom, 0.1);
  assert.ok(Number.isFinite(collapsed.x) && Number.isFinite(collapsed.y));
});
