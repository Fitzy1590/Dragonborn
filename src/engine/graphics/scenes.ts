import * as THREE from "three";
import type { Place } from "../../data/places";
import { Billboard, TextureOwner } from "./BillboardManager";
import { plantSprite } from "./sprites";
import { boxes, causticTexture, col, hash, rng, tiles, type Box } from "./materials";
import { liquid, weather } from "./effects";
import { FxBoard, loadFx } from "../vfx/PixelFxBridge";
import type { View } from "./HD2DEngine";

export interface Spot { x: number; z: number; }
export interface Diorama extends View {
  place: Place;
  owner: TextureOwner;
  height(x: number, z: number): number;
  walkable(x: number, z: number): boolean;
}

const WATERY = new Set(["roost", "harbor", "fjords", "mines", "reef", "cathedral"]);

/** Terrain heights in half-unit steps; below zero is liquid. */
function heightAt(p: Place, x: number, z: number): number {
  const n = hash(x, z);
  if (p.scenery === "tavern") return 0;
  if (p.scenery === "harbor") {
    if (x < -5 && z > -5) return -1; // the harbour basin
    if (z < -6) return Math.min(4, 1 + Math.floor((-z - 6) * 0.3) * 0.5);
    return z > 8 ? -1 : 0;
  }
  const river = p.scenery !== "cathedral" && Math.abs(z + 5.4 + Math.sin(x * 0.42) * 1.1) < 1.15 && Math.abs(x) > 1.6;
  if (river || z > 7.6 + Math.sin(x * 0.6)) return -1;
  const edge = Math.max(0, Math.abs(x + 0.5) - 11.5), back = Math.max(0, -z - 6.8);
  if (p.scenery === "cathedral") return back > 5 ? -1 : 0;
  let h = 0;
  if (back > 0) h = Math.floor(back * 0.62 + n * 1.3 + Math.sin(x * 0.55) * 1.1) * 0.5 + 0.5;
  if (edge > 0) h = Math.max(h, Math.floor(edge * 0.7 + n * 1.6) * 0.5);
  if (Math.abs(x) < 2.2 && back > 0) h = Math.min(h, Math.floor(back) * 0.25);
  return Math.min(h, 6);
}

interface Geo { p: number[]; n: number[]; u: number[]; i: number[]; }
const geo = (): Geo => ({ p: [], n: [], u: [], i: [] });
function quad(o: Geo, v: number[][], n: number[], uv: number[][]): void {
  const k = o.p.length / 3;
  o.p.push(...v.flat());
  for (let i = 0; i < 4; i++) o.n.push(...n);
  o.u.push(...uv.flat());
  o.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}

function terrain(p: Place, owner: TextureOwner): THREE.Mesh[] {
  const top = geo(), side = geo();
  const H = (x: number, z: number) => heightAt(p, x, z);
  for (let z = -24; z < 13; z++) for (let x = -26; x < 26; x++) {
    const h = H(x, z), u = x / 4, v = -z / 4, w = 0.25;
    if (h >= 0) quad(top, [[x, h, z + 1], [x + 1, h, z + 1], [x + 1, h, z], [x, h, z]], [0, 1, 0], [[u, v - w], [u + w, v - w], [u + w, v], [u, v]]);
    const edges: [number, number, number[], number[], number[]][] = [
      [0, 1, [x, z + 1], [x + 1, z + 1], [0, 0, 1]], [1, 0, [x + 1, z + 1], [x + 1, z], [1, 0, 0]],
      [-1, 0, [x, z], [x, z + 1], [-1, 0, 0]], [0, -1, [x + 1, z], [x, z], [0, 0, -1]],
    ];
    for (const [dx, dz, a, b, n] of edges) {
      const l = H(x + dx, z + dz), lo = l < 0 ? -1.2 : l;
      if (lo >= h) continue;
      const s = (a[0]! + a[1]!) / 4;
      quad(side, [[a[0]!, lo, a[1]!], [b[0]!, lo, b[1]!], [b[0]!, h, b[1]!], [a[0]!, h, a[1]!]], n, [[s, lo / 4], [s + 0.25, lo / 4], [s + 0.25, h / 4], [s, h / 4]]);
    }
  }
  const topKind = p.scenery === "tavern" || p.scenery === "harbor" ? "flag" : p.scenery === "cathedral" || p.scenery === "mines" || p.scenery === "reef" ? "flag" : "soft";
  return [[top, tiles(owner, p.top, p.accent, p.scenery === "tavern" ? "plank" : topKind, 11)] as const, [side, tiles(owner, p.side, p.top[1], "strata", 23)] as const].map(([o, map]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(o.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(o.u, 2));
    g.setIndex(o.i);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
    m.receiveShadow = true;
    m.castShadow = true;
    return m;
  });
}

const columns = (x: number, y: number, z: number, h: number, broken: boolean): Box[] => {
  const o: Box[] = [[1.9, 0.45, 1.9, x, y + 0.22, z], [1.55, 0.3, 1.55, x, y + 0.6, z]];
  for (let i = 0; i < h; i++) o.push([1.12, 0.96, 1.12, x + (hash(x, i) - 0.5) * 0.06, y + 1.23 + i, z, hash(i, z) * 0.12]);
  if (!broken) o.push([1.6, 0.32, 1.6, x, y + 0.9 + h, z], [2, 0.3, 2, x, y + 1.2 + h, z]);
  return o;
};

/** Scenery per place. Solid footprints are recorded so the party cannot walk through them. */
export function buildDiorama(place: Place): Diorama {
  const scene = new THREE.Scene(), owner = new TextureOwner();
  const ticks: ((dt: number, t: number, px: number) => void)[] = [];
  const boards: FxBoard[] = [];
  const solid: [number, number, number][] = []; // x, z, radius
  let gone = false;
  scene.background = col(place.fog[0]);
  scene.fog = new THREE.Fog(place.fog[0], place.fog[1], place.fog[2]);
  scene.add(new THREE.HemisphereLight(place.hemi[0], place.hemi[1], place.hemi[2] * 1.5));
  const sun = new THREE.DirectionalLight(place.sun[0], place.sun[1] * 1.35);
  sun.position.set(...place.sun[2]).multiplyScalar(1.6);
  sun.castShadow = true;
  const mobile = matchMedia("(pointer: coarse)").matches;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -16, near: 1, far: 60 });
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(place.hemi[0], 0.9);
  rim.position.set(8, 5, -9);
  scene.add(rim);
  scene.add(...terrain(place, owner));
  if (WATERY.has(place.scenery)) {
    const water = liquid(place, false);
    scene.add(water);
    ticks.push((_dt, t) => (water.material.uniforms["t"]!.value = t));
  }
  if (place.scenery !== "tavern") weather(place, scene, ticks);

  const H = (x: number, z: number) => Math.max(0, heightAt(place, Math.floor(x), Math.floor(z)));
  const stone = new THREE.MeshStandardMaterial({ map: tiles(owner, place.top, place.accent, "strata", 41), roughness: 0.85 });
  const wood = new THREE.MeshStandardMaterial({ map: tiles(owner, ["#7a4f30", "#8d5e39", "#5f3c25"], "#b98552", "plank", 9), roughness: 0.8 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const k = new THREE.Mesh(g, m);
    k.castShadow = k.receiveShadow = true;
    scene.add(k);
    return k;
  };
  const fire = (id: string, x: number, y: number, z: number, scale: number, gain: number, light: boolean, seed: number) => {
    void loadFx(id).then((mod) => {
      if (gone) return;
      const f = new FxBoard(owner, { ...mod, meta: { ...mod.meta, loop: true } }, { scale, gain, seed });
      f.mesh.position.set(x, y, z);
      f.step(0.6);
      scene.add(f.mesh);
      boards.push(f);
    });
    if (!light) return;
    const l = new THREE.PointLight(place.points, 46, 13, 1.7);
    l.position.set(x, y + 1.4, z + 1.2);
    scene.add(l);
    ticks.push((_dt, t) => (l.intensity = 42 + Math.sin(t * 11 + x) * 6 + Math.sin(t * 23) * 4));
  };
  const brazier = (x: number, z: number) => {
    const y = H(x, z);
    add(boxes([[0.9, 0.9, 0.9, x, y + 0.45, z], [1.3, 0.3, 1.3, x, y + 1, z]]), stone);
    fire("fire/campfire", x, y + 1.15, z + 0.2, 0.62, 1.9, true, x > 0 ? 4 : 9);
    solid.push([x, z, 0.9]);
  };
  const plant = (kind: "pine" | "cypress" | "dead" | "coral", list: [number, number, number?][], a: string, b: string, scale: number) => {
    const art = [1, 2, 3].map((s) => plantSprite(kind, s, a, b));
    list.forEach(([x, z, k = 1], i) => {
      const s = new Billboard(owner, [art[i % 3]!], { scale: scale * k, foot: 3 });
      s.mesh.position.set(x, H(x, z), z);
      scene.add(s.mesh);
      solid.push([x, z, 0.7]);
    });
  };
  const ring = (list: [number, number, number, boolean?][]) => {
    add(boxes(list.flatMap(([x, z, h, b]) => columns(x, H(x, z), z, h, !!b))), stone);
    list.forEach(([x, z]) => solid.push([x, z, 1.1]));
  };

  switch (place.scenery) {
    case "roost":
      ring([[-10, -7.8, 4, true], [-5, -8.6, 5], [5.6, -8.6, 3, true], [11.5, -7.4, 5]]);
      plant("pine", [[-14, -9], [-11.4, -11, 1.15], [-7.2, -10, 0.95], [5, -11.6, 1.15], [8, -9.4], [14.4, -9], [-15, -3, 1.1], [15.2, -4, 1.1], [-14.4, 2.6], [15, 2.4, 0.95]], "#3f6a44", "#8aa65a", 1.5);
      brazier(-3.6, -7.2); brazier(3.6, -7.2);
      break;
    case "harbor": {
      const roof = new THREE.MeshStandardMaterial({ map: tiles(owner, ["#4a4a58", "#565666", "#3c3c48"], "#8a8a9a", "roof", 17), roughness: 0.8 });
      const glass = new THREE.MeshBasicMaterial({ color: col("#ffd27a").multiplyScalar(2) });
      const houses: [number, number, number, number][] = [[1, -10, 5, 4], [7.4, -9.4, 4.4, 5], [12.6, -6, 4, 4.5], [13, 1, 3.6, 3]];
      for (const [x, z, wdt, h] of houses) {
        const y = H(x, z);
        add(boxes([[wdt, h, 3.4, x, y + h / 2, z], [wdt + 0.3, 0.25, 3.7, x, y + h, z], [0.2, h, 0.2, x - wdt / 2, y + h / 2, z + 1.75], [0.2, h, 0.2, x + wdt / 2, y + h / 2, z + 1.75]]), wood);
        const cone = new THREE.ConeGeometry(wdt * 0.78, 2.2, 4);
        cone.rotateY(Math.PI / 4);
        cone.scale(1, 1, 0.75);
        cone.translate(x, y + h + 1.2, z);
        add(cone, roof);
        for (const wx of [-wdt / 4, wdt / 4]) for (const wy of [1.4, h - 1.1]) add(boxes([[0.55, 0.7, 0.05, x + wx, y + wy, z + 1.72]]), glass);
        solid.push([x, z, wdt / 2 + 0.3]);
      }
      // docks, stalls and barrels
      const planks: Box[] = [];
      for (const z of [-2, 4]) { planks.push([7, 0.25, 2.2, -8.2, -0.1, z]); for (let x = -11; x <= -5; x += 2) planks.push([0.3, 1.4, 0.3, x, -0.7, z - 1], [0.3, 1.4, 0.3, x, -0.7, z + 1]); }
      add(boxes(planks), wood);
      const awnings: [number, number, string][] = [[2, -5.6, "#a8432f"], [8, -3.8, "#d9c9a0"], [8.6, 4.6, "#2f6f78"]];
      for (const [x, z, c] of awnings) {
        add(boxes([[2.6, 0.9, 1, x, 0.45, z], [0.15, 2.2, 0.15, x - 1.2, 1.1, z - 0.6], [0.15, 2.2, 0.15, x + 1.2, 1.1, z - 0.6]]), wood);
        add(boxes([[2.9, 0.15, 1.8, x, 2.3, z, 0, 0.08]]), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
        solid.push([x, z, 1.3]);
      }
      for (const [x, z] of [[-4, 6], [-3.2, 6.4], [10.6, -1.4], [10, -0.6], [-4.4, -4.6]] as const) {
        const barrel = new THREE.CylinderGeometry(0.42, 0.36, 1, 8);
        barrel.translate(x, 0.5, z);
        add(barrel, wood);
        solid.push([x, z, 0.5]);
      }
      // a moored ship
      add(boxes([[2.6, 1, 6, -14, -0.2, 1], [3, 0.3, 6.4, -14, 0.45, 1], [0.25, 8, 0.25, -14, 4, 0.5], [3.6, 0.15, 0.15, -14, 7, 0.5]]), wood);
      add(boxes([[3.4, 3, 0.08, -14, 5.2, 0.7]]), new THREE.MeshStandardMaterial({ color: "#e6dcc4", roughness: 0.95 }));
      brazier(-3.6, -6.4); brazier(5, -6.4);
      plant("cypress", [[-15.5, -8, 1.2], [15.8, -9, 1.2], [-9, -9, 1.1], [17, 6]], "#4f6a34", "#8a9a4a", 1.7);
      break;
    }
    case "fjords":
      plant("pine", [[-14, -9], [-11.4, -11, 1.15], [-7.2, -10, 0.95], [-4.5, -12, 1.1], [5, -11.6, 1.15], [8, -9.4], [11, -11, 1.2], [14.4, -9], [-15, -3, 1.1], [15.2, -4, 1.1], [-14.4, 2.6], [15, 2.4, 0.95]], "#2f5a62", "#f2f8ff", 1.5);
      add(boxes([[2.4, 2.8, 2, -12, 1.2, -3, 0.4], [2, 2.2, 2.4, 12.4, 1, -3.6, 0.8]]), stone);
      brazier(-3.6, -7.2); brazier(3.6, -7.2);
      break;
    case "mines": {
      const rock = new THREE.MeshStandardMaterial({ map: tiles(owner, ["#1b1822", "#2a2635", "#120f18"], "#6a5a78", "strata", 5), roughness: 0.3, metalness: 0.15 });
      const r = rng(77);
      for (let i = 0; i < 30; i++) {
        const s = i % 2 ? 1 : -1, x = i < 18 ? s * (10.4 + r() * 6) : (r() - 0.5) * 24, z = i < 18 ? -7 + r() * 12 : -9 - r() * 6, h = 2 + r() * 4.6;
        if (Math.abs(x) < 2.6) continue;
        const g = new THREE.ConeGeometry(0.5 + r() * 0.7, h, 5);
        g.translate(x, H(x, z) + h * 0.42, z);
        add(g, rock);
        solid.push([x, z, 0.8]);
      }
      brazier(-3.6, -7.2); brazier(3.6, -7.2);
      for (const x of [-8, 8]) { const l = new THREE.PointLight("#ff5a1a", 60, 14, 1.6); l.position.set(x, 0.9, -4.6); scene.add(l); }
      break;
    }
    case "reef":
      ring([[-10, -7.8, 4, true], [-4.6, -8.6, 6], [5.6, -8.6, 5], [11.5, -7.4, 3, true]]);
      plant("coral", [[-12.4, -4], [12.6, -4.4, 1.1], [-7.4, -8.4, 0.9], [8.6, -8.6], [-14.6, 2, 1.1], [14.8, 1.6]], "#c2566a", "#ff9a8a", 1.05);
      plant("coral", [[2.8, -8.8, 0.9], [-2.8, -9, 0.8], [-10.6, 4.6, 0.6], [11.6, 5, 0.65]], "#7a4fb0", "#c79aff", 1.05);
      for (const [x, z, c] of [[-11, -2.4, "#ff8f8a"], [11.4, -3, "#c79aff"], [2.4, -7.6, "#7ff0e0"]] as const) { const l = new THREE.PointLight(c, 40, 12, 1.7); l.position.set(x, 3, z + 1); scene.add(l); }
      break;
    case "cathedral": {
      ring([[-9, -6.4, 5], [-4.6, -7.4, 7], [4.6, -7.4, 7], [9, -6.4, 4, true], [-12, 0, 3, true], [12, 0.6, 5]]);
      const glass = new THREE.MeshBasicMaterial({ color: col("#8a5cff").multiplyScalar(1.6) });
      const walls: Box[] = [[26, 1.4, 1.2, 0, 0.7, -11]];
      for (const x of [-9, -6, 6, 9]) walls.push([2, 9, 1, x, 4.5, -11]);
      add(boxes(walls), stone);
      for (const x of [-7.5, 7.5]) add(boxes([[0.9, 3.6, 0.1, x, 4.6, -10.9]]), glass);
      const sun = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.18, 8, 48), new THREE.MeshBasicMaterial({ color: col("#c99aff").multiplyScalar(3), fog: false }));
      sun.position.set(0, 9, -13);
      scene.add(sun);
      brazier(-3, -6); brazier(3, -6);
      break;
    }
    case "tavern": {
      const walls: Box[] = [[26, 7, 0.6, 0, 3.5, -7.4], [0.6, 7, 16, -13, 3.5, 0], [0.6, 7, 16, 13, 3.5, 0]];
      add(boxes(walls), wood);
      add(boxes([[6, 4.6, 0.6, 0, 2.3, -6.9], [7, 0.5, 1.2, 0, 4.8, -6.7], [3.6, 3, 2, 0, 7, -7]]), stone);
      add(boxes([[3, 2.6, 0.1, 0, 1.3, -6.55]]), new THREE.MeshBasicMaterial({ color: "#1a0804" }));
      fire("fire/campfire", 0, 0.1, -6.4, 1.3, 2.4, true, 5);
      for (const [x, z] of [[0, 1], [-7.5, -1.5], [8, 2]] as const) {
        add(boxes([[3, 0.2, 1.8, x, 1, z], [0.25, 1, 0.25, x - 1.2, 0.5, z - 0.6], [0.25, 1, 0.25, x + 1.2, 0.5, z - 0.6], [0.25, 1, 0.25, x - 1.2, 0.5, z + 0.6], [0.25, 1, 0.25, x + 1.2, 0.5, z + 0.6]]), wood);
        add(boxes([[0.3, 0.45, 0.3, x - 0.7, 1.32, z], [0.3, 0.45, 0.3, x + 0.8, 1.32, z + 0.3]]), stone);
        solid.push([x, z, 1.6]);
      }
      for (const x of [-9, -4.6, 4.6, 9]) add(boxes([[0.4, 7, 0.4, x, 3.5, -6.9]]), wood);
      for (const x of [-10, 10]) { fire("fire/torch", x, 2.6, -6.8, 0.6, 1.8, true, 7); }
      break;
    }
  }

  if (place.caustics) {
    const map = causticTexture(owner);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(52, 40), new THREE.MeshBasicMaterial({ map, color: "#7ff5e0", transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
    map.repeat.set(5, 4);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    scene.add(m);
    ticks.push((_dt, t) => map.offset.set(Math.floor(t * 9) / 700, Math.floor(t * 6) / 700));
  }

  return {
    place, owner, scene,
    focus: new THREE.Vector3(0.3, 2, -0.6),
    fog: place.fog, bloom: place.bloom, grade: place.grade, halfWidth: 10.3,
    height: H,
    walkable: (x, z) => Math.abs(x) < 11 && z > -6.4 && z < 7 && heightAt(place, Math.floor(x), Math.floor(z)) === 0 && !solid.some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r),
    tick(dt, t, px) {
      ticks.forEach((f) => f(dt, t, px));
      boards.forEach((b) => b.step(dt));
    },
    dispose() {
      gone = true;
      const materials = new Set<THREE.Material>();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => materials.add(m));
        }
      });
      [stone, wood].forEach((m) => materials.add(m));
      materials.forEach((m) => m.dispose());
      owner.dispose();
      sun.shadow.map?.dispose();
    },
  };
}
