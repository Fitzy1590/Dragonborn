import { beforeAll, expect, it } from "vitest";
import { HEROES } from "../../src/data/heroes";
import { dressed, OUTFITS, TRINKETS } from "../../src/data/outfits";
import { FOLK } from "../../src/data/story";
import { SPECIES } from "../../src/data/strays";
import { straySprite } from "../../src/engine/graphics/creatures";
import { choirSprite, flyerSprite, heroSprite } from "../../src/engine/graphics/people";
import type { Baked } from "../../src/engine/graphics/raster";

// Just enough canvas to read the drawn pixels back.
interface Sheet { width: number; height: number; px: Uint8ClampedArray; }
beforeAll(() => {
  Object.assign(globalThis, {
    ImageData: class { data: Uint8ClampedArray<ArrayBuffer>; constructor(w: number, h: number) { this.data = new Uint8ClampedArray(w * h * 4); } },
    document: { createElement: () => { const c = { width: 0, height: 0, px: new Uint8ClampedArray(), getContext: () => ({ putImageData: (d: { data: Uint8ClampedArray<ArrayBuffer> }) => (c.px = d.data) }) }; return c; } },
  });
});
const poses = [{}, { b: 1 }, { w: 1 }, { w: 0.5, l: 0.87 }, { w: -0.5, l: 0.87 }, { w: -1 }, { w: 0.5, l: -0.87 }, { a: 0.35 }, { a: 1 }, { hurt: 1 }];
/** Which edges of the sheet a drawing runs into, and whether any pixel is half clear. */
function faults(name: string, b: Baked): string[] {
  const { width: w, height: h, px } = b.color as unknown as Sheet, bad = new Set<string>();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = px[(y * w + x) * 4 + 3]!;
    if (a && a !== 255) bad.add(`${name}: half-clear pixel`);
    if (a && (x === 0 || y === 0 || x === w - 1 || y === h - 1)) bad.add(`${name}: cut off at ${x === 0 ? "left" : y === 0 ? "top" : x === w - 1 ? "right" : "bottom"}`);
  }
  return [...bad];
}
it("cuts nothing off and leaves no half-clear pixels, in every pose", () => {
  const looks = [...HEROES.map((h) => [h.id, h.look] as const), ...Object.entries(FOLK).map(([id, f]) => [id, f.look] as const)];
  expect([
    ...looks.flatMap(([id, look]) => [...poses, { win: 1 }].flatMap((p) => [false, true].flatMap((back) => faults(`${id} ${JSON.stringify(p)} back ${back}`, heroSprite(look, { ...p, back }))))),
    ...HEROES.flatMap((h) => OUTFITS.flatMap((o) => faults(`${h.id} in ${o.id}`, heroSprite(dressed(h.look, o.id), { a: 1 })))),
    ...looks.flatMap(([id, look]) => faults(`${id} flying`, flyerSprite(look, ["#E8703A", "#2B1A2E"], 1.4))),
    ...SPECIES.flatMap((s) => poses.flatMap((p) => faults(`${s.id} ${JSON.stringify(p)}`, straySprite(s.id, p)))),
    ...SPECIES.flatMap((s) => TRINKETS.flatMap((t) => faults(`${s.id} in ${t.id}`, straySprite(s.id, {}, t.id)))),
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => faults(`choir ${i}`, choirSprite(i / 6))), ...faults("choir strike", choirSprite(0.25, 1)),
  ]).toEqual([]);
});
it("keeps feet on the ground row through a stride, and breathes without moving them", () => {
  const low = (b: Baked) => { const { width: w, px } = b.color as unknown as Sheet; let y = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) y = Math.floor(i / 4 / w); return y; };
  for (const h of HEROES) expect(new Set(poses.slice(0, 7).map((p) => low(heroSprite(h.look, p)))).size, h.id).toBeLessThanOrEqual(1);
  for (const s of SPECIES) { const y = poses.slice(0, 7).map((p) => low(straySprite(s.id, p))); expect(Math.max(...y) - Math.min(...y), `${s.id} ${y}`).toBeLessThanOrEqual(1); }
});
