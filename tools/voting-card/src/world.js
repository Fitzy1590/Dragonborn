// The diorama: one tile terrain, one liquid, props, lights and weather per theme.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as campfire from "pixelfx/fx/fire/campfire";
import * as critHit from "pixelfx/fx/impacts/crit-hit";
import * as blast from "pixelfx/fx/explosions/small-explosion";
import { createFrame, clearFrame, createFx, composite } from "pixelfx";
import { HEROES, heroSprite, dragonSprite, plantSprite } from "./sprites.js";

const TEXEL = 1 / 16;
const col = (h) => new THREE.Color(h);
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

let made = []; // every texture of the current scene, for disposal
export function pixelTexture(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  made.push(t);
  t.magFilter = t.minFilter = THREE.NearestFilter; // both: magFilter defaults to linear
  t.generateMipmaps = false;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---- tile textures, 4 x 4 tiles of 16 texels, tiling
function tiles(cols, accent, kind, seed) {
  const S = 64, c = document.createElement("canvas"), g = c.getContext("2d"), r = rng(seed);
  c.width = c.height = S;
  g.fillStyle = cols[0]; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 520; i++) { g.fillStyle = cols[(r() * 3) | 0]; g.globalAlpha = 0.5; g.fillRect((r() * S) | 0, (r() * S) | 0, 1 + ((r() * 3) | 0), 1); }
  g.globalAlpha = 1;
  if (kind === "flag") { // laid stone
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const w = 16, ox = x * 16, oy = y * 16; g.globalAlpha = 0.55; g.fillStyle = cols[(r() * 3) | 0]; g.fillRect(ox, oy, w, w); g.globalAlpha = 1;
      g.fillStyle = cols[2]; g.fillRect(ox, oy + 15, 16, 1); g.fillRect(ox + 15, oy, 1, 16);
      g.globalAlpha = 0.5; g.fillStyle = accent; g.fillRect(ox + 1, oy, 13, 1); g.fillRect(ox, oy + 1, 1, 12); g.globalAlpha = 1;
      if (r() > 0.55) { g.fillStyle = cols[2]; let px = ox + 3 + r() * 8, py = oy + 2; for (let i = 0; i < 9; i++) { g.fillRect(px | 0, py | 0, 1, 1); px += (r() - 0.4) * 2; py += 1; } }
    }
  } else if (kind === "soft") { for (let i = 0; i < 42; i++) { g.fillStyle = r() > 0.4 ? accent : cols[2]; g.globalAlpha = 0.6; const x = (r() * S) | 0, y = (r() * S) | 0; g.fillRect(x, y, 2 + ((r() * 3) | 0), 1); g.fillRect(x + 1, y - 1, 1, 1); } g.globalAlpha = 1; }
  else { // strata for the cliff sides
    for (let y = 0; y < S; y += 4 + ((r() * 4) | 0)) { let x = 0; while (x < S) { const w = 6 + ((r() * 12) | 0); g.fillStyle = cols[(r() * 3) | 0]; g.fillRect(x, y, w, 7); g.fillStyle = cols[2]; g.fillRect(x, y + 6, w, 1); g.fillRect(x + w - 1, y, 1, 6); g.globalAlpha = 0.35; g.fillStyle = accent; g.fillRect(x, y, w - 1, 1); g.globalAlpha = 1; x += w; } }
  }
  const t = pixelTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Terrain heights in half-unit steps; below zero is liquid. */
function heightAt(theme, x, z) {
  const river = Math.abs(z + 5.4 + Math.sin(x * 0.42) * 1.1) < 1.15 && Math.abs(x) > 1.6;
  const edge = Math.max(0, Math.abs(x + 0.5) - 11.5), back = Math.max(0, -z - 6.8), n = hash(x, z);
  if (river) return -1;
  if (z > 7.6 + Math.sin(x * 0.6)) return -1;
  let h = 0;
  if (back > 0) h = Math.floor((back * 0.62 + n * 1.3 + Math.sin(x * 0.55) * 1.1) * 1) * 0.5 + 0.5;
  if (edge > 0) h = Math.max(h, Math.floor(edge * 0.7 + n * 1.6) * 0.5);
  if (Math.abs(x) < 2.2 && back > 0) h = Math.min(h, Math.floor(back) * 0.25); // the stair
  return Math.min(h, 6);
}

function terrain(theme) {
  const top = { p: [], n: [], u: [], i: [] }, side = { p: [], n: [], u: [], i: [] };
  const quad = (o, a, b, c, d, n, uv) => { const k = o.p.length / 3; o.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) o.n.push(...n); o.u.push(...uv.flat()); o.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const H = (x, z) => heightAt(theme, x, z);
  for (let z = -24; z < 13; z++) for (let x = -26; x < 26; x++) {
    const h = H(x, z), u = x / 4, v = -z / 4, w = 0.25;
    if (h >= 0) quad(top, [x, h, z + 1], [x + 1, h, z + 1], [x + 1, h, z], [x, h, z], [0, 1, 0], [[u, v - w], [u + w, v - w], [u + w, v], [u, v]]);
    for (const [dx, dz, a, b, n] of [[0, 1, [x, z + 1], [x + 1, z + 1], [0, 0, 1]], [1, 0, [x + 1, z + 1], [x + 1, z], [1, 0, 0]], [-1, 0, [x, z], [x, z + 1], [-1, 0, 0]], [0, -1, [x + 1, z], [x, z], [0, 0, -1]]]) {
      const l = H(x + dx, z + dz), lo = l < 0 ? -1.2 : l; if (lo >= h) continue;
      const s = (a[0] + a[1]) / 4;
      quad(side, [a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], n, [[s, lo / 4], [s + w, lo / 4], [s + w, h / 4], [s, h / 4]]);
    }
  }
  const mesh = (o, map, rough) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(o.u, 2)); g.setIndex(o.i); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: rough })); m.castShadow = m.receiveShadow = true; return m; };
  const soft = theme.props === "pines";
  return [mesh(top, tiles(theme.top, theme.accent, soft ? "soft" : "flag", 11), theme.id === "storm" ? 0.35 : 0.85), mesh(side, tiles(theme.side, theme.top[1], "rock", 23), 0.92)];
}

// ---- liquids
const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;
/** One wave function, shared by the shader and the ship's buoyancy. */
export const wave = (x, z, t) => Math.sin(x * 0.42 + t * 1.1) * 0.34 + Math.sin(z * 0.55 - t * 0.8 + x * 0.2) * 0.26 + Math.sin((x + z) * 0.95 + t * 1.7) * 0.1;

function liquid(theme, sea) {
  const c = sea ? { ...theme.sea, glow: 0.55 } : theme.liquid, fog = theme.fog;
  const g = sea ? new THREE.PlaneGeometry(96, 80, 120, 100) : new THREE.PlaneGeometry(56, 44);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: col(c.a) }, b: { value: col(c.b) }, c: { value: col(c.c) }, glow: { value: c.glow }, sea: { value: sea ? 1 : 0 }, fogC: { value: col(fog[0]) }, fogR: { value: new THREE.Vector2(fog[1], fog[2]) }, ship: { value: new THREE.Vector4(0, 0, 0, 0) } },
    vertexShader: /* glsl */ `uniform float t,sea;varying vec3 w;varying float d,hh;
      void main(){vec4 p=modelMatrix*vec4(position,1.);hh=0.;if(sea>.5){hh=sin(p.x*.42+t*1.1)*.34+sin(p.z*.55-t*.8+p.x*.2)*.26+sin((p.x+p.z)*.95+t*1.7)*.1;p.y+=hh;}
      w=p.xyz;vec4 v=viewMatrix*p;d=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: /* glsl */ `uniform float t,glow,sea;uniform vec3 a,b,c,fogC;uniform vec2 fogR;uniform vec4 ship;varying vec3 w;varying float d,hh;${NOISE}
      void main(){vec2 p=floor(w.xz*16.)/16.;float s=floor(t*8.)/8.;
      vec2 q=p*mix(.55,.38,sea)+vec2(s*.12,s*.07);float n=fbm(q+fbm(q*1.7-s*.1)*1.4);
      float k=floor((n*.85+hh*.55*sea+.08)*6.)/6.;vec3 o=mix(a,b,smoothstep(.28,.72,k));
      float r=abs(fbm(p*mix(.9,.7,sea)-vec2(s*.16,0.))-.5);float line=step(r,mix(.022,.004+max(hh,0.)*.034,sea));o=mix(o,c,line*mix(1.,.85,sea));
      if(sea>.5){float sp=step(.985,h21(floor(p*8.)+floor(s*3.)))*smoothstep(.05,.5,hh);o+=c*sp*.9;
        vec2 e=p-ship.xy;e=vec2(e.x*ship.z+e.y*ship.w,-e.x*ship.w+e.y*ship.z);float wake=step(abs(abs(e.y)-(.8-e.x*.24)),.16+fbm(p*2.-s)*.22)*step(e.x,2.4)*smoothstep(-15.,1.,e.x);wake=max(wake,step(length(e/vec2(4.3,1.75)),1.)*step(.42,vn(p*3.+s*2.)));o=mix(o,c,wake*.8);}
      o*=mix(1.,1.+glow*line,step(.6,glow));if(glow>1.5)o*=1.+k*.9;if(sea<.5)o*=mix(1.,.22,smoothstep(7.5,11.,w.z)); // keep the near shore dark

      gl_FragColor=vec4(mix(o,fogC,smoothstep(fogR.x,fogR.y,d)),1.);}`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.position.y = sea ? 0 : -0.42;
  if (sea) mesh.position.z = -14;
  return mesh;
}

// ---- billboards
/** An upright sprite standing on `y`, facing the fixed camera yaw. */
function board(frames, o = {}) {
  const tex = frames.map((f) => ({ map: pixelTexture(f.color), nor: pixelTexture(f.normal, false), glow: pixelTexture(f.glow) }));
  const { width: w, height: h } = frames[0].color, g = new THREE.PlaneGeometry(w * TEXEL * (o.scale ?? 1), h * TEXEL * (o.scale ?? 1));
  g.translate(((o.ax ?? 0.5) - 0.5) * -w * TEXEL * (o.scale ?? 1), (h / 2 - (o.foot ?? 0)) * TEXEL * (o.scale ?? 1), 0);
  const m = new THREE.MeshStandardMaterial({ map: tex[0].map, normalMap: tex[0].nor, normalScale: new THREE.Vector2(0.55, 0.55), emissiveMap: tex[0].glow, emissive: 0xffffff, emissiveIntensity: o.glow ?? 1.6, alphaTest: 0.5, roughness: 0.8, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = o.receive ?? false;
  mesh.userData.frame = (i) => { const t = tex[i % tex.length]; if (m.map !== t.map) { m.map = t.map; m.normalMap = t.nor; m.emissiveMap = t.glow; } };
  return mesh;
}

/** A pixelfx effect on a billboard. */
export function fxBoard(mod, opts = {}, scale = 1) {
  const [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin, frame = createFrame(w, h), img = new ImageData(w, h), cv = document.createElement("canvas");
  cv.width = w; cv.height = h; const ctx = cv.getContext("2d"), map = pixelTexture(cv), g = new THREE.PlaneGeometry(w * TEXEL * scale, h * TEXEL * scale);
  g.translate((w / 2 - ox) * TEXEL * scale, (oy - h / 2) * TEXEL * scale, 0);
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }); mat.color.setScalar(opts.gain ?? 1.5);
  const mesh = new THREE.Mesh(g, mat); let fx = null;
  mesh.visible = false; mesh.renderOrder = 5;
  return {
    mesh, act: mod.act, get live() { return !!fx; }, get t() { return fx?.t ?? 0; },
    start() { fx = createFx(mod, { x: ox, y: oy, seed: 3, ...opts }); mesh.visible = true; },
    step(dt) { if (!fx) return; fx.update(dt); clearFrame(frame); fx.draw(frame); composite(frame, img.data, null); ctx.putImageData(img, 0, 0); map.needsUpdate = true; if (fx.done()) { fx = null; mesh.visible = false; } },
  };
}

// ---- props
const stoneGeo = (parts) => mergeGeometries(parts.map(([w, h, d, x, y, z, ry = 0, rz = 0]) => { const g = new THREE.BoxGeometry(w, h, d); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(w, d) / 4, u.getY(i) * h / 4); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g; }));
const columnParts = (x, y, z, h, broken) => { const o = [[1.9, 0.45, 1.9, x, y + 0.22, z], [1.55, 0.3, 1.55, x, y + 0.6, z]]; for (let i = 0; i < h; i++) o.push([1.12, 0.96, 1.12, x + (hash(x, i) - 0.5) * 0.06, y + 1.23 + i, z, hash(i, z) * 0.12]); if (!broken) o.push([1.6, 0.32, 1.6, x, y + 0.9 + h, z], [2, 0.3, 2, x, y + 1.2 + h, z]); return o; };

function props(theme, S, onTick) {
  const H = (x, z) => Math.max(0, heightAt(theme, Math.floor(x), Math.floor(z)));
  const stone = new THREE.MeshStandardMaterial({ map: tiles(theme.top, theme.accent, "rock", 41), roughness: 0.85 });
  const add = (g, m = stone) => { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; S.add(k); return k; };
  const parts = [];
  if (theme.props === "columns") {
    for (const [x, z, h, b] of [[-11, -7.6, 6], [-6.6, -8.4, 6], [6.6, -8.4, 3, 1], [11, -7.8, 6], [-13.5, 0.5, 5], [13.6, -1, 3, 1]]) parts.push(...columnParts(x, H(x, z), z, h, b));
    parts.push([6.8, 0.9, 1.9, -8.8, H(-9, -8) + 8.1, -8]);
    parts.push([1.1, 4, 1.1, 9.5, 0.55, 5.6, 0.5, 1.5]);
  } else if (theme.props === "coral") {
    for (const [x, z, h, b] of [[-10, -7.8, 4, 1], [-4.6, -8.6, 6], [5.6, -8.6, 5], [11.5, -7.4, 3, 1]]) parts.push(...columnParts(x, H(x, z), z, h, b));
  } else if (theme.id === "codex") {
    parts.push([4.4, 9, 4.4, -9.5, 5.4, -11], [5.2, 0.8, 5.2, -9.5, 10, -11]); for (let i = 0; i < 4; i++) parts.push([0.9, 0.9, 0.9, -11.5 + i * 1.35, 10.8, -8.8]);
    for (const x of [-3.2, 3.2]) parts.push([1, 3.4, 1, x, 1.7, -6.9]);
  } else if (theme.id === "storm" || theme.id === "rime") {
    for (const [x, z, s] of [[-12, -3, 1.9], [12.6, -4, 2.2], [-9.5, -8.4, 2.6], [7.6, -9, 2.2]]) parts.push([s * 1.3, s * 1.5, s, x, H(x, z) + s * 0.5, z, x], [s, s, s * 1.2, x + s * 0.8, H(x, z) + s * 0.3, z + 0.7, z]);
  }
  if (parts.length) add(stoneGeo(parts));
  if (theme.props === "spikes") {
    const gs = [], hot = [], r = rng(77);
    for (let i = 0; i < 30; i++) {
      const s = i % 2 ? 1 : -1, x = i < 18 ? s * (10.4 + r() * 6) : (r() - 0.5) * 24, z = i < 18 ? -7 + r() * 12 : -9 - r() * 6, h = 2 + r() * 4.6, g = new THREE.ConeGeometry(0.5 + r() * 0.7, h, 5).toNonIndexed();
      if (Math.abs(x) < 2.6) continue;
      g.computeVertexNormals(); g.rotateZ((r() - 0.5) * 0.5); g.translate(x, H(x, z) + h * 0.42, z); (i % 7 === 0 ? hot : gs).push(g);
    }
    add(mergeGeometries(gs), new THREE.MeshStandardMaterial({ map: tiles(["#1b1822", "#2a2635", "#120f18"], "#6a5a78", "rock", 5), roughness: 0.28, metalness: 0.15 }));
    add(mergeGeometries(hot), new THREE.MeshStandardMaterial({ color: "#3a0f08", emissive: "#ff3a08", emissiveIntensity: 0.12, roughness: 0.4 }));
  }
  const plant = (kind, list, a, b, sc = 1.5) => { const f = [1, 2, 3].map((s) => plantSprite(kind, s, a, b)); list.forEach(([x, z, k = 1], i) => { const m = board([f[i % 3]], { scale: sc * k, foot: 3 }); m.position.set(x, H(x, z), z); S.add(m); }); };
  const back = [[-14, -9], [-11.4, -11, 1.15], [-7.2, -10, 0.95], [-4.5, -12, 1.1], [5, -11.6, 1.15], [8, -9.4], [11, -11, 1.2], [14.4, -9], [-15, -3, 1.1], [15.2, -4, 1.1], [-14.4, 2.6], [15, 2.4, 0.95], [-17, -7, 1.3], [17.6, -8, 1.3]];
  if (theme.id === "rime") plant("pine", back, "#2f5a62", "#f2f8ff");
  if (theme.id === "codex") plant("pine", back.filter(([x]) => x > -8 || x < -13), "#4d6a34", "#97a058");
  if (theme.props === "columns") plant("cypress", [[-15.5, -5, 1.2], [15.8, -6, 1.2], [3.8, -11, 1.1], [-3.8, -11, 1.1], [17, 0], [-17, 1], [9, -11, 1.2]], "#4f6a34", "#8a9a4a", 1.7);
  if (theme.props === "wreck") plant("dead", [[-13.5, -6], [13.4, -7, 1.1], [4.8, -10.4], [-6, -10.8, 1.1]], "#4d4a4c", "#6d6a6c", 1.5);
  if (theme.props === "coral") {
    plant("coral", [[-12.4, -4], [12.6, -4.4, 1.1], [-7.4, -8.4, 0.9], [8.6, -8.6], [-14.6, 2, 1.1], [14.8, 1.6]], "#c2566a", "#ff9a8a", 1.05);
    plant("coral", [[2.8, -8.8, 0.9], [-2.8, -9, 0.8], [-10.6, 4.6, 0.6], [11.6, 5, 0.65], [16, -7, 1.2]], "#7a4fb0", "#c79aff", 1.05);
  }
  // braziers: a pixelfx flame, and the light it casts
  if (theme.id !== "tide") for (const [x, z] of [[-3.6, -7.2], [3.6, -7.2]]) {
    const y = H(x, z); add(stoneGeo([[0.9, 0.9, 0.9, x, y + 0.45, z], [1.3, 0.3, 1.3, x, y + 1, z]]));
    const f = fxBoard(campfire, { gain: 1.9, seed: x > 0 ? 4 : 9 }, 0.62); f.mesh.position.set(x, y + 1.15, z + 0.2); f.start(); f.step(0.6); S.add(f.mesh);
    const l = new THREE.PointLight(theme.points, 46, 13, 1.7); l.position.set(x, y + 2.4, z + 1.4); S.add(l);
    onTick.push((dt, t) => { f.step(dt); l.intensity = 42 + Math.sin(t * 11 + x) * 6 + Math.sin(t * 23) * 4; });
  } else for (const [x, z, c] of [[-11, -2.4, "#ff8f8a"], [11.4, -3, "#c79aff"], [2.4, -7.6, "#7ff0e0"]]) { const l = new THREE.PointLight(c, 40, 12, 1.7); l.position.set(x, 3, z + 1); S.add(l); }
  if (theme.id === "obsidian") for (const x of [-8, 8]) { const l = new THREE.PointLight("#ff5a1a", 60, 14, 1.6); l.position.set(x, 0.9, -4.6); S.add(l); const k = l.clone(); k.position.set(x, 0.8, 9); S.add(k); }
}

// ---- weather
function weather(theme, S, onTick, sea) {
  const kind = theme.parts, n = { ember: 150, snow: 620, mote: 220, bubble: 220, rain: 900, leaf: 120 }[kind], r = rng(5), rain = kind === "rain";
  const p = [], seed = []; for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 40, y = r() * 16, z = (r() - 0.5) * 30 - 2, s = r(); p.push(x, y, z); seed.push(s); if (rain) { p.push(x + 0.13, y + 0.95, z); seed.push(s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("s", new THREE.Float32BufferAttribute(seed, 1));
  const v = { ember: [0.5, 1.5, 0], snow: [-0.7, -1.7, 0.2], mote: [0.35, 0.12, 0], bubble: [0, 1.2, 0], rain: [-2.4, -21, 0], leaf: [-1.6, -1, 0.3] }[kind];
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ["ember", "mote", "bubble"].includes(kind) ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { t: { value: 0 }, v: { value: new THREE.Vector3(...v) }, c: { value: col(theme.partColor) }, px: { value: 1 }, size: { value: { ember: 1.1, snow: 1.5, mote: 1.4, bubble: 1.5, rain: 1, leaf: 1.7 }[kind] }, gain: { value: { ember: 2.4, mote: 1.1, bubble: 0.8 }[kind] ?? 1 }, al: { value: rain ? 0.42 : 0.92 }, still: { value: rain ? 0 : 1 } },
    vertexShader: /* glsl */ `attribute float s;uniform float t,px,size,still;uniform vec3 v;varying float a;void main(){vec3 p=position;float k=.6+s*.8;
      p.x+=v.x*t*k+sin(t*(.8+s)+s*40.)*.5*still;p.y+=v.y*t*k;p.z+=v.z*t;float y0=position.y+v.y*t*k;float base=y0-floor(y0/16.)*16.;p.y=base;p.x=mod(p.x+20.,40.)-20.;
      a=smoothstep(0.,1.5,base)*smoothstep(16.,11.,base)*(.4+.6*fract(s*7.));vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=floor(px*size*(.7+s*.9)*22./-q.z+.5);}`,
    fragmentShader: /* glsl */ `uniform vec3 c;uniform float gain,al;varying float a;void main(){gl_FragColor=vec4(c*gain,a*al);}`,
  });
  if (rain) m.vertexShader = m.vertexShader.replace("p.y=base;p.x=mod(p.x+20.,40.)-20.;", "float e=mod(gl_VertexID%2==1?y0-.95:y0,16.);base=gl_VertexID%2==1?e+.95:e;p.y=base;float bx=gl_VertexID%2==1?p.x-.13:p.x;p.x=mod(bx+20.,40.)-20.+(gl_VertexID%2==1?.13:0.);");
  const o = rain ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; S.add(o);
  onTick.push((dt, t, px) => { m.uniforms.t.value = t; m.uniforms.px.value = px; });
  if (theme.rays) for (let i = 0; i < 5; i++) {
    const w = 1.6 + r() * 2, q = new THREE.Mesh(new THREE.PlaneGeometry(w, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: col(theme.rays) }, t: { value: 0 }, o: { value: i * 1.7 } }, vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec2 u;uniform vec3 c;uniform float t,o;void main(){float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x);gl_FragColor=vec4(c,e*pow(u.y,1.3)*(.13+.05*sin(t*.6+o)));}` }));
    q.position.set(-15 + i * 6.4, 8, -6 + (i % 3) * 2.2); q.rotation.z = -0.5; q.renderOrder = 4; S.add(q); onTick.push((dt, t) => (q.material.uniforms.t.value = t));
  }
}

function causticTexture() {
  const c = document.createElement("canvas"), S = 128, g = c.getContext("2d"), im = new ImageData(S, S); c.width = c.height = S;
  const r = rng(3), pts = Array.from({ length: 26 }, () => [r() * S, r() * S]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let a = 1e9, b = 1e9; for (const [px, py] of pts) { let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const v = Math.max(0, 1 - (b - a) / 3.4); im.data.set([v * 255, v * 255, v * 255, 255], (y * S + x) * 4); }
  g.putImageData(im, 0, 0); const t = pixelTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---- The Wyrmwing
function ship(theme) {
  const G = new THREE.Group(), wood = ["#7a4f30", "#8d5e39", "#5f3c25"], P = [];
  const hull = [[7.4, 0.5, 1.5, 0, 0], [8.6, 0.55, 2.2, 0.1, 0.5], [9.4, 0.55, 2.7, 0.2, 1.02]]; hull.forEach(([w, h, d, x, y]) => P.push([w, h, d, x, y, 0]));
  P.push([1.6, 0.55, 1.9, 5.4, 1.1, 0], [1.1, 0.5, 1.2, 6.5, 1.4, 0], [2.6, 1.1, 2.6, -3.5, 1.8, 0], [2.9, 0.25, 2.9, -3.5, 2.45, 0], [9, 0.32, 0.22, 0.2, 1.5, 1.3], [9, 0.32, 0.22, 0.2, 1.5, -1.3], [0.28, 7.6, 0.28, 0.9, 5, 0], [0.24, 5.4, 0.24, -2.9, 5, 0], [2.6, 0.18, 0.18, 7.8, 1.9, 0, 0, 0.32], [0.2, 0.2, 5, 0.9, 7.6, 0], [0.2, 0.2, 4.4, 0.9, 4, 0], [0.2, 0.2, 3.6, -2.9, 6.6, 0], [0.2, 0.2, 3.4, -2.9, 4, 0]);
  const m = new THREE.Mesh(stoneGeo(P), new THREE.MeshStandardMaterial({ map: tiles(wood, "#b98552", "rock", 9), roughness: 0.75 })); m.castShadow = m.receiveShadow = true; G.add(m);
  const cloth = (w, h, x, y, emblem) => { const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 64; c.height = 48; g.fillStyle = "#e6dcc4"; g.fillRect(0, 0, 64, 48); g.fillStyle = theme.dragon.wing; for (let i = 0; i < 64; i += 16) g.fillRect(i, 0, 8, 48); if (emblem) { const e = heroMark(); g.drawImage(e, 12, 4, 40, 40); }
    const geo = new THREE.PlaneGeometry(w, h, 8, 6); geo.rotateY(Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, Math.cos((p.getZ(i) / w) * 2.6) * 0.75 * Math.cos((p.getY(i) / h) * 1.4)); geo.computeVertexNormals(); const k = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: pixelTexture(c), side: THREE.DoubleSide, roughness: 0.9, emissive: "#fff", emissiveMap: null, emissiveIntensity: 0.03 })); k.castShadow = true; k.position.set(x, y, 0); G.add(k); };
  cloth(4.8, 3.5, 1, 5.8, true); cloth(3.4, 2.5, -2.8, 5.3, false);
  const lamp = new THREE.PointLight(theme.points, 26, 11, 1.7); lamp.position.set(-5.2, 3.6, 0.6); G.add(lamp);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.3), new THREE.MeshBasicMaterial({ color: col(theme.points).multiplyScalar(3) })); bulb.position.set(-5, 3, 0); G.add(bulb);
  const crew = board([heroSprite(HEROES[theme.party[0]]), heroSprite(HEROES[theme.party[0]], { b: 1 })], { foot: 5, scale: 0.72 }); crew.position.set(3, 1.35, 0.4); G.add(crew);
  G.userData.crew = crew;
  return G;
}
function heroMark() { const s = dragonSprite({ hide: "#2b1a20", belly: "#2b1a20", wing: "#2b1a20", horn: "#2b1a20" }).color, c = document.createElement("canvas"); c.width = c.height = 40; c.getContext("2d").drawImage(s, 0, 0, 40, 36); return c; }

function island(theme, x, z, r, seed) {
  const P = [], R = rng(seed); for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) { const d = Math.hypot(i, k) / r; if (d > 1) continue; const h = Math.max(0.8, ((1 - d * d) * r * 0.75 + R() * 1.4) | 0); P.push([1.4, h + 1, 1.4, x + i * 1.4, h / 2 - 0.4, z + k * 1.4]); }
  const top = new THREE.MeshStandardMaterial({ map: tiles(theme.top, theme.accent, "soft", 3), roughness: 0.9 }), side = new THREE.MeshStandardMaterial({ map: tiles(theme.side, theme.top[1], "rock", 8), roughness: 0.9 });
  const m = new THREE.Mesh(stoneGeo(P), side); m.castShadow = m.receiveShadow = true;
  const caps = new THREE.Mesh(stoneGeo(P.map(([w, h, d, a, b, c]) => [w, 0.2, d, a, b + h / 2, c])), top); caps.receiveShadow = true;
  return [m, caps];
}

/** Builds a whole view. Everything animated is in tick(). */
export function buildScene(theme, view) {
  made = [];
  const S = new THREE.Scene(), onTick = [], sea = view === "sea";
  S.background = col(theme.fog[0]); S.fog = new THREE.Fog(theme.fog[0], theme.fog[1], theme.fog[2]);
  S.add(new THREE.HemisphereLight(theme.hemi[0], theme.hemi[1], theme.hemi[2] * 1.5));
  const sun = new THREE.DirectionalLight(theme.sun[0], theme.sun[1] * 1.35); sun.position.set(...theme.sun[2]).multiplyScalar(1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -16, near: 1, far: 60 }); S.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(theme.hemi[0], 0.9); rim.position.set(8, 5, -9); S.add(rim);
  const water = liquid(theme, sea); S.add(water); onTick.push((dt, t) => (water.material.uniforms.t.value = t));
  weather(theme, S, onTick, sea);
  const out = { scene: S, theme, view, heroes: [], onTick, fogR: water.material.uniforms.fogR.value };

  if (sea) {
    const G = ship(theme), yaw = 0.42; G.rotation.order = "YXZ"; S.add(G); out.ship = G; out.focus = new THREE.Vector3(0.4, 2.4, -0.4);
    water.material.uniforms.ship.value.set(0, 0, Math.cos(yaw), -Math.sin(yaw));
    for (const [x, z, r, s] of [[-15, -15, 3, 2], [18, -17, 3, 6], [17, 4.5, 1, 9]]) S.add(...island(theme, x, z, r, s));
    if (theme.id === "rime" || theme.id === "codex") for (const [x, z] of [[-14, -13], [-16.5, -14], [17, -16], [19.5, -17]]) { const m = board([plantSprite("pine", 2, theme.id === "rime" ? "#2f5a62" : "#4d6a34", theme.id === "rime" ? "#f2f8ff" : "#97a058")], { scale: 0.9, foot: 3 }); m.position.set(x, 2.6, z); S.add(m); }
    const sm = [0, 1, 2, 3].map((i) => dragonSprite(theme.dragon, { f: Math.sin((i / 4) * 6.28), s: Math.sin((i / 4) * 6.28) * 0.6 })), beast = board(sm, { scale: 0.62, foot: 62, ax: 0.4 }); beast.position.set(9.6, 0, -8.6); S.add(beast);
    out.fx = fxBoard(blast, { gain: 1.8 }, 0.8); out.fx.mesh.position.set(8, 2.2, -8); S.add(out.fx.mesh); out.boss = beast;
    out.muzzle = fxBoard(blast, { gain: 1.8, seed: 8 }, 0.4); out.muzzle.mesh.position.set(1.4, 1, 1.6); S.add(out.muzzle.mesh);
    onTick.push((dt, t) => { const h = wave(0, 0, t); G.position.y = 0.05 + h * 0.8; G.rotation.set((wave(0, 1.4, t) - wave(0, -1.4, t)) * 0.3, yaw, (wave(3.5, 0, t) - wave(-3.5, 0, t)) * 0.13); beast.position.y = wave(9.6, -8.6, t) * 0.7 - 0.5; beast.userData.frame(Math.floor(t * 4)); G.userData.crew.rotation.y = -yaw; G.userData.crew.userData.frame(Math.floor(t * 2) % 2); });
  } else {
    S.add(...terrain(theme)); props(theme, S, onTick);
    out.focus = new THREE.Vector3(0.3, 2, -0.6);
    const spots = [[-6.6, -3.1], [-4.3, -0.9], [-8.4, 0.2], [-6.1, 2.6]];
    out.heroes = theme.party.map((id, i) => { const h = HEROES[id], m = board([heroSprite(h), heroSprite(h, { b: 1 }), heroSprite(h, { a: 0.35 }), heroSprite(h, { a: 1 })], { foot: 5, scale: 1.12, ax: 0.42 }); m.position.set(spots[i][0], 0, spots[i][1]); m.userData.home = m.position.clone(); m.userData.i = i; S.add(m); return m; });
    const idle = [0, 1, 2, 3, 4, 5].map((i) => dragonSprite(theme.dragon, { f: Math.sin((i / 6) * 6.283), s: Math.sin((i / 6) * 6.283 + 1) * 0.7 }));
    const boss = board([...idle, dragonSprite(theme.dragon, { j: 1, s: 1.6, f: -1 })], { scale: 1.06, foot: 4, ax: 0.42, glow: 1.9 }); boss.position.set(5.2, 0, -1.2); S.add(boss); out.boss = boss;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.02, 28), new THREE.MeshBasicMaterial({ color: col("#00F2FE").multiplyScalar(1.6), transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.copy(out.heroes[theme.by].position).setY(0.04); S.add(ring); out.ring = ring;
    const fx = fxBoard(theme.fx, { gain: theme.gain }, 0.82); fx.mesh.position.set(4.6, 0.05, 0.6); S.add(fx.mesh); out.fx = fx;
    out.hit = fxBoard(critHit, { gain: 1.7 }, 0.9); out.hit.mesh.position.set(3, 3.4, 0.4); S.add(out.hit.mesh);
    if (theme.caustics) { const map = causticTexture(), m = new THREE.Mesh(new THREE.PlaneGeometry(52, 40), new THREE.MeshBasicMaterial({ map, color: "#7ff5e0", transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })); map.repeat.set(5, 4); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; S.add(m); onTick.push((dt, t) => map.offset.set(Math.floor(t * 9) / 700, Math.floor(t * 6) / 700)); }
  }
  const textures = made;
  out.dispose = () => { S.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); textures.forEach((t) => t.dispose()); sun.shadow.map?.dispose(); };
  return out;
}
