import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { HEROES, heroSprite, dragonSprite } from "./sprites.js";
import { THEMES } from "./themes.js";
import { buildScene } from "./world.js";
import { drawOptionB } from "./flat.js";

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, stills = window.STILLS ?? {};
const TAGS = { fire: "M8 1c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1 .6 2 1.4 2C8 5 7 3 8 1z", ice: "M8 1v14M2 4.5l12 7M14 4.5l-12 7", lightning: "M9.5 1 3 9h4l-1 6 7-9H8.500z", sword: "M13 2 6.500 8.500M4.500 7.500l4 4M5.500 9.500 2.500 13.500", spear: "M3 13 10 6M13.500 2.500 9 4.500l2.500 2.500z", staff: "M8 15V7M8 1.500a2.700 2.700 0 1 0 .01 0z" };
const icon = (t) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${TAGS[t]}"/></svg>`;
const state = { theme: THEMES.find((t) => t.id === "tide"), view: "battle", option: "A", bp: 2, shield: 3, hp: 74 };

// ---- HUD
const face = (id) => { const c = document.createElement("canvas"), s = heroSprite(HEROES[id]).color; c.width = 22; c.height = 20; c.getContext("2d").drawImage(s, 15, 6, 22, 20, 0, 0, 22, 20); return c; };
const bossFace = (t) => { const c = document.createElement("canvas"); c.width = 44; c.height = 40; c.getContext("2d").drawImage(dragonSprite(t.dragon).color, 22, 26, 44, 40, 0, 0, 44, 40); return c; };
const VIT = [[2620, 2860], [1184, 1530], [1902, 2130], [655, 1690]];
function hud() {
  const t = state.theme, sea = state.view === "sea", H = t.party.map((i) => HEROES[i]);
  const el = $("#hud"); el.dataset.theme = t.id; el.dataset.view = state.view;
  const party = H.map((h, i) => { const [a, b] = VIT[i], k = Math.round((a / b) * 100), on = !sea && i === t.by; return `<li class="${on ? "on" : ""}"><i class="face" data-f="${t.party[i]}"></i><div><b>${h.name.replace("Prof. ", "").split(" ")[0]}</b><span class="num">${a}</span><span class="bar"><s style="width:${k}%"></s></span><span class="bp" aria-label="${on ? state.bp : 1 + (i % 3)} Boost Points">${[0, 1, 2, 3, 4].map((n) => `<u class="${n < (on ? state.bp : 1 + (i % 3)) ? "f" : ""}"></u>`).join("")}</span></div></li>`; }).join("");
  el.innerHTML = sea
    ? `<div class="top"><div class="panel nav"><b>The Wyrmwing</b><span class="num">Hull 862<small>/900</small></span><span class="bar"><s style="width:96%"></s></span></div>
       <div class="panel wind"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="M24 7l5 17-5-4-5 4z" transform="rotate(48 24 24)"/></svg><span><b>Wind NE</b><span class="num">14 kn</span></span></div></div>
       <div class="base"><ul class="panel party">${party}</ul><div class="panel cmd"><button data-act="broadside" class="go">Fire broadside</button><button data-act="sail">Trim sails</button></div></div>`
    : `<div class="top"><ol class="panel turns" aria-label="Turn order">${[t.by, "b", (t.by + 1) % 4, (t.by + 2) % 4, "b", (t.by + 3) % 4].map((x, i) => `<li class="${i ? "" : "on"} ${x === "b" ? "foe" : ""}"><i class="face" data-f="${x === "b" ? "b" : t.party[x]}"></i></li>`).join("")}</ol>
       <div class="panel foe"><b>${t.boss}</b><span class="bar red"><s style="width:${state.hp}%"></s></span><span class="weak"><em class="${state.shield ? "" : "broken"}">${state.shield ? `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V3z"/></svg>${state.shield}` : "Break"}</em>${["fire", "ice", "lightning", "sword", "spear", "staff"].map((w) => `<i class="tag ${w === t.tag || w === "spear" ? "known" : ""}" title="${w === t.tag || w === "spear" ? w : "unknown"}">${w === t.tag || w === "spear" ? icon(w) : "?"}</i>`).join("")}</span></div></div>
       <div class="base"><ul class="panel party">${party}</ul><div class="panel cmd"><button data-act="skill" class="go">${icon(t.tag)}${t.skill}</button><button data-act="attack">Attack</button><button data-act="boost">Boost</button></div></div>`;
  el.querySelectorAll(".face").forEach((f) => f.append(f.dataset.f === "b" ? bossFace(t) : face(+f.dataset.f)));
}

// ---- renderer
const canvas = $("#gl"), stage = $("#stage");
let R, composer, bloom, post, cam, W, live = false;
const FINAL = {
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, focus: { value: 0.5 }, band: { value: 0.27 }, blur: { value: 1 }, grade: { value: new THREE.Vector3(1, 1, 1) }, flash: { value: 0 }, ink: { value: 0 }, cell: { value: 3 }, pal: { value: Array.from({ length: 16 }, () => new THREE.Vector3()) } },
  vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: /* glsl */ `varying vec2 u;uniform sampler2D tDiffuse;uniform vec2 res;uniform float focus,band,blur,flash,ink,cell;uniform vec3 grade,pal[16];
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  float bayer(vec2 p){vec2 q=mod(floor(p),4.);float x=q.x,y=q.y;float a=mod(x+y,2.)*2.+mod(y,2.);float b=mod(floor(x/2.)+floor(y/2.),2.)*2.+mod(floor(y/2.),2.);return (a*4.+b)/16.-.47;}
  void main(){vec2 v=u;if(ink>.5)v=(floor(u*res/cell)+.5)*cell/res;
    float d=abs(v.y-focus),r=smoothstep(band,.62,d)*blur*res.y*.0135;vec3 c=vec3(0.);
    if(r<.6)c=texture2D(tDiffuse,v).rgb;else{float w=0.;for(int i=0;i<28;i++){float f=float(i),a=f*2.39996,k=sqrt((f+.5)/28.);vec3 s=texture2D(tDiffuse,v+vec2(cos(a),sin(a))*k*r/res).rgb;float g=1.+dot(s,vec3(.6));c+=s*g;w+=g;}c/=w;}
    c=aces(c*1.02)*grade;c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);
    vec2 q=u-.5;c*=1.-dot(q,q)*.62;c+=flash;
    if(ink>.5){c+=bayer(u*res/cell)*.13;float m=9.;vec3 o=c;for(int i=0;i<16;i++){vec3 e=c-pal[i];float k=dot(e*e,vec3(.9,1.2,.7));if(k<m){m=k;o=pal[i];}}c=o;}
    gl_FragColor=vec4(c,1.);}`,
};
function boot() {
  R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  R.info.autoReset = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  cam = new THREE.PerspectiveCamera(28, 1, 1, 120);
  composer = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(new THREE.Scene(), cam));
  bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.55, 1.0); composer.addPass(bloom);
  post = new ShaderPass(FINAL); composer.addPass(post);
  new ResizeObserver(size).observe(stage); size();
}
const PITCH = THREE.MathUtils.degToRad(32);
let shake = 0, dist = 30;
function size() {
  const w = stage.clientWidth, h = stage.clientHeight, coarse = matchMedia("(pointer: coarse)").matches, dpr = Math.min(devicePixelRatio, coarse ? 1.5 : 2);
  R.setPixelRatio(dpr); R.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h);
  cam.aspect = w / h; const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); dist = Math.max(30, 10.3 / (half * cam.aspect)); cam.updateProjectionMatrix();
  post.uniforms.res.value.set(w * dpr, h * dpr); post.uniforms.cell.value = Math.max(2, Math.round((w * dpr) / 620));
}
function load() {
  hud(); describe();
  if (!live) { $("#still").src = stills[state.theme.id + "-" + state.view] ?? ""; return; }
  W?.dispose(); W = buildScene(state.theme, state.view); composer.passes[0].scene = W.scene;
  bloom.strength = state.theme.bloom; post.uniforms.grade.value.set(...state.theme.grade);
  const P = state.theme.palette; post.uniforms.ink.value = P ? 1 : 0; post.uniforms.blur.value = P ? 0.35 : 1;
  if (P) P.forEach((h, i) => post.uniforms.pal.value[i].set(...[1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255)));
}
let T = 0, last = 0, stop = 0, act = null, pan = 0, panTo = 0;
function frame(dt) {
  if (stop > 0) { stop -= dt; dt = 0; } // hit-stop freezes actors and effects together
  T += dt; play(dt);
  const ph = (R.getPixelRatio() * stage.clientHeight) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 22 * 16);
  W.onTick.forEach((f) => f(dt, T, ph)); W.fx?.step(dt); W.hit?.step(dt); W.muzzle?.step(dt);
  if (W.view === "battle") {
    W.heroes.forEach((m, i) => { if (act?.hero !== i) m.userData.frame(Math.floor(T * 1.8 + i * 0.7) % 2); });
    if (!act?.flinch) W.boss.userData.frame(Math.floor(T * 6) % 6);
    W.ring.position.x = W.heroes[state.theme.by].position.x; W.ring.scale.setScalar(1 + Math.sin(T * 4) * 0.05);
  }
  pan += (panTo - pan) * 0.06; shake = Math.max(0, shake - (dt || 0.016) * 2.4);
  const f = W.focus, k = shake * shake * 0.5, x = f.x + pan + Math.sin(T * 0.22) * 0.25;
  cam.position.set(x + (Math.random() - 0.5) * k, f.y + Math.sin(PITCH) * dist + (Math.random() - 0.5) * k, f.z + Math.cos(PITCH) * dist); cam.rotation.set(-PITCH, 0, 0); cam.updateMatrixWorld();
  post.uniforms.focus.value = new THREE.Vector3(0, W.view === "sea" ? 1.2 : 1.4, W.view === "sea" ? 0 : 0.2).project(cam).y * 0.5 + 0.5;
  post.uniforms.flash.value = Math.max(0, post.uniforms.flash.value - 0.05);
  const far = dist - 30, F = W.theme.fog; W.scene.fog.near = F[1] + far; W.scene.fog.far = F[2] + far; W.fogR.set(F[1] + far, F[2] + far); // a phone camera stands further back
  R.info.reset(); composer.render(dt);
}
function loop(now) {
  requestAnimationFrame(loop);
  if (!onscreen || document.hidden || window.__hold || now - last < 15) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt);
}
let onscreen = true; new IntersectionObserver((e) => (onscreen = e[0].isIntersecting)).observe(stage);

// ---- a turn: wind-up, strike, freeze on contact, reaction, recovery
function strike(kind) {
  if (!live || act || (W.fx.live && kind !== "attack")) return;
  if (kind === "broadside") { W.muzzle.start(); act = { kind, t: 0, hit: 0.42, end: 1.4, dmg: 1240, stop: 0.09 }; return; }
  const hero = kind === "skill" ? state.theme.by : (state.theme.by + 1) % 4, fx = kind === "skill" ? W.fx : W.hit, at = kind === "skill" ? state.theme.hitAt : 0.05;
  act = { kind, t: 0, hero, fx, cast: 0.5, hit: 0.5 + at, stop: 0.12, end: 1.5 + at, dmg: kind === "skill" ? 2380 + state.bp * 610 : 684 };
}
function play(dt) {
  if (!act) return; const a = act; a.t += dt; const m = a.hero != null && W.heroes[a.hero];
  if (m) { const u = Math.min(1, a.t / 0.3), v = Math.max(0, Math.min(1, (a.t - a.end + 0.4) / 0.35)); m.position.x = m.userData.home.x + (u - v) * (a.kind === "attack" ? 5.4 : 1.5); m.userData.frame(a.t < a.cast ? 2 : a.t < a.end - 0.4 ? 3 : 0); }
  if (a.fx && !a.fired && a.t >= a.cast) { a.fired = true; a.fx.start(); }
  if (a.kind === "broadside" && !a.fired && a.t > 0.36) { a.fired = true; W.fx.start(); }
  if (!a.landed && a.t >= a.hit) {
    a.landed = true; stop = calm ? 0 : a.stop; if (!calm) { shake = 1; post.uniforms.flash.value = 0.14; }
    a.flinch = true; if (W.view === "battle") W.boss.userData.frame(6);
    state.hp = Math.max(8, state.hp - (a.kind === "skill" ? 9 : 3)); state.shield = state.shield ? state.shield - 1 : 3; if (a.kind === "skill") state.bp = 1;
    popup(a.dmg, state.shield === 0); hud();
  }
  if (a.landed && a.t > a.hit + 0.5) a.flinch = false;
  if (a.t >= a.end) { if (m) m.position.copy(m.userData.home); act = null; }
}
function popup(n, broke) {
  const p = new THREE.Vector3().copy(W.boss.position).add(new THREE.Vector3(-1.5, 5, 0)).project(cam), e = document.createElement("div");
  e.className = "pop"; e.innerHTML = `${broke ? "<b>Break</b>" : ""}${n}`; e.style.left = (p.x * 50 + 50) + "%"; e.style.top = (50 - p.y * 50) + "%"; stage.append(e); setTimeout(() => e.remove(), 1100);
}
$("#hud").addEventListener("click", (e) => { const a = e.target.closest("button")?.dataset.act; if (!a) return; if (a === "boost") { state.bp = state.bp >= 5 ? 1 : state.bp + 1; hud(); } else if (a === "sail") panTo = panTo ? 0 : 2; else strike(a); });
stage.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") panTo = (e.offsetX / stage.clientWidth - 0.5) * 1.6; });

// ---- the page around it
function describe() {
  const t = state.theme;
  $$("#themes button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === t.id));
  $$("#views button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === state.view));
  $("#t-name").textContent = t.name; $("#t-line").textContent = t.line; $("#t-place").textContent = t.place; $("#t-type").textContent = t.type; $("#t-hud").textContent = t.hud; $("#t-cost").textContent = t.cost;
  $("#t-sw").innerHTML = [t.top[0], t.dragon.hide, t.dragon.wing, t.dragon.belly, t.sun[0], t.points].map((c) => `<i style="background:${c}"></i>`).join("");
  vote();
}
function vote() {
  const a = state.option === "A"; $$("#opts label").forEach((l) => l.classList.toggle("on", l.htmlFor === "opt" + state.option));
  $("#ballot").textContent = a ? `Option A: the full 2.5D open-world suite, with the ${state.theme.name} theme.` : "Option B: a flat 2D top-down game, with no sailing and no diorama.";
}
function pick(id, push = true) { state.theme = THEMES.find((t) => t.id === id) ?? THEMES[0]; Object.assign(state, { hp: 74, shield: 3, bp: 2 }); act = null; stop = 0; if (push) history.replaceState(null, "", "#" + id); load(); }
$("#themes").innerHTML = THEMES.map((t) => `<li><button data-id="${t.id}" aria-pressed="false"><img alt="" src="${stills[t.id + "-thumb"] ?? ""}"><b>${t.name}</b><span>${t.rec ? "Recommended" : t.place}</span></button></li>`).join("");
$("#themes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.view = THEMES.find((t) => t.id === b.dataset.id).view; pick(b.dataset.id); } });
$("#views").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.view = b.dataset.v; act = null; stop = 0; load(); } });
$$("input[name=opt]").forEach((i) => i.addEventListener("change", () => { state.option = i.value; vote(); }));
$("#copy").addEventListener("click", async () => { const s = $("#ballot").textContent; try { await navigator.clipboard.writeText(s); $("#said").textContent = "Copied. Paste it in the project thread."; } catch { getSelection().selectAllChildren($("#ballot")); $("#said").textContent = "Selected. Copy it, then paste it in the project thread."; } });
const FAMILY = { greatsword: "Sword", daggers: "Sword", axes: "Sword", scythe: "Sword", rapier: "Sword", spear: "Spear", bow: "Spear", cannon: "Spear" };
$("#roster").innerHTML = HEROES.map((h, i) => `<li data-i="${i}"><b>${h.name}</b><span>${h.el}, breaks ${FAMILY[h.wp] ?? "Staff"}</span></li>`).join("");
$$("#roster li").forEach((li) => { const s = heroSprite(HEROES[+li.dataset.i]).color, c = document.createElement("canvas"); c.width = 56; c.height = 56; c.getContext("2d").drawImage(s, 0, -1); li.prepend(c); });
drawOptionB($("#flat"), HEROES, heroSprite);
if (stills["obsidian-battle"]) $("#a-still").src = stills["obsidian-battle"];

try { boot(); live = true; stage.classList.add("live"); } catch (e) { console.warn("WebGL unavailable, showing stills", e); $("#nogl").hidden = false; }
const h0 = location.hash.slice(1), first = THEMES.find((t) => t.id === h0) ?? state.theme; state.view = first.view; pick(first.id, false);
addEventListener("hashchange", () => { const t = THEMES.find((x) => x.id === location.hash.slice(1)); if (t && t !== state.theme) { state.view = t.view; pick(t.id, false); } });
if (live) { if (calm) { for (let i = 0; i < 20; i++) W.onTick.forEach((f) => f(0.05, (T += 0.05), 2)); } requestAnimationFrame(loop); }
// Fixed-time rendering, used by the build to take the stills.
window.__card = { set(id, view) { state.view = view; pick(id, false); T = 0; }, at(t, step = 0.05) { window.__hold = true; const n = Math.round(t / step); for (let i = 0; i < n; i++) { T += step; play(step); if (stop > 0) stop = 0; W.onTick.forEach((f) => f(step, T, 2)); W.fx?.step(step); W.hit?.step(step); W.muzzle?.step(step); } frame(0.0001); }, strike, info: () => ({ ...R.info.render, ...R.info.memory }), renderOnce: () => frame(0.0001) };
