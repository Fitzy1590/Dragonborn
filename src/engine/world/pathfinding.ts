export interface Point { x: number; z: number; }
export type Open = (x: number, z: number) => boolean;

/** True when every point on the straight line is open. */
export function lineOfSight(open: Open, a: Point, b: Point, step = 0.25): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step);
  for (let i = 1; i < n; i++) if (!open(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
}

/** A* over a grid of `cell`-sized squares, 4 directions. Returns the cell centres after the start, or [] if there is no way. */
export function findPath(open: Open, from: Point, to: Point, cell = 1, limit = 600): Point[] {
  const at = (v: number) => Math.floor(v / cell);
  const centre = (x: number, z: number): Point => ({ x: (x + 0.5) * cell, z: (z + 0.5) * cell });
  const gx = at(to.x), gz = at(to.z);
  interface Node { x: number; z: number; g: number; f: number; up: Node | null; }
  const start: Node = { x: at(from.x), z: at(from.z), g: 0, f: 0, up: null };
  const todo = [start], best = new Map([[`${start.x},${start.z}`, 0]]);
  for (let seen = 0; todo.length && seen < limit; seen++) {
    let k = 0;
    for (let i = 1; i < todo.length; i++) if (todo[i]!.f < todo[k]!.f) k = i;
    const n = todo.splice(k, 1)[0]!;
    if (n.x === gx && n.z === gz) {
      const path: Point[] = [];
      for (let p: Node = n; p.up; p = p.up) path.unshift(centre(p.x, p.z));
      return path;
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const x = n.x + dx, z = n.z + dz, g = n.g + 1, key = `${x},${z}`, c = centre(x, z);
      if (g >= (best.get(key) ?? Infinity) || !open(c.x, c.z)) continue;
      best.set(key, g);
      todo.push({ x, z, g, f: g + Math.abs(x - gx) + Math.abs(z - gz), up: n });
    }
  }
  return [];
}
