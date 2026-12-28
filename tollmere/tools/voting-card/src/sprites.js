import { Raster, ramp } from "./raster.js";

const STEEL = ramp("#9aa7bd", 0.8), WOOD = ramp("#7a5436"), DARK = ramp("#39343f"), BRASS = ramp("#d09a48", 0.7), PAPER = ramp("#efe3c4");
const line = (R, a, b, r, rp, z = 9, g = 0) => R.cap(a[0], a[1], z, r, b[0], b[1], z, r, rp, g);

function head(R, h, hx, hy, sweep = 0) {
  const skin = ramp(h.skin, h.metal ? 0.75 : 0.4), hair = ramp(h.hair), hat = ramp(h.hat ?? h.hair, 0.5), S = h.style;
  R.cap(hx, hy, 4, 6.6, hx + 0.7, hy + 1.6, 4, 6.2, skin);
  for (const e of [1, 5]) for (const y of [1, 2]) R.dot(hx + e, hy + y, 40, h.metal ? "#8ff5d0" : "#1a1426", h.metal ? 1 : 0);
  if (S === "vane") { // copper comb and an arrow for a crest
    for (const [x, y] of [[-4, -9], [0, -12], [4, -10]]) R.cap(hx + x * 0.5, hy - 5, 6, 2.6, hx + x, hy + y, 6, 1.5, hair);
    R.cap(hx + 6, hy + 2, 9, 1.7, hx + 10, hy + 3, 9, 0.6, BRASS); return;
  }
  R.cap(hx - 2.2, hy - 2, 5, 6.7, hx - 1, hy - 3.4, 5, 6, hair); R.cap(hx - 5, hy, 6, 3, hx - 5, hy + 3, 5, 2.2, hair);
  if (S !== "crop") R.cap(hx + 1, hy - 5, 7, 3, hx + 5, hy - 3.8, 7, 1.8, hair);
  if (S === "crop") { R.cap(hx - 3, hy - 7, 8, 3.8, hx + 5, hy - 8, 8, 2.4, hair); R.cap(hx + 5, hy - 8, 8, 2.2, hx + 8, hy - 4, 8, 1, hair); }
  if (S === "puffs") for (const x of [-7, 4]) R.cap(hx + x, hy - 8, 3, 4.6, hx + x, hy - 8, 3, 4.6, hair);
  if (S === "sweep") { R.cap(hx - 3, hy - 6, 8, 4.4, hx + 7, hy - 7, 8, 2, hair); R.cap(hx - 6, hy, 6, 3, hx - 8 - sweep, hy + 6, 5, 1.2, hair); }
  if (S === "locs") for (let i = 0; i < 5; i++) R.cap(hx - 7 + i * 1.5, hy - 2, 7 - i, 1.8, hx - 11 + i * 2 - sweep * 2, hy + 13 - i, 6 - i, 1.3, hair);
  if (S === "tail") { R.cap(hx - 6, hy - 3, 5, 2.6, hx - 12 - sweep * 5, hy + 2 - sweep, 4, 2.2, hair); R.cap(hx - 12 - sweep * 5, hy + 2 - sweep, 4, 2.2, hx - 15 - sweep * 6, hy + 7 - sweep * 4, 4, 0.8, hair); }
  if (S === "brim") { R.cap(hx - 9, hy - 5, 12, 1.7, hx + 10, hy - 4.5, 12, 1.5, hat); R.cap(hx - 3, hy - 8, 11, 4.6, hx + 2, hy - 8, 11, 4.2, hat); }
  if (S === "flat") { R.cap(hx - 5, hy - 7, 12, 3.4, hx + 4, hy - 7, 12, 3.2, hat); R.cap(hx + 5, hy - 5, 13, 1.4, hx + 10, hy - 4, 13, 1, hat); }
  if (S === "kerchief") { R.cap(hx - 3, hy - 5, 9, 5.6, hx + 2, hy - 6, 9, 5, hat); R.cap(hx - 8, hy - 2, 8, 2, hx - 11, hy + 3, 7, 1, hat); R.cap(hx + 2, hy + 6, 9, 3.6, hx + 3, hy + 8, 9, 2.6, hair); }
  if (S === "veil") { R.cap(hx - 10, hy - 6, 12, 1.6, hx + 11, hy - 6, 12, 1.5, hat); R.cap(hx - 2, hy - 9, 11, 4.4, hx + 2, hy - 9, 11, 4.2, hat); for (let y = -4; y < 9; y++) for (let x = -9; x < 11; x++) if ((x + y * 2 + 60) % 5 === 0 && Math.abs(x - 1) < 9) R.dot(hx + x, hy + y, 30, "#8f8872"); }
}

/** pose: { b: breathing 0..1, a: casting 0..1 }. Faces right. */
export function heroSprite(h, { b = 0, a = 0 } = {}) {
  const R = new Raster(60, 66), W = h.wide ?? 0; R.dx = 6 + a * 2; R.dy = 11 - (h.stilts ? 5 : 0);
  const body = ramp(h.body, h.metal ? 0.8 : 0.5), trim = ramp(h.trim, 0.6), legs = ramp(h.legs), coat = h.coat && ramp(h.coat), skin = ramp(h.skin, 0.4);
  const cx = 20, lean = a * 3, up = b * 1.1, lr = 2.8 + W * 0.3;
  R.cap(18, 37, -3, lr, 15 - a * 3, 46, -3, 2.4, legs);
  if (h.peg) { R.cap(23, 37, 1, lr, 24 + a * 2, 42, 1, 2.2, legs); R.cap(24 + a * 2, 42, 2, 1.3, 25 + a * 3, 49, 2, 1, WOOD); } else R.cap(23, 37, 1, lr, 24 + a * 3, 46, 1, 2.5, legs);
  if (h.stilts) for (const [x, z] of [[14 - a * 3, -4], [25 + a * 3, 3]]) R.cap(x, 40, z, 1.1, x - 0.5, 54, z, 1.1, WOOD);
  else { R.cap(15 - a * 3, 47.5, -3, 2.3, 18 - a * 3, 48.5, -3, 1.9, DARK); if (!h.peg) R.cap(24 + a * 3, 47.5, 1, 2.5, 27.5 + a * 3, 48.5, 1, 2, DARK); }
  if (coat) { R.cap(18 + lean, 30, -2, 6.4, 15 - a * 4, 43 - b, -2, 6.2, coat); R.cap(23 + lean, 32, 0, 5, 26, 42, 0, 3.6, coat); }
  R.cap(cx + lean, 26 - up, 0, 5.4 + W, cx + 0.5, 35, 0, 4.9 + W * 0.9, body);
  if (h.apron) { const ap = ramp(h.apron); R.cap(cx + 2 + lean, 28 - up, 5, 3.4 + W * 0.6, cx + 2.5, 41, 5, 4.4 + W * 0.7, ap); }
  R.cap(cx - 4 - W * 0.6, 36, 6, 1.2, cx + 5 + W * 0.7, 36, 9, 1.2, trim);
  if (h.scarf) { const s = ramp(h.scarf, 0.6); R.cap(cx - 3 + lean, 21 - up, 9, 2.6, cx + 5 + lean, 22 - up, 9, 2.4, s); R.cap(cx - 5 + lean, 22 - up, 8, 2.2, cx - 11 - a * 5, 29 - a * 7 - b, 7, 1.2, s); }
  head(R, h, cx + 1.5 + lean * 1.3, 14 - up, a);
  // far hand, then the wand hand, which lifts from rest to cast
  const fx = 28 + W + lean, fy = 32 - up - (h.hands ? a * 9 : 0); R.cap(24 + W * 0.6 + lean, 26 - up, -2, 2.7, fx, fy, -2, 2.2, coat ?? body); R.cap(fx, fy, 1, 2.2, fx, fy, 1, 2.2, skin);
  if (h.tool === "ledger") { R.poly([[fx - 1, fy - 8], [fx + 8, fy - 9], [fx + 8, fy + 2], [fx - 1, fy + 3]], 6, ramp("#7d3a3a"), 0.55); R.poly([[fx, fy - 7], [fx + 7, fy - 8], [fx + 7, fy - 6], [fx, fy - 5]], 7, PAPER, 0.7); }
  if (h.tool === "ladle") { line(R, [fx, fy], [fx + 5, fy - 13], 1, STEEL, 4); R.cap(fx + 5, fy - 14, 6, 3.4, fx + 6, fy - 13, 6, 3.2, STEEL); }
  if (h.tool === "hammer") { line(R, [fx, fy + 2], [fx + 4, fy - 10], 1, WOOD, 3); R.cap(fx + 1, fy - 11, 5, 2.6, fx + 8, fy - 9, 5, 2.6, STEEL); }
  if (h.tool === "wrench") { line(R, [fx, fy + 2], [fx + 4, fy - 11], 1.4, STEEL, 3); R.cap(fx + 2, fy - 14, 4, 1.4, fx + 4, fy - 11, 4, 1.6, STEEL); R.cap(fx + 7, fy - 14, 4, 1.4, fx + 4, fy - 11, 4, 1.6, STEEL); }
  const sx = 16 - W + lean, sy = 26 - up, an = 1.15 - a * 1.5, X = sx + Math.cos(an) * 9.5, Y = sy + Math.sin(an) * 9.5, T = -0.75 + a * 0.6;
  R.cap(sx, sy, 8, 2.9 + W * 0.3, X, Y, 9, 2.3, coat ?? body); R.cap(X, Y, 10, 2.3, X, Y, 10, 2.3, skin);
  if (h.metal) R.cap(sx, sy - 1, 11, 3.6, sx, sy - 1, 11, 3.6, BRASS);
  const L = 13, tx = X + Math.cos(T) * L, ty = Y + Math.sin(T) * L; line(R, [X, Y], [tx, ty], 1, WOOD, 11); R.cap(tx, ty, 13, 1.3 + a * 1.3, tx, ty, 13, 1.3 + a * 1.3, ramp(h.gem, 0.9), 1);
  if (h.bees) for (const [x, y] of [[36, 12], [40, 20], [6, 10], [2, 22], [38, 4]]) { R.dot(x + (b ? 1 : 0), y - (b ? 1 : 0), 40, "#ffc93a", 0.8); R.dot(x + 1 + (b ? 1 : 0), y - (b ? 1 : 0), 40, "#2a1d10"); }
  return R.bake();
}

/** A rider on a broom, facing right, in team colours. f: scarf flutter, l: lean -1..1 */
export function flyerSprite(h, team, { f = 0, l = 0 } = {}) {
  const R = new Raster(84, 58); R.dx = 14; R.dy = 8;
  const kit = ramp(team[0], 0.5), trim = ramp(team[1], 0.6), legs = ramp(h.legs), skin = ramp(h.skin), at = (x) => 33 - (x - 28) * 0.12 * (1 + l);
  line(R, [2, at(2)], [60, at(60)], 1.3, WOOD, 0);
  for (let i = -3; i <= 3; i++) R.cap(4, at(4), 1, 1.8, -9 - Math.abs(i) * -0.8, at(-8) + i * 2.1 + (i % 2 ? f : -f), 1 - Math.abs(i), 1, ramp("#c8a25a", 0.5)); // bristles
  R.cap(4, at(4), 6, 2.6, 6, at(6), 6, 2.6, trim);
  R.cap(22, 28, -3, 3, 32, 37, -3, 2.4, legs); R.cap(32, 37, -3, 2.2, 24, 42, -3, 1.8, legs);
  if (h.peg) { R.cap(24, 29, 5, 3, 32, 36, 5, 2.4, legs); R.cap(32, 36, 5, 1.3, 23, 43, 5, 1, WOOD); } else { R.cap(24, 29, 5, 3, 34, 37, 5, 2.5, legs); R.cap(34, 37, 5, 2.3, 26, 43, 5, 2, legs); }
  const W = (h.wide ?? 0) * 0.6; R.cap(24, 26, 2, 5 + W, 33, 18, 2, 5.2 + W, kit); R.cap(23, 28, 8, 1.2, 28, 30, 8, 1.2, trim);
  R.cap(28, 17, 1, 2.2, 17, 15 + f * 2, 0, 2.2, trim); R.cap(17, 15 + f * 2, 0, 2.2, 6, 17 - f * 3, 0, 1.2, trim);
  R.cap(33, 20, 8, 2.7, 42, 28, 8, 2.1, kit); R.cap(42, 28, 9, 2.2, 42, 28, 9, 2.2, skin);
  head(R, h, 37, 10, 1.4);
  return R.bake();
}

// ---- four bell-wardens. Each fills roughly 130 x 130 texels, standing on the bottom row, facing left.
const face = (R, x, y, s, z, open, glow) => { const D = ramp("#241018"); R.cap(x - 3 * s, y, z, 1.3 * s, x - 3 * s, y + s, z, 1.3 * s, D); R.cap(x + 2.6 * s, y, z, 1.3 * s, x + 2.6 * s, y + s, z, 1.3 * s, D); R.cap(x - 0.4 * s, y + 5 * s, z, 1.7 * s, x - 0.4 * s, y + (5 + open * 4) * s, z, 1.5 * s, glow ? ramp(glow, 0.8) : D, glow ? 1 : 0); };
const BOSS = {
  /** The Candle Choir: seven melted candles, singing. */
  choir(R, { s, j }) {
    const wax = ramp("#e6cfa4", 0.6), back = ramp("#b58f74", 0.3), fl = ramp("#ffb03a", 0.9), hot = ramp("#fff0b0", 0.9);
    R.cap(26, 122, -10, 8, 112, 122, -10, 8, ramp("#8a5a34", 0.5)); R.cap(18, 126, 4, 5, 120, 126, 4, 5, ramp("#a8703c", 0.6));
    for (const [i, x, y, r, z] of [[0, 34, 58, 9, -14], [1, 66, 30, 11, -16], [2, 98, 52, 9, -14], [3, 22, 84, 9, 0], [4, 50, 62, 12, 2], [5, 82, 70, 11, 2], [6, 108, 88, 8, 0]]) {
      const w = Math.sin(s * 6.283 + i * 1.3) * 1.6, rp = z < -5 ? back : wax, X = x + w; R.cap(X, y, z, r, x, 120, z, r + 2, rp);
      for (let k = 0; k < 5; k++) { const dx = (k - 2) * r * 0.42; R.cap(X + dx, y - 1, z + 6, r * 0.24, x + dx, y + 10 + ((k * 7 + i * 5) % 17), z + 6, r * 0.2, rp); }
      face(R, X, y + 9, r / 9, z + 16, 0.35 + 0.65 * Math.abs(Math.sin(s * 6.283 + i)) + j * 0.6);
      R.cap(X, y - r - 2, z + 4, 0.8, X, y - r + 3, z + 4, 0.8, DARK); const u = Math.sin(s * 12.566 + i * 2) * 1.6; R.cap(X, y - r - 6, z + 6, 4, X + u, y - r - 15 - j * 5, z + 6, 0.8, fl, 1); R.cap(X, y - r - 5, z + 8, 2, X + u * 0.5, y - r - 9, z + 8, 0.7, hot, 1);
    }
  },
  /** The Loom That Kept Going: a loom that walked out, still weaving. */
  loom(R, { s, j }) {
    const w = ramp("#8a5a3a"), d = ramp("#5c3a2c"), y0 = Math.sin(s * 6.283) * 1.5;
    for (const [x, z, o] of [[26, 6, -10], [104, 6, 8], [38, -14, -6], [92, -14, 5]]) { R.cap(x, 66 + y0, z, 4, x + o, 98, z, 3.6, z > 0 ? w : d); R.cap(x + o, 98, z, 3.6, x + o * 0.4, 126, z, 2.6, z > 0 ? w : d); }
    for (const x of [26, 104]) { R.cap(x, 14 + y0, 4, 4.6, x, 70 + y0, 4, 4.6, w); R.cap(x, 10 + y0, 5, 6, x, 10 + y0, 5, 6, BRASS); }
    R.cap(20, 18 + y0, 6, 4.4, 110, 18 + y0, 6, 4.4, w); R.cap(20, 68 + y0, 6, 5, 110, 68 + y0, 6, 5, w);
    const C = ["#c2588a", "#eadbc0", "#e0a03c", "#5a6fa0"].map((c) => ramp(c));
    for (let i = 0; i < 24; i++) { const x = 32 + i * 2.8; R.cap(x, 22 + y0, 0, 0.8, x + Math.sin(i + s * 6) * 0.7, 66 + y0, 0, 0.8, C[1]); }
    for (let r = 0; r < 13; r++) for (let i = 0; i < 24; i++) R.cap(32 + i * 2.8, 40 + r * 2 + y0, 2, 1.2, 33 + i * 2.8, 40 + r * 2 + y0, 2, 1.2, C[(Math.abs(i - 12) + r + (r > 6 ? 2 : 0)) % 5 > 2 ? 0 : (i + r) % 7 === 0 ? 2 : (r % 4 === 0 ? 3 : 0)]);
    for (let i = 0; i < 9; i++) { const x = 36 + i * 7; R.cap(x, 72 + y0, 5, 4.4, x - 5 + Math.sin(s * 6.283 + i) * 2, 100 + ((i * 11) % 16), 5, 3.2, C[i % 3 === 1 ? 1 : 0]); }
    const e = (Math.sin(s * 6.283) + 1) * 0.5, ex = 40 + e * 48; R.cap(ex - 9, 33 + y0, 14, 1.4, ex, 33 + y0, 14, 5, BRASS); R.cap(ex, 33 + y0, 14, 5, ex + 9, 33 + y0, 14, 1.4, BRASS); R.cap(ex, 33 + y0, 22, 2.4, ex, 33 + y0, 22, 2.4, ramp("#fff2c0", 0.9), 1);
    for (const [x, y, k] of [[14, 40, 1], [8, 62, 0.6]]) { R.cap(24, y + y0, 8, 2.6, x - j * 10, y + 12 * k + y0, 10, 2, d); R.cap(x - j * 10, y + 12 * k + y0, 11, 1.8, x - 12 - j * 12, y + 24 * k + y0, 11, 0.6, STEEL); }
  },
  /** The Undertow Organ: a pipe organ the sea has been playing. */
  organ(R, { s, j }) {
    const p = ramp("#5f8f8c", 0.75), q = ramp("#3d6468", 0.5), rust = ramp("#a4503a"), sh = ramp("#d9c8b0", 0.6), H = [46, 34, 22, 12, 6, 14, 26, 38, 50];
    R.cap(26, 108, -4, 13, 104, 108, -4, 13, ramp("#4a3a36"));
    H.forEach((y, i) => { const x = 25 + i * 10, Y = y + Math.sin(s * 6.283 + i * 0.8) * 1.4; R.cap(x, Y, -6 + (i % 2), 4.8, x, 104, -6 + (i % 2), 4.8, i % 2 ? q : p); R.cap(x, Y - 3, 0, 5.4, x, Y - 3, 0, 5.4, p); R.cap(x, Y - 4, 7, 3, x, Y - 4, 7, 3, DARK); R.poly([[x - 2, 76], [x + 2, 76], [x + 3, 84], [x - 3, 84]], 6, ramp("#54f0d0", 0.9), 0.5 + 0.4 * Math.sin(s * 6.283 + i), 0.9); });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) { const x = 24 + i * 5.8, y = 96 + r * 8 - r * 0, k = (i * 3 + r + Math.floor(s * 6)) % 5 === 0 ? 1.6 : 0; R.poly([[x, y + k], [x + 5, y + k], [x + 5, y + 6 + k], [x, y + 6 + k]], 12 + r, i % 3 === 1 ? DARK : PAPER, 0.65); }
    for (const [x, y, r] of [[30, 60, 4], [38, 88, 3], [92, 64, 4.5], [104, 82, 3.4], [66, 52, 3], [50, 116, 5], [84, 118, 4]]) { R.cap(x, y, 8, r, x, y, 8, r, sh); R.cap(x, y, 14, r * 0.4, x, y, 14, r * 0.4, DARK); }
    for (const [x, d, z] of [[24, -1, 6], [40, -1, 10], [92, 1, 10], [108, 1, 6]]) { const u = Math.sin(s * 6.283 + x) * 2 - (d < 0 ? j * 8 : 0); R.cap(x, 110, z, 4.4, x + d * 14 + u, 100, z, 4, rust); R.cap(x + d * 14 + u, 100, z, 4, x + d * 20 + u, 126, z, 1.4, rust); }
  },
  /** The Standing Argument: two cairns that have leaned on the same point for a century. */
  cairn(R, { s, j }) {
    const g = ["#8d8f9e", "#747688", "#9da08f", "#666a78"].map((c) => ramp(c, 0.45)), moss = ramp("#9aad4a", 0.5), lit = "#d8f06a";
    const stack = (x0, x1, flip, ph) => { const N = [[118, 21, 9], [101, 18, 9], [85, 19, 8.5], [68, 14, 9], [50, 16, 11], [31, 11, 8], [18, 6, 5]]; N.forEach(([y, w, r], i) => { const t = i / 6, x = x0 + (x1 - x0) * t + Math.sin(s * 6.283 + ph + i * 0.5) * (i * 0.35), tilt = ((i * 37 + flip) % 7 - 3) * 0.8; R.cap(x - w + r, y + tilt, flip, r, x + w - r, y - tilt, flip, r, g[(i + flip + 4) % 4]); if (i < 6) R.cap(x - w * 0.5, y - r + 1, flip + r * 0.5, 1.7, x + w * 0.2, y - r + 0.6, flip + r * 0.5, 1.4, moss); if (i === 4) face(R, x - 2, y - 3, 1.5, flip + 24, 0.4 + 0.6 * Math.abs(Math.sin(s * 6.283 + ph)) + j * 0.5, lit); }); };
    stack(38, 52, 0, 0); stack(97, 80, 3, 2.4);
    for (const [a, b] of [[[20, 92], [-2 - j * 10, 104 - j * 14]], [[112, 90], [130, 106]]]) { R.cap(...a, 10, 5, ...b, 12, 5.6, g[1]); R.cap(b[0], b[1] + 5, 13, 6.5, b[0] - 2, b[1] + 9, 13, 6, g[0]); }
    for (let i = 0; i < 9; i++) R.cap(64 + Math.sin(i * 2.1) * 4, 34 + i * 9, 16, 1, 66 + Math.sin(i * 2.1 + 2) * 4, 42 + i * 9, 16, 0.8, ramp(lit, 0.9), 0.9);
  },
};
/** pose: { s: idle phase 0..1, j: flinch or attack 0..1 } */
export function bossSprite(kind, pose = {}) { const R = new Raster(152, 146); R.dx = 12; R.dy = 14; BOSS[kind](R, { s: 0, j: 0, ...pose }); return R.bake(); }
