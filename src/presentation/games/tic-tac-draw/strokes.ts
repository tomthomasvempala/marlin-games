import { CANVAS_SIZE, MAX_POINTS_PER_STROKE } from "@/domain/games/tic-tac-draw/TicTacDrawState";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** How far (in canvas units) simplification may move a line. Barely visible. */
const SIMPLIFY_TOLERANCE = 2.5;

/**
 * Turns raw pointer samples into a compact stroke: clamps to the canvas,
 * drops near-redundant points (Ramer-Douglas-Peucker), caps the point count,
 * and rounds to integers. Returns a flat [x0, y0, x1, y1, …] list.
 */
export function simplifyStroke(raw: readonly Point[], maxPoints = MAX_POINTS_PER_STROKE): number[] {
  const clamped = raw.map((p) => ({ x: clamp(p.x), y: clamp(p.y) }));
  if (clamped.length === 0) return [];

  let points = rdp(clamped, SIMPLIFY_TOLERANCE);
  if (points.length > maxPoints) points = downsample(points, maxPoints);

  const flat: number[] = [];
  for (const p of points) {
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    if (flat.length >= 2 && flat[flat.length - 2] === x && flat[flat.length - 1] === y) continue;
    flat.push(x, y);
  }
  return flat;
}

/** SVG path for a flat point list, smoothed with quadratic curves through midpoints. */
export function strokePath(points: readonly number[]): string {
  const count = Math.floor(points.length / 2);
  if (count === 0) return "";
  const x = (i: number) => points[i * 2]!;
  const y = (i: number) => points[i * 2 + 1]!;

  // A tap leaves a dot: a tiny segment that the round line cap fills out.
  if (count === 1) return `M${x(0)} ${y(0)}l0.01 0`;
  if (count === 2) return `M${x(0)} ${y(0)}L${x(1)} ${y(1)}`;

  let d = `M${x(0)} ${y(0)}`;
  for (let i = 1; i < count - 1; i++) {
    const midX = (x(i) + x(i + 1)) / 2;
    const midY = (y(i) + y(i + 1)) / 2;
    d += `Q${x(i)} ${y(i)} ${midX} ${midY}`;
  }
  return `${d}L${x(count - 1)} ${y(count - 1)}`;
}

export function flatten(points: readonly Point[]): number[] {
  return points.flatMap((p) => [p.x, p.y]);
}

function clamp(value: number): number {
  return Math.min(CANVAS_SIZE, Math.max(0, value));
}

function rdp(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  const first = points[0]!;
  const last = points[points.length - 1]!;

  let maxDistance = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = distanceToSegment(points[i]!, first, last);
    if (distance > maxDistance) {
      maxDistance = distance;
      index = i;
    }
  }

  if (maxDistance <= tolerance) return [first, last];
  const left = rdp(points.slice(0, index + 1), tolerance);
  const right = rdp(points.slice(index), tolerance);
  return [...left.slice(0, -1), ...right];
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Keeps `count` evenly spaced points, always including both ends. */
function downsample(points: Point[], count: number): Point[] {
  return Array.from({ length: count }, (_, i) => points[Math.round((i * (points.length - 1)) / (count - 1))]!);
}
