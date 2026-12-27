import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findPath, lineOfSight } from "../../src/engine/world/pathfinding";
import { parseTiled } from "../../src/engine/world/tiled";
import { Wanderer } from "../../src/engine/world/wander";

// a wall at x = 2 with one gap at z = 4
const open = (x: number, z: number) => x >= 0 && x < 5 && z >= 0 && z < 5 && !(Math.floor(x) === 2 && Math.floor(z) !== 4);

describe("pathfinding", () => {
  it("goes round a wall and never through it", () => {
    const path = findPath(open, { x: 0.5, z: 0.5 }, { x: 4.5, z: 0.5 });
    expect(path.at(-1)).toEqual({ x: 4.5, z: 0.5 });
    expect(path.every((p) => open(p.x, p.z))).toBe(true);
    expect(path).toContainEqual({ x: 2.5, z: 4.5 });
  });
  it("gives up when there is no way", () => expect(findPath((x) => x < 2, { x: 0.5, z: 0.5 }, { x: 4.5, z: 0.5 }, 1, 50)).toEqual([]));
  it("sees through open ground only", () => {
    expect(lineOfSight(open, { x: 0.5, z: 0.5 }, { x: 4.5, z: 0.5 })).toBe(false);
    expect(lineOfSight(open, { x: 0.5, z: 4.5 }, { x: 4.5, z: 4.5 })).toBe(true);
  });
  it("keeps a wanderer near home and on open ground", () => {
    const w = new Wanderer({ x: 1, z: 1 }, 5);
    for (let i = 0; i < 2000; i++) {
      w.step(0.05, open);
      expect(open(w.at.x, w.at.z)).toBe(true);
      expect(Math.hypot(w.at.x - 1, w.at.z - 1)).toBeLessThan(2.5);
    }
  });
});

describe("tiled maps", () => {
  it("parses every shipped map", () => {
    const files = readdirSync("src/data/maps").filter((f) => f.endsWith(".json"));
    expect(files).toHaveLength(7);
    for (const f of files) {
      const map = parseTiled(JSON.parse(readFileSync(`src/data/maps/${f}`, "utf8")));
      expect(map.height(0, 0)).toBe(0);
    }
  });
  it("rejects a map without an elevation layer", () => expect(() => parseTiled({ orientation: "orthogonal", width: 1, height: 1, layers: [], properties: [{ name: "originX", value: 0 }, { name: "originZ", value: 0 }] })).toThrow());
});
