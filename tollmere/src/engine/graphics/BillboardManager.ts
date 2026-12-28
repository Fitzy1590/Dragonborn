import * as THREE from "three";
import type { Look } from "../../data/heroes";
import { species as kind } from "../../data/strays";
import { straySprite, STRAY_FOOT, type StrayPose } from "./creatures";
import { heroSprite, type Pose } from "./people";
import type { Baked } from "./raster";

export const TEXEL = 1 / 16;
export type Anim = "idle" | "walk" | "windup" | "strike" | "hurt" | "victory" | "ko";
export type Dir = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // E, SE, S, SW, W, NW, N, NE

/** Owns every texture it makes, so a scene can free the GPU in one call (AC-G4). */
export class TextureOwner {
  private made: THREE.Texture[] = [];
  pixel(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
    const t = new THREE.CanvasTexture(canvas);
    t.magFilter = THREE.NearestFilter; // magFilter defaults to linear
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    this.made.push(t);
    return t;
  }
  dispose(): void {
    this.made.forEach((t) => t.dispose());
    this.made = [];
  }
}

interface Frame { map: THREE.Texture; nor: THREE.Texture; glow: THREE.Texture; }

/** An upright sprite turned to the fixed camera yaw (a Y-only billboard). */
export class Billboard {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private frames: Frame[];
  private shown = 0;

  constructor(owner: TextureOwner, baked: Baked[], o: { scale?: number; foot?: number; ax?: number; glow?: number } = {}) {
    this.frames = baked.map((f) => ({ map: owner.pixel(f.color), nor: owner.pixel(f.normal, false), glow: owner.pixel(f.glow) }));
    const { width: w, height: h } = baked[0]!.color;
    const k = (o.scale ?? 1) * TEXEL;
    const g = new THREE.PlaneGeometry(w * k, h * k);
    g.translate((0.5 - (o.ax ?? 0.5)) * w * k, (h / 2 - (o.foot ?? 0)) * k, 0);
    const f = this.frames[0]!;
    const m = new THREE.MeshStandardMaterial({ map: f.map, normalMap: f.nor, normalScale: new THREE.Vector2(0.55, 0.55), emissiveMap: f.glow, emissive: 0xffffff, emissiveIntensity: o.glow ?? 1.6, alphaTest: 0.5, roughness: 0.8, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.castShadow = true;
  }

  frame(i: number): void {
    const n = i % this.frames.length;
    if (n === this.shown) return;
    this.shown = n;
    const t = this.frames[n]!, m = this.mesh.material;
    m.map = t.map;
    m.normalMap = t.nor;
    m.emissiveMap = t.glow;
  }
}

const baked = new Map<string, Baked[]>();
/** Drawing a character takes tens of milliseconds, so frames are kept between scenes. Textures are not. */
function frames(key: string, make: () => Baked[]): Baked[] {
  let f = baked.get(key);
  if (!f) {
    if (baked.size >= 40) baked.delete(baked.keys().next().value!);
    baked.set(key, (f = make()));
  }
  return f;
}
// one stride in six drawings: feet together and body high in between, feet apart and body low on the beat
const STRIDE = [0, 1, 2, 3, 4, 5].map((i) => ({ w: Math.cos((i * Math.PI) / 3), l: Math.sin((i * Math.PI) / 3) }));
// each block is idle 4 (breath out, in, then the same with eyes shut), walk 6, windup, strike, hurt, victory 2, ko
const POSES: Pose[] = [{}, { b: 1 }, { blink: true }, { b: 1, blink: true }, ...STRIDE, { a: 0.35 }, { a: 1 }, { hurt: 1 }, { win: 1 }, { win: 1, b: 1 }, { hurt: 1.6 }];
const GAITS: StrayPose[] = [{}, { b: 1 }, { blink: true }, { b: 1, blink: true }, ...STRIDE, { a: 0.4 }, { a: 1 }, { hurt: 1 }, { b: 1 }, { a: 0.3, b: 1 }, { hurt: 1 }];
const AT = { windup: 10, strike: 11, hurt: 12, victory: 13, ko: 15 } as const;
let born = 0;

/** Picks the drawing for a moment. Walking is driven by distance, so feet never slide. */
class Clock {
  anim: Anim = "idle";
  private t = 0;
  private gone = 0;
  private x = 0;
  private z = 0;
  private readonly offset = (born++ * 1.37) % 14; // nobody breathes in step
  /** `stride`: world units covered by six drawings. `slow`: large bodies move more slowly. */
  constructor(private readonly mesh: THREE.Object3D, private readonly stride: number, private readonly slow = 1) {}
  play(anim: Anim): void {
    if (anim === this.anim) return;
    this.anim = anim;
    this.t = 0;
  }
  tick(dt: number): number {
    const p = this.mesh.position;
    this.t += dt;
    if (this.anim === "walk") this.gone += Math.min(0.5, Math.hypot(p.x - this.x, p.z - this.z)) / this.stride;
    this.x = p.x;
    this.z = p.z;
    if (this.anim === "walk") return 4 + (Math.floor(this.gone * 6) % 6);
    if (this.anim === "victory") return AT.victory + (Math.floor(this.t * 3) % 2);
    if (this.anim !== "idle") return AT[this.anim];
    const t = (this.t + this.offset) / this.slow;
    return (t % 3.4 > 1.7 ? 1 : 0) + ((this.t + this.offset) % 4.3 < 0.13 ? 2 : 0);
  }
}

/** A character with an animation state machine. Eight directions map to front, back and their mirrors. */
export class Actor {
  readonly board: Billboard;
  dir: Dir = 1;
  private readonly clock: Clock;

  constructor(owner: TextureOwner, look: Look, scale = 1.12) {
    const sheet = frames(JSON.stringify(look), () => [...POSES.map((p) => heroSprite(look, p)), ...POSES.map((p) => heroSprite(look, { ...p, back: true }))]);
    this.board = new Billboard(owner, sheet, { scale, foot: 9, ax: 0.43 });
    this.clock = new Clock(this.mesh, (20 / 16) * scale);
  }
  get mesh(): THREE.Mesh {
    return this.board.mesh;
  }
  play(anim: Anim): void {
    this.clock.play(anim);
  }
  face(dx: number, dz: number): void {
    if (Math.abs(dx) + Math.abs(dz) > 0.01) this.dir = ((Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8) as Dir;
  }
  update(dt: number): void {
    const back = this.dir >= 5;
    const mirror = this.dir === 3 || this.dir === 4 || this.dir === 5;
    this.board.mesh.scale.x = mirror ? -1 : 1;
    this.board.frame((back ? POSES.length : 0) + this.clock.tick(dt));
  }
}

/** A stray. It has one side, mirrored, and shares the hero clips. */
export class StrayActor {
  readonly board: Billboard;
  /** 1 faces right, -1 faces left. */
  side: 1 | -1 = 1;
  private readonly clock: Clock;
  constructor(owner: TextureOwner, species: string, wears = "none", scale = 0.8) {
    this.board = new Billboard(owner, frames(`${species}:${wears}`, () => GAITS.map((p) => straySprite(species, p, wears))), { scale, foot: STRAY_FOOT, ax: 0.474, glow: 1.3 });
    this.clock = new Clock(this.mesh, (17 / 16) * scale, 1 + kind(species).stage * 0.3);
  }
  get mesh(): THREE.Mesh {
    return this.board.mesh;
  }
  play(anim: Anim): void {
    this.clock.play(anim);
  }
  face(dx: number): void {
    if (Math.abs(dx) > 0.01) this.side = dx > 0 ? 1 : -1;
  }
  update(dt: number): void {
    this.mesh.scale.x = this.side;
    this.board.frame(this.clock.tick(dt));
  }
}
