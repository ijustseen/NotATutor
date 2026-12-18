import {
  forceSimulation,
  forceX,
  forceY,
  forceManyBody,
  forceCollide,
  forceLink,
} from "d3-force";
import type { Edge } from "./session";

// Solve only the visible network. Unknown topics have no position.
export function layout(ids: string[], edges: Edge[], seed: number) {
  if (!ids.length)
    return { width: 550, height: 300, map: new Map<string, Point>() };
  const points = ids.map((id, i) => ({
    id,
    x: Math.cos(seed + i * 2.4) * 64 * Math.sqrt(i + 1),
    y: Math.sin(seed + i * 2.4) * 47 * Math.sqrt(i + 1),
  }));
  const springs = edges.map((e) => ({ source: e.from, target: e.to }));
  forceSimulation(points)
    .stop()
    .force(
      "links",
      forceLink<(typeof points)[number], (typeof springs)[number]>(springs)
        .id((n) => n.id)
        .distance(140)
        .strength(0.55),
    )
    .force("charge", forceManyBody().strength(-630))
    .force("x", forceX(0).strength(0.04))
    .force("y", forceY(0).strength(0.09))
    .force("separate", forceCollide(64).iterations(3))
    .tick(ids.length > 80 ? 34 : 140);
  const xs = points.map((n) => n.x),
    ys = points.map((n) => n.y);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  const w = Math.max(...xs) - left,
    h = Math.max(...ys) - top;
  const height = Math.max(280, h + 132),
    width = Math.max(550, w * 1.22 + 164, height * 1.64);
  const map = new Map(
    points.map((n) => [
      n.id,
      {
        x:
          width / 2 + ((n.x - left - w / 2) * (width - 164)) / Math.max(255, w),
        y:
          height / 2 -
          20 +
          ((n.y - top - h / 2) * (height - 132)) / Math.max(150, h),
      },
    ]),
  );
  return { width, height, map };
}
type Point = { x: number; y: number };
// If the segment passes through a third node, bow away from that node.
export function routeLink(a: Point, b: Point, points: Iterable<Point>) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  let offset = 0;
  for (const p of points) {
    if (p === a || p === b) continue;
    const x = p.x - a.x,
      y = p.y - a.y;
    const t = (dx * x + dy * y) / (length * length);
    if (t < 0.08 || t > 0.92) continue;
    const distance = (dx * y - dy * x) / length;
    if (Math.abs(distance) >= 38) continue;
    const bend =
      (distance < 0 ? 1 : -1) *
      Math.min(135, (43 - Math.abs(distance)) / (2 * t * (1 - t)));
    if (Math.abs(bend) > Math.abs(offset)) offset = bend;
  }
  const x = (a.x + b.x) / 2 - (offset * dy) / length;
  const y = (a.y + b.y) / 2 + (offset * dx) / length;
  return `M${a.x} ${a.y} Q${x} ${y} ${b.x} ${b.y}`;
}
