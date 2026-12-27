/** Seeded mulberry32. All gameplay randomness goes through this so saves and replays match. */
export interface Rng {
  state: number;
}
export const rng = (seed: number): Rng => ({ state: seed >>> 0 });
export function next(r: Rng): number {
  r.state = (r.state + 0x6d2b79f5) >>> 0;
  let t = r.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const range = (r: Rng, lo: number, hi: number): number => lo + next(r) * (hi - lo);
export const int = (r: Rng, lo: number, hi: number): number => Math.floor(range(r, lo, hi + 1));
