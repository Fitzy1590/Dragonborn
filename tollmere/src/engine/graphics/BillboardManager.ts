import * as THREE from "three";
import type { Look } from "../../data/heroes";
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

// front then back; each block is idle 2, walk 4, windup, strike, hurt, victory 2, ko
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
const POSES: Pose[] = [{}, { b: 1 }, { w: 1 }, { w: 0.2 }, { w: -1 }, { w: -0.2 }, { a: 0.35 }, { a: 1 }, { hurt: 1 }, { win: 1 }, { win: 1, b: 1 }, { hurt: 1.6 }];
const CLIPS: Record<Anim, { at: number; n: number; fps: number }> = {
  idle: { at: 0, n: 2, fps: 1.8 }, walk: { at: 2, n: 4, fps: 8 }, windup: { at: 6, n: 1, fps: 1 }, strike: { at: 7, n: 1, fps: 1 },
  hurt: { at: 8, n: 1, fps: 1 }, victory: { at: 9, n: 2, fps: 3 }, ko: { at: 11, n: 1, fps: 1 },
};

/** A character with an animation state machine. Eight directions map to front, back and their mirrors. */
export class Actor {
  readonly board: Billboard;
  anim: Anim = "idle";
  dir: Dir = 1;
  private t = 0;

  constructor(owner: TextureOwner, look: Look, scale = 1.12) {
    const sheet = frames(JSON.stringify(look), () => [...POSES.map((p) => heroSprite(look, p)), ...POSES.map((p) => heroSprite(look, { ...p, back: true }))]);
    this.board = new Billboard(owner, sheet, { scale, foot: 5, ax: 0.43 });
  }
  get mesh(): THREE.Mesh {
    return this.board.mesh;
  }
  play(anim: Anim): void {
    if (anim !== this.anim) {
      this.anim = anim;
      this.t = 0;
    }
  }
  face(dx: number, dz: number): void {
    if (Math.abs(dx) + Math.abs(dz) > 0.01) this.dir = ((Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8) as Dir;
  }
  update(dt: number): void {
    this.t += dt;
    const c = CLIPS[this.anim];
    const back = this.dir >= 5;
    const mirror = this.dir === 3 || this.dir === 4 || this.dir === 5;
    this.board.mesh.scale.x = mirror ? -1 : 1;
    this.board.frame((back ? POSES.length : 0) + c.at + (Math.floor(this.t * c.fps) % c.n));
  }
}

const GAITS: StrayPose[] = [{}, { b: 1 }, { w: 1 }, { w: 0.2 }, { w: -1 }, { w: -0.2 }, { a: 0.4 }, { a: 1 }, { hurt: 1 }, { b: 1 }, { a: 0.3, b: 1 }, { hurt: 1 }];
/** A stray. It has one side, mirrored, and shares the hero clips. */
export class StrayActor {
  readonly board: Billboard;
  anim: Anim = "idle";
  /** 1 faces right, -1 faces left. */
  side: 1 | -1 = 1;
  private t = 0;
  constructor(owner: TextureOwner, species: string, wears = "none", scale = 0.8) {
    this.board = new Billboard(owner, frames(`${species}:${wears}`, () => GAITS.map((p) => straySprite(species, p, wears))), { scale, foot: STRAY_FOOT, ax: 0.47, glow: 1.3 });
  }
  get mesh(): THREE.Mesh {
    return this.board.mesh;
  }
  play(anim: Anim): void {
    if (anim !== this.anim) {
      this.anim = anim;
      this.t = 0;
    }
  }
  face(dx: number): void {
    if (Math.abs(dx) > 0.01) this.side = dx > 0 ? 1 : -1;
  }
  update(dt: number): void {
    this.t += dt;
    const c = CLIPS[this.anim];
    this.mesh.scale.x = this.side;
    this.board.frame(c.at + (Math.floor(this.t * c.fps) % c.n));
  }
}
