// Scene kit: pixel textures, terrain meshing, water, billboards, effects and weather.
// Adapted from Dragonborn's tools/voting-card/src/world.js.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createFrame, clearFrame, createFx, composite } from "pixelfx";

export const TEXEL = 1 / 16;
export const col = (h) => new THREE.Color(h);
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

let made = []; // every texture of the current scene, for disposal
export const beginScene = () => (made = []);
export function pixelTexture(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  made.push(t);
  t.magFilter = t.minFilter = THREE.NearestFilter; // both: magFilter defaults to linear
  t.generateMipmaps = false;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---- tile textures, 4 x 4 tiles of 16 texels, tiling
export function tiles(cols, accent, kind, seed) {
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

export const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Meshes a tile height field. H(x, z) is a height, or below zero for water. */
export function terrain(theme, H, kind = "flag") {
  const top = { p: [], n: [], u: [], i: [] }, side = { p: [], n: [], u: [], i: [] };
  const quad = (o, a, b, c, d, n, uv) => { const k = o.p.length / 3; o.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) o.n.push(...n); o.u.push(...uv.flat()); o.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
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
  return [mesh(top, tiles(theme.top, theme.accent, kind, 11), 0.85), mesh(side, tiles(theme.side, theme.top[1], "rock", 23), 0.92)];
}

// ---- liquids
const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;
/** One wave function, shared by the shader and the ship's buoyancy. */
export const wave = (x, z, t) => Math.sin(x * 0.42 + t * 1.1) * 0.34 + Math.sin(z * 0.55 - t * 0.8 + x * 0.2) * 0.26 + Math.sin((x + z) * 0.95 + t * 1.7) * 0.1;

export function liquid(theme, sea) {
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
      float r=abs(fbm(p*mix(.9,.7,sea)-vec2(s*.16,0.))-.5);float line=step(r,mix(.022,.004+max(hh,0.)*.034,sea));o=mix(o,c,line*mix(1.,.38,sea));
      if(sea>.5){float sp=step(.985,h21(floor(p*8.)+floor(s*3.)))*smoothstep(.05,.5,hh);o+=c*sp*.35;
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
export function board(frames, o = {}) {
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

export const stoneGeo = (parts) => mergeGeometries(parts.map(([w, h, d, x, y, z, ry = 0, rz = 0]) => { const g = new THREE.BoxGeometry(w, h, d); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(w, d) / 4, u.getY(i) * h / 4); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g; }));
// ---- weather
export function weather(theme, S, onTick, sea) {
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

