import { next, rng, type Rng } from "../../core/rng";

/** World scale is compact: the flats are about 60 units across, so speeds are scaled down from SPEC.md section 6.1. */
export const FLIGHT = { speed: 11, climb: 6.5, response: 3.4, floor: 1.1, ceiling: 13, x: 25, near: 11, far: -1.5, wind: 1.5, ring: 1.7, masts: [[-17, 3.4, 5], [-7.5, 8.2, 6.4], [4, 5.4, 4.6], [15, 8, 7.2], [20, 1.4, 5.6], [-1.6, 0.6, 8.4]] as readonly (readonly [number, number, number])[] } as const;
export interface Rider { x: number; y: number; z: number; vx: number; vy: number; vz: number; }
export interface Flight { rider: Rider; wind: { x: number; z: number; turn: number }; rung: boolean[]; rng: Rng; time: number; }
export const takeOff = (seed: number, x = 0, z = 6): Flight => ({ rider: { x, y: 1.4, z, vx: 0, vy: 3, vz: 0 }, wind: { x: 0.6, z: 0, turn: 3 }, rung: FLIGHT.masts.map(() => false), rng: rng(seed), time: 0 });

/** One fixed step. Riders steer by target velocity, and wind turns them back at the edges. Returns the bells struck. */
export function fly(f: Flight, stick: readonly [number, number], lift: number, dt: number): number[] {
  const r = f.rider, F = FLIGHT;
  f.time += dt;
  if ((f.wind.turn -= dt) <= 0) {
    const a = next(f.rng) * Math.PI * 2, g = 0.3 + next(f.rng) * 0.7;
    f.wind = { x: Math.cos(a) * g, z: Math.sin(a) * g * 0.5, turn: 3 + next(f.rng) * 4 };
  }
  const k = 1 - Math.exp(-F.response * dt);
  const back = (v: number, lo: number, hi: number) => (v < lo ? (lo - v) * 5 : v > hi ? (hi - v) * 5 : 0);
  r.vx += (stick[0] * F.speed + f.wind.x * F.wind + back(r.x, -F.x, F.x) - r.vx) * k;
  r.vz += (stick[1] * F.speed * 0.8 + f.wind.z * F.wind + back(r.z, F.far, F.near) - r.vz) * k;
  r.vy += (lift * F.climb + back(r.y, F.floor + 0.3, F.ceiling) - r.vy) * k;
  r.x += r.vx * dt;
  r.z += r.vz * dt;
  r.y = Math.max(F.floor, r.y + r.vy * dt);
  const struck: number[] = [];
  F.masts.forEach(([x, z, h], i) => {
    if (!f.rung[i] && Math.hypot(r.x - (x + 1.1), r.y - (h - 0.4), r.z - z) < F.ring) {
      f.rung[i] = true;
      struck.push(i);
    }
  });
  return struck;
}
