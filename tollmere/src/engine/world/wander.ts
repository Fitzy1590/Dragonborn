import { next, rng, type Rng } from "../../core/rng";
import { findPath, lineOfSight, type Open, type Point } from "./pathfinding";

/** A townsperson's daily round: stroll to a spot near home, wait, stroll on. */
export class Wanderer {
  readonly at: Point;
  private path: Point[] = [];
  private wait: number;
  private r: Rng;

  constructor(private readonly home: Point, seed: number, private readonly radius = 1.5, private readonly speed = 1.1) {
    this.at = { ...home };
    this.r = rng(seed);
    this.wait = 1 + next(this.r) * 3;
  }

  /** Returns the direction walked this step, or null while standing. */
  step(dt: number, open: Open): Point | null {
    const to = this.path[0];
    if (!to) {
      if ((this.wait -= dt) > 0) return null;
      this.wait = 2 + next(this.r) * 4;
      const goal = { x: this.home.x + (next(this.r) - 0.5) * 2 * this.radius, z: this.home.z + (next(this.r) - 0.5) * 2 * this.radius };
      if (open(goal.x, goal.z)) this.path = lineOfSight(open, this.at, goal) ? [goal] : findPath(open, this.at, goal, 0.5, 200);
      return null;
    }
    const dx = to.x - this.at.x, dz = to.z - this.at.z, d = Math.hypot(dx, dz), go = this.speed * dt;
    if (d <= go) { Object.assign(this.at, to); this.path.shift(); }
    else { this.at.x += (dx / d) * go; this.at.z += (dz / d) * go; }
    return { x: dx, z: dz };
  }
}
