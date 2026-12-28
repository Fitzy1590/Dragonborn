import { TRINKETS } from "../../data/outfits";
import { species } from "../../data/strays";
import { Raster, ramp, type Baked, type Ramp } from "./raster";

/** b: breathing 0..1, a: lunge 0..1, w: step -1..1, l: which feet are in the air, blink: eyes shut, hurt: flinch 0..1 */
export interface StrayPose { b?: number; a?: number; w?: number; l?: number; blink?: boolean; hurt?: number; }
interface Ink {
  R: Raster; s: number; b: number; a: number; w: number; hurt: number;
  ball(x: number, y: number, r: number, c: Ramp, z?: number, glow?: number): void;
  limb(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, c: Ramp, z?: number, glow?: number): void;
  eye(x: number, y: number, r?: number, z?: number): void;
  /** Height of a foot whose stride is `st`: up while it swings forward, flat while it carries weight. */
  lift(st: number): number;
}
/** Where a trinket sits: neck centre and half-width, crown centre and half-width. */
interface Fit { neck: [number, number, number]; crown: [number, number, number]; }
const INK = ramp("#1c1524", 0.2), WHITE = ramp("#fff6e6", 0.9), GLOW = ramp("#ffae42", 0.9);
const BRICK = ramp("#b5583a", 0.5), BRICK2 = ramp("#8f4436", 0.4), POT = ramp("#d07a48", 0.6);

// Each line draws all of its stages, facing right on a 96 x 88 sheet whose ground is y = 80.
const DRAW: Record<string, (k: Ink) => Fit> = {
  /** Sootle: a mole kit in a chimney pot. It gains pots, then a roofline. */
  soot({ R, s, b, a, w, hurt, ball, limb, eye, lift }) {
    const fur = ramp("#5b5068", 0.35), pale = ramp("#8a7a92", 0.4), pink = ramp("#f0a08c", 0.6), g = [1, 1.35, 1.8][s]!, cx = 44 - s * 3, cy = 80 - 13 * g, hx = cx + 10 * g + a * 5 - hurt * 3, hy = cy - 3 * g - b;
    ball(cx, cy, 11.5 * g, fur); ball(cx + 3 * g, cy + 4 * g, 8.4 * g, pale, 4);
    const pots = [[[-5, -6, 5.4, 11]], [[-8, -6, 5.6, 12], [0, -9, 4.6, 10]], [[-12, -4, 5.2, 13], [-5, -8, 5.8, 17], [3, -9, 4.4, 11]]][s]!;
    if (s) for (let r = 0; r < 2 + s; r++) for (let i = 0; i < 3 + s; i++) { const t = -2.7 + i * 0.4 + (r % 2) * 0.2, q = (11.5 - r * 2.7) * g; ball(cx + Math.cos(t) * q, cy + Math.sin(t) * q, 2.6 * g, (i + r) % 2 ? BRICK : BRICK2, 7 + r); }
    for (const [x, y, r, h] of pots as number[][]) { const X = cx + x! * g, Y = cy + y! * g; limb(X, Y, r!, X - 1, Y - h!, r! * 0.86, POT, 3); limb(X - 1 - r! * 0.6, Y - h!, 1.9, X - 1 + r! * 0.6, Y - h!, 1.9, BRICK, 10); ball(X - 1, Y - h! - 1.6, r! * 0.55, GLOW, 12, 1); for (let i = 0; i < 2; i++) ball(X - 3 - i * 3 - b * 2, Y - h! - 7 - i * 5 - b * 2, 2.4 + i, ramp("#8d8398", 0.5), -4); }
    ball(hx, hy, 8.6 * g, fur, 9); limb(hx + 4 * g, hy + 3 * g, 4.6 * g, hx + 10 * g, hy + 4 * g, 2.4 * g, pale, 12); ball(hx + 11.5 * g, hy + 3.4 * g, 2.5 * g, pink, 17);
    eye(hx + 4.4 * g, hy - 1.5 * g, 1.3 * g, 26); ball(hx - 4 * g, hy - 6 * g, 2.6 * g, pale, 8);
    for (const [x, st, z] of [[-7, -w, -2], [7, w, 14]] as const) { limb(cx + x * g + st * 2, cy + 7 * g, 4 * g, cx + (x + 3) * g + st * 3 + a * 4, 78 - lift(st), 3.4 * g, fur, z); for (let i = 0; i < 3; i++) limb(cx + (x + 3) * g + st * 3 + a * 4 + i * 1.6 * g, 77 - lift(st), 1.4 * g, cx + (x + 6) * g + st * 3 + a * 4 + i * 1.7 * g, 79 - lift(st), 0.8, pink, z + 4); }
    if (s === 2) for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) R.dot(cx - 14 + i * 8 + (k % 2), cy + 3 + (i % 2) * 5 + (k >> 1), 60, "#ffb060", 1);
    return { neck: [hx - 5 * g, hy + 6 * g, 7 * g], crown: [hx, hy - 7.6 * g, 6 * g] };
  },
  /** Stiltlet: a heron chick woven from willow. It ends up a small wood. */
  heron({ s, b, a, w, hurt, ball, limb, eye, lift }) {
    const withy = ramp("#b08a4e", 0.5), dark = ramp("#7d5f3a", 0.4), leaf = ramp("#7fa654", 0.6), leaf2 = ramp("#a9c870", 0.6), beak = ramp("#e0a040", 0.7);
    const g = [1, 1.25, 1.42][s]!, leg = [15, 24, 25][s]!, cx = 42 - s * 2, cy = 80 - leg - 8 * g + b, neck = [5, 15, 18][s]!, hx = cx + (8 + s * 2) * g + a * 8 - hurt * 4, hy = cy - neck - 4 * g + a * 3;
    for (const [x, st, z] of [[-3, -w, -6], [4, w, 2]] as const) { const kx = cx + x * g - 3 + st * 3, ky = 80 - leg * 0.48; limb(cx + x * g, cy + 5 * g, 2, kx, ky, 1.6, dark, z); limb(kx, ky - lift(st), 1.7, cx + x * g + st * 4 + 1, 79 - lift(st), 1.2, withy, z); limb(cx + x * g + st * 4 - 1, 79 - lift(st), 1, cx + x * g + st * 4 + 6, 79.4 - lift(st), 0.8, withy, z); }
    ball(cx, cy, 9 * g, withy);
    for (let i = 0; i < 6; i++) { const t = -2.6 + i * 0.5; limb(cx + Math.cos(t) * 9 * g, cy + Math.sin(t) * 8 * g, 1, cx + Math.cos(t + 1.8) * 8.6 * g, cy + Math.sin(t + 1.8) * 8 * g, 1, i % 2 ? dark : ramp("#d0ac6c", 0.6), 13); }
    // wing and tail: more leaf at each stage
    for (let i = 0; i < 4 + s * 3; i++) { const t = i / (3 + s * 3), L = (9 + s * 4) * g; limb(cx + 2 - t * 8 * g, cy - 3 * g + t * 4, 2.4, cx - 6 * g - t * L - a * 4, cy + 1 + Math.sin(i * 1.7) * 3 + t * 8 - a * 6 * (1 - t), 1.1 + s * 0.2, i % 2 ? leaf : leaf2, 15 + i * 0.2); }
    limb(cx + 5 * g, cy - 4 * g, 3.6 * g, (cx + hx) / 2 + 4, (cy + hy) / 2 - 1, 2.6 * g, withy, 6); limb((cx + hx) / 2 + 4, (cy + hy) / 2 - 1, 2.6 * g, hx, hy + 2, 2.6 * g, withy, 7);
    ball(hx, hy, 4.9 * g, withy, 9); limb(hx + 3 * g, hy, 2.3 * g, hx + (12 + s * 3) * g, hy + 2 * g, 0.9, beak, 11); eye(hx + 1.6 * g, hy - 1.2 * g, 1.25 * g, 26);
    for (let i = 0; i < 2 + s * 2; i++) limb(hx - 2, hy - 3 * g, 1.6, hx - (6 + i * 3) * g, hy - (5 + s * 2 - i * 1.6) * g - b, 1, i % 2 ? leaf2 : leaf, 8);
    if (s === 2) { for (let i = 0; i < 9; i++) { const t = -2.9 + i * 0.32; limb(cx - 4 + Math.cos(t) * 8, cy - 8 + Math.sin(t) * 6, 2.2, cx - 6 + Math.cos(t) * (19 + (i % 3) * 4), cy - 10 + Math.sin(t) * (17 + (i % 2) * 5) - b, 1.6, i % 2 ? leaf : withy, -6 - i * 0.1); ball(cx - 6 + Math.cos(t) * (19 + (i % 3) * 4), cy - 10 + Math.sin(t) * (17 + (i % 2) * 5) - b, 4.6, i % 2 ? leaf2 : leaf, -5); } ball(cx - 12, cy - 25 - b, 2.4, ramp("#e87a5a", 0.6), 4); }
    return { neck: [hx - 1, hy + 6 * g, 4 * g], crown: [hx, hy - 4 * g, 4 * g] };
  },
  /** Nodkin: a dormouse asleep under frost. The bed grows with it. */
  doze({ R, s, b, a, w, hurt, ball, limb, lift }) {
    const fur = ramp("#d3a06c", 0.5), cream = ramp("#f4e2c4", 0.6), ice = ramp("#9fd0ee", 0.8), snow = ramp("#e6f2ff", 0.9), quilt = ramp("#6d86c4", 0.5), q2 = ramp("#e9e2f2", 0.6), pink = ramp("#ee9d92", 0.5);
    const g = [1, 1.35, 1.75][s]!, cx = 42 - s, cy = 80 - 12.5 * g - b, hx = cx + 8 * g + a * 6 - hurt * 3, hy = cy - 6 * g + a * 2;
    for (let i = 0; i < 9; i++) { const t = i / 8, x = cx - (9 + Math.sin(t * 2.6) * 10) * g, y = 77 - t * 24 * g + b; ball(x, y, (2.6 + Math.sin(t * 3) * 1.8) * g, i > 5 ? cream : fur, -5); }
    ball(cx, cy, 12 * g, fur); ball(cx + 4 * g, cy + 3 * g, 8.6 * g, cream, 5);
    if (s) for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const t = -3.2 + i * 0.36, q = (12.6 - r * 1.2) * g; ball(cx + Math.cos(t) * q - r, cy + Math.sin(t) * q * 0.92 + r * 4 * g, 3.3 * g, (i + r) % 2 ? quilt : q2, 6 + r); }
    ball(hx, hy, 9 * g, fur, 10); ball(hx + 4 * g, hy + 3.4 * g, 5 * g, cream, 14); ball(hx + 9 * g, hy + 2 * g, 1.6 * g, pink, 22);
    for (const [x, z] of [[-6, 9], [3, 6]] as const) { ball(hx + x * g, hy - 8 * g, 4 * g, fur, z); ball(hx + x * g + 0.6, hy - 7.6 * g, 2.4 * g, pink, z + 5); }
    for (const x of [1, 7]) for (let i = -1 - s; i <= 1 + s; i++) R.dot(hx + x * g + i, hy + g - (Math.abs(i) > s ? 1 : 0), 40, "#1c1524"); // shut eyes
    // the cap, with an icicle for a tassel
    limb(hx - 5 * g, hy - 6 * g, 5.2 * g, hx - 4 * g, hy - 12 * g, 3.4 * g, ice, 17); limb(hx - 4 * g, hy - 12 * g, 3 * g, hx - 15 * g, hy - 8 * g + b, 1.1, ice, 16); limb(hx - 15 * g, hy - 8 * g + b, 1.6, hx - 15 * g, hy - 2 * g + b, 0.5, snow, 18, 0.5); limb(hx - 9 * g, hy - 3.4 * g, 2 * g, hx + 3 * g, hy - 7 * g, 2 * g, snow, 21);
    for (const [x, st, z] of [[-6, -w, -2], [6, w, 15]] as const) limb(cx + x * g + st * 2, cy + 9 * g, 3.2 * g, cx + (x + 2) * g + st * 3 + a * 3, 78 - lift(st), 2.6 * g, z > 0 ? cream : fur, z);
    return { neck: [hx - 2 * g, hy + 8 * g, 7 * g], crown: [hx - 3 * g, hy - 11 * g, 4 * g] };
  },
  /** Whistoat: a stoat threaded through reed pipes. */
  stoat({ s, b, a, w, hurt, ball, limb, eye, lift }) {
    const coat = s ? ramp("#ece6da", 0.6) : ramp("#b9703e", 0.5), belly = ramp("#f8ead0", 0.7), reed = ramp("#cfb468", 0.6), band = ramp("#4f8f8a", 0.6), tip = ramp("#2a2230", 0.3), wind = ramp("#bfeee6", 0.9);
    const g = s ? 1.3 : 1, top = s ? 20 : 12, hx = 58 + a * 9 - hurt * 4 + s * 3, hy = 80 - 27 * g - b, P: [number, number][] = [[26, 70], [34, 80 - 16 * g], [44, 80 - (13 + top * 0.35) * g], [52, 80 - 20 * g], [hx - 1, hy + 2]];
    limb(26, 70, 3 * g, 14, 62 - b * 2, 2.4 * g, coat, -4); limb(14, 62 - b * 2, 2.6 * g, 8, 52 - b * 3, 1.6 * g, tip, -4);
    for (let i = 0; i < 4; i++) { const p = P[i]!, q = P[i + 1]!; limb(p[0], p[1], (i === 1 ? 6.4 : 5.6) * g, q[0], q[1], 5.4 * g, coat, 2 + i); limb(p[0] + 1, p[1] + 3 * g, 3.6 * g, q[0] + 1, q[1] + 2.6 * g, 3.2 * g, belly, 5 + i); }
    // pipes worn as rings
    const pipes = s ? [[30, 62, 15], [38, 56, 21], [46, 54, 18], [54, 55, 13]] : [[34, 65, 13], [44, 62, 16]];
    for (const [x, y, h] of pipes as number[][]) { limb(x!, y! + 5, 3.4 * g, x! - 3, y! - h!, 3.2 * g, reed, 12); limb(x! - 3.4 * g, y! + 1, 1.4, x! + 3 * g, y!, 1.4, band, 20); ball(x! - 3, y! - h! - 1, 2 * g, INK, 20); if (b || a) limb(x! - 3, y! - h! - 5, 1.2, x! + 2 + a * 5, y! - h! - 11, 0.5, wind, 18, 0.8); }
    ball(hx, hy, 6.4 * g, coat, 12); limb(hx + 3 * g, hy + 2 * g, 3.6 * g, hx + 8 * g, hy + 2.6 * g, 2 * g, belly, 14); ball(hx + 9.6 * g, hy + 1.8 * g, 1.4 * g, INK, 20); eye(hx + 3.6 * g, hy - 1.2 * g, 1.2 * g, 26); ball(hx - 3 * g, hy - 5.4 * g, 2.4 * g, coat, 11); ball(hx + 2 * g, hy - 5.8 * g, 2 * g, coat, 9);
    for (const [x, st, z] of [[29, w, 9], [50, -w, 9], [33, -w, -3], [54, w, -3]] as const) limb(x, 71 - s * 8, 2.8 * g, x + 2 + st * 4 + (x > 45 ? a * 5 : 0), 78.6 - lift(st), 2 * g, coat, z);
    // one ribbon of wind, wound around the pipes
    if (s) for (let i = 0; i < 16; i++) { const at = (n: number) => [42 + Math.cos(n * 0.42 + b) * 25, 49 + Math.sin(n * 0.42 + b) * 7 - n * 0.5] as const, [x0, y0] = at(i), [x1, y1] = at(i + 1); limb(x0, y0, 1.2, x1, y1, 1.2, wind, Math.sin(i * 0.42 + b) > 0 ? 24 : -10, 0.6); }
    return { neck: [hx - 3 * g, hy + 6 * g, 5 * g], crown: [hx, hy - 6 * g, 5 * g] };
  },
  /** Cobblet: a calf made of street. */
  cobble({ s, b, a, w, hurt, ball, limb, eye, lift }) {
    const st = ["#9b97a6", "#827d90", "#b3ab9f", "#6f6b80"].map((c) => ramp(c, 0.5)), moss = ramp("#86a552", 0.6), horn = ramp("#d8cbb0", 0.6), lamp = ramp("#ffca6a", 0.9), g = s ? 1.45 : 1.05;
    const cx = 40, cy = 80 - 19 * g - b, hx = cx + 17 * g + a * 8 - hurt * 4, hy = cy - 3 * g + a * 5;
    for (const [x, t, z] of [[-9, w, -6], [8, -w, -6], [-6, -w, 6], [11, w, 6]] as const) for (let i = 0; i < 3; i++) ball(cx + x * g + t * i * 1.6, cy + (8 + i * 4.6) * g - (lift(t) * i) / 2, (4 - i * 0.2) * g, st[(i + (z > 0 ? 0 : 3)) % 4]!, z);
    const body: [number, number, number][] = [[-11, -1, 7], [-3, -4, 8], [6, -4, 7.6], [12, 0, 6.4], [-6, 4, 7], [3, 4, 7.4]];
    body.forEach(([x, y, r], i) => ball(cx + x * g, cy + y * g, r * g, st[i % 4]!, i));
    for (const [x, y] of [[-9, -7], [-1, -11], [7, -10], [2, -11]] as const) ball(cx + x * g, cy + y * g, 3 * g, moss, 7);
    for (let i = 0; i < 3; i++) ball(cx - (17 + i * 2.6) * g, cy - (2 - i * 3 + b) * g, (2.2 - i * 0.3) * g, i === 2 ? moss : st[i]!, -2);
    ball(hx, hy, 7.2 * g, st[2]!, 12); ball(hx + 5 * g, hy + 4 * g, 4.8 * g, st[0]!, 15); eye(hx + 3 * g, hy - 1 * g, 1.3 * g, 30); for (const x of [6, 9]) ball(hx + x * g, hy + 4 * g, 0.8 * g, INK, 32);
    for (const [x, z] of [[-3, 10], [3, 17]] as const) { limb(hx + x * g, hy - 5 * g, 2.2 * g, hx + (x + 1 + s * 5) * g, hy - (10 + s * 5) * g, 0.9, horn, z); ball(hx + (x - 4) * g, hy - 3 * g, 2 * g, st[1]!, z - 1); }
    if (s) { ball(cx - 1, cy - 19 * g, 5.4 * g, st[1]!, 3); ball(cx - 1, cy - 25.4 * g, 3.8 * g, st[2]!, 3); ball(cx - 1, cy - 30 * g, 2.4 * g, st[0]!, 3); for (const [x, y] of [[-8, 1], [2, 0], [9, 3]] as const) ball(cx + x * g, cy + y * g, 1.3, lamp, 30, 1); }
    return { neck: [hx - 6 * g, hy + 6 * g, 6 * g], crown: [hx, hy - 6 * g, 5 * g] };
  },
  /** Kilnewt: a clay newt, fired. */
  kiln({ s, b, a, w, hurt, ball, limb, eye, lift }) {
    const clay = ramp("#c4683c", 0.5), glaze = ramp("#3fa79a", 0.9), glaze2 = ramp("#5a7fd0", 0.9), cream = ramp("#f0dcb4", 0.7), g = s ? 1.4 : 1.05, y0 = 80 - 9 * g, hx = 58 + s * 4 + a * 8 - hurt * 4, hy = y0 - (4 + s * 5) * g - b;
    const T: [number, number, number][] = [[34, y0 + 1, 7], [24, y0 + 2, 5.4], [15, y0 + 2 - b, 4], [9, y0 - 4 - b * 2, 3], [11, y0 - 10 - b * 2, 2]];
    for (let i = 0; i < 4; i++) limb(T[i]![0], T[i]![1], T[i]![2] * g, T[i + 1]![0], T[i + 1]![1], T[i + 1]![2] * g, i % 2 ? clay : glaze, 1);
    limb(34, y0, 8 * g, 50, y0 - 2 * g, 8 * g, clay, 3); limb(35, y0 + 4 * g, 5 * g, 50, y0 + 3 * g, 5 * g, cream, 6);
    limb(50, y0 - 2 * g, 7 * g, hx - 2, hy + 1, 6 * g, clay, 4);
    // glaze runs over the back and stops in drips
    for (let i = 0; i < 6; i++) { const x = 29 + i * 5; limb(x, y0 - 6 * g - (i > 3 ? 1.6 * g : 0), 3.6 * g, x + 1, y0 - 6 * g + (4 + ((i * 5) % 7)) * g * 0.7, 2 * g, s && i % 2 ? glaze2 : glaze, 11); }
    if (s) for (let i = 0; i < 7; i++) limb(26 + i * 5, y0 - 9 * g, 2.6, 23 + i * 5, y0 - (15 + Math.sin(i) * 3) * g, 0.8, [glaze2, cream, glaze][i % 3]!, 10);
    for (const x of [36, 42, 48]) limb(x, y0 + 1 * g, 1.2 * g, x, y0 + 3.6 * g, 1.2 * g, GLOW, 28, 1); // vents
    ball(hx, hy, 7 * g, clay, 10); limb(hx + 2 * g, hy + 1.6 * g, 5.4 * g, hx + 7 * g, hy + 2 * g, 3.8 * g, clay, 11); limb(hx - 3 * g, hy - 4.4 * g, 4 * g, hx + 4 * g, hy - 3.6 * g, 3 * g, glaze, 16); limb(hx + 2 * g, hy + 5 * g, 1 * g, hx + 9.6 * g, hy + 3.8 * g, 0.7 * g, INK, 25); ball(hx + 2.6 * g, hy - 1 * g, 2.6 * g, cream, 20); eye(hx + 3.2 * g, hy - 1 * g, 1.3 * g, 30);
    for (const [x, t, z] of [[32, w, 8], [50, -w, 8], [36, -w, -4], [54, w, -4]] as const) { limb(x, y0 + 3 * g, 3 * g, x + 3 + t * 4, 78.4 - lift(t), 2.2 * g, clay, z); limb(x + 3 + t * 4, 79, 1.4, x + 7 + t * 4, 79.4, 1, clay, z); }
    if (a) for (let i = 0; i < 4; i++) ball(hx + (13 + i * 4) * g, hy + 3 * g + Math.sin(i * 2) * 2, 2 - i * 0.3, GLOW, 20, 1);
    return { neck: [hx - 5 * g, hy + 5 * g, 6 * g], crown: [hx - 1, hy - 7 * g, 5 * g] };
  },
  /** Clinkrab: a crab with a table setting. */
  glass({ R, s, b, a, w, hurt, ball, limb, eye, lift }) {
    const shell = ramp("#7c5a9c", 0.6), under = ramp("#d8a8b8", 0.5), claw = ramp("#a06ab0", 0.6), g = s ? 1.35 : 1.05, cx = 46 - hurt * 3, cy = 80 - 13 * g - b;
    for (let i = 0; i < 3; i++) for (const d of [-1, 1]) { const t = Math.sin(i * 2 + w * 3) * 1.4, x = cx + d * (8 + i * 2.6) * g; limb(x, cy + 3 * g, 2 * g, x + d * (6 - i) * g, cy + (1 + i * 1.4) * g, 1.6 * g, shell, -2 - i); limb(x + d * (6 - i) * g, cy + (1 + i * 1.4) * g, 1.6 * g, x + d * (7 - i) * g + t, 79, 0.9, claw, -2 - i); }
    limb(cx - 6 * g, cy, 9 * g, cx + 6 * g, cy, 9 * g, shell); limb(cx - 6 * g, cy + 4 * g, 6 * g, cx + 6 * g, cy + 4 * g, 6 * g, under, 5);
    // glasses: a rim, a see-through bowl, a stem and tuned water
    const cups = s ? [[-14, 13, 4.4, 0.7], [-7, 19, 5.2, 0.4], [1, 23, 6, 0.55], [9, 18, 5, 0.3], [15, 12, 4, 0.8]] : [[-7, 12, 4.4, 0.6], [1, 16, 5, 0.35], [9, 11, 4, 0.75]];
    for (const [x, h, r, fill] of cups as [number, number, number, number][]) {
      const X = cx + x * g, base = cy - 7 * g, top = base - h * g, rr = r * g;
      limb(X, base + 2, 0.9, X, top + rr * 1.7, 0.9, WHITE, 9); limb(X - rr * 0.6, base + 1, 1, X + rr * 0.6, base + 1, 1, WHITE, 9);
      for (let y = 0; y < rr * 1.8; y++) { const hw = rr * Math.sqrt(Math.max(0.12, 1 - Math.max(0, y / (rr * 1.8) - 0.25) ** 2 * 1.7)); for (let q = -Math.round(hw); q <= hw; q++) { const edge = Math.abs(q) > hw - 1.2, wet = y > rr * 1.8 * (1 - fill); R.dot(X + q, top + y, 12, edge || y < 1 ? "#f2fbff" : wet ? "#6fc7ea" : (q + y) % 3 ? "#a9bfe0" : "#c7daf0", edge ? 0.55 : wet ? 0.5 : 0.25); } }
    }
    for (const x of [-3, 4]) { limb(cx + x * g, cy - 6 * g, 1.3 * g, cx + (x + 1) * g, cy - 11 * g - b, 1.2 * g, claw, 18); ball(cx + (x + 1) * g, cy - 12 * g - b, 2.4 * g, WHITE, 20); eye(cx + (x + 1.8) * g, cy - 12 * g - b, 1.1 * g, 30); }
    for (const [d, z] of [[-1, 12], [1, 14]] as const) { const X = cx + d * 17 * g + (d > 0 ? a * 9 : 0), Y = cy - (1 + (d > 0 ? a * 8 : b * 2)) * g; limb(cx + d * 11 * g, cy + 2 * g, 2.6 * g, X, Y + 2 * g, 2.6 * g, shell, z); ball(X + d * 2 * g, Y - 2 * g, 5 * g, claw, z); limb(X + d * 3 * g, Y - 5 * g, 2.4 * g, X + d * 8 * g, Y - 9 * g, 0.9, claw, z + 1); limb(X + d * 5 * g, Y - 1 * g, 2 * g, X + d * 10 * g, Y - 5 * g, 0.8, under, z + 2); }
    return { neck: [cx + 1, cy + 8 * g, 9 * g], crown: [cx + 2 * g, cy - 14 * g, 5 * g] };
  },
  /** Lintle: laundry fluff with borrowed buttons. */
  lint({ R, s, b, a, w, hurt, ball, limb, lift }) {
    const fluff = ["#b7adc9", "#cfc4d8", "#9f94b8", "#dcd0dc"].map((c) => ramp(c, 0.6)), thread = ramp("#e0644a", 0.6), g = s ? 1.5 : 1.05, cx = 46 + a * 7 - hurt * 4, cy = 80 - 15 * g - b, btn = ["#e8b04a", "#5fb0a0", "#d86a7c", "#6a86d0", "#f0e2c0"];
    // a trailing thread, or a whole sheet by the second stage
    for (let i = 0; i < 8; i++) { const x = cx - 8 * g - i * 3.6, y = cy + 7 * g + Math.sin(i * 0.9 + b * 2) * 3; limb(x, y, s ? (7 - i * 0.6) : 1, x - 3.6, cy + 7 * g + Math.sin((i + 1) * 0.9 + b * 2) * 3, s ? (6.4 - i * 0.6) : 1, s ? fluff[i % 2 ? 1 : 3]! : thread, -4); }
    if (s) for (let i = 0; i < 6; i++) limb(cx - 18 - i * 4, cy + 4 + Math.sin(i * 0.9 + b * 2) * 3, 0.8, cx - 20 - i * 4, cy + 4 + Math.sin(i * 0.9 + b * 2) * 3, 0.8, thread, 12);
    ball(cx, cy, 10 * g, fluff[0]!);
    for (let i = 0; i < 16; i++) { const t = i * 2.4, q = 6 + (i % 4) * 1.9; ball(cx + Math.cos(t) * q * g, cy + Math.sin(t) * q * g + Math.sin(i + b * 3) * 0.5, (3 + (i % 3) * 0.9) * g, fluff[i % 4]!, 1 + (i % 5)); }
    for (const [x, y] of [[-6, -10], [3, -12]] as const) limb(cx + x * g, cy + y * g + 2, 2.6 * g, cx + (x * 1.5) * g, cy + (y - 6) * g - b, 1.2 * g, fluff[3]!, 4);
    const button = (x: number, y: number, r: number, c: string) => { ball(x, y, r, ramp(c, 0.7), 26); if (r < 2.5) return; for (const p of [-1, 1]) for (const q of [-1, 0]) R.dot(x + p * r * 0.34, y + q, 60, "#2a1c30"); };
    button(cx + 2 * g, cy - 2 * g, 3.4 * g, btn[0]!); button(cx + 9 * g, cy - 1.4 * g, 2.9 * g, btn[1]!);
    limb(cx + 4 * g, cy + 4.4 * g, 0.8, cx + 8 * g, cy + (4.6 + a * 2) * g, 0.8, thread, 40);
    if (s) for (let i = 0; i < 7; i++) button(cx - (2 + (i % 3) * 3) * g, cy + (-7 + i * 2.6) * g, 2.4, btn[(i + 2) % 5]!);
    for (const [x, t] of [[-4, w], [5, -w]] as const) ball(cx + x * g + t * 2, 77.6 - lift(t), 2.8 * g, fluff[2]!, 3);
    return { neck: [cx + 1, cy + 8 * g, 8 * g], crown: [cx + 1 * g, cy - 11 * g, 6 * g] };
  },
};

export const STRAY_FOOT = 8;
/** One frame of a stray, with what it is wearing. */
export function straySprite(id: string, { b = 0, a = 0, w = 0, l = 0, blink = false, hurt = 0 }: StrayPose = {}, wears = "none"): Baked {
  const d = species(id), R = new Raster(112, 88);
  R.dx = 8; // room for a tail behind and a lunge in front
  const limb: Ink["limb"] = (x0, y0, r0, x1, y1, r1, c, z = 0, glow = 0) => R.cap(x0, y0, z, r0, x1, y1, z, r1, c, glow);
  const ball: Ink["ball"] = (x, y, r, c, z = 0, glow = 0) => limb(x, y, r, x, y, r, c, z, glow);
  const eye: Ink["eye"] = (x, y, r = 1.3, z = 26) => { if (blink || hurt > 0.5) return limb(x - r, y, 0.7, x + r, y, 0.7, INK, z); ball(x, y, r + 0.35, INK, z); R.dot(x + r * 0.3, y - r * 0.5, z + 12, "#ffffff"); };
  const lift: Ink["lift"] = (st) => Math.max(0, Math.round(-Math.sign(st) * Math.sign(w) * l * 3));
  const fit = DRAW[d.line]!({ R, s: d.stage, b: b + Math.round(Math.abs(l)), a, w, hurt, ball, limb, eye, lift });
  const c = TRINKETS.find((t) => t.id === wears)?.color;
  if (c) {
    const p = ramp(c, 0.6), [x, y, r] = fit.neck, [cx, cy, cr] = fit.crown;
    if (wears === "kerchief") { limb(x - r * 0.8, y - 1, 1.8, x + r * 0.9, y, 1.8, p, 44); R.poly([[x - r * 0.6, y], [x + r * 0.8, y], [x + r * 0.2, y + r * 0.95]], 46, p, 0.55); }
    if (wears === "bell") { limb(x - r * 0.8, y - 1, 1.4, x + r * 0.9, y, 1.4, ramp("#6a3030", 0.5), 44); ball(x + r * 0.3, y + 3, 3, p, 48); R.dot(x + r * 0.3, y + 5, 80, "#2a1c10"); }
    if (wears === "scarf") { limb(x - r * 0.9, y - 1, 2.6, x + r, y, 2.6, p, 44); limb(x - r * 0.6, y + 1, 2.2, x - r * 1.3, y + 8 + b, 1.8, p, 45); for (let i = 0; i < 3; i++) R.dot(x - r * 0.5 + i * r * 0.5, y - 1, 90, "#f4ead0"); }
    if (wears === "souwester") { limb(cx - cr * 1.3, cy + 1.6, 1.5, cx + cr * 1.2, cy + 1, 1.5, p, 48); limb(cx - cr * 0.4, cy - 1, cr * 0.7, cx + cr * 0.4, cy - 1.4, cr * 0.66, p, 46); }
    if (wears === "garland") for (let i = 0; i < 6; i++) { const t = i / 5; ball(cx - cr + t * cr * 2, cy + 1 - Math.sin(t * 3.14) * cr * 0.4, 1.9, i % 2 ? p : WHITE, 48); }
  }
  return R.bake();
}
