import type { DragonLook, EnemyDef } from "../../data/enemies";
// Pixel sprites from code: capsules lit per pixel, quantised to a short ramp and inked.
// Each sprite also gets a normal map, so the diorama's lights shape it.

export type RGB = [number, number, number];
type Ramp = RGB[];
type Pt = [number, number];
export interface Baked { color: HTMLCanvasElement; normal: HTMLCanvasElement; glow: HTMLCanvasElement; }
const hexRgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Five steps, dark to bright: shadows lean violet, highlights lean warm. */
export function ramp(hex: string, lift = 0.5): Ramp {
  const c = hexRgb(hex);
  return [mixc(c, [18, 10, 38], 0.68), mixc(c, [28, 16, 52], 0.4), c, mixc(c, [255, 236, 200], lift * 0.45), mixc(c, [255, 246, 226], lift)];
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
const L: RGB = [-0.45, -0.68, 0.58];

export class Raster {
  w: number; h: number; rgb: Float32Array; nor: Float32Array; glow: Float32Array; z: Float32Array; dx: number; dy: number;
  constructor(w: number, h: number) {
    this.w = w; this.h = h;
    const n = w * h;
    this.rgb = new Float32Array(n * 3);
    this.nor = new Float32Array(n * 3);
    this.glow = new Float32Array(n);
    this.z = new Float32Array(n).fill(-1e9);
    this.dx = 0;
    this.dy = 0;
  }
  put(x: number, y: number, z: number, r: Ramp, shade: number, n: RGB, glow = 0): void {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (z < this.z[i]!) return;
    this.z[i] = z;
    const s = clamp(Math.floor(shade * r.length + BAYER[(y & 3) * 4 + (x & 3)]! * 0.45), 0, r.length - 1);
    for (let k = 0; k < 3; k++) { this.rgb[i * 3 + k] = r[s]![k]!; this.nor[i * 3 + k] = n[k]!; }
    this.glow[i] = glow;
  }
  /** A capsule between two spheres. */
  cap(x0: number, y0: number, z0: number, r0: number, x1: number, y1: number, z1: number, r1: number, r: Ramp, glow = 0): void {
    x0 += this.dx; x1 += this.dx; y0 += this.dy; y1 += this.dy;
    const m = Math.max(r0, r1) + 1, vx = x1 - x0, vy = y1 - y0, l2 = vx * vx + vy * vy || 1e-6;
    for (let y = Math.floor(Math.min(y0, y1) - m); y <= Math.max(y0, y1) + m; y++)
      for (let x = Math.floor(Math.min(x0, x1) - m); x <= Math.max(x0, x1) + m; x++) {
        const px = x + 0.5, py = y + 0.5, t = clamp(((px - x0) * vx + (py - y0) * vy) / l2);
        const rr = r0 + (r1 - r0) * t, ex = px - x0 - vx * t, ey = py - y0 - vy * t, d2 = ex * ex + ey * ey;
        if (d2 > rr * rr) continue;
        const nx = ex / rr, ny = ey / rr, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const sh = clamp((nx * L[0] + ny * L[1] + nz * L[2]) * 0.52 + 0.4);
        this.put(x, y, z0 + (z1 - z0) * t + nz * rr, r, sh, [nx, -ny, nz], glow);
      }
  }
  /** A flat polygon; shade is a number or a function of (x, y). */
  poly(pts: Pt[], z: number, r: Ramp, shade: number | ((x: number, y: number) => number) = 0.5, glow = 0, n: RGB = [0, 0.2, 0.98]): void {
    const p = pts.map(([x, y]): Pt => [x + this.dx, y + this.dy]), ys = p.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs: number[] = [], sy = y + 0.5;
      p.forEach((a, i) => { const b = p[(i + 1) % p.length]!; if (a[1] <= sy !== b[1] <= sy) xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.round(xs[i]!); x < Math.round(xs[i + 1]!); x++) this.put(x, y, z, r, typeof shade === "function" ? shade(x - this.dx, y - this.dy) : shade, n, glow);
    }
  }
  dot(x: number, y: number, z: number, hex: string, glow = 0): void { const c = hexRgb(hex); this.put(x + this.dx, y + this.dy, z, [c], 0.5, [0, 0, 1], glow); }
  /** { color, normal, glow } canvases, inked outside and at depth edges. */
  bake(ink = "#0a0816"): Baked {
    const { w, h, z } = this, I = hexRgb(ink), n = w * h, out = [new ImageData(w, h), new ImageData(w, h), new ImageData(w, h)] as const;
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && z[y * w + x]! > -1e8;
    for (let i = 0; i < n; i++) {
      const x = i % w, y = (i / w) | 0, j = i * 4, on = solid(x, y);
      const nb: Pt[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      if (on || nb.some(([a, b]) => solid(x + a, y + b))) {
        let c = I;
        if (on) {
          c = [this.rgb[i * 3]!, this.rgb[i * 3 + 1]!, this.rgb[i * 3 + 2]!];
          if (!this.glow[i] && nb.some(([a, b]) => solid(x + a, y + b) && z[(y + b) * w + x + a]! - z[i]! > 4.2)) c = mixc(c, I, 0.62);
        }
        out[0].data.set([c[0], c[1], c[2], 255], j);
        const N: RGB = on ? [this.nor[i * 3]!, this.nor[i * 3 + 1]!, this.nor[i * 3 + 2]!] : [0, 0, 1];
        out[1].data.set([N[0] * 127 + 128, N[1] * 127 + 128, N[2] * 127 + 128, 255], j);
        const g = on ? Math.max(this.glow[i]!, 0.17) : 0; // a little self-light keeps heroes readable at night
        out[2].data.set([c[0] * g, c[1] * g, c[2] * g, 255], j);
      } else out[1].data.set([128, 128, 255, 255], j);
    }
    const canvas = (d: ImageData): HTMLCanvasElement => {
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      cv.getContext("2d")!.putImageData(d, 0, 0);
      return cv;
    };
    return { color: canvas(out[0]), normal: canvas(out[1]), glow: canvas(out[2]) };
  }
}

// ---- the 15 heroes: one body, dressed by data
const SK = { fair: "#e8b48e", tan: "#c98d62", deep: "#8a5638", pale: "#dcc3c4", bone: "#b9b3c9" };
export interface Look {
  metal?: string; glowing?: boolean;
  id: string; wp: string; skin: string; hair: string; style: string; body: string; trim: string; legs: string;
  cape?: string; robe?: number; plate?: number; shield?: string; halo?: string; gem?: string; wide?: number;
}
export const LOOKS: readonly Look[] = [
  { id: "kaelen", wp: "greatsword", skin: SK.tan, hair: "#a5331f", style: "spiky", body: "#7b2430", trim: "#e0a03c", legs: "#33313f", cape: "#c23b22", plate: 1 },
  { id: "lyra", wp: "staff", skin: SK.pale, hair: "#cfe3f2", style: "long", body: "#3d6ea8", trim: "#bfe9f7", legs: "#27406e", robe: 1, gem: "#8ff0ff" },
  { id: "seraphina", wp: "mace", skin: SK.fair, hair: "#e9c35c", style: "bun", body: "#e6e0d2", trim: "#d9a441", legs: "#a8987e", robe: 1, plate: 1, shield: "#d9a441", halo: "#ffe9a0" },
  { id: "vane", wp: "daggers", skin: SK.pale, hair: "#2b2440", style: "hood", body: "#3a2f55", trim: "#8f6fd6", legs: "#221c33", cape: "#2c2444" },
  { id: "roderick", wp: "spear", skin: SK.fair, hair: "#5b6f95", style: "helm", body: "#3b5fae", trim: "#d4dbe8", legs: "#2a3352", cape: "#27458c", plate: 1 },
  { id: "thorin", wp: "axes", skin: SK.tan, hair: "#c9763a", style: "beard", body: "#5a4a3a", trim: "#8fb7ff", legs: "#3a2f2a", wide: 1.5, plate: 1 },
  { id: "malakor", wp: "scythe", skin: SK.bone, hair: "#1d1a2c", style: "hood", body: "#2a2342", trim: "#b04fd8", legs: "#1a1629", robe: 1, cape: "#1d1830" },
  { id: "gromm", wp: "hammer", skin: SK.deep, hair: "#3b3230", style: "bald", body: "#8a7a5e", trim: "#c8b283", legs: "#5a4c3b", wide: 2.6, plate: 1, shield: "#94866c" },
  { id: "elowen", wp: "wand", skin: SK.fair, hair: "#5d8f3e", style: "long", body: "#4f7f47", trim: "#d6cf7a", legs: "#36522f", robe: 1, gem: "#b6f07a" },
  { id: "aurelia", wp: "rapier", skin: SK.fair, hair: "#f0ede6", style: "pony", body: "#a33049", trim: "#7fd0ee", legs: "#ded5c8", cape: "#36598f" },
  { id: "zephyr", wp: "cannon", skin: SK.tan, hair: "#7fae3a", style: "goggles", body: "#7a5530", trim: "#b9e04a", legs: "#41352c" },
  { id: "kieran", wp: "bow", skin: SK.deep, hair: "#4a2f22", style: "pony", body: "#4b6a4a", trim: "#caa46a", legs: "#4a3b2c", cape: "#6b5638" },
  { id: "timothy", wp: "book", skin: SK.fair, hair: "#b9b4ac", style: "tophat", body: "#4d3b66", trim: "#d7a94c", legs: "#2f2840", gem: "#ffe08a" },
  { id: "valerie", wp: "lute", skin: SK.tan, hair: "#b7452f", style: "feather", body: "#1f7a78", trim: "#f0c45c", legs: "#3b2d4d", cape: "#7a2f5a" },
  { id: "astrid", wp: "astrolabe", skin: SK.deep, hair: "#2d3370", style: "long", body: "#2c3a86", trim: "#e8d08a", legs: "#1d2456", robe: 1, gem: "#cbb8ff" },
];
const STEEL = ramp("#9aa7bd", 0.8), WOOD = ramp("#6d4a2e"), DARK = ramp("#39364a"), GOLD = ramp("#d6a340", 0.7);

/** b: breathing, a: attack, w: walk stride (-1..1), hurt: recoil, win: arm raised, back: seen from behind. */
export interface Pose { b?: number; a?: number; w?: number; hurt?: number; win?: number; back?: boolean; }
export function heroSprite(h: Look, { b = 0, a = 0, w = 0, hurt = 0, win = 0, back = false }: Pose = {}): Baked {
  const R = new Raster(56, 60), W = h.wide ?? 0;
  const skin = ramp(h.skin, 0.4), hair = ramp(h.hair), body = ramp(h.body), trim = ramp(h.trim, 0.6), legs = ramp(h.legs), cape = h.cape && ramp(h.cape);
  R.dx = 4 + a * 2; R.dy = 6;
  const cx = 20, lean = a * 3 - hurt * 3.5, up = b * 1.1 + Math.abs(w) * 0.8 - hurt;
  // legs
  const legR = 2.9 + W * 0.3;
  const st = w * 4;
  R.cap(18, 37, -3, legR, 15 - a * 3 - st, 46 - Math.max(0, -w) * 2, -3, 2.5, legs); R.cap(15 - a * 3 - st, 47.5 - Math.max(0, -w) * 2, -3, 2.3, 18 - a * 3 - st, 48.5 - Math.max(0, -w) * 2, -3, 1.9, DARK);
  R.cap(23, 37, 1, legR, 24 + a * 3 + st, 46 - Math.max(0, w) * 2, 1, 2.6, legs); R.cap(24 + a * 3 + st, 47.5 - Math.max(0, w) * 2, 1, 2.5, 27.5 + a * 3 + st, 48.5 - Math.max(0, w) * 2, 1, 2, DARK);
  if (cape) { R.cap(16 + lean, 25 - up, -6, 4 + W, 11 - a * 3, 42 - b, -8, 5.4, cape); R.cap(11 - a * 3, 40, -8, 5, 8 - a * 5, 46 - b, -8, 2.6, cape); }
  if (h.robe) { R.cap(cx + 1, 34, 1, 5.4, cx + 0.5, 44, 1, 8, body); for (let x = 13; x < 29; x++) R.dot(x, 49 - (Math.abs(x - 20.5) > 6 ? 1 : 0), 12, h.trim); R.cap(cx + 2, 34, 6, 1.4, cx + 3, 47, 8, 1.3, trim); }
  // torso and belt
  R.cap(cx + lean, 26 - up, 0, 5.6 + W, cx + 0.5, 35, 0, 5 + W * 0.8, body);
  R.cap(cx - 4 - W * 0.6, 36, 3, 1.4, cx + 5 + W * 0.6, 36, 3, 1.4, trim);
  if (h.plate) R.cap(cx + 2 + lean, 26 - up, 3, 3.6 + W * 0.5, cx + 2, 30, 3, 2.6 + W * 0.4, h.robe ? trim : STEEL);
  // head, set slightly forward: three-quarter view facing right
  const hx = cx + 1.5 + lean * 1.3, hy = 14 - up + hurt * 2;
  R.cap(hx, hy, 4, 6.7, hx + 0.7, hy + 1.5, 4, 6.3, skin);
  if (!back) { R.dot(hx + 1, hy + 1, 40, "#1a1426"); R.dot(hx + 5, hy + 1, 40, "#1a1426"); if (!hurt) { R.dot(hx + 1, hy + 2, 40, "#1a1426"); R.dot(hx + 5, hy + 2, 40, "#1a1426"); } }
  else R.cap(hx + 0.5, hy, 42, 6.6, hx + 0.5, hy + 2.5, 42, 6, h.style === "bald" ? skin : h.style === "helm" ? STEEL : h.style === "hood" ? ramp(h.body) : hair);
  const S = h.style;
  if (S !== "bald") { R.cap(hx - 2.2, hy - 2, 5, 6.8, hx - 1, hy - 3.6, 5, 6.2, hair); R.cap(hx + 1, hy - 5, 7, 3.2, hx + 5, hy - 3.6, 7, 2, hair); R.cap(hx - 5, hy, 6, 3.2, hx - 5, hy + 4, 5, 2.4, hair); }
  if (S === "spiky") for (const [x, y] of [[-9, -5], [-7, -10], [-1, -13], [5, -11], [-10, 1]] as Pt[]) R.cap(hx - 2, hy - 4, 5, 4, hx + x, hy + y, 5, 0.7, hair);
  if (S === "long") { R.cap(hx - 5, hy, 3, 4.4, hx - 8 - a * 3, hy + 16, 1, 2.6, hair); R.cap(hx - 6, hy + 14, 1, 2.8, hx - 9 - a * 3, hy + 20, 1, 1, hair); }
  if (S === "bun") { R.cap(hx - 7, hy - 5, 4, 3.6, hx - 7, hy - 5, 4, 3.6, hair); }
  if (S === "pony") { R.cap(hx - 6, hy - 4, 3, 3, hx - 12 - a * 4, hy + 4 - b, 2, 2.4, hair); R.cap(hx - 12 - a * 4, hy + 4 - b, 2, 2.4, hx - 12, hy + 11, 2, 0.8, hair); }
  if (S === "hood") { const c = ramp(h.body); R.cap(hx - 2, hy - 1.5, 6, 7.8, hx - 1, hy - 4, 6, 6.6, c); R.cap(hx - 4, hy + 4, 6, 5, hx - 3, hy + 8, 6, 5, c); R.cap(hx - 6, hy - 6, 6, 4, hx - 11, hy - 6, 5, 1, c); for (let i = 0; i < 9; i++) R.dot(hx + 5 - Math.abs(i - 4) * 0.55 - (i < 4 ? 0 : 1), hy - 5 + i, 30, i % 2 ? h.trim : h.body); }
  if (S === "helm") { R.cap(hx - 1, hy - 2, 7, 7.4, hx, hy - 4, 7, 6.6, STEEL); R.cap(hx - 2, hy - 8, 8, 2, hx - 12, hy - 13, 6, 0.9, ramp(h.cape ?? h.body)); R.cap(hx + 2, hy - 2.5, 13, 1.3, hx + 7, hy - 1.5, 13, 1, GOLD); }
  if (S === "beard") { R.cap(hx + 1, hy + 6, 9, 4.2, hx + 2, hy + 13, 8, 1.6, hair); R.cap(hx + 5, hy + 5, 9, 2, hx + 6, hy + 10, 8, 1, hair); }
  if (S === "bald") { R.cap(hx + 1, hy + 6, 9, 3.4, hx + 2, hy + 8, 9, 2.4, hair); R.cap(hx - 1, hy - 1.5, 13, 1, hx + 6, hy - 1.5, 13, 0.9, hair); }
  if (S === "goggles") { R.cap(hx + 1, hy - 4, 14, 2, hx + 1, hy - 4, 14, 2, ramp("#b9e04a", 0.8), 0.5); R.cap(hx + 5, hy - 4, 14, 1.8, hx + 5, hy - 4, 14, 1.8, ramp("#b9e04a", 0.8), 0.5); }
  if (S === "tophat") { R.poly([[hx - 9, hy - 6], [hx + 9, hy - 6], [hx + 9, hy - 4], [hx - 9, hy - 4]], 22, ramp("#2f2840"), 0.5); R.poly([[hx - 6, hy - 16], [hx + 6, hy - 16], [hx + 5, hy - 6], [hx - 5, hy - 6]], 22, ramp("#3b3152"), (x) => 0.75 - (x - hx + 6) / 18); R.poly([[hx - 5, hy - 8], [hx + 6, hy - 8], [hx + 6, hy - 6], [hx - 5, hy - 6]], 23, GOLD, 0.6); }
  if (S === "feather") { R.cap(hx - 2, hy - 7, 8, 4.4, hx + 5, hy - 6, 8, 2.6, ramp("#7a2f5a")); R.cap(hx - 5, hy - 8, 9, 1.8, hx - 13, hy - 15, 8, 0.8, GOLD); }
  if (h.halo) for (let i = 0; i < 26; i++) { const t = (i / 26) * 6.283; R.dot(Math.round(hx - 1 + Math.cos(t) * 8), Math.round(hy - 11 + Math.sin(t) * 2.2), 30, h.halo, 1); }
  // arms; the weapon hand swings from rest to strike
  const sx = 16 - W + lean, sy = 26 - up, ang = 1.15 - a * 1.5 - win * 2.3, hxx = sx + Math.cos(ang) * 9.5, hyy = sy + Math.sin(ang) * 9.5;
  const fx = 28 + W + lean + a * 2, fy = 32 - up;
  R.cap(24 + W * 0.6 + lean, 26 - up, -2, 2.8, fx, fy, -2, 2.3, body); R.cap(fx, fy, 0, 2.2, fx, fy, 0, 2.2, skin);
  R.cap(sx, sy, 8, 3 + W * 0.3, hxx, hyy, 9, 2.4, body); R.cap(hxx, hyy, 10, 2.3, hxx, hyy, 10, 2.3, skin);
  if (h.plate) R.cap(sx - 0.5, sy - 1, 11, 3.8 + W * 0.4, sx, sy, 11, 3.6 + W * 0.4, trim);
  const STEEL_W = h.metal ? ramp(h.metal, 0.8) : STEEL, wg = h.glowing ? 1 : 0;
  const X = hxx, Y = hyy, aim = (len: number, r0: number, r1: number, rp: Ramp, th: number, z = 9, g = 0) => R.cap(X, Y, z, r0, X + Math.cos(th) * len, Y + Math.sin(th) * len, z, r1, rp, g);
  const T = -0.95 + a * 1.05 - win * 0.6 + hurt * 0.8; // weapon angle: up at rest, forward in the strike
  switch (h.wp) {
    case "greatsword": aim(5, 1.2, 1, WOOD, T + Math.PI); aim(26, 2.5, 1.5, STEEL_W, T, 7, wg); R.cap(X + Math.cos(T) * 3 - Math.sin(T) * 4, Y + Math.sin(T) * 3 + Math.cos(T) * 4, 10, 1.3, X + Math.cos(T) * 3 + Math.sin(T) * 4, Y + Math.sin(T) * 3 - Math.cos(T) * 4, 10, 1.3, GOLD); break;
    case "rapier": aim(23, 1, 0.7, STEEL_W, T, 9, wg); R.cap(X + 2, Y - 2, 11, 2.4, X + 2, Y - 2, 11, 2.4, GOLD); break;
    case "daggers": aim(11, 1.5, 0.7, STEEL_W, T, 9, wg); R.cap(fx, fy, -1, 1.4, fx + 10, fy - 6 + a * 5, -1, 0.7, STEEL_W); break;
    case "staff": case "wand": { const n = h.wp === "wand" ? 11 : 24; aim(n, 1.1, 1.1, WOOD, T - 0.35); if (h.wp === "staff") aim(15, 1.1, 1, WOOD, T - 0.35 + Math.PI); const gx = X + Math.cos(T - 0.35) * (n + 2), gy = Y + Math.sin(T - 0.35) * (n + 2); R.cap(gx, gy, 12, 3, gx, gy, 12, 3, ramp(h.metal ?? h.gem ?? "#ffffff", 0.9), 1); break; }
    case "mace": aim(13, 1.1, 1.1, WOOD, T); R.cap(X + Math.cos(T) * 15, Y + Math.sin(T) * 15, 11, 3.6, X + Math.cos(T) * 15, Y + Math.sin(T) * 15, 11, 3.6, GOLD); break;
    case "spear": aim(22, 1, 1, WOOD, T + 0.15); aim(16, 1, 0.9, WOOD, T + 0.15 + Math.PI); { const t = T + 0.15; R.cap(X + Math.cos(t) * 21, Y + Math.sin(t) * 21, 11, 2.7, X + Math.cos(t) * 30, Y + Math.sin(t) * 30, 11, 0.6, STEEL_W); } break;
    case "axes": for (const [ax, ay, z] of [[X, Y, 10], [fx, fy, -1]] as [number, number, number][]) { const t = T + 0.1; R.cap(ax, ay, z, 1.1, ax + Math.cos(t) * 13, ay + Math.sin(t) * 13, z, 1.1, WOOD); const mx = ax + Math.cos(t) * 11, my = ay + Math.sin(t) * 11; R.cap(mx, my, z + 2, 2, mx - Math.sin(t) * 5, my + Math.cos(t) * 5, z + 2, 4.4, STEEL_W); } break;
    case "scythe": aim(24, 1.1, 1.1, WOOD, T - 0.4); aim(14, 1.1, 1, WOOD, T - 0.4 + Math.PI); { const t = T - 0.4, gx = X + Math.cos(t) * 24, gy = Y + Math.sin(t) * 24; R.cap(gx, gy, 11, 2, gx + 9, gy, 11, 2, STEEL_W); R.cap(gx + 9, gy, 11, 2, gx + 16, gy + 6, 11, 0.7, STEEL_W); } break;
    case "hammer": aim(17, 1.4, 1.4, WOOD, T); { const gx = X + Math.cos(T) * 18, gy = Y + Math.sin(T) * 18; R.cap(gx + Math.sin(T) * 5, gy - Math.cos(T) * 5, 11, 4.6, gx - Math.sin(T) * 5, gy + Math.cos(T) * 5, 11, 4.6, STEEL_W); } break;
    case "cannon": R.cap(X - 3, Y, 11, 2.6, X + 13, Y - 4 + a * 3, 11, 3.6, ramp("#8a6a3c", 0.7)); R.cap(X + 13, Y - 4 + a * 3, 12, 3, X + 14, Y - 4 + a * 3, 12, 2.6, ramp("#b9e04a", 0.8), 1); break;
    case "bow": for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, v = (i - 3) / 4; if (i < 8) R.cap(fx + 5 - u * u * 6, fy - 3 + u * 14, 10, 1.3, fx + 5 - v * v * 6, fy - 3 + v * 14, 10, 1.3, WOOD); } R.cap(fx - 8 * a, fy - 3, 9, 0.7, fx + 10, fy - 3, 11, 0.7, STEEL_W); break;
    case "book": R.poly([[X + 1, Y - 9], [X + 13, Y - 11], [X + 13, Y - 2], [X + 1, Y]], 14, ramp("#7a5a2e"), 0.55); R.poly([[X + 2, Y - 8], [X + 12, Y - 10], [X + 12, Y - 3], [X + 2, Y - 1]], 15, ramp("#efe3bd"), (x) => (Math.abs(x - X - 7) < 1 ? 0.25 : 0.7), 0.25); break;
    case "lute": R.cap(X + 3, Y - 1, 12, 6, X + 5, Y - 3, 12, 5, ramp("#a9642c")); R.cap(X + 7, Y - 5, 13, 1.3, X + 18, Y - 14, 13, 1.2, WOOD); R.cap(X + 4, Y - 2, 17, 1.5, X + 4, Y - 2, 17, 1.5, DARK); break;
    case "astrolabe": for (let i = 0; i < 44; i++) { const t = (i / 44) * 6.283, gx = X + 8, gy = Y - 10; R.dot(Math.round(gx + Math.cos(t) * 8), Math.round(gy + Math.sin(t) * 8), 18, "#e8d08a", 0.5); R.dot(Math.round(gx + Math.cos(t) * 8), Math.round(gy + Math.sin(t) * 3), 19, "#cbb8ff", 1); } R.cap(X + 8, Y - 10, 18, 2.6, X + 8, Y - 10, 18, 2.6, ramp("#cbb8ff", 0.9), 1); break;
  }
  if (h.shield) { const c = ramp(h.shield, 0.7); R.cap(fx + 2, fy - 1, 7, 6.6, fx + 2, fy + 4, 7, 5.2, STEEL); R.cap(fx + 2, fy - 1, 9, 4.6, fx + 2, fy + 3, 9, 3.4, c); }
  return R.bake();
}

/** The boss. f: flap -1..1, j: jaw 0..1, s: sway. */
export function dragonSprite(d: DragonLook, { f = 0, j = 0, s = 0 }: { f?: number; j?: number; s?: number } = {}): Baked {
  const R = new Raster(200, 156);
  R.dx = 14; R.dy = 22;
  const hide = ramp(d.hide), far = ramp(d.hide).map((c): RGB => [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55]), belly = ramp(d.belly, 0.7), wing = ramp(d.wing, 0.35), horn = ramp(d.horn, 0.7), claw = horn;
  type Curve = [Pt, Pt, Pt, Pt];
  const bez = (P: Curve, t: number): Pt => { const u = 1 - t, at = (k: 0 | 1) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]; return [at(0), at(1)]; };
  // wings: arm, wrist and four fingers around the shoulder
  const wingAt = (ox: number, oy: number, z: number, rp: Ramp, bone: Ramp, k: number) => {
    const rot = (x: number, y: number): Pt => { const a = f * 0.2 * k, c = Math.cos(a), n = Math.sin(a); return [ox + x * c - y * n, oy + x * n + y * c]; };
    const S = rot(0, 0), E = rot(16, -34), W = rot(-2, -62), T = ([[34, -84], [66, -66], [82, -38], [74, -8]] as Pt[]).map(([x, y]) => rot(x, y)), B = rot(30, 6);
    const web = (A: Pt, C: Pt, Bn: Pt) => { const m: Pt = [(A[0] + C[0]) / 2 * 0.86 + Bn[0] * 0.14, (A[1] + C[1]) / 2 * 0.86 + Bn[1] * 0.14]; R.poly([Bn, A, m, C], z, rp, (x, y) => { const q = Math.hypot(x - Bn[0], y - Bn[1]) / 86; const e = Math.sin(Math.atan2(y - Bn[1], x - Bn[0]) * 26) * 0.07; return 0.74 - q * 0.62 + e; }, 0, [-0.25, 0.35, 0.9]); };
    T.forEach((t, i) => web(t, T[i + 1] ?? B, W)); R.poly([W, E, S, B], z - 0.2, rp, 0.4);
    R.cap(...S, z + 1, 5, ...E, z + 1, 3.6, bone); R.cap(...E, z + 1, 3.6, ...W, z + 1, 2.8, bone);
    T.forEach((t) => R.cap(...W, z + 1, 2, ...t, z + 1, 0.8, bone)); R.cap(...W, z + 2, 2, W[0] - 7, W[1] - 7, z + 2, 0.6, horn);
  };
  wingAt(92, 72, -40, wing.map((c): RGB => [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6]), far, 0.8);
  // tail
  const tail: Curve = [[112, 92], [146, 116], [168, 112], [172, 78 + s * 4]];
  for (let i = 0; i < 16; i++) { const a = bez(tail, i / 16), b = bez(tail, (i + 1) / 16), r = 12 - i * 0.68; R.cap(...a, -8, r, ...b, -8, r - 0.68, hide); if (i % 2 && d.spikes) R.cap(a[0], a[1] - r, -7, 2.2, a[0] + 4, a[1] - r - 5, -7, 0.5, horn); }
  const tip = bez(tail, 1); R.poly([[tip[0] - 7, tip[1] - 3], [tip[0] + 2, tip[1] - 17], [tip[0] + 9, tip[1] - 2], [tip[0] + 1, tip[1] + 5]], -5, d.glow ? ramp(d.glow, 0.9) : wing, 0.6, d.glow ? 0.9 : 0);
  // far legs
  R.cap(112, 98, -16, 11, 118, 112, -16, 6, far); R.cap(118, 112, -16, 5, 112, 126, -16, 4, far); R.cap(112, 128, -16, 4, 104, 129, -16, 3, far);
  R.cap(82, 96, -16, 8, 80, 114, -16, 5, far); R.cap(80, 114, -16, 5, 78, 127, -16, 4, far); R.cap(78, 128, -16, 4, 70, 129, -16, 3, far);
  // body
  R.cap(76, 84, 0, 21, 110, 90, 0, 18, hide); R.cap(68, 92, 6, 16, 104, 100, 4, 12, belly);
  for (let i = 0; i < 6; i++) R.cap(62 + i * 7, 86 + i, 20, 0.7, 60 + i * 8, 106 - i * 0.5, 20, 0.7, [belly[1]!]);
  // near legs
  R.cap(110, 96, 12, 14, 100, 112, 14, 8, hide); R.cap(100, 112, 14, 6.5, 110, 125, 14, 4.8, hide); R.cap(110, 128, 15, 4.4, 97, 129, 15, 3.4, hide);
  R.cap(70, 94, 14, 10, 62, 111, 15, 6.6, hide); R.cap(62, 111, 15, 6, 60, 126, 15, 4.6, hide); R.cap(60, 128, 16, 4.4, 50, 129, 16, 3.4, hide);
  for (const x of [97, 101, 106, 50, 54, 59]) R.cap(x, 129, 21, 1.6, x - 5, 131, 21, 0.6, claw);
  wingAt(84, 70, 24, wing, hide, 1);
  // neck and spines
  const N: Curve = [[70, 78], [40, 70], [66, 26], [38 + s * 2, 26 + s * 2]];
  for (let i = 0; i < 18; i++) {
    const t = i / 18, a = bez(N, t), b = bez(N, t + 1 / 18), r = 16 - t * 8, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l;
    R.cap(...a, 27, r, ...b, 27, r - 0.4, hide);
    R.cap(a[0] + nx * r * 0.42, a[1] + ny * r * 0.42, 27 + r * 0.45, r * 0.62, b[0] + nx * r * 0.42, b[1] + ny * r * 0.42, 27 + r * 0.45, r * 0.6, i % 3 ? belly : [belly[1]!, belly[1]!, belly[2]!]);
    if (i % 2 === 0) { const h = d.fins ? 13 : 8; R.cap(a[0] - nx * r * 0.85, a[1] - ny * r * 0.85, 29, 2.8, a[0] - nx * (r + h) + 2, a[1] - ny * (r + h) - 2, 29, 0.5, d.fins ? wing : horn); }
  }
  // head
  const hx = 38 + s * 2, hy = 26 + s * 2;
  R.cap(hx + 5, hy - 5, 50, 4, hx + 18, hy - 15, 50, 2.6, horn); R.cap(hx + 18, hy - 15, 50, 2.6, hx + 33, hy - 17, 50, 0.7, horn);
  R.cap(hx + 8, hy + 2, 50, 3, hx + 24, hy + 1, 50, 0.7, horn);
  R.cap(hx + 1, hy, 44, 9.6, hx - 8, hy + 2, 44, 7.6, hide); R.cap(hx - 8, hy + 2, 45, 7, hx - 24, hy + 6, 45, 4.4, hide);
  const jy = hy + 11 + j * 6; R.cap(hx - 2, hy + 8, 43, 5, hx - 21, jy + 2, 43, 2.6, hide);
  if (j > 0.1) { R.cap(hx - 5, hy + 8, 41, 4 + j * 2, hx - 19, hy + 10 + j * 3, 41, 2, ramp(d.glow ?? "#d2454a", 0.9), d.glow ? 1 : 0.3); }
  for (let i = 0; i < 5; i++) R.cap(hx - 11 - i * 3, hy + 9, 54, 1, hx - 11.5 - i * 3, hy + 12, 54, 0.5, claw);
  R.cap(hx - 24, hy + 1, 52, 2.4, hx - 27, hy - 3, 52, 0.8, horn); R.cap(hx - 3, hy - 6, 54, 2.6, hx - 12, hy - 4, 54, 1.4, hide);
  for (const [x, y] of [[-7, -1], [-6, -1], [-5, -1], [-6, 0], [-5, 0]] as Pt[]) R.dot(Math.round(hx + x), Math.round(hy + y), 80, d.eye ?? "#ffe27a", 1);
  R.dot(Math.round(hx - 25), Math.round(hy + 4), 80, "#120c18");
  if (d.glow) { // hot seams across the hide
    const g = ramp(d.glow, 0.9);
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      const i = y * R.w + x; const z = R.z[i]!; if (z < -14 || R.glow[i]) continue;
      const v = Math.sin(x * 0.31 + Math.sin(y * 0.23) * 2.4) + Math.sin(y * 0.37 + Math.sin(x * 0.17) * 2.1);
      if (Math.abs(v) < 0.065 && z > 0 && z < 44 && Math.abs(z - 24.5) > 1.6 && y > 70) { for (let k = 0; k < 3; k++) R.rgb[i * 3 + k] = g[2 + (Math.abs(v) < 0.03 ? 1 : 0)]![k]!; R.glow[i] = 1; }
    }
  }
  return R.bake();
}

/** Scenery that reads better as a sprite than as boxes. */
export function plantSprite(kind: "pine" | "cypress" | "dead" | "coral", seed: number, c1: string, c2: string): Baked {
  let q = seed * 9301 + 7; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const R = new Raster(64, 100), a = ramp(c1), b = ramp(c2, 0.7), base = 97;
  if (kind === "pine") {
    R.cap(32, base, 0, 3, 32, 62, 0, 2.4, WOOD);
    for (let i = 0; i < 6; i++) { const y = 80 - i * 13, r = 23 - i * 3.6; for (let k = 0; k < 9; k++) { const x = 32 + (k / 4 - 1) * r, dz = 6 - Math.abs(k - 4); R.cap(32 + (k / 4 - 1) * r * 0.35, y - 12, dz + i * 2, 4.4, x, y + 3 + (k % 2) * 2, dz + i * 2, 1.6, a); if (c2 && k % 2 === (i & 1)) R.cap(32 + (k / 4 - 1) * r * 0.4, y - 13, dz + i * 2 + 2.6, 3.2, x * 0.8 + 6.4, y - 2, dz + i * 2 + 2, 1.4, b); } }
  } else if (kind === "cypress") {
    R.cap(32, base, 0, 2, 32, 86, 0, 2, WOOD); for (let i = 0; i < 26; i++) { const t = rnd(), y = 88 - t * 74, r = Math.sin(Math.min(1, (1 - t) * 1.5 + 0.12) * 1.57) * 9; R.cap(32 + (rnd() - 0.5) * r, y, rnd() * 6, 5 * (1 - t * 0.55), 32 + (rnd() - 0.5) * r * 0.6, y - 8, rnd() * 6, 2, a); }
  } else if (kind === "dead" || kind === "coral") {
    const grow = (x: number, y: number, th: number, l: number, r: number, n: number): void => { const X = x + Math.cos(th) * l, Y = y + Math.sin(th) * l; R.cap(x, y, n, r, X, Y, n, r * 0.72, n > 1 ? a : b, kind === "coral" && n < 1 ? 0.8 : 0); if (n > 0) { const m = kind === "coral" ? 3 : 2; for (let i = 0; i < m; i++) grow(X, Y, th + (i - (m - 1) / 2) * (0.75 + rnd() * 0.35) + (rnd() - 0.5) * 0.3, l * (0.7 + rnd() * 0.15), r * 0.7, n - 1); } };
    grow(32, base, -1.57, kind === "coral" ? 22 : 30, kind === "coral" ? 5 : 4.4, 4);
  }
  return R.bake();
}

export function lookFor(id: string): Look {
  return LOOKS.find((l) => l.id === id) ?? LOOKS[0]!;
}
/** Animation frames for any enemy: a dragon, or a figure on the hero rig facing left. */
export function enemyFrames(d: EnemyDef, n: number): Baked[] {
  const look = d.figure ? NPCS[d.figure] : null;
  return Array.from({ length: n }, (_, i) => {
    const s = Math.sin((i / n) * 6.283);
    return look ? mirror(heroSprite(look, { b: s > 0 ? 1 : 0 })) : dragonSprite(d.look, { f: s, s: s * 0.6 });
  });
}
/** Flips a figure to face the party. Normals flip with it, so the light stays right. */
function mirror(b: Baked): Baked {
  const flip = (c: HTMLCanvasElement, normal: boolean): HTMLCanvasElement => {
    const out = document.createElement("canvas");
    out.width = c.width;
    out.height = c.height;
    const g = out.getContext("2d")!;
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    if (normal) {
      const d = g.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < d.data.length; i += 4) d.data[i] = 255 - d.data[i]!;
      g.putImageData(d, 0, 0);
    }
    return out;
  };
  return { color: flip(b.color, false), normal: flip(b.normal, true), glow: flip(b.glow, false) };
}
/** A small treasure chest, shut or open. */
export function chestSprite(open: boolean): Baked {
  const R = new Raster(32, 30), wood = ramp("#8a5a2e"), band = ramp("#e0b04a", 0.8), dark = ramp("#2a1a10");
  R.poly([[5, 15], [27, 15], [27, 27], [5, 27]], 1, wood, (_x, y) => 0.7 - (y - 15) / 30);
  if (open) {
    R.poly([[6, 4], [26, 4], [27, 11], [5, 11]], 0, wood, 0.35);
    R.poly([[6, 11], [26, 11], [27, 16], [5, 16]], 2, dark, 0.4);
    for (let x = 8; x < 25; x += 2) R.dot(x, 14 - (x % 4 === 0 ? 1 : 0), 6, "#ffe27a", 1);
  } else R.poly([[7, 8], [25, 8], [28, 16], [4, 16]], 2, wood, (_x, y) => 0.85 - (y - 8) / 20);
  for (const x of [8, 23]) R.poly([[x, open ? 15 : 8], [x + 2, open ? 15 : 8], [x + 2, 27], [x, 27]], 4, band, 0.6);
  R.poly([[14, 15], [19, 15], [19, 20], [14, 20]], 5, band, 0.8, open ? 0 : 0.6);
  return R.bake();
}
/** Townsfolk reuse the hero rig with plainer dress. */
export const NPCS: Record<string, Look> = {
  skeleton: { id: "skeleton", wp: "rapier", skin: "#d8d2c0", hair: "#d8d2c0", style: "bald", body: "#5a5248", trim: "#8a8070", legs: "#c8c0ac", metal: "#8a6a4a" },
  cultist: { id: "cultist", wp: "staff", skin: "#b9b3c9", hair: "#2a1838", style: "hood", body: "#4a1f3a", trim: "#ff5a7a", legs: "#24101c", robe: 1, gem: "#ff5a7a" },
  brute: { id: "brute", wp: "axes", skin: "#6f8a5a", hair: "#2a2418", style: "beard", body: "#4a3a2a", trim: "#8a7a5e", legs: "#32281e", wide: 3 },
  shipwright: { id: "shipwright", wp: "staff", gem: "#ffb45a", skin: "#c98d62", hair: "#b9b4ac", style: "beard", body: "#5d6a4a", trim: "#caa46a", legs: "#3b342c" },
  reginald: { id: "reginald", wp: "mace", skin: "#e8b48e", hair: "#d8d0c0", style: "beard", body: "#b8862f", trim: "#fff0c4", legs: "#7a2f3a", cape: "#a3202c", robe: 1 },
  freya: { id: "freya", wp: "spear", skin: "#e8b48e", hair: "#f0ede6", style: "long", body: "#3f5f8a", trim: "#e2f2ff", legs: "#2a3c5a", cape: "#d9ecf5", plate: 1 },
  orsa: { id: "orsa", wp: "axes", skin: "#8a5638", hair: "#2d2420", style: "bun", body: "#6a5444", trim: "#8a7a5e", legs: "#3a302a" },
  thalassa: { id: "thalassa", wp: "staff", skin: "#dcc3c4", hair: "#54c8b0", style: "long", body: "#2b6a78", trim: "#ffc7b0", legs: "#1d4450", robe: 1, gem: "#54f0d0" },
  merchant: { id: "merchant", wp: "book", skin: "#c98d62", hair: "#6e4434", style: "tophat", body: "#7a4a5a", trim: "#d7a94c", legs: "#41352c" },
};
