import * as THREE from "three";
import { FLATS, type Place, type Theme } from "../../data/places";
import { FLIGHT } from "../flight/FlightModel";
import { TextureOwner } from "./BillboardManager";
import { liquid, weather } from "./effects";
import { boxes, col, hash, rng, tiles, type Box, type TileKind } from "./materials";
import type { View } from "./TollmereEngine";
import { FxBoard, loadFx } from "../vfx/SpellFxBridge";

type Tick = (dt: number, t: number, px: number) => void;
export interface Stage extends View { owner: TextureOwner; walkable(x: number, z: number): boolean; }
export interface Air extends View { owner: TextureOwner; strike(i: number): void; }

const std = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.88, ...o });
const solid = (hex: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8, ...o });
const lamp = (hex: string, k = 2) => new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(k) });
const WOOD: [string, string, string] = ["#6d4a30", "#7d583a", "#573a26"];

/** Wickering's crest: a candle stub on a dish. */
const CREST = "M12 1.500c2 2.300 2.600 3.500 2.600 5a2.600 2.600 0 0 1-5.200 0c0-1.500.6-2.700 2.600-5zM10 10.500h4V18h-4zM4.500 18h15l-2 3.500h-11z";
function bannerTexture(owner: TextureOwner, [a, b]: readonly [string, string]): THREE.Texture {
  const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = 32; c.height = 64;
  g.fillStyle = a; g.fillRect(0, 0, 32, 64); g.fillStyle = b; g.fillRect(0, 0, 32, 4); g.fillRect(0, 46, 32, 3); g.fillRect(0, 52, 32, 1);
  for (let x = 0; x < 32; x += 8) g.clearRect(x, 60, 4, 4);
  g.translate(4, 14); g.fill(new Path2D(CREST), "evenodd");
  return owner.pixel(c);
}
/** A bell from stacked rings: shoulder, waist, lip. Origin at the crown, so it swings from its beam. */
function bell(size: number, hex: string, glow = 0): THREE.Mesh<THREE.LatheGeometry, THREE.MeshStandardMaterial> {
  const p = ([[0, 0], [0.3, 0], [0.42, -0.16], [0.46, -0.5], [0.56, -0.84], [0.74, -1.06], [0.74, -1.14], [0, -1.14]] as const).map(([x, y]) => new THREE.Vector2(x * size, y * size));
  const m = new THREE.Mesh(new THREE.LatheGeometry(p, 14), new THREE.MeshStandardMaterial({ color: hex, metalness: 0.45, roughness: 0.38, flatShading: true, side: THREE.DoubleSide, emissive: hex, emissiveIntensity: glow }));
  m.castShadow = true;
  const clap = new THREE.Mesh(new THREE.IcosahedronGeometry(size * 0.17, 0), solid("#2a2430")); clap.position.y = -1.16 * size; m.add(clap);
  return m;
}

/** Tollmere Castle: brick granaries, open belfries and rooms hung on chains. One belfry is empty. */
function castle(theme: Theme, owner: TextureOwner, onTick: Tick[]): THREE.Group {
  const G = new THREE.Group(), stone: Box[] = [], roof: Box[] = [], wood: Box[] = [], iron: Box[] = [], lit: Box[] = [], rock: Box[] = [];
  const hall = (x: number, z: number, w: number, d: number, y: number, h: number, along = true) => {
    stone.push([w, h, d, x, y + h / 2, z], [w + 0.3, 0.3, d + 0.3, x, y + h - 0.1, z]);
    for (let i = 0; i < 5; i++) { const k = 1 - i / 5; roof.push(along ? [w + 0.5, 0.42, (d + 0.7) * k, x, y + h + 0.2 + i * 0.4, z] : [(w + 0.7) * k, 0.42, d + 0.5, x, y + h + 0.2 + i * 0.4, z]); }
    for (let u = -w / 2 + 0.8, n = 0; u < w / 2 - 0.4; u += 1.05, n++) for (let v = 0.9; v < h - 0.7; v += 1.35) { const on = hash(x + u * 3, z + v * 7) > 0.38; (on ? lit : iron).push([0.42, 0.66, 0.1, x + u, y + v, z + d / 2 + 0.03]); stone.push([0.6, 0.12, 0.26, x + u, y + v - 0.42, z + d / 2 + 0.06]); }
  };
  const belfry = (x: number, z: number, h: number, y: number, hex: string | null) => {
    stone.push([1.9, h, 1.9, x, y + h / 2, z], [2.2, 0.3, 2.2, x, y + h, z]); for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) stone.push([0.36, 1.9, 0.36, x + a, y + h + 1, z + b]);
    wood.push([1.9, 0.2, 0.24, x, y + h + 1.75, z]); roof.push([2.5, 0.34, 2.5, x, y + h + 2.1, z], [1.8, 0.4, 1.8, x, y + h + 2.45, z], [0.9, 0.5, 0.9, x, y + h + 2.85, z]); iron.push([0.1, 0.9, 0.1, x, y + h + 3.4, z], [0.7, 0.1, 0.1, x + 0.1, y + h + 3.5, z]);
    for (let v = 1; v < h - 0.5; v += 1.6) lit.push([0.34, 0.6, 0.1, x, y + v, z + 0.98]);
    if (hex) { const b = bell(0.95, hex, 0.1); b.position.set(x, y + h + 1.7, z); G.add(b); onTick.push((_dt, t) => (b.rotation.z = Math.sin(t * 1.7 + x) * 0.3 * Math.max(0, Math.sin(t * 0.21 + x * 0.6)))); }
  };
  const r = rng(12); for (let i = -9; i <= 9; i++) for (let k = -4; k <= 5; k++) { const d = Math.hypot(i / 9.6, k / 5.4); if (d > 1) continue; rock.push([1.5, 1.6 + (1 - d) * 2.4 + r() * 0.7, 1.5, i * 1.3, (1 - d) * 1.2 - 0.6, k * 1.2]); }
  const y = 1.3;
  hall(0, -1.8, 7.2, 4, y, 5.6); hall(-6.7, -0.6, 4.4, 3.6, y - 0.4, 3.9, false); hall(6.5, -0.8, 4, 3.6, y - 0.4, 4.7, false); hall(-1.2, 1.8, 4.2, 2.6, y - 0.3, 2.6); hall(3.7, 2.2, 2.4, 2.2, y - 0.5, 2, false);
  belfry(-3.9, 0.2, 6.6, y, "#d59a4a"); belfry(4.2, -0.6, 7.6, y, "#c9b06a"); belfry(-9.4, 0.4, 4.2, y - 0.8, "#b9744e"); belfry(9.2, 0.2, 5, y - 0.8, "#cfa0a0"); belfry(0.4, -3.2, 9, y, null);
  // gantries and the rooms that ride on them
  const RM: [number, number, number, number][] = [[-6.6, 2.4, 6.2, 0], [7, 2.2, 7, 2.1], [1.7, 3.1, 6.9, 4]];
  for (const [x, z, h] of RM) { wood.push([0.34, 0.34, 4.6, x, y + h, z - 1.2], [0.24, 0.24, 2.6, x - 0.9, y + h - 0.8, z - 2.2], [0.3, 2.6, 0.3, x, y + h - 1.1, z - 3]); iron.push([0.7, 0.7, 0.3, x, y + h + 0.1, z + 0.8]); }
  RM.forEach(([x, z, h, ph], i) => {
    const R = new THREE.Group(), wall = new THREE.Mesh(boxes([[1.9, 1.3, 1.5, 0, 0, 0]]), std(tiles(owner, theme.side, theme.accent, "strata", 60 + i))), cap = new THREE.Mesh(boxes([[2.2, 0.25, 1.8, 0, 0.75, 0], [1.4, 0.3, 1.1, 0, 1, 0]]), std(tiles(owner, theme.roof, theme.roof[1], "strata", 8)));
    const win = new THREE.Mesh(boxes([[0.4, 0.6, 0.1, -0.45, 0, 0.76], [0.4, 0.6, 0.1, 0.45, 0, 0.76]]), lamp(theme.points, 1.9)), ch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1, 0.09), solid("#2a2430")); wall.castShadow = cap.castShadow = true; R.add(wall, cap, win, ch); G.add(R);
    onTick.push((_dt, t) => { const u = Math.sin(t * 0.32 + ph), q = y + h - 2.6 + u * 1.1; R.position.set(x, q, z + 0.7); R.rotation.z = Math.cos(t * 0.8 + ph) * 0.02; const L = y + h - q - 1.1; ch.scale.y = L; ch.position.y = 1.1 + L / 2; });
  });
  // the tide wheel and the front gate
  const spokes: Box[] = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; spokes.push([0.2, 1.9, 0.2, Math.sin(a) * -0.95, Math.cos(a) * 0.95, 0, 0, a], [0.75, 0.18, 0.9, Math.sin(a) * -1.9, Math.cos(a) * 1.9, 0, 0, a]); }
  const W = new THREE.Group(), wm = std(tiles(owner, ["#6d4a30", "#7d583a", "#573a26"], "#a87c50", "strata", 4)); for (const [w, h, d, a, b, , , rz = 0] of spokes) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm); m.position.set(a, b, 0); m.rotation.z = rz; m.castShadow = true; W.add(m); } W.position.set(-11.6, 0.9, 1.8); G.add(W); onTick.push((_dt, t) => (W.rotation.z = -t * 0.4));
  stone.push([0.6, 2.6, 1, -0.2, 0.9, 4.9], [0.6, 2.6, 1, 2.4, 0.9, 4.9], [3.3, 0.5, 1.1, 1.1, 2.3, 4.9]); iron.push([2, 1.7, 0.2, 1.1, 1.2, 4.9]);
  const add = (l: Box[], m: THREE.Material) => { if (!l.length) return; const k = new THREE.Mesh(boxes(l), m); k.castShadow = k.receiveShadow = true; G.add(k); };
  add(stone, std(tiles(owner, theme.stone, theme.accent, "strata", 31))); add(roof, std(tiles(owner, theme.roof, theme.roof[1], "strata", 32), { roughness: 0.7 })); add(rock, std(tiles(owner, theme.side, theme.top[1], "strata", 33))); add(wood, wm); add(iron, solid("#2a2430", { roughness: 0.5 }));
  const L = new THREE.Mesh(boxes(lit), lamp(theme.points, 1.8)); G.add(L);
  const flag = std(bannerTexture(owner, theme.house), { side: THREE.DoubleSide, alphaTest: 0.5 }); for (const [x, yy, z] of [[-2, 4.6, 0.24], [2, 4.6, 0.24]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.4), flag); m.position.set(x, yy, z); G.add(m); }
  return G;
}


// ---- ground
interface Geo { p: number[]; n: number[]; u: number[]; i: number[]; }
type Height = (x: number, z: number) => number;
function terrain(theme: Theme, owner: TextureOwner, H: Height, kind: TileKind): THREE.Mesh[] {
  const top: Geo = { p: [], n: [], u: [], i: [] }, side: Geo = { p: [], n: [], u: [], i: [] };
  const quad = (o: Geo, v: number[][], n: number[], uv: number[][]) => { const k = o.p.length / 3; o.p.push(...v.flat()); for (let i = 0; i < 4; i++) o.n.push(...n); o.u.push(...uv.flat()); o.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let z = -24; z < 13; z++) for (let x = -30; x < 30; x++) {
    const h = H(x, z), u = x / 4, v = -z / 4, w = 0.25;
    if (h >= 0) quad(top, [[x, h, z + 1], [x + 1, h, z + 1], [x + 1, h, z], [x, h, z]], [0, 1, 0], [[u, v - w], [u + w, v - w], [u + w, v], [u, v]]);
    const edges: [number, number, [number, number], [number, number], number[]][] = [[0, 1, [x, z + 1], [x + 1, z + 1], [0, 0, 1]], [1, 0, [x + 1, z + 1], [x + 1, z], [1, 0, 0]], [-1, 0, [x, z], [x, z + 1], [-1, 0, 0]]];
    for (const [dx, dz, a, b, n] of edges) {
      const l = H(x + dx, z + dz), lo = l < 0 ? -1.2 : l; if (lo >= h) continue;
      const s = (a[0] + a[1]) / 4; quad(side, [[a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], n, [[s, lo / 4], [s + w, lo / 4], [s + w, h / 4], [s, h / 4]]);
    }
  }
  const mesh = (o: Geo, map: THREE.Texture, roughness: number) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(o.u, 2)); g.setIndex(o.i); const m = new THREE.Mesh(g, std(map, { roughness })); m.castShadow = m.receiveShadow = true; return m; };
  return [mesh(top, tiles(owner, theme.top, theme.accent, kind, 11), 0.85), mesh(side, tiles(owner, theme.side, theme.top[1], "strata", 23), 0.92)];
}

/** Light, sky, water, weather and clean-up: what every scene shares. */
function base(theme: Theme, sea: boolean, wet: boolean) {
  const S = new THREE.Scene(), owner = new TextureOwner(), ticks: Tick[] = [], boards: FxBoard[] = [];
  let gone = false;
  S.background = col(theme.fog[0]); S.fog = new THREE.Fog(theme.fog[0], theme.fog[1], theme.fog[2]);
  S.add(new THREE.HemisphereLight(theme.hemi[0], theme.hemi[1], theme.hemi[2] * 1.5));
  const sun = new THREE.DirectionalLight(theme.sun[0], theme.sun[1] * 1.35), coarse = matchMedia("(pointer: coarse)").matches;
  sun.position.set(...theme.sun[2]).multiplyScalar(1.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 20, bottom: -18, near: 1, far: 80 }); S.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(theme.hemi[0], 0.9); rim.position.set(8, 5, -9); S.add(rim);
  if (wet) { const water = liquid(theme, sea); S.add(water); ticks.push((_dt, t) => (water.material.uniforms["t"]!.value = t)); }
  weather(theme, S, ticks);
  const add = (l: Box[], m: THREE.Material) => { if (!l.length) return; const k = new THREE.Mesh(boxes(l), m); k.castShadow = k.receiveShadow = true; S.add(k); };
  const flame = (id: string, x: number, y: number, z: number, scale: number, gain: number, seed: number) => void loadFx(id).then((mod) => {
    if (gone) return;
    const f = new FxBoard(owner, { ...mod, meta: { ...mod.meta, loop: true } }, { scale, gain, seed });
    f.mesh.position.set(x, y, z); f.step(0.6 + seed * 0.1); S.add(f.mesh); boards.push(f);
  });
  const glow = (hex: string, power: number, reach: number, x: number, y: number, z: number, flicker = 0) => { const l = new THREE.PointLight(hex, power, reach, 1.7); l.position.set(x, y, z); S.add(l); if (flicker) ticks.push((_dt, t) => (l.intensity = power * (1 + (Math.sin(t * 11 + x) * 0.12 + Math.sin(t * 23) * 0.07) * flicker))); return l; };
  const view = {
    scene: S, owner, fog: theme.fog, bloom: theme.bloom, grade: theme.grade,
    tick(dt: number, t: number, px: number) { ticks.forEach((f) => f(dt, t, px)); boards.forEach((b) => b.step(dt)); },
    dispose() {
      gone = true;
      boards.forEach((b) => b.dispose());
      const materials = new Set<THREE.Material>();
      S.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) { o.geometry.dispose(); [o.material].flat().forEach((m: THREE.Material) => materials.add(m)); } });
      materials.forEach((m) => m.dispose());
      owner.dispose();
      sun.shadow.map?.dispose();
    },
  };
  return { S, owner, ticks, add, flame, glow, view };
}

type Round = [number, number, number]; // x, z, radius
function court(place: Place, k: ReturnType<typeof base>, block: Round[]): Height {
  const { S, owner, ticks, add, flame, glow } = k, theme = place.theme;
  const H: Height = (x, z) => { if (z > 7.4 + Math.sin(x * 0.5) * 0.7) return -1; if (z < -6) return z < -7 ? 1 : 0.5; return Math.abs(x) > 14 ? 0.5 : 0; };
  S.add(...terrain(theme, owner, H, "flag"));
  const stone: Box[] = [], wood: Box[] = [], iron: Box[] = [], lit: Box[] = [], roof: Box[] = [[44, 0.5, 2.4, 0, 8.5, -9.2]];
  stone.push([44, 7.6, 1.4, 0, 4.6, -9.4]);
  for (let i = -4; i <= 4; i++) { const x = i * 4.6; if (i % 2) stone.push([1.1, 7.9, 1, x, 4.8, -8.5], [1.5, 0.5, 1.4, x, 1.4, -8.4]); for (const dx of [-0.85, 0.85]) { const X = x + 2.3 + dx; (hash(X, 4) > 0.22 ? lit : iron).push([0.95, 1.7, 0.12, X, 4.6, -8.66], [0.6, 0.35, 0.12, X, 5.6, -8.66]); stone.push([1.2, 0.2, 0.5, X, 3.62, -8.5]); } }
  // the kettle: copper, two metres across, always on
  const pot = new THREE.Mesh(new THREE.LatheGeometry(([[0, -1.1], [0.9, -1], [1.55, -0.45], [1.7, 0.2], [1.5, 0.75], [1.62, 0.92], [1.62, 1.04], [1.3, 1.04], [1.2, 0.6]] as const).map(([a, b]) => new THREE.Vector2(a, b)), 18), new THREE.MeshStandardMaterial({ color: "#b8683c", metalness: 0.55, roughness: 0.36, flatShading: true, side: THREE.DoubleSide })); pot.position.set(0, 3.3, -6.6); pot.castShadow = true;
  const soup = new THREE.Mesh(new THREE.CircleGeometry(1.35, 18), lamp(theme.points, 0.9)); soup.rotation.x = -Math.PI / 2; soup.position.set(0, 4.1, -6.6); S.add(pot, soup);
  wood.push([0.3, 5.4, 0.3, -2.3, 3.6, -6.9], [0.3, 5.4, 0.3, 2.3, 3.6, -6.9], [5.2, 0.34, 0.34, 0, 6.2, -6.9]); iron.push([0.1, 1.6, 0.1, -1.2, 5.3, -6.6], [0.1, 1.6, 0.1, 1.2, 5.3, -6.6]);
  flame("fire/campfire", 0, 1.1, -5.9, 0.55, 1.9, 4); glow(theme.points, 58, 14, 0, 2.6, -4.6, 1);
  ([[-10.2, -6.4, 0], [10.4, -6.2, 2.4]] as const).forEach(([x, z, ph], i) => { // rooms on chains, waiting at court level
    const R = new THREE.Group(), m = new THREE.Mesh(boxes([[3.6, 2.5, 2.6, 0, 0, 0]]), std(tiles(owner, theme.side, theme.accent, "strata", 61 + i))), c = new THREE.Mesh(boxes([[4, 0.35, 3, 0, 1.4, 0], [2.8, 0.4, 2, 0, 1.75, 0]]), std(tiles(owner, theme.roof, theme.roof[1], "strata", 9))), f = new THREE.Mesh(boxes([[0.9, 1.6, 0.12, -1, -0.35, 1.32], [0.7, 0.8, 0.12, 0.8, 0.1, 1.32]]), lamp(theme.points, 1.6)), ch = new THREE.Mesh(boxes([[0.13, 9, 0.13, -1.1, 6, 0], [0.13, 9, 0.13, 1.1, 6, 0]]), solid("#2a2430"));
    m.castShadow = c.castShadow = m.receiveShadow = true; R.add(m, c, f, ch); S.add(R); const l = new THREE.PointLight(theme.points, 22, 9, 1.8); l.position.set(0, 0, 2.6); R.add(l);
    ticks.push((_dt, t) => { R.position.set(x, 2.9 + Math.sin(t * 0.4 + ph) * 0.35, z); R.rotation.z = Math.sin(t * 0.7 + ph) * 0.012; });
  });
  const flag = std(bannerTexture(owner, theme.house), { side: THREE.DoubleSide, alphaTest: 0.5 }); for (const x of [-4.6, 4.6]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.4), flag); m.position.set(x, 5, -7.86); m.castShadow = true; S.add(m); }
  for (const [x, z, s] of [[-13, -4.4, 1], [13, -3.8, 1], [-6.6, -6.6, 0.8], [6.7, -6.6, 0.8], [-13.3, 5.4, 1], [13.2, 5.6, 0.9]] as const) { const h = 1.1 * s, y = Math.max(0, H(Math.floor(x), Math.floor(z))); stone.push([0.7, h, 0.7, x, y + h / 2, z]); flame("fire/candle", x, y + h - 0.05, z + 0.1, 0.5, 1.9, Math.round(x + 20)); }
  // a table by the kettle, the way down, and the broom rack
  wood.push([3.2, 0.2, 1.4, 5.6, 0.95, -4.6], [0.2, 0.9, 1.1, 4.3, 0.45, -4.6], [0.2, 0.9, 1.1, 6.9, 0.45, -4.6]); block.push([5.6, -4.6, 1.4]); for (const x of [4.8, 5.6, 6.3]) stone.push([0.36, 0.3, 0.36, x, 1.2, -4.5]);
  stone.push([0.5, 2.8, 0.6, -13, 1.4, 0.2], [0.5, 2.8, 0.6, -13, 1.4, 2.6], [0.6, 0.5, 3.2, -13, 2.9, 1.4]); lit.push([0.2, 2.3, 2, -13.3, 1.15, 1.4]); glow(theme.points, 20, 7, -11.6, 1.6, 1.4);
  wood.push([0.2, 2.2, 0.2, 12.4, 1.1, -2.4], [0.2, 2.2, 0.2, 12.4, 1.1, 0.4], [0.24, 0.24, 3.2, 12.4, 2, -1]); for (let i = 0; i < 5; i++) { wood.push([0.12, 2.6, 0.12, 12.2, 1.4, -2.1 + i * 0.55, 0, 0.12]); roof.push([0.36, 0.7, 0.36, 12.36, 0.4, -2.1 + i * 0.55]); }
  add(stone, std(tiles(owner, theme.stone, theme.accent, "strata", 41))); add(roof, std(tiles(owner, theme.roof, theme.roof[1], "strata", 42))); add(wood, std(tiles(owner, WOOD, "#a87c50", "strata", 4))); add(iron, solid("#2a2430"));
  S.add(new THREE.Mesh(boxes(lit), lamp(theme.points, 1.7)));
  return H;
}

function undercroft(place: Place, k: ReturnType<typeof base>, block: Round[]): Height {
  const { S, owner, add, flame, glow } = k, theme = place.theme;
  const H: Height = (x, z) => (z > 7 ? -1 : z < -6 ? 1 : Math.abs(x) > 16 ? 1 : 0);
  S.add(...terrain(theme, owner, H, "flag"));
  const stone: Box[] = [[60, 9, 1.4, 0, 5, -9.6]], wood: Box[] = [], lit: Box[] = [], wax: Box[] = [], r = rng(17);
  for (let i = -4; i <= 4; i++) { // vaulted bays with candle niches
    const x = i * 5.4; stone.push([1.3, 7, 1.5, x, 4.4, -7.8], [1.8, 0.5, 2, x, 1.2, -7.7]);
    for (let j = 0; j < 5; j++) { const t = (j / 4) * Math.PI; stone.push([1.3, 0.6, 1.4, x + 2.7 - Math.cos(t) * 2.2, 7 + Math.sin(t) * 1.5, -7.9, 0, Math.PI / 2 - t]); }
    for (let j = 0; j < 4; j++) { const X = x + 1.5 + j * 0.8, h = 0.35 + r() * 0.8; wax.push([0.3, h, 0.3, X, 1 + h / 2, -7.2]); if (r() > 0.35) lit.push([0.12, 0.26, 0.12, X, 1.14 + h, -7.2]); }
  }
  // free-standing pillars; the wide middle stays clear for duels
  for (const [x, z] of [[-9, -3], [-3.4, -4.6], [5.4, -4.6], [-14.4, 1], [14.4, 3.4]] as const) { for (let i = 0; i < 6; i++) stone.push([1.25 - (i % 2) * 0.08, 0.95, 1.25 - (i % 2) * 0.08, x, 0.48 + i * 0.95, z, hash(x, i) * 0.1]); stone.push([1.7, 0.3, 1.7, x, 0.15, z]); block.push([x, z, 1.15]); }
  for (const [x, z] of [[-6.6, 5.6], [-5.6, 6], [8.8, 5.8], [13.4, 5.4], [-12.4, -4.6]] as const) { wood.push([0.95, 1.1, 0.95, x, 0.55, z, 0.4], [1.02, 0.1, 1.02, x, 0.3, z, 0.4], [1.02, 0.1, 1.02, x, 0.8, z, 0.4]); block.push([x, z, 0.75]); }
  // candle drifts, thickest where the Choir stands
  for (let i = 0; i < 54; i++) { const e = i > 20, x = e ? 8.6 + r() * 6.6 : (r() - 0.5) * 30, z = e ? -5.8 + r() * 1.5 : r() > 0.5 ? -5.4 : 6.2 + r() * 0.6, h = 0.2 + r() * (e ? 1.1 : 0.5); wax.push([0.28, h, 0.28, x, h / 2, z]); if (r() > 0.3) lit.push([0.12, 0.24, 0.12, x, h + 0.13, z]); }
  stone.push([0.5, 2.8, 0.6, -15.6, 1.4, 3.4], [0.5, 2.8, 0.6, -15.6, 1.4, 5.6], [0.6, 0.5, 3, -15.6, 2.9, 4.5]); const day = new THREE.Mesh(boxes([[0.2, 2.3, 1.8, -15.8, 1.15, 4.5]]), lamp("#ff9a5a", 1.3)); S.add(day); glow("#ff9a5a", 24, 9, -14, 1.8, 4.5);
  glow(theme.points, 70, 16, 11.4, 3, -3, 1); glow(theme.points, 40, 14, -7, 3.4, -5, 1); glow("#8478c0", 30, 14, 1.4, 4, -4);
  for (const [x, s] of [[9.4, 3], [13.4, 7], [-6, 5]] as const) flame("fire/candle", x, 0.9, -5.5, 0.6, 1.9, s);
  add(stone, std(tiles(owner, theme.stone, theme.accent, "strata", 41), { color: "#a89ab4" })); add(wood, std(tiles(owner, WOOD, "#a87c50", "strata", 4))); add(wax, solid("#e6cfa4", { emissive: "#6a3a1c", emissiveIntensity: 0.5 }));
  S.add(new THREE.Mesh(boxes(lit), lamp("#ffb03a", 2.4)));
  return H;
}

function sands(place: Place, k: ReturnType<typeof base>, block: Round[]): Height {
  const { S, owner, ticks, add } = k, theme = place.theme;
  const H: Height = (x, z) => { const d = Math.hypot(x / 18.5, (z - 0.5) / 7.6) + Math.sin(x * 0.7) * 0.05 + Math.sin(z * 1.3 + x * 0.3) * 0.05; return d > 1 ? -1 : 0; };
  S.add(...terrain(theme, owner, H, "soft"));
  const C = castle(theme, owner, ticks); C.position.set(3, -0.6, -27); C.scale.setScalar(0.9); S.add(C);
  const wood: Box[] = [], stone: Box[] = [], r = rng(9);
  for (let i = 0; i < 16; i++) { const h = 0.6 + r() * 1.3; wood.push([0.34, h, 0.34, -13.5 + i * 0.62, h / 2 - 0.1, -4.6 + Math.sin(i * 0.4) * 0.5 - i * 0.05, r()]); } block.push([-13, -4.6, 1], [-11, -4.4, 1], [-9, -4.6, 1], [-7, -4.8, 1], [-5, -5, 1]);
  for (const [x, z, s] of [[8.4, -3.8, 1.2], [9.8, -3.2, 0.8], [-11, 3.4, 0.9], [13, 1.8, 1]] as const) { stone.push([1.6 * s, 0.9 * s, 1.3 * s, x, 0.4 * s, z, s * 2], [0.9 * s, 0.6 * s, 0.9 * s, x + 0.2, 0.95 * s, z, s]); block.push([x, z, 1.1 * s]); }
  for (const [x, z, a, b] of [[-3.4, 3.4, 2.4, 0.9], [4.6, -1.2, 2.8, 1.1], [-8, -0.8, 1.9, 0.8]] as const) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 16), new THREE.MeshStandardMaterial({ color: "#8a5a78", roughness: 0.1, metalness: 0.55 })); m.rotation.x = -Math.PI / 2; m.scale.set(a, b, 1); m.position.set(x, 0.02, z); m.receiveShadow = true; S.add(m); }
  // a wreck's ribs
  for (let i = 0; i < 5; i++) for (const d of [-1, 1]) wood.push([0.24, 2.4 - Math.abs(i - 2) * 0.35, 0.24, 11.4 + i * 0.9, 0.9, -4.6 + d * 0.8, 0, d * 0.12]); block.push([12, -4.6, 1.4], [14.4, -4.6, 1.4]);
  add(wood, std(tiles(owner, WOOD, "#a87c50", "strata", 4))); add(stone, std(tiles(owner, theme.stone, theme.accent, "strata", 41)));
  return H;
}

export function buildPlace(place: Place): Stage {
  const k = base(place.theme, place.id === "sands", true), block: Round[] = [];
  const H = { court, undercroft, sands }[place.id](place, k, block), b = place.bounds;
  return { ...k.view, focus: new THREE.Vector3(0.3, 2, -0.6), halfWidth: 10.3, walkable: (x, z) => Math.abs(x) < b.x && z < b.near && z > b.far && H(Math.floor(x), Math.floor(z)) === 0 && !block.some(([bx, bz, r]) => Math.hypot(x - bx, z - bz) < r) };
}

/** The tidal flats from the air: the castle, six masts and their bells. */
export function buildFlats(rung: readonly boolean[]): Air {
  const theme = FLATS, k = base({ ...theme, fog: [theme.fog[0], theme.fog[1] * 1.34, theme.fog[2] * 1.34] }, true, true), { S, owner, ticks, add } = k;
  const C = castle(theme, owner, ticks); C.position.set(0, 0, -9.4); S.add(C);
  const bars: Box[] = [], r = rng(31);
  for (const [x, z, w, d] of [[-15, 3, 7, 3.4], [14.6, -1, 8, 3], [1, 10.6, 9, 2.4], [-9, 9.6, 4, 1.6], [16, 8, 6, 3], [-19, -8, 7, 5], [20, -10, 7, 5], [-24, 8, 6, 3], [25, 4, 5, 3]] as const) for (let i = 0; i < 9; i++) bars.push([w * (0.3 + r() * 0.4), 0.7, d * (0.3 + r() * 0.5), x + (r() - 0.5) * w * 0.6, 0.02 + r() * 0.16, z + (r() - 0.5) * d * 0.6]);
  add(bars, std(tiles(owner, theme.sand, theme.sand[1], "soft", 7)));
  add(FLIGHT.masts.flatMap(([x, z, h]): Box[] => [[0.32, h + 1, 0.32, x, h / 2, z], [1.9, 0.2, 0.2, x + 0.5, h + 0.3, z], [0.9, 0.5, 0.9, x, 0.2, z]]), std(tiles(owner, WOOD, "#a87c50", "strata", 5)));
  const swing = FLIGHT.masts.map(() => 0);
  const bells = FLIGHT.masts.map(([x, z, h], i) => { const b = bell(1.15, rung[i] ? theme.house[0] : "#c9a05a", rung[i] ? 0.5 : 0.12); b.position.set(x + 1.1, h + 0.2, z); S.add(b); ticks.push((dt, t) => { swing[i]! *= Math.exp(-dt * 1.1); b.rotation.z = Math.sin(t * 6) * swing[i]!; }); return b; });
  return { ...k.view, focus: new THREE.Vector3(0, 5, 2), halfWidth: 12, zoom: 42, strike(i) { swing[i] = 0.9; const m = bells[i]!.material; m.color.set(theme.house[0]); m.emissive.set(theme.house[0]); m.emissiveIntensity = 0.5; } };
}
