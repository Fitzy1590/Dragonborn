import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { HEROES } from "./heroes.js";
import { heroSprite, bossSprite } from "./sprites.js";
import { THEMES, CREST } from "./themes.js";
import { buildScene, MASTS } from "./world.js";
import { drawOptionB } from "./flat.js";
import { sandPlate } from "./plate.js";
import * as tune from "./tune.js";

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, stills = window.STILLS ?? {};
const IC = { Voice: "M3 6v4h2.500L9 13V3L5.500 6zM11 5.500c1 1.500 1 3.500 0 5M13 3.500c2 2.700 2 6.300 0 9", Form: "M8 1.800 13.500 5v6L8 14.200 2.500 11V5zM2.500 5 8 8l5.500-3M8 8v6", Still: "M8 2a6 6 0 1 0 .01 0zM4.500 8h7", Ember: "M8 1.500c1 3 4 4.500 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1 .6 1.800 1.400 1.800C8 6 7 3.500 8 1.500z", Frost: "M8 1.500v13M2.400 4.700l11.200 6.600M13.600 4.700 2.400 11.300", Gale: "M2 6h8a2 2 0 1 0-2-2M2 9.500h10.500a2 2 0 1 1-2 2.200", Root: "M8 14.500V7M8 9C5 9 3.500 7 3.500 4 6.500 4 8 6 8 9zM8 7c0-3 1.500-4.500 4.500-4.500C12.500 5.500 11 7 8 7z" };
const icon = (t) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${IC[t]}"/></svg>`, crest = (id) => `<svg class="crest" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${CREST[id]}"/></svg>`;
const fresh = () => ({ breath: 2, shield: 3, hp: 74, score: [4, 3] });
const state = { theme: THEMES[0], view: "duel", option: "A", ...fresh() };

// ---- HUD
const mini = (src, x, y, w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(src, x, y, w, h, 0, 0, w, h); return c; };
const sprites = HEROES.map((h) => heroSprite(h).color), face = (i) => mini(sprites[i], 14, HEROES[i].stilts ? 7 : 12, 26, 24);
const bossFace = (k) => { const s = bossSprite(k).color, [x, y] = { choir: [40, 60], loom: [50, 30], organ: [50, 20], cairn: [44, 46] }[k]; return mini(s, x, y, 52, 48); };
const VIT = [[1284, 1410], [861, 1120], [1502, 1660], [590, 1180]], first = (h) => h.name.split(" ")[0];
function hud() {
  const t = state.theme, fly = state.view === "flight", H = t.party.map((i) => HEROES[i]), el = $("#hud"); el.dataset.theme = t.id; el.dataset.view = state.view;
  el.style.setProperty("--h1", t.house[0]); el.style.setProperty("--h2", t.house[1]);
  if (fly) {
    const o = W?.bells?.map((b) => b.userData.o) ?? [0, 0, 1, 1, 2, 0], P = MASTS.map(({ x, z }) => [60 + x * 4.3, 6 + z * 6.6]);
    el.innerHTML = `<div class="top"><div class="panel match">${crest(t.id)}<b>${t.name}</b><span class="num big">${state.score[0]}</span><span class="to">to</span><span class="num big">${state.score[1]}</span><b>Visitors</b></div>
      <div class="panel bells"><svg viewBox="0 0 120 62" role="img" aria-label="Who holds each of the six bells">${P.map((p, i) => { const n = (i + 1) % 6, own = o[i] !== 2 && o[i] === o[n]; return `<line x1="${p[0]}" y1="${p[1]}" x2="${P[n][0]}" y2="${P[n][1]}" class="${own ? "own" + o[i] : ""}"/>`; }).join("")}${P.map((p, i) => o[i] === 1 ? `<rect x="${p[0] - 5}" y="${p[1] - 5}" width="10" height="10" fill="${t.rival[0]}"/>` : `<circle cx="${p[0]}" cy="${p[1]}" r="5.500" fill="${o[i] === 0 ? t.house[0] : "none"}" stroke="${o[i] === 0 ? "none" : "currentColor"}"/>`).join("")}</svg><span><b>Next toll</b><span class="num">0:38</span></span></div></div>
      <div class="base"><div class="panel air"><span><b>Height</b><span class="num">31 m</span></span><span><b>Speed</b><span class="num">18 m/s</span></span><span><b>Wind</b><span class="num">${icon("Gale")} NE 7</span></span><span class="puff"><b>Breath</b>${breath(state.breath)}</span></div><div class="panel cmd"><button data-act="strike" class="go">Strike the clapper</button><button data-act="steal">Brake and turn</button></div></div>`;
  } else {
    const foe = t.shield, seen = [t.flaw];
    el.innerHTML = `<div class="top"><ol class="panel turns" aria-label="Turn order">${[t.by, "b", (t.by + 1) % 4, (t.by + 2) % 4, "b", (t.by + 3) % 4].map((x, i) => `<li class="${i ? "" : "on"} ${x === "b" ? "foe" : ""}"><i class="face" data-f="${x === "b" ? "b" : t.party[x]}"></i></li>`).join("")}</ol>
      <div class="panel foe"><b>${t.boss}</b><span class="bar red"><s style="width:${state.hp}%"></s></span><span class="weak">${state.shield ? `<em>${icon(foe)}${foe} shield ${state.shield}</em>` : `<em class="broken">Cracked</em>`}${["Ember", "Frost", "Gale", "Root"].map((w) => `<i class="tag ${seen.includes(w) ? "known" : ""}" title="${seen.includes(w) ? "Flaw: " + w : "Not found yet"}">${seen.includes(w) ? icon(w) : "?"}</i>`).join("")}</span></div></div>
      <div class="base"><ul class="panel party">${H.map((h, i) => { const [a, b] = VIT[i], on = i === t.by, n = on ? state.breath : 1 + (i % 3); return `<li class="${on ? "on" : ""}"><i class="face" data-f="${t.party[i]}"></i><div><b>${first(h)}</b><span class="num">${a}</span><span class="bar"><s style="width:${Math.round((a / b) * 100)}%"></s></span>${breath(n)}</div></li>`; }).join("")}</ul>
      <div class="panel cmd"><button data-act="spell" class="go">${icon(t.school)}${t.spell}</button><button data-act="cast">Plain cast</button><button data-act="breath">Hold breath</button></div></div>`;
  }
  el.querySelectorAll(".face").forEach((f) => f.append(f.dataset.f === "b" ? bossFace(t.kind) : face(+f.dataset.f)));
}
const breath = (n) => `<span class="bp" role="img" aria-label="${n} Breath">${[0, 1, 2, 3, 4].map((k) => `<u class="${k < n ? "f" : ""}"></u>`).join("")}</span>`;

// ---- renderer
const canvas = $("#gl"), stage = $("#stage");
let R, composer, bloom, post, cam, W, live = false;
const FINAL = {
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, focus: { value: 0.5 }, band: { value: 0.27 }, blur: { value: 1 }, grade: { value: new THREE.Vector3(1, 1, 1) }, flash: { value: 0 } },
  vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: /* glsl */ `varying vec2 u;uniform sampler2D tDiffuse;uniform vec2 res;uniform float focus,band,blur,flash;uniform vec3 grade;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){float d=abs(u.y-focus),r=smoothstep(band,.62,d)*blur*res.y*.0135;vec3 c=vec3(0.);
    if(r<.6)c=texture2D(tDiffuse,u).rgb;else{float w=0.;for(int i=0;i<28;i++){float f=float(i),a=f*2.39996,k=sqrt((f+.5)/28.);vec3 s=texture2D(tDiffuse,u+vec2(cos(a),sin(a))*k*r/res).rgb;float g=1.+dot(s,vec3(.6));c+=s*g;w+=g;}c/=w;}
    c=aces(c*1.02)*grade;c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);vec2 q=u-.5;c*=1.-dot(q,q)*.55;gl_FragColor=vec4(c+flash,1.);}`,
};
function boot() {
  R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }); R.info.autoReset = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  cam = new THREE.PerspectiveCamera(28, 1, 1, 160); composer = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(new THREE.Scene(), cam)); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.55, 1.0); composer.addPass(bloom); post = new ShaderPass(FINAL); composer.addPass(post);
  new ResizeObserver(size).observe(stage); size();
}
const PITCH = THREE.MathUtils.degToRad(32); let shake = 0;
function size() {
  const w = stage.clientWidth, h = stage.clientHeight, dpr = Math.min(devicePixelRatio, matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
  R.setPixelRatio(dpr); R.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); post.uniforms.res.value.set(w * dpr, h * dpr);
}
function load() {
  if (live) { W?.dispose(); W = buildScene(state.theme, state.view); composer.passes[0].scene = W.scene; bloom.strength = state.theme.bloom; post.uniforms.grade.value.set(...state.theme.grade); if (W.ball) { ballAt = 3; W.ball.position.copy(W.bells[3].position); ballTo(1); } }
  else $("#still").src = stills[state.theme.id + "-" + state.view] ?? "";
  hud(); describe();
}
let T = 0, last = 0, stop = 0, act = null, pan = 0, panTo = 0, ballAt = 3, ball = null;
/** The clapper flies a gravity arc from bell to bell. */
function ballTo(n) { const a = W.ball.position.clone(), b = W.bells[n].position.clone().add(new THREE.Vector3(0, -1, 0.5)); ball = { a, b, n, t: 0, d: Math.max(0.9, a.distanceTo(b) / 9) }; }
function flight(dt, by) {
  if (!ball) return; ball.t += dt; const u = Math.min(1, ball.t / ball.d); W.ball.position.lerpVectors(ball.a, ball.b, u); W.ball.position.y += Math.sin(u * Math.PI) * 2.2; W.ball.rotation.x += dt * 6;
  if (u >= 1) { const b = W.bells[ball.n], mine = ball.mine ?? hash(T) > 0.45; b.userData.own(mine ? 0 : 1); b.userData.swing = 0.7; W.hit.mesh.position.copy(ball.b); W.hit.start(); if (ball.mine && !calm) { shake = 0.7; stop = 0.08; } ballAt = ball.n; ball = null; hud(); rest = 1.3; }
}
let rest = 0; const hash = (x) => { const s = Math.sin(x * 127.1) * 43758.5; return s - Math.floor(s); };
function place(dt) {
  const f = W.focus, half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), dist = Math.max(W.zoom, (W.view === "flight" ? 12.4 : 10.3) / (half * cam.aspect)), far = dist - W.zoom, k = shake * shake * 0.5, x = f.x + pan + Math.sin(T * 0.22) * 0.25;
  cam.position.set(x + (Math.random() - 0.5) * k, f.y + Math.sin(PITCH) * dist + (Math.random() - 0.5) * k, f.z + Math.cos(PITCH) * dist); cam.rotation.set(-PITCH, 0, 0); cam.updateMatrixWorld();
  W.scene.fog.near = W.fog[0] + far; W.scene.fog.far = W.fog[1] + far; W.fogR.set(W.fog[0] + far, W.fog[1] + far); // a phone camera stands further back
  post.uniforms.focus.value = W.subject.clone().project(cam).y * 0.5 + 0.5; post.uniforms.band.value = W.view === "flight" ? 0.34 : 0.27;
}
function frame(dt) {
  if (stop > 0) { stop -= dt; dt = 0; } // hit-stop freezes actors and effects together
  T += dt; play(dt); const ph = (R.getPixelRatio() * stage.clientHeight) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 22 * 16);
  W.onTick.forEach((f) => f(dt, T, ph)); W.fx?.step(dt); W.hit?.step(dt);
  if (W.view === "duel") { W.heroes.forEach((m, i) => { if (act?.hero !== i) m.userData.frame(Math.floor(T * 1.8 + i * 0.7) % 2); }); if (!act?.flinch) W.boss.userData.frame(Math.floor(T * 5) % 6); W.ring.position.x = W.heroes[state.theme.by].position.x; W.ring.scale.setScalar(1 + Math.sin(T * 4) * 0.05); }
  else { flight(dt); if (!ball && (rest -= dt) <= 0) ballTo((ballAt + 1 + Math.floor(hash(T + 3) * 5)) % 6); }
  pan += (panTo - pan) * 0.06; shake = Math.max(0, shake - (dt || 0.016) * 2.4); post.uniforms.flash.value = Math.max(0, post.uniforms.flash.value - 0.05); place(dt); R.info.reset(); composer.render(dt);
}
let onscreen = true; new IntersectionObserver((e) => (onscreen = e[0].isIntersecting)).observe(stage);
function loop(now) { requestAnimationFrame(loop); if (!onscreen || document.hidden || window.__hold || now - last < 15) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt); }

// ---- a turn: wind-up, incantation, flight, freeze on contact, recovery
function strike(kind) {
  if (!live) return;
  if (W.view === "flight") { if (ball && ball.t > ball.d * 0.8) return; const mine = W.bells.map((b, i) => [b.userData.o, i]).filter(([o, i]) => o !== 0 && i !== ballAt).map((x) => x[1]); ballTo(mine[0] ?? (ballAt + 2) % 6); ball.mine = true; return; }
  if (act || (W.fx.live && kind !== "cast")) return; const spell = kind === "spell", hero = spell ? state.theme.by : (state.theme.by + 1) % 4, fx = spell ? W.fx : W.hit, at = spell ? state.theme.hitAt : 0.05;
  act = { kind, t: 0, hero, fx, cast: 0.5, hit: 0.5 + at, end: 1.5 + at, dmg: spell ? 980 + state.breath * 260 : 212 };
}
function play(dt) {
  if (!act) return; const a = act, m = W.heroes[a.hero]; a.t += dt;
  const u = Math.min(1, a.t / 0.3), v = Math.max(0, Math.min(1, (a.t - a.end + 0.4) / 0.35)); m.position.x = m.userData.home.x + (u - v) * 1.5; m.userData.frame(a.t < a.cast ? 2 : a.t < a.end - 0.4 ? 3 : 0);
  if (!a.fired && a.t >= a.cast) { a.fired = true; a.fx.start(); }
  if (!a.landed && a.t >= a.hit) { a.landed = a.flinch = true; W.boss.userData.frame(6); if (!calm) { stop = 0.12; shake = 1; post.uniforms.flash.value = 0.12; } state.hp = Math.max(8, state.hp - (a.kind === "spell" ? 9 : 3)); if (a.kind === "spell") { state.shield = state.shield ? state.shield - 1 : 3; state.breath = 1; } popup(a.dmg, a.kind === "spell" && state.shield === 0); hud(); }
  if (a.landed && a.t > a.hit + 0.5) a.flinch = false; if (a.t >= a.end) { m.position.copy(m.userData.home); act = null; }
}
function popup(n, broke) { const p = W.boss.position.clone().add(new THREE.Vector3(-1.5, 5, 0)).project(cam), e = document.createElement("div"); e.className = "pop"; e.innerHTML = `${broke ? "<b>Cracked</b>" : ""}${n}`; e.style.left = p.x * 50 + 50 + "%"; e.style.top = 50 - p.y * 50 + "%"; stage.append(e); setTimeout(() => e.remove(), 1100); }
$("#hud").addEventListener("click", (e) => { const a = e.target.closest("button")?.dataset.act; if (!a) return; if (a === "breath") { state.breath = state.breath >= 5 ? 1 : state.breath + 1; hud(); } else if (a === "steal") panTo = panTo ? 0 : 2; else strike(a); });
stage.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") panTo = (e.offsetX / stage.clientWidth - 0.5) * 1.6; });

// ---- the page around it
function describe() {
  const t = state.theme; $$("#themes button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === t.id)); $$("#views button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === state.view));
  $("#t-name").textContent = t.name; $("#t-line").textContent = t.line; $("#t-sky").textContent = t.sky[0].toUpperCase() + t.sky.slice(1); $("#t-type").textContent = `${t.type} for names, Outfit for text, JetBrains Mono for numbers`; $("#t-hud").textContent = t.hud; $("#t-cost").textContent = t.cost;
  $("#t-crest").innerHTML = crest(t.id); $("#t-crest").style.cssText = `background:${t.house[1]};color:${t.house[0]}`; const [a, ah, b, bh] = t.pair; $("#t-pair").innerHTML = `<i style="background:${ah}"></i>${a} <code>${ah}</code><i style="background:${bh}"></i>${b} <code>${bh}</code>`; vote();
}
function vote() { const a = state.option === "A"; $$("#opts label").forEach((l) => l.classList.toggle("on", l.htmlFor === "opt" + state.option)); $("#ballot").textContent = a ? `Option A: the full Tollmere game, starting with the ${state.theme.name} theme.` : "Option B: a flat 2D top-down duel game, with no broom flight and no diorama castle."; }
function pick(id, push = true) { state.theme = THEMES.find((t) => t.id === id) ?? THEMES[0]; Object.assign(state, fresh()); act = ball = null; stop = 0; if (push) history.replaceState(null, "", "#" + id); load(); }
$("#themes").innerHTML = THEMES.map((t) => `<li><button data-id="${t.id}" aria-pressed="false"><img alt="" src="${stills[t.id + "-thumb"] ?? ""}"><b>${t.name}</b><span>${t.pair[0]} and ${t.pair[2].toLowerCase()}${t.rec ? ". Recommended" : ""}</span></button></li>`).join("");
$("#themes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.id); });
$("#views").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.view = b.dataset.v; act = ball = null; stop = 0; load(); } });
$$("input[name=opt]").forEach((i) => i.addEventListener("change", () => { state.option = i.value; vote(); }));
$("#copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("#ballot").textContent); $("#said").textContent = "Copied. Paste it in the project thread."; } catch { getSelection().selectAllChildren($("#ballot")); $("#said").textContent = "Selected. Copy it, then paste it in the project thread."; } });
const tb = $("#tune"); tb.addEventListener("click", () => { if (tune.playing()) { tune.stop(); tb.textContent = "Play the main theme"; } else { tune.play(() => (tb.textContent = "Play the main theme")); tb.textContent = "Stop"; } });
$("#roster").innerHTML = HEROES.map((h, i) => `<li data-i="${i}"><b>${h.name}</b><span>${h.role}</span><span class="tags">${icon(h.start)}${h.start} ${icon(h.flaw)}${h.flaw}</span></li>`).join("");
$$("#roster li").forEach((li) => { const c = document.createElement("canvas"); c.width = 60; c.height = 66; c.getContext("2d").drawImage(sprites[+li.dataset.i], 0, 0); li.prepend(c); });
drawOptionB($("#flat"), HEROES, heroSprite); $("#a-still").src = stills["wickering-flight"] ?? "";
const drawPlate = sandPlate($("#plate")); let seen = false, pt = 40; new IntersectionObserver((e) => (seen = e[0].isIntersecting)).observe($("#plate")); document.fonts.ready.then(() => { const d = sandPlate($("#plate")); d(pt); if (!calm) setInterval(() => { if (seen && !document.hidden) d((pt += 0.05)); }, 50); }); drawPlate(pt);

try { boot(); live = true; stage.classList.add("live"); } catch (e) { console.warn("WebGL unavailable, showing stills", e); $("#nogl").hidden = false; }
pick(location.hash.slice(1), false); addEventListener("hashchange", () => { const t = THEMES.find((x) => x.id === location.hash.slice(1)); if (t && t !== state.theme) pick(t.id, false); });
if (live) { if (calm) for (let i = 0; i < 20; i++) W.onTick.forEach((f) => f(0.05, (T += 0.05), 2)); requestAnimationFrame(loop); }
// Fixed-time rendering, used by the build to take the stills.
window.__card = { set(id, view) { state.view = view; T = 0; pick(id, false); }, at(t, step = 0.05) { window.__hold = true; for (let i = 0, n = Math.round(t / step); i < n; i++) { T += step; if (W.view === "duel") play(step); else flight(step); stop = 0; W.onTick.forEach((f) => f(step, T, 2)); W.fx?.step(step); W.hit?.step(step); } frame(0.0001); }, strike, info: () => ({ ...R.info.render, ...R.info.memory }) };
