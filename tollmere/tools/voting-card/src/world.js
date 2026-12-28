// The two dioramas: a duel in the Kettle Court, and a Steeplering match over the tidal flats.
import * as THREE from "three";
import * as campfire from "pixelfx/fx/fire/campfire";
import * as candle from "pixelfx/fx/fire/candle";
import * as critHit from "pixelfx/fx/impacts/crit-hit";
import { beginScene, col, rng, hash, tiles, pixelTexture, terrain, liquid, board, fxBoard, stoneGeo, weather } from "./kit.js";
import { HEROES } from "./heroes.js";
import { heroSprite, flyerSprite, bossSprite } from "./sprites.js";
import { CREST } from "./themes.js";

const std = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.88, ...o });
const solid = (hex, o = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8, ...o });
const lamp = (hex, k = 2) => new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(k) });

function bannerTexture(id, [a, b]) {
  const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 32; c.height = 64;
  g.fillStyle = a; g.fillRect(0, 0, 32, 64); g.fillStyle = b; g.fillRect(0, 0, 32, 4); g.fillRect(0, 46, 32, 3); g.fillRect(0, 52, 32, 1);
  for (let x = 0; x < 32; x += 8) { g.clearRect(x, 60, 4, 4); }
  g.translate(4, 14); g.fill(new Path2D(CREST[id]), "evenodd"); return pixelTexture(c);
}
/** A bell from stacked rings: shoulder, waist, lip. Origin at the crown, so it swings from its beam. */
function bell(size, hex, glow = 0) {
  const p = [[0, 0], [0.3, 0], [0.42, -0.16], [0.46, -0.5], [0.56, -0.84], [0.74, -1.06], [0.74, -1.14], [0, -1.14]].map(([x, y]) => new THREE.Vector2(x * size, y * size));
  const m = new THREE.Mesh(new THREE.LatheGeometry(p, 14), new THREE.MeshStandardMaterial({ color: hex, metalness: 0.45, roughness: 0.38, flatShading: true, side: THREE.DoubleSide, emissive: hex, emissiveIntensity: glow })); m.castShadow = true;
  const clap = new THREE.Mesh(new THREE.IcosahedronGeometry(size * 0.17, 0), solid("#2a2430")); clap.position.y = -1.16 * size; m.add(clap); return m;
}

/** Tollmere Castle: brick granaries, open belfries and rooms hung on chains. One belfry is empty. */
function castle(theme, onTick) {
  const G = new THREE.Group(), stone = [], roof = [], wood = [], iron = [], lit = [], rock = [];
  const hall = (x, z, w, d, y, h, along = true) => {
    stone.push([w, h, d, x, y + h / 2, z], [w + 0.3, 0.3, d + 0.3, x, y + h - 0.1, z]);
    for (let i = 0; i < 5; i++) { const k = 1 - i / 5; roof.push(along ? [w + 0.5, 0.42, (d + 0.7) * k, x, y + h + 0.2 + i * 0.4, z] : [(w + 0.7) * k, 0.42, d + 0.5, x, y + h + 0.2 + i * 0.4, z]); }
    for (let u = -w / 2 + 0.8, n = 0; u < w / 2 - 0.4; u += 1.05, n++) for (let v = 0.9; v < h - 0.7; v += 1.35) { const on = hash(x + u * 3, z + v * 7) > 0.38; (on ? lit : iron).push([0.42, 0.66, 0.1, x + u, y + v, z + d / 2 + 0.03]); stone.push([0.6, 0.12, 0.26, x + u, y + v - 0.42, z + d / 2 + 0.06]); }
  };
  const belfry = (x, z, h, y, hex) => {
    stone.push([1.9, h, 1.9, x, y + h / 2, z], [2.2, 0.3, 2.2, x, y + h, z]); for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) stone.push([0.36, 1.9, 0.36, x + a, y + h + 1, z + b]);
    wood.push([1.9, 0.2, 0.24, x, y + h + 1.75, z]); roof.push([2.5, 0.34, 2.5, x, y + h + 2.1, z], [1.8, 0.4, 1.8, x, y + h + 2.45, z], [0.9, 0.5, 0.9, x, y + h + 2.85, z]); iron.push([0.1, 0.9, 0.1, x, y + h + 3.4, z], [0.7, 0.1, 0.1, x + 0.1, y + h + 3.5, z]);
    for (let v = 1; v < h - 0.5; v += 1.6) lit.push([0.34, 0.6, 0.1, x, y + v, z + 0.98]);
    if (hex) { const b = bell(0.95, hex, 0.1); b.position.set(x, y + h + 1.7, z); G.add(b); onTick.push((dt, t) => (b.rotation.z = Math.sin(t * 1.7 + x) * 0.3 * Math.max(0, Math.sin(t * 0.21 + x * 0.6)))); }
  };
  const r = rng(12); for (let i = -9; i <= 9; i++) for (let k = -4; k <= 5; k++) { const d = Math.hypot(i / 9.6, k / 5.4); if (d > 1) continue; rock.push([1.5, 1.6 + (1 - d) * 2.4 + r() * 0.7, 1.5, i * 1.3, (1 - d) * 1.2 - 0.6, k * 1.2]); }
  const y = 1.3;
  hall(0, -1.8, 7.2, 4, y, 5.6); hall(-6.7, -0.6, 4.4, 3.6, y - 0.4, 3.9, false); hall(6.5, -0.8, 4, 3.6, y - 0.4, 4.7, false); hall(-1.2, 1.8, 4.2, 2.6, y - 0.3, 2.6); hall(3.7, 2.2, 2.4, 2.2, y - 0.5, 2, false);
  belfry(-3.9, 0.2, 6.6, y, "#d59a4a"); belfry(4.2, -0.6, 7.6, y, "#c9b06a"); belfry(-9.4, 0.4, 4.2, y - 0.8, "#b9744e"); belfry(9.2, 0.2, 5, y - 0.8, "#cfa0a0"); belfry(0.4, -3.2, 9, y, null);
  // gantries and the rooms that ride on them
  const RM = [[-6.6, 2.4, 6.2, 0], [7, 2.2, 7, 2.1], [1.7, 3.1, 6.9, 4]];
  for (const [x, z, h] of RM) { wood.push([0.34, 0.34, 4.6, x, y + h, z - 1.2], [0.24, 0.24, 2.6, x - 0.9, y + h - 0.8, z - 2.2], [0.3, 2.6, 0.3, x, y + h - 1.1, z - 3]); iron.push([0.7, 0.7, 0.3, x, y + h + 0.1, z + 0.8]); }
  RM.forEach(([x, z, h, ph], i) => {
    const R = new THREE.Group(), wall = new THREE.Mesh(stoneGeo([[1.9, 1.3, 1.5, 0, 0, 0]]), std(tiles(theme.side, theme.accent, "rock", 60 + i))), cap = new THREE.Mesh(stoneGeo([[2.2, 0.25, 1.8, 0, 0.75, 0], [1.4, 0.3, 1.1, 0, 1, 0]]), std(tiles(theme.roof, theme.roof[1], "rock", 8)));
    const win = new THREE.Mesh(stoneGeo([[0.4, 0.6, 0.1, -0.45, 0, 0.76], [0.4, 0.6, 0.1, 0.45, 0, 0.76]]), lamp(theme.points, 1.9)), ch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1, 0.09), solid("#2a2430")); wall.castShadow = cap.castShadow = true; R.add(wall, cap, win, ch); G.add(R);
    onTick.push((dt, t) => { const u = Math.sin(t * 0.32 + ph), q = y + h - 2.6 + u * 1.1; R.position.set(x, q, z + 0.7); R.rotation.z = Math.cos(t * 0.8 + ph) * 0.02; const L = y + h - q - 1.1; ch.scale.y = L; ch.position.y = 1.1 + L / 2; });
  });
  // the tide wheel and the front gate
  const spokes = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; spokes.push([0.2, 1.9, 0.2, Math.sin(a) * -0.95, Math.cos(a) * 0.95, 0, 0, a], [0.75, 0.18, 0.9, Math.sin(a) * -1.9, Math.cos(a) * 1.9, 0, 0, a]); }
  const W = new THREE.Group(), wm = std(tiles(["#6d4a30", "#7d583a", "#573a26"], "#a87c50", "rock", 4)); for (const [w, h, d, a, b, , , rz] of spokes) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm); m.position.set(a, b, 0); m.rotation.z = rz; m.castShadow = true; W.add(m); } W.position.set(-11.6, 0.9, 1.8); G.add(W); onTick.push((dt, t) => (W.rotation.z = -t * 0.4));
  stone.push([0.6, 2.6, 1, -0.2, 0.9, 4.9], [0.6, 2.6, 1, 2.4, 0.9, 4.9], [3.3, 0.5, 1.1, 1.1, 2.3, 4.9]); iron.push([2, 1.7, 0.2, 1.1, 1.2, 4.9]);
  const add = (l, m) => { if (!l.length) return; const k = new THREE.Mesh(stoneGeo(l), m); k.castShadow = k.receiveShadow = true; G.add(k); };
  add(stone, std(tiles(theme.stone, theme.accent, "rock", 31))); add(roof, std(tiles(theme.roof, theme.roof[1], "rock", 32), { roughness: 0.7 })); add(rock, std(tiles(theme.side, theme.top[1], "rock", 33))); add(wood, wm); add(iron, solid("#2a2430", { roughness: 0.5 }));
  const L = new THREE.Mesh(stoneGeo(lit), lamp(theme.points, theme.lamp ?? 1.8)); G.add(L);
  const flag = std(bannerTexture(theme.id, theme.house), { side: THREE.DoubleSide, alphaTest: 0.5 }); for (const [x, yy, z] of [[-2, 4.6, 0.24], [2, 4.6, 0.24]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.4), flag); m.position.set(x, yy, z); G.add(m); }
  return G;
}

// ---- the Kettle Court
const courtH = (x, z) => { if (z > 7.4 + Math.sin(x * 0.5) * 0.7) return -1; if (z < -6 && Math.abs(x) < 26) return z < -7 ? 1 : 0.5; return Math.abs(x) > 14 ? 0.5 : 0; };
function court(theme, S, onTick) {
  S.add(...terrain(theme, courtH, theme.id === "cairnfold" ? "soft" : "flag"));
  const stone = [], wood = [], iron = [], lit = [], roof = [];
  stone.push([44, 7.6, 1.4, 0, 4.6, -9.4]);
  for (let i = -4; i <= 4; i++) { const x = i * 4.6; if (i % 2) { stone.push([1.1, 7.9, 1, x, 4.8, -8.5], [1.5, 0.5, 1.4, x, 1.4, -8.4]); } for (const dx of [-0.85, 0.85]) { const X = x + 2.3 + dx; (hash(X, 4) > 0.22 ? lit : iron).push([0.95, 1.7, 0.12, X, 4.6, -8.66], [0.6, 0.35, 0.12, X, 5.6, -8.66]); stone.push([1.2, 0.2, 0.5, X, 3.62, -8.5]); } }
  roof.push([44, 0.5, 2.4, 0, 8.5, -9.2]);
  // the kettle: copper, two metres across, always on
  const pot = new THREE.Mesh(new THREE.LatheGeometry([[0, -1.1], [0.9, -1], [1.55, -0.45], [1.7, 0.2], [1.5, 0.75], [1.62, 0.92], [1.62, 1.04], [1.3, 1.04], [1.2, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 18), new THREE.MeshStandardMaterial({ color: "#b8683c", metalness: 0.55, roughness: 0.36, flatShading: true, side: THREE.DoubleSide })); pot.position.set(0, 3.3, -6.6); pot.castShadow = true; S.add(pot);
  const soup = new THREE.Mesh(new THREE.CircleGeometry(1.35, 18), lamp(theme.points, 0.9)); soup.rotation.x = -Math.PI / 2; soup.position.set(0, 4.1, -6.6); S.add(soup);
  wood.push([0.3, 5.4, 0.3, -2.3, 3.6, -6.9], [0.3, 5.4, 0.3, 2.3, 3.6, -6.9], [5.2, 0.34, 0.34, 0, 6.2, -6.9]); iron.push([0.1, 1.6, 0.1, -1.2, 5.3, -6.6], [0.1, 1.6, 0.1, 1.2, 5.3, -6.6]);
  const fire = fxBoard(campfire, { gain: 1.9, seed: 4 }, 0.55); fire.mesh.position.set(0, 1.1, -5.9); fire.start(); fire.step(0.6); S.add(fire.mesh);
  const fl = new THREE.PointLight(theme.points, 60, 14, 1.7); fl.position.set(0, 2.6, -4.6); S.add(fl); onTick.push((dt, t) => { fire.step(dt); fl.intensity = (56 + Math.sin(t * 11) * 7 + Math.sin(t * 23) * 4) * (theme.fire ?? 1); });
  // rooms on chains, waiting at court level
  [[-10.2, -6.4, 0], [10.4, -6.2, 2.4]].forEach(([x, z, ph], i) => {
    const R = new THREE.Group(), m = new THREE.Mesh(stoneGeo([[3.6, 2.5, 2.6, 0, 0, 0]]), std(tiles(theme.side, theme.accent, "rock", 61 + i))), c = new THREE.Mesh(stoneGeo([[4, 0.35, 3, 0, 1.4, 0], [2.8, 0.4, 2, 0, 1.75, 0]]), std(tiles(theme.roof, theme.roof[1], "rock", 9))), f = new THREE.Mesh(stoneGeo([[0.9, 1.6, 0.12, -1, -0.35, 1.32], [0.7, 0.8, 0.12, 0.8, 0.1, 1.32]]), lamp(theme.points, theme.lamp ?? 1.6)), k = new THREE.Mesh(stoneGeo([[0.13, 9, 0.13, -1.1, 6, 0], [0.13, 9, 0.13, 1.1, 6, 0]]), solid("#2a2430"));
    m.castShadow = c.castShadow = true; m.receiveShadow = true; R.add(m, c, f, k); S.add(R); const l = new THREE.PointLight(theme.points, 22, 9, 1.8); l.position.set(0, 0, 2.6); R.add(l); onTick.push((dt, t) => { R.position.set(x, 2.9 + Math.sin(t * 0.4 + ph) * 0.35, z); R.rotation.z = Math.sin(t * 0.7 + ph) * 0.012; });
  });
  const flag = std(bannerTexture(theme.id, theme.house), { side: THREE.DoubleSide, alphaTest: 0.5 }); for (const x of [-4.6, 4.6]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.4), flag); m.position.set(x, 5, -7.86); m.castShadow = true; S.add(m); }
  // what the house has done to the place
  if (theme.id === "wickering") for (const [x, z, k] of [[-13, -4.4, 1], [-12.2, -3.8, 0.8], [13, -3.8, 1], [12.3, -4.6, 0.75], [-6.6, -6.6, 0.8], [6.7, -6.6, 0.8], [-13.3, 5.4, 1], [13.2, 5.6, 0.9]]) { const h = 1.1 * k, H = Math.max(0, courtH(x, z)); stone.push([0.7, h, 0.7, x, H + h / 2, z]); const f = fxBoard(candle, { gain: 1.9, seed: 3 + Math.round(x * 3 + 60) }, 0.5); f.mesh.position.set(x, H + h - 0.05, z + 0.1); f.start(); f.step(x * 0.1 + 2); S.add(f.mesh); onTick.push((dt) => f.step(dt)); }
  if (theme.id === "loomhall") { const cl = ["#C2588A", "#e0a03c", "#5a6fa0", "#EADBC0", "#7a9a6a"], r = rng(8); for (const [z, y] of [[-5.4, 6.2]]) { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const w = 0.9 + r() * 0.5, h = 1.5 + r() * 1.1, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 4, 4), solid(cl[(i * 2 + (s > 0 ? 1 : 0)) % 5], { side: THREE.DoubleSide, roughness: 0.95 })); m.geometry.translate(0, -h / 2, 0); m.position.set(s * (3.6 + i * 1.5), y - 0.1, z); m.castShadow = true; S.add(m); onTick.push((dt, t) => (m.rotation.x = Math.sin(t * 1.4 + i + s) * 0.13 + 0.08)); } wood.push([24, 0.07, 0.07, 0, y - 0.08, z]); } wood.push([0.28, 6.4, 0.28, -12.6, 3.2, -5.4], [0.28, 6.4, 0.28, 12.6, 3.2, -5.4]); }
  if (theme.id === "saltgate") { for (const [x, z, h] of [[-12.6, -4.4, 1.2], [-11.7, -3.5, 1], [12.8, -4, 1.2], [12.9, 4.6, 1.1], [-13, 4.8, 1.1]]) { wood.push([0.95, h, 0.95, x, h / 2, z, 0.4]); iron.push([1.02, 0.1, 1.02, x, h * 0.3, z, 0.4], [1.02, 0.1, 1.02, x, h * 0.75, z, 0.4]); } for (const [x, z, w, d] of [[-1.6, 3.8, 4, 1.6], [6.8, 4.6, 3, 1.2], [-9, -2.6, 3, 1.4]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 14), new THREE.MeshStandardMaterial({ color: "#4a7f86", roughness: 0.12, metalness: 0.5 })); m.rotation.x = -Math.PI / 2; m.scale.set(w / 2, d / 2, 1); m.position.set(x, 0.02, z); m.receiveShadow = true; S.add(m); } }
  if (theme.id === "cairnfold") { const snow = []; for (const [x, z, k] of [[-12.8, -4, 1], [12.8, -3.6, 1.1], [-13, 5, 0.8], [13, 5.2, 0.9], [-6.4, -6.5, 0.7], [6.5, -6.5, 0.7]]) { const H = Math.max(0, courtH(x, z)); let y = H; [1.3, 1, 0.78, 0.5].forEach((w, i) => { const h = 0.5 * k; stone.push([w * k, h, w * k * 0.9, x + (i % 2 ? 0.06 : -0.05), y + h / 2, z, i * 0.7]); y += h; }); lit.push([0.34 * k, 0.3, 0.34 * k, x, y + 0.14, z]); snow.push([1.9 * k, 0.12, 1.5 * k, x, H + 0.05, z]); } snow.push([44, 0.16, 2.6, 0, 8.8, -9.2]); for (let i = 0; i < 26; i++) { const x = (hash(i, 2) - 0.5) * 27, z = -5.6 + hash(i, 5) * 12; if (Math.abs(x) < 9 && z > -4 && z < 4) continue; snow.push([1.4 + hash(i, 3) * 2, 0.07, 0.8 + hash(i, 4), x, 0.03, z]); } const m = new THREE.Mesh(stoneGeo(snow), solid("#b4b9dc")); m.receiveShadow = true; S.add(m); }
  const add = (l, m) => { const k = new THREE.Mesh(stoneGeo(l), m); k.castShadow = k.receiveShadow = true; S.add(k); };
  add(stone, std(tiles(theme.stone, theme.accent, "rock", 41))); add(roof, std(tiles(theme.roof, theme.roof[1], "rock", 42))); if (wood.length) add(wood, std(tiles(["#6d4a30", "#7d583a", "#573a26"], "#a87c50", "rock", 4))); add(iron, solid("#2a2430"));
  S.add(new THREE.Mesh(stoneGeo(lit), lamp(theme.points, theme.lamp ?? 1.7)));
}

// ---- Steeplering: six masts, six bells, one clapper
export const MASTS = [[-10, 3.4], [-4.2, 7], [4.4, 7.2], [10.4, 3.6], [5.6, 0.6], [-5.4, 0.4]].map(([x, z], i) => ({ x, z, h: 5 + (i % 3) * 0.7 }));
function flats(theme, S, onTick, out) {
  const C = castle(theme, onTick); C.position.set(0, 0, -8.6); S.add(C);
  const bars = [], r = rng(31); for (const [x, z, w, d] of [[-15, 3, 7, 3.4], [14.6, -1, 8, 3], [1, 10.6, 9, 2.4], [-9, 9.6, 4, 1.6], [16, 8, 6, 3], [-19, -8, 7, 5], [20, -10, 7, 5]]) for (let i = 0; i < 9; i++) bars.push([w * (0.3 + r() * 0.4), 0.7, d * (0.3 + r() * 0.5), x + (r() - 0.5) * w * 0.6, 0.02 + r() * 0.16, z + (r() - 0.5) * d * 0.6]);
  const sand = new THREE.Mesh(stoneGeo(bars), std(tiles(theme.sand, theme.sand[1], "soft", 7))); sand.receiveShadow = true; S.add(sand);
  const wood = MASTS.flatMap(({ x, z, h }) => [[0.32, h + 1, 0.32, x, h / 2, z], [1.9, 0.2, 0.2, x + 0.5, h + 0.3, z], [0.9, 0.5, 0.9, x, 0.2, z]]), wm = new THREE.Mesh(stoneGeo(wood), std(tiles(["#6d4a30", "#7d583a", "#573a26"], "#a87c50", "rock", 5))); wm.castShadow = true; S.add(wm);
  out.bells = MASTS.map(({ x, z, h }, i) => { const b = bell(1.15, "#c9a05a", 0.12); b.position.set(x + 1.1, h + 0.2, z); b.userData.swing = 0; S.add(b); b.userData.own = (o) => { const c = o === 0 ? theme.house[0] : o === 1 ? theme.rival[0] : "#c9a05a"; b.material.color.set(c); b.material.emissive.set(c); b.userData.o = o; }; b.userData.own([0, 0, 1, 1, null, 0][i] ?? 2); onTick.push((dt, t) => { b.userData.swing *= Math.exp(-dt * 1.1); b.rotation.z = Math.sin(t * 6) * b.userData.swing; }); return b; });
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: "#e9dcc0", emissive: theme.points, emissiveIntensity: 0.7, flatShading: true })); ball.castShadow = true; S.add(ball); out.ball = ball;
  const ids = [6, theme.party[0] === 6 ? 7 : theme.party[0], 1, 8], far = [4, 3];
  const riders = [...ids.slice(0, 3).map((h) => [h, theme.house]), ...far.map((h) => [h, theme.rival]), [ids[3], theme.rival]];
  out.riders = riders.map(([h, team], i) => { const m = board([0, 1, 2].map((k) => flyerSprite(HEROES[h], team, { f: Math.sin((k / 3) * 6.283) * 1.4, l: 0 })), { foot: 28, scale: 0.92, glow: 1.3 }), sh = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.26, depthWrite: false })); sh.rotation.x = -Math.PI / 2; S.add(m, sh); const ph = i * 1.047 + (i < 3 ? 0.4 : 2.56), dir = i < 3 ? 1 : -1, rx = 9.2 + (i % 3) * 1.7, y0 = 4.6 + (i % 3) * 1.15;
    onTick.push((dt, t) => { const a = ph + t * 0.36 * dir, x = Math.cos(a) * rx, z = 3.9 + Math.sin(a) * (3.9 + (i % 2)), vx = -Math.sin(a) * dir; m.position.set(x, y0 + Math.sin(t * 1.3 + i * 2) * 0.45, z); m.scale.x = vx >= 0 ? 1 : -1; m.rotation.z = Math.cos(a) * 0.16 * dir * m.scale.x; m.userData.frame(Math.floor(t * 9 + i) % 3); sh.position.set(x, 0.42, z); }); return m; });
  out.hit = fxBoard(critHit, { gain: 1.7 }, 0.7); S.add(out.hit.mesh);
}

export function buildScene(theme, view) {
  const textures = beginScene(), S = new THREE.Scene(), onTick = [], fly = view === "flight", F = theme.fog, k = fly ? 1.34 : 1;
  S.background = col(F[0]); S.fog = new THREE.Fog(F[0], F[1] * k, F[2] * k); S.add(new THREE.HemisphereLight(theme.hemi[0], theme.hemi[1], theme.hemi[2] * 1.5));
  const sun = new THREE.DirectionalLight(theme.sun[0], theme.sun[1] * 1.35); sun.position.set(...theme.sun[2]).multiplyScalar(1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0006; Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 20, bottom: -18, near: 1, far: 70 }); S.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(theme.hemi[0], 0.9); rim.position.set(8, 5, -9); S.add(rim);
  const water = liquid(theme, fly); S.add(water); water.material.uniforms.ship.value.set(-9999, 0, 1, 0); onTick.push((dt, t) => (water.material.uniforms.t.value = t)); weather(theme, S, onTick, fly);
  const out = { scene: S, theme, view, heroes: [], onTick, zoom: fly ? 48 : 30, fog: [F[1] * k, F[2] * k], fogR: water.material.uniforms.fogR.value };
  if (fly) { out.focus = new THREE.Vector3(0, 5.9, -0.6); out.subject = new THREE.Vector3(0, 5, 3); flats(theme, S, onTick, out); }
  else {
    out.focus = new THREE.Vector3(0.2, 2.1, -0.9); out.subject = new THREE.Vector3(0, 1.4, 0.2); court(theme, S, onTick);
    const spots = [[-6.4, -2.9], [-4.2, -0.7], [-8.3, 0.4], [-6, 2.8]];
    out.heroes = theme.party.map((id, i) => { const h = HEROES[id], m = board([heroSprite(h), heroSprite(h, { b: 1 }), heroSprite(h, { a: 0.35 }), heroSprite(h, { a: 1 })], { foot: 5, scale: 1.12, ax: 0.42 }); m.position.set(spots[i][0], 0, spots[i][1]); m.userData.home = m.position.clone(); S.add(m); return m; });
    const boss = board([0, 1, 2, 3, 4, 5].map((i) => bossSprite(theme.kind, { s: i / 6 })).concat(bossSprite(theme.kind, { s: 0.25, j: 1 })), { scale: 0.94, foot: 5, glow: 1.7 }); boss.position.set(5.6, 0, -1); S.add(boss); out.boss = boss;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.02, 28), new THREE.MeshBasicMaterial({ color: col("#00F2FE").multiplyScalar(1.6), transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.copy(out.heroes[theme.by].position).setY(0.05); S.add(ring); out.ring = ring;
    out.fx = fxBoard(theme.fx, { gain: theme.gain }, 0.9); out.fx.mesh.position.set(5, theme.kind === "choir" ? 4 : 0.05, 0.6); S.add(out.fx.mesh); out.hit = fxBoard(critHit, { gain: 1.7 }, 0.9); out.hit.mesh.position.set(3.4, 3.4, 0.4); S.add(out.hit.mesh);
  }
  out.dispose = () => { S.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); textures.forEach((t) => t.dispose()); sun.shadow.map?.dispose(); };
  return out;
}
