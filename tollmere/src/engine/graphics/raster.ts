// Pixel sprites from code: capsules lit per pixel, quantised to a short ramp and inked.
// Each sprite also gets a normal map, so the diorama's lights shape it.

export type RGB = [number, number, number];
export type Ramp = RGB[];
export type Pt = [number, number];
export interface Baked { color: HTMLCanvasElement; normal: HTMLCanvasElement; glow: HTMLCanvasElement; }
const hexRgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Five steps, dark to bright: shadows lean violet, highlights lean warm. */
export function ramp(hex: string, lift = 0.5): Ramp {
  const c = hexRgb(hex);
  return [mixc(c, [18, 10, 38], 0.68), mixc(c, [28, 16, 52], 0.4), c, mixc(c, [255, 236, 200], lift * 0.45), mixc(c, [255, 246, 226], lift)];
}
const L: RGB = [-0.45, -0.68, 0.58];

export class Raster {
  w: number; h: number; rgb: Float32Array; nor: Float32Array; glow: Float32Array; z: Float32Array; keep: Uint8Array; dx: number; dy: number;
  constructor(w: number, h: number) {
    this.w = w; this.h = h;
    const n = w * h;
    this.rgb = new Float32Array(n * 3);
    this.nor = new Float32Array(n * 3);
    this.glow = new Float32Array(n);
    this.z = new Float32Array(n).fill(-1e9);
    this.keep = new Uint8Array(n);
    this.dx = 0;
    this.dy = 0;
  }
  put(x: number, y: number, z: number, r: Ramp, shade: number, n: RGB, glow = 0): void {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (z < this.z[i]!) return;
    this.z[i] = z;
    const s = clamp(Math.floor(shade * r.length), 0, r.length - 1);
    for (let k = 0; k < 3; k++) { this.rgb[i * 3 + k] = r[s]![k]!; this.nor[i * 3 + k] = n[k]!; }
    this.glow[i] = glow;
    this.keep[i] = r.length === 1 ? 1 : 0;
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
  /** Tones lie in patches: a lone pixel that matches no neighbour takes the tone of the one it is closest to. Dots are placed on purpose and stay. */
  private tidy(): void {
    const { w, h, z, rgb } = this, src = rgb.slice(), step = [1, -1, w, -w];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (z[i]! < -1e8 || this.keep[i]) continue;
      let best = -1, near = 1e9;
      for (const d of step) {
        const j = i + d;
        if (z[j]! < -1e8 || this.keep[j]) continue;
        const gap = Math.abs(src[i * 3]! - src[j * 3]!) + Math.abs(src[i * 3 + 1]! - src[j * 3 + 1]!) + Math.abs(src[i * 3 + 2]! - src[j * 3 + 2]!);
        if (gap < near) { near = gap; best = j; }
      }
      if (best >= 0 && near > 0) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = src[best * 3 + k]!;
    }
  }
  /** { color, normal, glow } canvases, inked outside and at depth edges. */
  bake(ink = "#0a0816"): Baked {
    this.tidy();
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
