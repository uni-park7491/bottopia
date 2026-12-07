import { NODE_HEIGHT, NODE_WIDTH, screenToWorld } from './graph.ts';
import type { CanvasNode, CanvasViewport } from './types.ts';

type Point = { x: number; y: number };
export type SelectionBounds = { x: number; y: number; width: number; height: number };

export function selectionBounds(start: Point, end: Point): SelectionBounds {
  return { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width: Math.abs(end.x - start.x), height: Math.abs(end.y - start.y) };
}

/** Bounds are local screen pixels; node positions are world coordinates. */
export function nodesInSelection(nodes: readonly Pick<CanvasNode, 'id' | 'x' | 'y'>[], bounds: SelectionBounds, viewport: CanvasViewport, additive: readonly string[] = []): string[] {
  const topLeft = screenToWorld(bounds, viewport);
  const bottomRight = screenToWorld({ x: bounds.x + bounds.width, y: bounds.y + bounds.height }, viewport);
  const hits = nodes.filter(node => node.x < bottomRight.x && node.x + NODE_WIDTH > topLeft.x && node.y < bottomRight.y && node.y + NODE_HEIGHT > topLeft.y).map(node => node.id);
  const existing = new Set(nodes.map(node => node.id));
  return [...new Set([...additive.filter(id => existing.has(id)), ...hits])];
}
