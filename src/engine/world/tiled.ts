import { z } from "zod";

const Layer = z.object({ name: z.string(), type: z.string(), data: z.array(z.number().int().min(0)).optional() });
const Map_ = z.object({
  orientation: z.literal("orthogonal"),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  layers: z.array(Layer),
  properties: z.array(z.object({ name: z.string(), value: z.unknown() })),
});

export interface TileMap {
  x0: number;
  z0: number;
  width: number;
  depth: number;
  /** World height of a cell. Cells outside the map repeat its edge. */
  height(x: number, z: number): number;
  blocked(x: number, z: number): boolean;
}

/**
 * Reads a Tiled JSON map. The `elevation` tile layer gives each cell's height as
 * gid = height * 4 + 5 (below zero is liquid). Any tile in the optional `collision` layer blocks walking.
 */
export function parseTiled(json: unknown): TileMap {
  const m = Map_.parse(json);
  const prop = (name: string) => z.number().int().parse(m.properties.find((p) => p.name === name)?.value);
  const x0 = prop("originX"), z0 = prop("originZ");
  const layer = (name: string) => m.layers.find((l) => l.type === "tilelayer" && l.name === name)?.data;
  const ground = layer("elevation"), walls = layer("collision");
  if (ground?.length !== m.width * m.height) throw new Error("Tiled map needs a full `elevation` layer");
  const index = (x: number, z: number) => Math.min(m.height - 1, Math.max(0, z - z0)) * m.width + Math.min(m.width - 1, Math.max(0, x - x0));
  return {
    x0, z0, width: m.width, depth: m.height,
    height: (x, z) => (ground[index(x, z)]! - 5) / 4,
    blocked: (x, z) => !!walls?.[index(x, z)],
  };
}
