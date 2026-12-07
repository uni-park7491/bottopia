import test from 'node:test';
import assert from 'node:assert/strict';
import { NODE_HEIGHT, NODE_WIDTH } from '../lib/canvas/graph.ts';
import { nodesInSelection, selectionBounds } from '../lib/canvas/selection.ts';

const nodes = [{ id: 'left', x: -400, y: -200 }, { id: 'first', x: 0, y: 0 }, { id: 'second', x: 420, y: 0 }, { id: 'below', x: 0, y: 400 }];
const identity = { x: 0, y: 0, zoom: 1 };

test('a blank-space rectangle selects intersecting nodes and excludes nodes outside it', () => {
  const bounds = selectionBounds({ x: -10, y: -10 }, { x: 750, y: 220 });
  assert.deepEqual(nodesInSelection(nodes, bounds, identity), ['first', 'second']);
  assert.deepEqual(nodesInSelection(nodes, selectionBounds({ x: 20, y: 20 }, { x: 30, y: 30 }), identity), ['first']);
});

test('reverse dragging produces the same selection', () => {
  const a = { x: -10, y: -10 }, b = { x: 750, y: 220 };
  assert.deepEqual(selectionBounds(a, b), selectionBounds(b, a));
  assert.deepEqual(nodesInSelection(nodes, selectionBounds(b, a), identity), ['first', 'second']);
});

test('zoom and viewport translation are removed before hit testing', () => {
  for (const zoom of [0.1, 0.5, 1.75, 3]) {
    const viewport = { x: 370, y: -65, zoom };
    const screen = p => ({ x: p.x * zoom + viewport.x, y: p.y * zoom + viewport.y });
    const bounds = selectionBounds(screen({ x: -10, y: -10 }), screen({ x: 750, y: 220 }));
    assert.deepEqual(nodesInSelection(nodes, bounds, viewport), ['first', 'second']);
  }
});

test('Shift selection preserves its baseline, filters retired nodes and never duplicates hits', () => {
  const bounds = selectionBounds({ x: -10, y: -10 }, { x: 750, y: 220 });
  assert.deepEqual(nodesInSelection(nodes, bounds, identity, ['below', 'first', 'deleted']), ['below', 'first', 'second']);
  assert.deepEqual(nodesInSelection(nodes, selectionBounds({ x: 900, y: 900 }, { x: 1000, y: 1000 }), identity, ['below']), ['below']);
});

test('negative world coordinates work and a touching edge does not count as overlap', () => {
  const bounds = selectionBounds({ x: -410, y: -210 }, { x: -70, y: 10 });
  assert.deepEqual(nodesInSelection(nodes, bounds, identity), ['left']);
  assert.deepEqual(nodesInSelection([{ id: 'node', x: 0, y: 0 }], { x: NODE_WIDTH, y: 0, width: 10, height: NODE_HEIGHT }, identity), []);
});

test('selection leaves graph positions and group membership unchanged', () => {
  const grouped = nodes.map(node => ({ ...node, groupId: 'group-1' }));
  const before = structuredClone(grouped);
  nodesInSelection(grouped, { x: -10, y: -10, width: 760, height: 230 }, identity);
  assert.deepEqual(grouped, before);
});
