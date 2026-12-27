import * as THREE from "three";
import { clearFrame, composite, createFrame, createFx, type Frame, type Fx } from "pixelfx";
import { TEXEL, type TextureOwner } from "../graphics/BillboardManager";

export interface FxModule {
  meta: { name: string; size: [number, number]; origin: [number, number]; duration?: number; loop?: boolean };
  act?: { hits?: { t: number; stop?: number }[] };
}

// every effect in the pinned library, by id ("fire/flame-pillar")
const LOADERS = import.meta.glob<FxModule>(["/node_modules/pixelfx/src/fx/*/*.js", "!/node_modules/pixelfx/src/fx/*/_*.js"]);
const idOf = (path: string): string => path.split("/fx/")[1]!.replace(/\.js$/, "");
export const FX_IDS: readonly string[] = Object.keys(LOADERS).map(idOf).sort();

export function loadFx(id: string): Promise<FxModule> {
  const load = LOADERS[`/node_modules/pixelfx/src/fx/${id}.js`];
  if (!load) return Promise.reject(new Error(`Unknown effect ${id}`));
  return load();
}

export interface ActTiming { hit: number; stop: number; end: number; }
/** Wind-up, strike, freeze, reaction and recovery come from the effect's own data. */
export function timing(mod: FxModule): ActTiming {
  const hit = mod.act?.hits?.[0];
  const t = hit?.t ?? Math.min(0.45, (mod.meta.duration ?? 1) * 0.45);
  return { hit: t, stop: hit?.stop ?? 0.1, end: Math.max(t + 0.5, Math.min(mod.meta.duration ?? 1, 2)) };
}

/** One live effect drawn to a canvas texture on an upright plane. */
export class FxBoard {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private fx: Fx;
  private frame: Frame;
  private img: ImageData;
  private ctx: CanvasRenderingContext2D;
  private map: THREE.CanvasTexture;

  constructor(owner: TextureOwner, mod: FxModule, o: { scale?: number; gain?: number; seed?: number } = {}) {
    const [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin, k = (o.scale ?? 0.8) * TEXEL;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    this.ctx = cv.getContext("2d")!;
    this.img = new ImageData(w, h);
    this.frame = createFrame(w, h);
    this.map = owner.pixel(cv);
    const g = new THREE.PlaneGeometry(w * k, h * k);
    g.translate((w / 2 - ox) * k, (oy - h / 2) * k, 0);
    const m = new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, fog: false });
    m.color.setScalar(o.gain ?? 1.4);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.renderOrder = 5;
    this.fx = createFx(mod, { x: ox, y: oy, seed: o.seed ?? 3 });
  }
  /** Returns false once the effect has finished. */
  step(dt: number): boolean {
    this.fx.update(dt);
    clearFrame(this.frame);
    this.fx.draw(this.frame);
    composite(this.frame, this.img.data, null);
    this.ctx.putImageData(this.img, 0, 0);
    this.map.needsUpdate = true;
    return !this.fx.done();
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.map.dispose();
  }
}
