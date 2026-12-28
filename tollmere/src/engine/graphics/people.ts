import type { Look } from "../../data/heroes";
import { Raster, ramp, type Baked, type Pt, type Ramp } from "./raster";

const STEEL = ramp("#9aa7bd", 0.8), WOOD = ramp("#7a5436"), DARK = ramp("#39343f"), BRASS = ramp("#d09a48", 0.7), PAPER = ramp("#efe3c4"), CUFF = ramp("#6d6270", 0.5);
const line = (R: Raster, a: Pt, b: Pt, r: number, rp: Ramp, z = 9, g = 0): void => R.cap(a[0], a[1], z, r, b[0], b[1], z, r, rp, g);
/** b: breathing, a: casting, w: stride -1..1, l: which foot is in the air (above 0 the far one), blink: eyes shut, hurt: recoil, win: arm raised, back: seen from behind. */
export interface Pose { b?: number; a?: number; w?: number; l?: number; blink?: boolean; hurt?: number; win?: number; back?: boolean; }

function head(R: Raster, h: Look, hx: number, hy: number, sweep: number, back: boolean, shut: boolean): void {
  const skin = ramp(h.skin, h.metal ? 0.75 : 0.4), hair = ramp(h.hair), hat = ramp(h.hat ?? h.hair, 0.5), S = h.style;
  R.cap(hx, hy, 4, 6.6, hx + 0.7, hy + 1.6, 4, 6.2, skin);
  if (!back) for (const e of [1, 5]) for (const y of shut ? [2] : [1, 2]) R.dot(hx + e, hy + y, 40, h.metal ? "#8ff5d0" : "#1a1426", h.metal ? 1 : 0);
  if (S === "vane") { // copper comb and an arrow for a crest
    for (const [x, y] of [[-4, -9], [0, -12], [4, -10]] as Pt[]) R.cap(hx + x * 0.5, hy - 5, 6, 2.6, hx + x, hy + y, 6, 1.5, hair);
    if (!back) R.cap(hx + 6, hy + 2, 9, 1.7, hx + 10, hy + 3, 9, 0.6, BRASS);
    return;
  }
  R.cap(hx - 2.2, hy - 2, 5, 6.7, hx - 1, hy - 3.4, 5, 6, hair); R.cap(hx - 5, hy, 6, 3, hx - 5, hy + 3, 5, 2.2, hair);
  if (back) R.cap(hx + 0.5, hy, 20, 6.5, hx + 0.5, hy + 2, 20, 5.8, hair);
  if (S !== "crop") R.cap(hx + 1, hy - 5, 7, 3, hx + 5, hy - 3.8, 7, 1.8, hair);
  if (S === "crop") { R.cap(hx - 3, hy - 7, 8, 3.8, hx + 5, hy - 8, 8, 2.4, hair); R.cap(hx + 5, hy - 8, 8, 2.2, hx + 8, hy - 4, 8, 1, hair); }
  if (S === "puffs") for (const x of [-7, 4]) R.cap(hx + x, hy - 8, back ? 22 : 3, 4.6, hx + x, hy - 8, back ? 22 : 3, 4.6, hair);
  if (S === "sweep") { R.cap(hx - 3, hy - 6, 8, 4.4, hx + 7, hy - 7, 8, 2, hair); R.cap(hx - 6, hy, 6, 3, hx - 8 - sweep, hy + 6, 5, 1.2, hair); }
  if (S === "locs") for (let i = 0; i < 5; i++) R.cap(hx - 7 + i * (back ? 3.4 : 1.5), hy - 2, (back ? 24 : 7) - i, 1.8, hx - 11 + i * (back ? 5 : 2) - sweep * 2, hy + 13 - i, (back ? 24 : 6) - i, 1.3, hair);
  if (S === "tail") { R.cap(hx - 6, hy - 3, 5, 2.6, hx - 12 - sweep * 5, hy + 2 - sweep, 4, 2.2, hair); R.cap(hx - 12 - sweep * 5, hy + 2 - sweep, 4, 2.2, hx - 15 - sweep * 6, hy + 7 - sweep * 4, 4, 0.8, hair); }
  if (S === "brim") { R.cap(hx - 9, hy - 5, 24, 1.7, hx + 10, hy - 4.5, 24, 1.5, hat); R.cap(hx - 3, hy - 8, 23, 4.6, hx + 2, hy - 8, 23, 4.2, hat); }
  if (S === "flat") { R.cap(hx - 5, hy - 7, 23, 3.4, hx + 4, hy - 7, 23, 3.2, hat); if (!back) R.cap(hx + 5, hy - 5, 24, 1.4, hx + 10, hy - 4, 24, 1, hat); }
  if (S === "kerchief") { R.cap(hx - 3, hy - 5, 22, 5.6, hx + 2, hy - 6, 22, 5, hat); R.cap(hx - 8, hy - 2, 22, 2, hx - 11, hy + 3, 21, 1, hat); if (!back) R.cap(hx + 2, hy + 6, 9, 3.6, hx + 3, hy + 8, 9, 2.6, hair); }
  if (S === "veil") { R.cap(hx - 10, hy - 6, 24, 1.6, hx + 11, hy - 6, 24, 1.5, hat); R.cap(hx - 2, hy - 9, 23, 4.4, hx + 2, hy - 9, 23, 4.2, hat); for (let y = -4; y < 9; y++) for (let x = -9; x < 11; x++) if ((x + y * 2 + 60) % 5 === 0 && Math.abs(x - 1) < 9) R.dot(hx + x, hy + y, 42, "#8f8872"); }
  // outfits add headgear only where the hero has none of their own
  if (["brim", "flat", "kerchief", "veil"].includes(S)) return;
  const cloth = ramp(h.coat ?? h.body, 0.5), trim = ramp(h.trim, 0.6);
  if (h.extra === "hood") { R.cap(hx - 2, hy - 3, 21, 7.6, hx + 1, hy - 5.5, 21, 5.6, cloth); R.cap(hx - 5, hy + 3, 12, 4.4, hx - 3, hy + 8, 8, 4.4, cloth); R.cap(hx + 1, hy - 7, 27, 1.6, hx + 7, hy - 3.6, 27, 1.2, trim); }
  if (h.extra === "cap") { R.cap(hx - 4, hy - 6.5, 22, 4, hx + 3, hy - 7, 22, 3.6, cloth); R.cap(hx - 6, hy - 3.6, 26, 1.2, hx + 6, hy - 4, 26, 1.2, trim); if (!back) R.cap(hx + 6, hy - 4, 27, 1.2, hx + 10, hy - 3, 27, 0.8, cloth); }
  if (h.extra === "goggles") { R.cap(hx - 6, hy - 4, 24, 1.1, hx + 6, hy - 4, 24, 1.1, DARK); if (!back) for (const x of [1.5, 6]) { R.cap(hx + x, hy - 4, 26, 2.5, hx + x, hy - 4, 26, 2.5, BRASS); R.cap(hx + x, hy - 4, 29, 1.4, hx + x, hy - 4, 29, 1.4, ramp("#8fe8e0", 0.9), 0.5); } }
  if (h.extra === "wreath") for (let i = 0; i < 6; i++) { const x = hx - 6 + i * 2.5, y = hy - 6.5 - Math.sin((i / 5) * Math.PI) * 2.4; R.cap(x, y, 26, 0.9, x, y - 3, 26, 0.9, PAPER); R.cap(x, y - 4.6, 27, 1.1, x, y - 6, 27, 0.4, ramp("#ffb03a", 0.9), 1); }
}

/** A hero or a townsperson, facing right. */
export function heroSprite(h: Look, { b = 0, a = 0, w = 0, l = 0, blink = false, hurt = 0, win = 0, back = false }: Pose = {}): Baked {
  const R = new Raster(60, 70), W = h.wide ?? 0;
  R.dx = 6 + a * 2; R.dy = 11 - (h.stilts ? 5 : 0);
  const body = ramp(h.body, h.metal ? 0.8 : 0.5), trim = ramp(h.trim, 0.6), legs = ramp(h.legs), coat = h.coat ? ramp(h.coat) : null, skin = ramp(h.skin, 0.4);
  const cx = 20, lean = a * 3 - hurt * 3, up = Math.round(b + Math.abs(l) * 1.5 - hurt * 1.2), lr = 2.8 + W * 0.3, st = Math.round(w * 5), l1 = Math.max(0, Math.round(l * 3)), l2 = Math.max(0, Math.round(-l * 3));
  R.cap(18, 37, -3, lr, 15 - a * 3 - st, 46 - l1, -3, 2.4, legs);
  if (h.peg) { R.cap(23, 37, 1, lr, 24 + a * 2 + st, 42 - l2, 1, 2.2, legs); R.cap(24 + a * 2 + st, 42 - l2, 2, 1.3, 25 + a * 3 + st, 49 - l2, 2, 1, WOOD); } else R.cap(23, 37, 1, lr, 24 + a * 3 + st, 46 - l2, 1, 2.5, legs);
  if (h.stilts) for (const [x, z, y] of [[14 - a * 3 - st, -4, l1], [25 + a * 3 + st, 3, l2]] as const) R.cap(x, 40 - y, z, 1.1, x - 0.5, 54 - y, z, 1.1, WOOD);
  else { R.cap(15 - a * 3 - st, 47.5 - l1, -3, 2.3, 18 - a * 3 - st, 47.9 - l1, -3, 1.9, DARK); if (!h.peg) R.cap(24 + a * 3 + st, 47.5 - l2, 1, 2.5, 27.5 + a * 3 + st, 48 - l2, 1, 2, DARK); }
  // small parts you could name: boot cuffs, a buckle, a collar and a hem
  if (!h.stilts) { R.cap(13.5 - a * 3 - st, 44 - l1, 1, 0.9, 17 - a * 3 - st, 44 - l1, 1, 0.9, CUFF); if (!h.peg) R.cap(22.5 + a * 3 + st, 44 - l2, 5, 0.9, 26 + a * 3 + st, 44 - l2, 5, 0.9, CUFF); }
  if (h.cape) { const cp = ramp(h.cape), z = back ? 16 : -7; R.cap(17 + lean, 24 - up, z, 4.4 + W, 13 - a * 3 - st * 0.4, 41 - b, z, 5.8, cp); R.cap(13 - a * 3 - st * 0.4, 40, z, 5, 10 - a * 5 - st * 0.6, 46 - b, z, 2.8, cp); }
  if (coat) { R.cap(18 + lean, 30, -2, 6.4, 15 - a * 4, 43 - b, -2, 6.2, coat); R.cap(23 + lean, 32, 0, 5, 26, 42, 0, 3.6, coat); }
  if (h.robe) { const rb = ramp(h.robe); R.cap(cx + 1, 34, 2, 5.6 + W, cx + 0.5, 44, 2, 8 + W * 0.7, rb); for (let x = 13; x < 29; x++) R.dot(x, 50 - (Math.abs(x - 20.5) > 6 ? 1 : 0), 14, h.trim); }
  R.cap(cx + lean, 26 - up, 0, 5.4 + W, cx + 0.5, 35, 0, 4.9 + W * 0.9, body);
  if (h.apron && !back) { const ap = ramp(h.apron); R.cap(cx + 2 + lean, 28 - up, 5, 3.4 + W * 0.6, cx + 2.5, 41, 5, 4.4 + W * 0.7, ap); }
  R.cap(cx - 4 - W * 0.6, 36, 6, 1.2, cx + 5 + W * 0.7, 36, 9, 1.2, trim);
  if (!back && !h.apron) for (const [x, y] of [[3, 35], [4, 35], [3, 36], [4, 36]] as const) R.dot(cx + x, y, 26, y === 35 ? "#ffe2a0" : "#b87f36");
  if (!h.scarf && !back) R.cap(cx + 1 + lean, 21 - up, 6, 1.2, cx + 5 + lean, 22 - up, 6, 1.2, h.coat || h.robe ? trim : ramp(h.trim, 0.3));
  if (coat && !h.stilts) for (let x = 10; x < 21; x++) R.dot(x - a * 4, 46 - b - Math.round(((x - 15) / 5) ** 2 * 2), 16, h.trim);
  if (h.scarf) { const s = ramp(h.scarf, 0.6); R.cap(cx - 3 + lean, 21 - up, 18, 2.6, cx + 5 + lean, 22 - up, 18, 2.4, s); R.cap(cx - 5 + lean, 22 - up, 8, 2.2, cx - 11 - a * 5 - Math.abs(w) * 2, 29 - a * 7 - b, 7, 1.2, s); }
  head(R, h, cx + 1.5 + lean * 1.3, 14 - up + hurt * 1.4, a, back, blink || hurt > 0);
  // far hand, then the wand hand, which lifts from rest to cast
  const lift = Math.max(a, win * 0.9), fx = 28 + W + lean, fy = 32 - up - (h.hands ? lift * 9 : 0) - win * 8;
  R.cap(24 + W * 0.6 + lean, 26 - up, -2, 2.7, fx, fy, -2, 2.2, coat ?? body); R.cap(fx, fy, 1, 2.2, fx, fy, 1, 2.2, skin);
  if (h.tool === "ledger") { R.poly([[fx - 1, fy - 8], [fx + 8, fy - 9], [fx + 8, fy + 2], [fx - 1, fy + 3]], 6, ramp("#7d3a3a"), 0.55); R.poly([[fx, fy - 7], [fx + 7, fy - 8], [fx + 7, fy - 6], [fx, fy - 5]], 7, PAPER, 0.7); }
  if (h.tool === "ladle") { line(R, [fx, fy], [fx + 5, fy - 13], 1, STEEL, 4); R.cap(fx + 5, fy - 14, 6, 3.4, fx + 6, fy - 13, 6, 3.2, STEEL); }
  if (h.tool === "hammer") { line(R, [fx, fy + 2], [fx + 4, fy - 10], 1, WOOD, 3); R.cap(fx + 1, fy - 11, 5, 2.6, fx + 8, fy - 9, 5, 2.6, STEEL); }
  if (h.tool === "wrench") { line(R, [fx, fy + 2], [fx + 4, fy - 11], 1.4, STEEL, 3); R.cap(fx + 2, fy - 14, 4, 1.4, fx + 4, fy - 11, 4, 1.6, STEEL); R.cap(fx + 7, fy - 14, 4, 1.4, fx + 4, fy - 11, 4, 1.6, STEEL); }
  const sx = 16 - W + lean, sy = 26 - up, an = 1.15 - lift * 1.5 + w * 0.3, X = sx + Math.cos(an) * 9.5, Y = sy + Math.sin(an) * 9.5, T = -0.75 + a * 0.6 - win * 0.5, L = 13;
  R.cap(sx, sy, 8, 2.9 + W * 0.3, X, Y, 9, 2.3, coat ?? body); R.cap(X, Y, 10, 2.3, X, Y, 10, 2.3, skin);
  if (h.metal) R.cap(sx, sy - 1, 11, 3.6, sx, sy - 1, 11, 3.6, BRASS);
  const tx = X + Math.cos(T) * L, ty = Y + Math.sin(T) * L;
  line(R, [X, Y], [tx, ty], 1, WOOD, 11); R.cap(tx, ty, 13, 1.3 + a * 1.3, tx, ty, 13, 1.3 + a * 1.3, ramp(h.gem, 0.9), 1);
  if (h.bees) for (const [x, y] of [[36, 12], [40, 20], [6, 10], [2, 22], [38, 4]] as Pt[]) { const d = b ? 1 : 0; R.dot(x + d, y - d, 40, "#ffc93a", 0.8); R.dot(x + 1 + d, y - d, 40, "#2a1d10"); }
  return R.bake();
}

/** A rider on a broom, facing right. f: scarf flutter, l: lean -1..1 */
export function flyerSprite(h: Look, team: readonly [string, string], f = 0, l = 0): Baked {
  const R = new Raster(84, 58); R.dx = 14; R.dy = 8;
  const kit = ramp(team[0], 0.5), trim = ramp(team[1], 0.6), legs = ramp(h.legs), skin = ramp(h.skin), at = (x: number) => 33 - (x - 28) * 0.12 * (1 + l);
  line(R, [2, at(2)], [60, at(60)], 1.3, WOOD, 0);
  for (let i = -3; i <= 3; i++) R.cap(4, at(4), 1, 1.8, -9 + Math.abs(i) * 0.8, at(-8) + i * 2.1 + (i % 2 ? f : -f), 1 - Math.abs(i), 1, ramp("#c8a25a", 0.5)); // bristles
  R.cap(4, at(4), 6, 2.6, 6, at(6), 6, 2.6, trim);
  R.cap(22, 28, -3, 3, 32, 37, -3, 2.4, legs); R.cap(32, 37, -3, 2.2, 24, 42, -3, 1.8, legs);
  if (h.peg) { R.cap(24, 29, 5, 3, 32, 36, 5, 2.4, legs); R.cap(32, 36, 5, 1.3, 23, 43, 5, 1, WOOD); } else { R.cap(24, 29, 5, 3, 34, 37, 5, 2.5, legs); R.cap(34, 37, 5, 2.3, 26, 43, 5, 2, legs); }
  const W = (h.wide ?? 0) * 0.6; R.cap(24, 26, 2, 5 + W, 33, 18, 2, 5.2 + W, kit); R.cap(23, 28, 8, 1.2, 28, 30, 8, 1.2, trim);
  R.cap(28, 17, 1, 2.2, 17, 15 + f * 2, 0, 2.2, trim); R.cap(17, 15 + f * 2, 0, 2.2, 6, 17 - f * 3, 0, 1.2, trim);
  R.cap(33, 20, 8, 2.7, 42, 28, 8, 2.1, kit); R.cap(42, 28, 9, 2.2, 42, 28, 9, 2.2, skin);
  head(R, h, 37, 10, 1.4, false, false);
  return R.bake();
}

function face(R: Raster, x: number, y: number, s: number, z: number, open: number): void {
  const D = ramp("#241018");
  R.cap(x - 3 * s, y, z, 1.3 * s, x - 3 * s, y + s, z, 1.3 * s, D); R.cap(x + 2.6 * s, y, z, 1.3 * s, x + 2.6 * s, y + s, z, 1.3 * s, D);
  R.cap(x - 0.4 * s, y + 5 * s, z, 1.7 * s, x - 0.4 * s, y + (5 + open * 4) * s, z, 1.5 * s, D);
}
/** The Candle Choir: seven melted candles, singing. Faces left. s: idle phase 0..1, j: flinch or attack 0..1 */
export function choirSprite(s: number, j = 0): Baked {
  const R = new Raster(152, 152); R.dx = 12; R.dy = 14;
  const wax = ramp("#e6cfa4", 0.6), back = ramp("#b58f74", 0.3), fl = ramp("#ffb03a", 0.9), hot = ramp("#fff0b0", 0.9);
  R.cap(26, 122, -10, 8, 112, 122, -10, 8, ramp("#8a5a34", 0.5)); R.cap(18, 126, 4, 5, 120, 126, 4, 5, ramp("#a8703c", 0.6));
  for (const [i, x, y, r, z] of [[0, 34, 58, 9, -14], [1, 66, 30, 11, -16], [2, 98, 52, 9, -14], [3, 22, 84, 9, 0], [4, 50, 62, 12, 2], [5, 82, 70, 11, 2], [6, 108, 88, 8, 0]] as const) {
    const w = Math.sin(s * 6.283 + i * 1.3) * 1.6, rp = z < -5 ? back : wax, X = x + w;
    R.cap(X, y, z, r, x, 120, z, r + 2, rp);
    for (let k = 0; k < 5; k++) { const dx = (k - 2) * r * 0.42; R.cap(X + dx, y - 1, z + 6, r * 0.24, x + dx, y + 10 + ((k * 7 + i * 5) % 17), z + 6, r * 0.2, rp); }
    face(R, X, y + 9, r / 9, z + 16, 0.35 + 0.65 * Math.abs(Math.sin(s * 6.283 + i)) + j * 0.6);
    const u = Math.sin(s * 12.566 + i * 2) * 1.6;
    R.cap(X, y - r - 2, z + 4, 0.8, X, y - r + 3, z + 4, 0.8, DARK); R.cap(X, y - r - 6, z + 6, 4, X + u, y - r - 15 - j * 5, z + 6, 0.8, fl, 1); R.cap(X, y - r - 5, z + 8, 2, X + u * 0.5, y - r - 9, z + 8, 0.7, hot, 1);
  }
  return R.bake();
}
