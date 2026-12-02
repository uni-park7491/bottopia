import type { CanvasViewport } from './types.ts';

type Point = { x: number; y: number };

// Keep the world point under the fingers while they move together or apart.
export function pinchViewport(viewport: CanvasViewport, start: [Point, Point], next: [Point, Point]): CanvasViewport {
  const center = (points: [Point, Point]) => ({ x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 });
  const distance = (points: [Point, Point]) => Math.max(2, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y));
  const origin = center(start), target = center(next);
  const zoom = Math.max(0.1, Math.min(3, viewport.zoom * distance(next) / distance(start)));
  return {
    zoom,
    x: target.x - (origin.x - viewport.x) / viewport.zoom * zoom,
    y: target.y - (origin.y - viewport.y) / viewport.zoom * zoom,
  };
}
