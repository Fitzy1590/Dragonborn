import * as THREE from "three";
import "./ui/styles.css";
import { BALANCE, ELEMENTS, type Element } from "./data/balance";
import { hero } from "./data/heroes";
import { move } from "./data/moves";
import { PLACES, type PlaceId, type Spot } from "./data/places";
import { FOLK, TREES, type Flag } from "./data/story";
import { species, STARTERS, TREATS } from "./data/strays";
import { log, logging } from "./core/log";
import { int, next, rng } from "./core/rng";
import { TollmereEngine } from "./engine/graphics/TollmereEngine";
import { buildFlats, buildPlace, type Air, type Stage } from "./engine/graphics/scenes";
import { Actor, Billboard, StrayActor, type Anim } from "./engine/graphics/BillboardManager";
import { choirSprite, flyerSprite } from "./engine/graphics/people";
import { FxBoard, loadFx, timing } from "./engine/vfx/SpellFxBridge";
import { SoundEngine, sfxFor } from "./engine/audio/SoundEngine";
import { activeUnit, answers, autoAction, createDuel, isWild, movesOf, standing, step, timeline, trustNeeded, ultimateReady, unitById, type Action, type DuelEvent, type DuelState, type FoeEntry, type Unit } from "./engine/battle/DuelEngine";
import { advance, node, objective } from "./engine/story/StoryEngine";
import { Wanderer } from "./engine/world/wander";
import { FLIGHT, fly, takeOff, type Flight } from "./engine/flight/FlightModel";
import { canEvolve, chooseStarter, evolve, heroEntries, newGame, reward, setFlag, strayEntries, teamOf, topUpTreats, type GameState, type Reward } from "./engine/state";
import { SaveSyncManager } from "./engine/storage/SaveSyncManager";
import { Controls, type Button } from "./ui/controls";
import { Menu, type Tab } from "./ui/menu";
import { dressAll, esc, icon, lineOf, lookOf, paint } from "./ui/art";

type Mode = "title" | "explore" | "dialog" | "starter" | "duel" | "result" | "menu" | "flight" | "evolve";
interface Body { mesh: THREE.Mesh; play(a: Anim): void; update(dt: number): void; }
interface Folk { spot: Spot; body: Body | null; actor: Actor | null; walk: Wanderer | null; bubble: HTMLElement; }
interface Wild { species: string; level: number; walk: Wanderer; body: StrayActor; bubble: HTMLElement; gone: boolean; }
interface Fight { s: DuelState; foes: FoeEntry[]; bodies: Map<string, Body>; homes: Map<string, [number, number]>; target: string; breath: number; auto: boolean; busy: boolean; wild: Wild | null; choir: boolean; }

const $ = <T extends HTMLElement>(s: string): T => document.querySelector(s) as T;
const stageEl = $("#stage"), hud = $("#hud"), marks = $("#marks"), joy = $("#joy");
const HERO_SPOTS: [number, number][] = [[-6.4, -2.7], [-4.4, -0.7], [-8.2, 0.3], [-6.2, 2.5]], PAL_SPOT: [number, number] = [-2.6, 2.3], FOE_SPOTS: [number, number][] = [[4.4, -1.8], [6.6, 0.4], [4.8, 2.6]];

const engine = new TollmereEngine(stageEl, $<HTMLCanvasElement>("#gl"));
const audio = new SoundEngine(), saves = new SaveSyncManager(), controls = new Controls(joy);

let game: GameState = newGame(Date.now() >>> 0);
let mode: Mode = "title";
let scene: Stage | null = null, air: { view: Air; f: Flight; rider: Billboard; pal: StrayActor | null; shadow: THREE.Mesh; left: number } | null = null;
let party: Actor[] = [], pal: StrayActor | null = null, folk: Folk[] = [], wilds: Wild[] = [], trail: [number, number][] = [];
let near: Spot | null = null, fight: Fight | null = null, talk: { tree: string; at: string; done: () => void } | null = null;
let grace = 0, frames = 0, time = 0, speed = 1, freeze = 0;
const waits: { left: number; done: () => void }[] = [], live: FxBoard[] = [];
const wait = (s: number) => new Promise<void>((done) => waits.push({ left: s, done }));

function commit(s: GameState): void {
  game = s;
  dressAll(game.wears);
  if (mode === "title") return;
  void saves.save(game).then(() => log("saved")).catch(() => banner("Could not save here. Copy your code from the menu."));
}
function banner(text: string, seconds = 1.8): void {
  stageEl.querySelector(".banner")?.remove();
  const b = document.createElement("div");
  b.className = "banner panel";
  b.setAttribute("role", "status");
  b.textContent = text;
  hud.append(b);
  setTimeout(() => b.remove(), seconds * 1000);
}
function popup(at: THREE.Vector3, text: string, sub = "", kind = ""): void {
  const p = engine.project(at), e = document.createElement("div");
  e.className = `pop ${kind}`;
  e.innerHTML = `${sub ? `<b>${sub}</b>` : ""}${text}`;
  e.style.left = `${p.x}px`;
  e.style.top = `${p.y}px`;
  marks.append(e);
  setTimeout(() => e.remove(), 1000);
}
const clearFx = () => live.splice(0).forEach((f) => f.dispose());
async function effect(id: string, at: THREE.Vector3, owner: Stage["owner"], into: THREE.Scene, scale = 0.8): Promise<void> {
  const mod = await loadFx(id).catch(() => null);
  if (!mod || !(scene ?? air?.view) || (scene ?? air!.view).scene !== into) return;
  const f = new FxBoard(owner, mod, { scale, gain: 1.4 });
  f.mesh.position.copy(at);
  into.add(f.mesh);
  live.push(f);
}

// ---------- places
function clearWorld(): void {
  clearFx();
  marks.innerHTML = "";
  party = [];
  folk = [];
  wilds = [];
  pal = null;
  near = null;
  air = null;
  scene = null;
}
function enterPlace(id: PlaceId, at?: [number, number], cleared: ReadonlySet<number> = new Set()): void {
  const p = PLACES[id];
  clearWorld();
  dressAll(game.wears);
  scene = buildPlace(p);
  engine.show(scene);
  audio.music(id === "undercroft" ? "undercroft" : id === "sands" ? "air" : "court");
  const [x, z] = at && scene.walkable(...at) ? at : p.start;
  // start in a line rather than on one spot
  const back = x > 0 ? 1 : -1;
  trail = Array.from({ length: 90 }, (_, i) => (scene!.walkable(x + back * i * 0.09, z) ? [x + back * i * 0.09, z] : [x, z]));
  muster();
  for (const spot of p.spots) {
    if (spot.act === "warden" && game.flags.includes("choir.settled")) continue;
    let actor: Actor | null = null, body: Body | null = null;
    if (spot.look) {
      actor = body = new Actor(scene.owner, lookOf(spot.look));
      actor.dir = 3;
    } else if (spot.act === "warden") body = warden(0.62);
    if (body) {
      body.mesh.position.set(spot.x, 0, spot.z);
      scene.scene.add(body.mesh);
    } else {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb05a").multiplyScalar(1.6), depthWrite: false, transparent: true, opacity: 0.8 }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(spot.x, 0.04, spot.z);
      scene.scene.add(ring);
    }
    folk.push({ spot, body, actor, walk: actor && spot.id !== "hob" ? new Wanderer(spot, spot.x * 31 + spot.z * 7 + 999) : null, bubble: bubble(spot.label, spot.act === "warden" ? "warden" : "") });
  }
  if (p.wild) {
    const r = rng(game.seed ^ (id === "sands" ? 77 : 33));
    for (let i = 0; i < p.wild.count; i++) {
      const kind = p.wild.species[int(r, 0, p.wild.species.length - 1)]!, level = Math.max(p.wild.base, game.level + int(r, ...p.wild.levels));
      let spot = { x: 0, z: 0 };
      for (let k = 0; k < 40; k++) {
        spot = { x: (next(r) - 0.5) * 2 * (p.bounds.x - 2), z: p.bounds.far + 1 + next(r) * (p.bounds.near - p.bounds.far - 2) };
        if (scene.walkable(spot.x, spot.z) && Math.hypot(spot.x - x, spot.z - z) > 5 && !(Math.abs(spot.x - 11) < 3 && id === "undercroft")) break;
      }
      const body = new StrayActor(scene.owner, kind, "none", 0.62);
      body.mesh.position.set(spot.x, 0, spot.z);
      scene.scene.add(body.mesh);
      const w: Wild = { species: kind, level, walk: new Wanderer(spot, i * 97 + 5, 2.4, 1.2), body, bubble: bubble(`${species(kind).name} · Lv ${level}`, "wild"), gone: cleared.has(i) };
      if (w.gone) { body.mesh.visible = false; w.bubble.hidden = true; }
      wilds.push(w);
    }
  }
  game = { ...game, place: id };
  mode = "explore";
  grace = 1;
  drawExplore();
  banner(p.name);
}
function bubble(text: string, cls: string): HTMLElement {
  const b = document.createElement("div");
  b.className = `bubble ${cls}`;
  b.textContent = text;
  marks.append(b);
  return b;
}
function warden(scale: number): Body {
  const board = new Billboard(scene!.owner, [0, 1, 2, 3, 4, 5].map((i) => choirSprite(i / 6)).concat(choirSprite(0.25, 1)), { scale, foot: 11, glow: 1.7 });
  let t = 0, act: Anim = "idle";
  return { mesh: board.mesh, play: (a) => (act = a), update(dt) { t += dt; board.frame(act === "idle" || act === "walk" ? Math.floor(t * 4) % 6 : 6); } };
}
/** Builds the four heroes and the stray at their side where the trail says they are. */
function muster(): void {
  for (const a of [...party, ...(pal ? [pal] : [])]) a.mesh.removeFromParent();
  party = game.party.map((id, i) => {
    const a = new Actor(scene!.owner, lookOf(id)), t = trail[i * 13]!;
    a.mesh.position.set(t[0], 0, t[1]);
    scene!.scene.add(a.mesh);
    return a;
  });
  const lead = teamOf(game)[0];
  pal = lead ? new StrayActor(scene!.owner, lead.species, lead.wears, 0.62) : null;
  if (pal) {
    const t = trail[52]!;
    pal.mesh.position.set(t[0] - 0.8, 0, t[1] + 0.3);
    scene!.scene.add(pal.mesh);
  }
}
function drawExplore(): void {
  joy.classList.add("on");
  near = null;
  hud.innerHTML = `<div class="top-left panel"><h2>${PLACES[game.place].name}</h2><p class="small dim">${objective(game.flags, game.strays.length)}</p></div>
    <div class="top-right"><span class="panel num" style="padding:12px">Lv ${game.level}</span><button data-act="menu">Menu</button></div>
    <div class="crew panel" aria-hidden="true">${game.party.map((h) => `<i data-face="${h}"></i>`).join("")}${game.team[0] ? `<i data-stray="${teamOf(game)[0]!.species}:${teamOf(game)[0]!.wears}"></i>` : ""}</div>`;
  paint(hud);
  marks.style.visibility = "";
}
const promptFor = (s: Spot): string => s.act === "talk" ? `Talk to ${s.label.split(" ")[0]}` : s.act === "broom" ? "Take off" : s.act === "warden" ? "Face the Candle Choir" : `Go to ${s.label === "Undercroft" ? "the Undercroft" : "the Kettle Court"}`;

function explore(dt: number): void {
  const [x, z] = controls.axis(), lead = party[0]!, p = lead.mesh.position, moving = Math.hypot(x, z) > 0.1, ground = scene!;
  if (moving) {
    const v = 4.8 * dt;
    if (ground.walkable(p.x + x * v, p.z)) p.x += x * v;
    if (ground.walkable(p.x, p.z + z * v)) p.z += z * v;
    lead.face(x, z);
    if (Math.hypot(p.x - trail[0]![0], p.z - trail[0]![1]) > 0.09) { trail.unshift([p.x, p.z]); trail.length = 90; }
  }
  lead.play(moving ? "walk" : "idle");
  const follow = (m: THREE.Mesh, i: number): [number, number, boolean] => {
    const t = trail[i]!, dx = t[0] - m.position.x, dz = t[1] - m.position.z, k = Math.min(1, dt * 8), far = Math.hypot(dx, dz) > 0.08;
    if (far) { m.position.x += dx * k; m.position.z += dz * k; }
    return [dx, dz, far];
  };
  party.slice(1).forEach((a, i) => { const [dx, dz, far] = follow(a.mesh, (i + 1) * 13); if (far) a.face(dx, dz); a.play(moving && far ? "walk" : "idle"); });
  if (pal) { const [dx, , far] = follow(pal.mesh, 52); if (far) pal.face(dx); pal.play(moving && far ? "walk" : "idle"); }
  ground.focus.set(THREE.MathUtils.clamp(p.x, -PLACES[game.place].bounds.x + 9, PLACES[game.place].bounds.x - 9) * 0.9, 2, -0.6 + p.z * 0.35);

  for (const f of folk) if (f.walk && f.actor) {
    const m = f.actor.mesh.position, close = Math.hypot(m.x - p.x, m.z - p.z) < 3, way = close ? null : f.walk.step(dt, ground.walkable);
    if (way) f.actor.face(way.x, way.z);
    else if (close) f.actor.face(p.x - m.x, p.z - m.z);
    f.actor.play(way ? "walk" : "idle");
    m.set(f.walk.at.x, 0, f.walk.at.z);
  }
  grace = Math.max(0, grace - dt);
  for (const w of wilds) if (!w.gone) {
    const way = w.walk.step(dt, ground.walkable), m = w.body.mesh.position;
    if (way) w.body.face(way.x);
    w.body.play(way ? "walk" : "idle");
    m.set(w.walk.at.x, 0, w.walk.at.z);
    if (grace === 0 && Math.hypot(m.x - p.x, m.z - p.z) < 1.25) return meet(w);
  }
  const found = folk.find((f) => { const m = f.body?.mesh.position ?? f.spot; return Math.hypot(m.x - p.x, m.z - p.z) < (f.spot.act === "warden" ? 3.2 : f.spot.act === "talk" ? 1.9 : 1.5); })?.spot ?? null;
  if (found !== near) {
    near = found;
    hud.querySelector(".prompt")?.remove();
    if (near) {
      const b = document.createElement("button"), n = near;
      b.className = "prompt go";
      b.textContent = promptFor(n);
      b.onclick = () => interact(n);
      hud.append(b);
    }
  }
}
function interact(s: Spot): void {
  audio.unlock();
  audio.play("ui");
  if (s.act === "talk") return openTalk(s.tree!, () => { if (s.id === "hob") { commit(topUpTreats(game)); banner("Treats topped up"); } resume(); });
  if (s.act === "door") {
    if (s.to === "undercroft") commit(setFlag(game, "undercroft.seen"));
    enterPlace(s.to!);
    return commit(game);
  }
  if (s.act === "broom") return startFlight();
  if (game.strays.length < 3) return banner(`The door opens to three strays. You have ${game.strays.length}.`, 2.6);
  openTalk("choir", () => startDuel([{ warden: "choir", level: Math.max(8, Math.min(game.level, 14)) }], null, true));
}
/** Back to walking without rebuilding the place. */
function resume(): void {
  mode = "explore";
  grace = Math.max(grace, 0.8);
  drawExplore();
}

// ---------- conversation
function openTalk(tree: string, done: () => void): void {
  talk = { tree, at: TREES[tree]!.start(game.flags), done };
  mode = "dialog";
  joy.classList.remove("on");
  marks.style.visibility = "hidden";
  drawTalk();
}
function drawTalk(): void {
  const t = talk!, n = node(t.tree, t.at), f = FOLK[n.who];
  hud.innerHTML = `<div class="dialog"><div class="who panel">${f ? `<i data-figure="${n.who}"></i>` : `<i data-foe="choir"></i>`}<h3>${f?.name ?? "The Candle Choir"}</h3></div><div class="say panel"><p>${n.text}</p><div class="row">${n.choices ? n.choices.map((c, i) => `<button data-choice="${i}">${c.text}</button>`).join("") : `<button class="go" data-act="next">Continue</button>`}</div></div></div>`;
  paint(hud);
  focusFirst();
}
const focusFirst = (sel = "button:not(:disabled)") => hud.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
function nextLine(choice?: number): void {
  const t = talk;
  if (!t) return;
  const r = advance(t.tree, t.at, choice);
  if (!r) return;
  audio.play("ui");
  for (const f of r.set) game = setFlag(game, f);
  if (r.next) { t.at = r.next; return drawTalk(); }
  talk = null;
  commit(game);
  t.done();
}

function chooseScreen(): void {
  mode = "starter";
  joy.classList.remove("on");
  hud.innerHTML = `<div class="modal"><div class="sheet panel"><h1>Who follows you home?</h1><p class="dim">Each grows into two later shapes. You can meet the others' cousins further on.</p><div class="starters">${STARTERS.map((id) => { const s = species(id); return `<button data-starter="${id}"><i data-stray="${id}"></i><h2>${s.name}</h2><span>${icon(s.discipline)} ${s.discipline} &nbsp; ${icon(s.element)} ${s.element}</span><span class="small dim">${s.note}</span></button>`; }).join("")}</div></div></div>`;
  paint(hud);
  focusFirst();
}

// ---------- duels
function meet(w: Wild): void {
  const r = rng(game.seed ^ (w.level * 7919) ^ frames), pack = PLACES[game.place].wild!, foes: FoeEntry[] = [{ species: w.species, level: w.level }];
  if (game.wins > 1 && next(r) < 0.45) foes.push({ species: pack.species[int(r, 0, pack.species.length - 1)]!, level: Math.max(pack.base, w.level - 1) });
  startDuel(foes, w, false);
}
function startDuel(foes: FoeEntry[], wild: Wild | null, choir: boolean): void {
  const st = scene!, bodies = new Map<string, Body>(), homes = new Map<string, [number, number]>();
  marks.innerHTML = "";
  folk.forEach((f) => { if (f.body) f.body.mesh.visible = false; });
  wilds.forEach((w) => (w.body.mesh.visible = false));
  pal?.mesh.removeFromParent();
  pal = null;
  const put = (uid: string, b: Body, at: [number, number]) => { b.mesh.position.set(at[0], 0, at[1]); b.play("idle"); bodies.set(uid, b); homes.set(uid, at); };
  party.forEach((a, i) => { a.dir = 0; put(`h${i}`, a, HERO_SPOTS[i]!); });
  teamOf(game).forEach((x, i) => { const b = new StrayActor(st.owner, x.species, x.wears, 0.86); b.mesh.visible = i === 0; st.scene.add(b.mesh); put(`s${i}`, b, PAL_SPOT); });
  foes.forEach((f, i) => { let b: Body; if ("warden" in f) b = warden(0.94); else { const s = new StrayActor(st.owner, f.species, "none", 0.98); s.side = -1; b = s; } st.scene.add(b.mesh); put(`f${i}`, b, "warden" in f ? [5.6, -0.8] : FOE_SPOTS[i]!); });
  fight = { s: createDuel(heroEntries(game), strayEntries(game), foes, (game.seed ^ (frames * 2654435761)) >>> 0), foes, bodies, homes, target: "f0", breath: 0, auto: false, busy: false, wild, choir };
  st.focus.set(0.3, 2, -0.4);
  mode = "duel";
  joy.classList.remove("on");
  audio.music(choir ? "choir" : "duel");
  if (choir) audio.play("growl");
  else for (const f of foes) if ("species" in f) audio.call(lineOf(f.species), species(f.species).stage);
  drawDuel();
  const first = fight.s.units.find((u) => u.uid === "f0")!;
  banner(choir ? "The Candle Choir" : foes.length > 1 ? `Wild ${first.name} and company` : `A wild ${first.name}`);
  void turn();
}
const art = (u: Unit): string => (u.kind === "hero" ? `data-face="${u.ref}"` : u.kind === "warden" ? `data-foe="${u.ref}"` : `data-stray="${u.ref}:${u.side === "party" ? teamOf(game)[Number(u.uid.slice(1))]?.wears ?? "none" : "none"}"`);
const treatFor = (u: Unit): Element | null => (u.element && game.treats[u.element] ? u.element : ([...ELEMENTS].sort((a, b) => game.treats[b] - game.treats[a]).find((e) => game.treats[e]) ?? null));

function drawDuel(): void {
  const c = fight!, s = c.s, me = activeUnit(s), mine = me?.side === "party" && !c.busy && s.status === "active" && !c.auto, target = unitById(s, c.target);
  const turns = timeline(s).map((uid) => unitById(s, uid)!).map((u) => `<li class="${u.side === "foe" ? "foe" : ""}" title="${esc(u.name)}"><i ${art(u)}></i></li>`).join("");
  const foes = s.units.filter((u) => u.side === "foe" && u.hp > 0 && !u.joined).map((u) => `<button class="foe-card ${u.uid === c.target ? "sel" : ""}" data-target="${u.uid}" aria-pressed="${u.uid === c.target}"><span><b>${u.name}</b><span class="num">Lv ${u.level}</span></span><span class="bar foe"><i style="transform:scaleX(${u.hp / u.stats.hp})"></i></span>
    <span><span class="shield ${u.cracked ? "cracked" : ""}">${u.cracked ? "Cracked" : `${icon(u.against)} ${u.against} ${u.shield}`}</span>${isWild(u) ? `<span class="small dim">Trust ${u.trust}/${trustNeeded(u)}</span>` : `<span class="small dim">Verse ${s.phase} of 3</span>`}<span class="flaws" aria-label="Flaws">${u.flaws.map((f) => (u.seen.includes(f) ? `<em class="seen">${icon(f)}</em>` : "<em>?</em>")).join("")}</span></span></button>`).join("");
  const crew = s.units.filter((u) => u.side === "party" && !u.benched).map((u) => `<div class="${u === me ? "on" : ""} ${u.hp <= 0 ? "down" : ""}"><i ${art(u)}></i><div class="info"><b>${u.name}</b><span class="num">${u.hp}/${u.stats.hp}</span><span class="bar"><i style="transform:scaleX(${u.hp / u.stats.hp})"></i></span>${u.kind === "hero" ? `<span class="breath" role="img" aria-label="${u.breath} breath">${Array.from({ length: BALANCE.maxBreath }, (_, i) => `<u class="${i < u.breath ? (u === me && i >= u.breath - c.breath ? "s" : "f") : ""}"></u>`).join("")}</span>` : `<span class="num dim">${u.fp} FP</span>`}${u.asleep ? `<span class="state">Asleep</span>` : u.wall ? `<span class="state">Barrier ${u.wall}</span>` : u.guarding ? `<span class="state">Guarding</span>` : ""}</div></div>`).join("");
  const off = mine ? "" : "disabled", moves = me?.side === "party" ? movesOf(me) : [], ult = me?.kind === "hero" ? hero(me.ref).ultimate : null;
  const treat = target && isWild(target) && me?.kind === "hero" ? treatFor(target) : null, sub = me?.kind === "stray" ? s.units.find((u) => u.side === "party" && u.kind === "stray" && u.benched && u.hp > 0) : null;
  const casts = moves.map((m) => { const good = !!target && answers(m, target) && !target.cracked; return `<button class="cast ${good ? "best" : ""}" data-cast="${m.id}" ${mine && m.cost <= me!.fp ? "" : "disabled"}>${icon(m.discipline)}${m.element ? icon(m.element) : "<span></span>"}<span>${m.name}${good ? ` <em>answers</em>` : ""}</span><span class="num">${m.cost || "Free"}</span></button>`; }).join("");
  hud.innerHTML = `<ol class="turns panel" aria-label="Turn order">${turns}</ol><div class="foes">${foes}</div><div class="party panel">${crew}</div>
    <div class="cmds panel">${casts || `<p class="wide dim" style="padding:12px;text-align:center">${me?.name ?? ""} is about to act</p>`}
    ${ult ? `<button class="wide ${me && ultimateReady(me) ? "go" : ""}" data-act="ult" ${mine && ultimateReady(me!) ? "" : "disabled"}>${ult.name} · 3 breath</button>` : ""}
    ${me?.kind === "hero" ? `<button data-act="breath" ${off || (me.breath ? "" : "disabled")}>Breath ${c.breath}</button>` : sub ? `<button data-act="swap" class="two" ${off}>Send ${sub.name}</button>` : ""}<button data-act="guard" ${off}>Guard</button>${treat ? `<button data-act="offer" ${off}>Offer treat</button>` : ""}<button data-act="auto" class="auto" aria-pressed="${c.auto}">${c.auto ? "Stop auto" : "Auto"}</button></div>`;
  paint(hud);
  clearOfMenus();
  if (mine) focusFirst(".cast.best:not(:disabled), .cast:not(:disabled)");
}
/** Frames the fight inside whatever the menus leave open. */
function clearOfMenus(): void {
  const box = (s: string) => hud.querySelector(s)!.getBoundingClientRect(), v = hud.getBoundingClientRect(), tall = v.width < 700, foes = box(".foes"), crew = box(".party"), cmds = box(".cmds");
  engine.uncover({ right: tall ? 0 : (v.right - cmds.left) / v.width, top: ((tall ? foes.bottom : box(".turns").bottom) - v.top) / v.height, bottom: (v.bottom - crew.top) / v.height, halfWidth: 9.2 });
}
function command(act: string): void {
  const c = fight;
  if (!c || mode !== "duel") return;
  if (act === "auto") { c.auto = !c.auto; drawDuel(); return void turn(); }
  const me = activeUnit(c.s), t = unitById(c.s, c.target);
  if (c.busy || c.auto || me?.side !== "party") return;
  if (act === "breath") { c.breath = c.breath >= Math.min(BALANCE.maxSpend, me.breath) ? 0 : c.breath + 1; audio.play("ui"); return drawDuel(); }
  if (act === "guard") return void perform({ type: "guard" });
  if (act === "ult") return void perform({ type: "ultimate", target: c.target });
  if (act === "swap") { const sub = c.s.units.find((u) => u.side === "party" && u.kind === "stray" && u.benched && u.hp > 0); if (sub) void perform({ type: "swap", target: sub.uid }); return; }
  if (act === "offer" && t && isWild(t) && me.kind === "hero") {
    const treat = treatFor(t);
    if (!treat) return banner("No treats left. Ask Hob for more.");
    game = { ...game, treats: { ...game.treats, [treat]: game.treats[treat] - 1 } };
    banner(TREATS[treat], 1.2);
    return void perform({ type: "offer", target: t.uid, treat });
  }
}
async function turn(): Promise<void> {
  const c = fight;
  if (!c || c.busy || c.s.status !== "active") return;
  const me = activeUnit(c.s);
  if (!me) return;
  if (me.side === "foe" || me.asleep) {
    c.busy = true;
    await wait(0.4);
    if (fight !== c) return;
    c.busy = false;
    await perform(me.side === "foe" ? { type: "foe" } : { type: "guard" });
  } else if (c.auto) await perform(autoAction(c.s));
}
const above = (uid: string, y = 2.9): THREE.Vector3 => fight!.bodies.get(uid)!.mesh.position.clone().setY(unitById(fight!.s, uid)?.kind === "warden" ? 5.6 : y);

async function perform(action: Action): Promise<void> {
  const c = fight!, r = step(c.s, action);
  if (!r.events.length) return;
  c.busy = true;
  drawDuel();
  const act = r.events.find((e): e is Extract<DuelEvent, { type: "act" }> => e.type === "act");
  if (act) {
    const from = unitById(c.s, act.uid)!, body = c.bodies.get(act.uid)!, dir = from.side === "party" ? 1 : -1;
    if (action.type !== "offer") banner(`${from.name}: ${act.name}`, 1.3);
    const mod = await loadFx(act.fx).catch(() => null);
    if (fight !== c) return;
    body.play("windup");
    if (from.kind === "stray") audio.call(lineOf(from.ref), species(from.ref).stage);
    body.mesh.position.x += dir * 0.9;
    await wait(0.28);
    body.play("strike");
    if (mod && fight === c) {
      const t = timing(mod);
      for (const uid of act.targets) {
        const f = new FxBoard(scene!.owner, mod, { scale: 0.78, gain: 1.4 });
        f.mesh.position.copy(c.bodies.get(uid)!.mesh.position).add(new THREE.Vector3(0, 0.05, 0.5));
        scene!.scene.add(f.mesh);
        live.push(f);
      }
      audio.play(sfxFor(act.fx));
      await wait(t.hit);
      if (r.events.some((e) => e.type === "damage")) { freeze = t.stop; engine.impact(); }
    }
  }
  if (fight !== c) return;
  c.s = r.state;
  c.breath = 0;
  for (const e of r.events) await show(c, e);
  if (fight !== c) return;
  drawDuel();
  await wait(0.45);
  if (fight !== c) return;
  c.bodies.forEach((b, uid) => { const u = unitById(c.s, uid)!, [x, z] = c.homes.get(uid)!; b.mesh.position.set(x, 0, z); b.play(u.hp > 0 ? "idle" : "ko"); });
  if (!standing(c.s, "foe").some((u) => u.uid === c.target)) c.target = standing(c.s, "foe")[0]?.uid ?? c.target;
  c.busy = false;
  if (c.s.status !== "active") return finish();
  drawDuel();
  await turn();
}
async function show(c: Fight, e: DuelEvent): Promise<void> {
  switch (e.type) {
    case "damage":
      popup(above(e.uid), String(e.amount), e.blocked ? "Barrier" : e.counter ? "Answered" : e.crit ? "Critical" : "");
      c.bodies.get(e.uid)!.play("hurt");
      audio.play("hit");
      return wait(0.13);
    case "crack": popup(above(e.uid, 4), "Cracked", "", "word"); audio.play("crack"); return wait(0.35);
    case "recover": popup(above(e.uid), `Shield: ${e.against}`, "", "word"); return wait(0.4);
    case "heal": popup(above(e.uid), `+${e.amount}`, "", "heal"); audio.play("heal"); return;
    case "wall": popup(above(e.uid), "Barrier", "", "word"); return;
    case "sleep": popup(above(e.uid), "Asleep", "", "word"); return;
    case "wake": popup(above(e.uid), "Awake", "", "word"); return wait(0.2);
    case "breath": popup(above(e.uid), `${e.amount > 0 ? "+" : ""}${e.amount} breath`, "", "word"); return;
    case "trust": popup(above(e.uid), `Trust ${e.trust}/${e.needed}`, e.liked ? "Favourite" : "", "word heal"); audio.play("heal"); return wait(0.5);
    case "join": { const u = unitById(c.s, e.uid)!; audio.call(lineOf(u.ref), species(u.ref).stage); banner(`${u.name} comes along`, 2); await wait(0.6); c.bodies.get(e.uid)!.mesh.visible = false; return; }
    case "swap": c.bodies.get(e.from)!.mesh.visible = false; c.bodies.get(e.to)!.mesh.visible = true; { const u = unitById(c.s, e.to)!; audio.call(lineOf(u.ref), species(u.ref).stage); banner(`${u.name} steps up`); } return wait(0.4);
    case "phase": banner(e.phase === 2 ? `Second verse. The Choir answers in ${e.against}` : `Last verse. The Choir answers in ${e.against}`, 2.4); audio.play("growl"); return wait(0.8);
    case "ko": if (unitById(c.s, e.uid)!.side === "foe") { c.bodies.get(e.uid)!.mesh.visible = false; void effect("spawn/poof", c.bodies.get(e.uid)!.mesh.position, scene!.owner, scene!.scene); } return;
    case "act": case "shield": case "end": return;
    default: e satisfies never;
  }
}
function finish(): void {
  const c = fight!;
  mode = "result";
  clearFx();
  if (c.s.status === "lost") {
    hud.innerHTML = `<div class="modal"><div class="sheet card panel"><h1>Everyone is down</h1><p>Hob carries you back to the kettle, one at a time, complaining. Nothing is lost.</p><button class="go" data-act="continue">Continue</button></div></div>`;
    return focusFirst();
  }
  audio.play("fanfare");
  c.bodies.forEach((b, uid) => { if (uid[0] !== "f" && unitById(c.s, uid)!.hp > 0) b.play("victory"); });
  const joined = c.s.units.filter((u) => u.joined).map((u) => ({ species: u.ref, level: u.level })), r = reward(game, c.foes, joined);
  if (c.wild) c.wild.gone = true;
  commit(r.state);
  drawResult(r);
}
function drawResult(r: Reward): void {
  const name = (uid: number) => species(game.strays.find((x) => x.uid === uid)!.species).name;
  const lines = [
    ...r.joined.map((id) => `<p><b>${species(id).name}</b> is with you now${game.team.length === BALANCE.teamSize && game.strays.length > 3 ? ", resting at the castle" : ""}.</p>`),
    r.heroLevels ? `<p>The party is now <b>level ${game.level}</b>.</p>` : "",
    ...r.growth.flatMap((g) => [g.to > g.from ? `<p><b>${name(g.uid)}</b> reached level ${g.to}.</p>` : "", ...g.learned.map((m) => `<p><b>${name(g.uid)}</b> learned <b>${move(m).name}</b>.</p>`)]),
    r.treats.length ? `<p class="dim">Found ${r.treats.map((t) => TREATS[t].toLowerCase()).join(", ")}.</p>` : "",
  ].join("");
  const ready = game.strays.filter((x) => game.team.includes(x.uid) && canEvolve(x));
  hud.innerHTML = `<div class="modal"><div class="sheet card panel"><h1>${r.joined.length ? "A new friend" : "Well sung"}</h1><p class="num">+${r.xp} XP</p><div class="stack">${lines}</div>${ready.map((x) => `<button data-evolve="${x.uid}">Evolve ${species(x.species).name}</button>`).join("")}<button class="go" data-act="continue">Continue</button></div></div>`;
  focusFirst("[data-act=continue]");
}
function afterDuel(): void {
  const c = fight!, gone = new Set(wilds.flatMap((w, i) => (w.gone ? [i] : []))), won = c.s.status === "won", at = trail[0]!;
  fight = null;
  if (!won) { enterPlace("court"); return commit(game); }
  enterPlace(game.place, at, gone);
  if (c.choir) {
    audio.play("bell");
    openTalk("settled", () => { commit(game); enterPlace("court"); banner("Wickering's bell is whole", 3); });
  }
}

// ---------- evolving
async function playEvolve(uid: number, back: () => void): Promise<void> {
  const x = game.strays.find((o) => o.uid === uid);
  if (!x || !canEvolve(x)) return;
  const old = species(x.species), into = species(old.evolves!.to);
  mode = "evolve";
  hud.innerHTML = `<div class="evo"><div class="card"><i class="old" data-stray="${old.id}:${x.wears}"></i><h2>${old.name} has found the rest of its sound</h2></div></div>`;
  paint(hud);
  audio.play("evolve");
  await wait(1.7);
  commit(evolve(game, uid));
  hud.innerHTML = `<div class="evo"><div class="card"><i class="new" data-stray="${into.id}:${x.wears}"></i><h1>${into.name}</h1><p>${into.note}</p><button class="go" data-act="evolved">Continue</button></div></div>`;
  paint(hud);
  audio.call(into.line, into.stage);
  evolved = back;
  focusFirst();
}
let evolved: () => void = () => {};

// ---------- flight
function startFlight(): void {
  const from = party[0]!.mesh.position.clone(), look = lookOf(game.party[0]!), lead = teamOf(game)[0];
  clearWorld();
  const view = buildFlats([]), S = view.scene, rider = new Billboard(view.owner, [0, 1, 2].map((k) => flyerSprite(look, ["#E8703A", "#2B1A2E"], Math.sin((k / 3) * 6.283) * 1.4)), { foot: 28, scale: 0.95, glow: 1.3 });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.9, 14), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.34, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  const friend = lead ? new StrayActor(view.owner, lead.species, lead.wears, 0.4) : null;
  S.add(rider.mesh, shadow);
  if (friend) S.add(friend.mesh);
  const x = game.place === "sands" ? 15 : THREE.MathUtils.clamp(from.x, -10, 10);
  air = { view, f: takeOff(game.seed ^ frames, x, 6), rider, pal: friend, shadow, left: 0 };
  view.focus.set(x, 3, 3);
  engine.show(view, true);
  audio.music("air");
  mode = "flight";
  joy.classList.add("on");
  drawFlight();
  banner("Ring all six bells", 2.4);
}
function drawFlight(): void {
  const X = (x: number) => 88 + x * 3.1, Z = (z: number) => 14 + (z + 2) * 5.2;
  hud.innerHTML = `<div class="air panel"><h2>The tidal flats</h2><svg class="bells" viewBox="0 0 176 88" role="img" aria-label="Map of the six bells">${FLIGHT.masts.map(([x, z], i) => `<circle cx="${X(x)}" cy="${Z(z)}" r="7" data-bell="${i}"/>`).join("")}<circle class="me" r="4" cx="88" cy="50"/></svg><span class="num" id="air-line"></span></div>
    <div class="lift"><button data-hold="confirm">Climb</button><button data-hold="cancel">Dive</button><button class="go" data-act="land" id="land">Land</button></div>`;
  hud.querySelectorAll<HTMLElement>("[data-hold]").forEach((b) => {
    const k = b.dataset["hold"] as Button;
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); controls.hold(k, true); };
    b.onpointerup = b.onpointercancel = () => controls.hold(k, false);
  });
}
function flight(dt: number): void {
  const a = air!, r = a.f.rider, stick = controls.axis(), lift = Number(controls.held("confirm")) - Number(controls.held("cancel"));
  a.left = Math.min(a.left + dt, 3 / 60);
  const before = { x: r.x, y: r.y, z: r.z };
  while (a.left >= 1 / 60) {
    Object.assign(before, { x: r.x, y: r.y, z: r.z });
    for (const i of fly(a.f, stick, lift, 1 / 60)) {
      const [x, z, h] = FLIGHT.masts[i]!, n = a.f.rung.filter(Boolean).length;
      a.view.strike(i);
      audio.play("bell");
      engine.impact();
      void effect("impacts/crit-hit", new THREE.Vector3(x + 1.1, h - 0.6, z + 0.6), a.view.owner, a.view.scene, 0.9);
      hud.querySelector(`[data-bell="${i}"]`)?.classList.add("rung");
      if (n > game.bells) commit({ ...game, bells: n });
      banner(n === 6 ? "All six. The Steeplering kit is yours" : `${n} of 6`, n === 6 ? 3 : 1);
      if (n === 6) audio.play("fanfare");
    }
    a.left -= 1 / 60;
  }
  // draw between the last two steps, so motion stays smooth at any frame rate
  const k = a.left * 60, m = a.rider.mesh, x = before.x + (r.x - before.x) * k, y = before.y + (r.y - before.y) * k, z = before.z + (r.z - before.z) * k;
  m.position.set(x, y, z);
  if (Math.abs(r.vx) > 0.4) m.scale.x = r.vx > 0 ? 1 : -1;
  m.rotation.z = THREE.MathUtils.clamp(r.vy * 0.045, -0.4, 0.4) * m.scale.x;
  a.rider.frame(Math.floor(time * 9) % 3);
  if (a.pal) { a.pal.mesh.position.set(x - 1.5 * m.scale.x, y + 0.05 - m.rotation.z * 1.4 * m.scale.x, z + 0.05); a.pal.side = m.scale.x as 1 | -1; a.pal.update(dt); }
  a.shadow.position.set(x, 0.44, z);
  a.shadow.scale.setScalar(1.25 - y * 0.05);
  a.view.focus.set(THREE.MathUtils.clamp(x, -19, 19), 3.6 + y * 0.3, THREE.MathUtils.clamp(z, 0, 9) * 0.6 - 0.4);
  const me = hud.querySelector(".me"), land = hud.querySelector("#land"), line = hud.querySelector("#air-line");
  me?.setAttribute("cx", String(88 + x * 3.1));
  me?.setAttribute("cy", String(14 + (z + 2) * 5.2));
  const where = x > 10 ? "Land on sands" : "Land at castle", text = `Height ${Math.round(y)} · wind ${a.f.wind.x > 0 ? "east" : "west"} ${Math.round(Math.hypot(a.f.wind.x, a.f.wind.z) * 10)}`;
  if (land && land.textContent !== where) land.textContent = where;
  if (line && line.textContent !== text) line.textContent = text;
}
function land(): void {
  const sands = air!.f.rider.x > 10;
  game = setFlag(game, "flight.flown");
  if (sands) game = setFlag(game, "sands.seen");
  controls.hold("confirm", false);
  controls.hold("cancel", false);
  enterPlace(sands ? "sands" : "court", sands ? undefined : [8.6, -0.6]);
  commit(game);
}

// ---------- menu and title
const menu = new Menu({
  get state() { return game; },
  commit,
  load(s) { game = s; mode = "explore"; enterPlace(s.place); commit(s); banner("Save loaded"); },
  close: () => closeMenu(),
  evolve: (uid) => void playEvolve(uid, () => { mode = "menu"; hud.replaceChildren(menu.root); menu.open("strays"); }),
  get muted() { return audio.muted; },
  setMuted: (m) => audio.setMuted(m),
  stats: () => engine.stats(),
});
function openMenu(tab?: Tab): void {
  if (mode !== "explore" && mode !== "title") return;
  mode = "menu";
  joy.classList.remove("on");
  marks.style.visibility = "hidden";
  hud.replaceChildren(menu.root);
  menu.open(tab);
}
function closeMenu(): void {
  if (!game.strays.length) return void title();
  muster(); // clothes, order and strays may have changed
  resume();
}
async function title(): Promise<void> {
  mode = "title";
  const saved = await saves.load().catch(() => null);
  enterPlace("court");
  mode = "title";
  party.forEach((a) => (a.mesh.visible = false));
  folk.forEach((f) => { if (f.body) f.body.mesh.visible = false; });
  marks.innerHTML = "";
  joy.classList.remove("on");
  scene!.focus.set(0, 3.4, -2);
  const going = saved && saved.strays.length ? saved : null;
  hud.innerHTML = `<div class="title"><h1>Tollmere</h1><p>The Long Hush</p>${going ? `<button class="go" data-act="load">Continue at level ${going.level}</button>` : ""}<button class="${going ? "" : "go"}" data-act="new">New game</button><button data-act="import">Bring a save</button></div>`;
  const b = hud.querySelector<HTMLElement>("[data-act=load]");
  if (b) b.onclick = (e) => { e.stopPropagation(); audio.unlock(); game = going!; enterPlace(going!.place); commit(game); };
  if (going) {
    // starting over replaces the save, so it takes a second press
    const fresh = hud.querySelector<HTMLElement>("[data-act=new]")!;
    fresh.addEventListener("click", (e) => { e.stopPropagation(); fresh.textContent = `Replace the level ${going.level} game?`; }, { once: true });
  }
  focusFirst();
}
function start(): void {
  audio.unlock();
  game = newGame(Date.now() >>> 0);
  enterPlace("court");
  party.forEach((a) => (a.mesh.visible = false));
  hud.querySelector(".banner")?.remove();
  openTalk("opening", chooseScreen);
}
function button(act: string): void {
  if (act === "evolved" && mode === "evolve") return evolved();
  if (mode === "title") { if (act === "new") start(); if (act === "import") openMenu("save"); }
  else if (mode === "explore") { if (act === "menu") openMenu(); }
  else if (mode === "dialog") { if (act === "next") nextLine(); }
  else if (mode === "duel") command(act);
  else if (mode === "result") { if (act === "continue") afterDuel(); }
  else if (mode === "flight" && act === "land") land();
}
hud.addEventListener("click", (e) => {
  audio.unlock();
  const b = (e.target as HTMLElement).closest<HTMLElement>("button"), d = b?.dataset;
  if (!b || !d || menu.root.contains(b)) return;
  if (matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(12);
  if (d["choice"]) return nextLine(Number(d["choice"]));
  if (d["starter"] && mode === "starter") {
    commit(chooseStarter(game, d["starter"]));
    audio.call(lineOf(d["starter"]), 0);
    muster();
    resume();
    return banner(`${species(d["starter"]).name} falls in beside you`, 2.4);
  }
  if (d["target"] && fight && !fight.busy) { fight.target = d["target"]; return drawDuel(); }
  if (d["cast"] && fight && mode === "duel" && !fight.busy) return void perform({ type: "cast", move: d["cast"], target: fight.target, breath: fight.breath });
  if (d["evolve"] && mode === "result") return void playEvolve(Number(d["evolve"]), afterDuel);
  if (d["act"]) button(d["act"]);
});
controls.onButton = (b) => {
  audio.unlock();
  if (mode === "menu") { if (b === "cancel" || b === "menu") closeMenu(); else if (b === "confirm") (document.activeElement as HTMLElement | null)?.click(); return; }
  if (mode === "explore") { if (b === "confirm" && near) interact(near); else if (b === "menu") openMenu(); return; }
  if (mode === "duel" && b !== "confirm") return command(b === "cancel" ? "guard" : b === "menu" ? "breath" : "offer");
  if (mode === "flight") { if (b === "alt") land(); return; }
  if (b === "confirm") (document.activeElement as HTMLElement | null)?.click();
};
// arrows move the focus wherever there is a list of choices
controls.onDirection = (x, y) => {
  if (mode === "explore" || mode === "flight") return;
  const list = [...hud.querySelectorAll<HTMLElement>("button:not(:disabled)")], i = list.indexOf(document.activeElement as HTMLElement), n = list[(i + (x + y > 0 ? 1 : -1) + list.length) % list.length];
  n?.focus();
};

// ---------- loop
let last = 0;
function place(e: HTMLElement, at: THREE.Vector3): void {
  const p = engine.project(at);
  e.style.left = `${p.x}px`;
  e.style.top = `${p.y}px`;
}
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 15) return;
  const real = Math.min(0.05, (now - last) / 1000);
  last = now;
  let dt = real * speed;
  frames++;
  controls.poll();
  if (freeze > 0) { freeze -= dt; dt = 0; }
  time += dt;
  for (let i = waits.length - 1; i >= 0; i--) if ((waits[i]!.left -= dt) <= 0) waits.splice(i, 1)[0]!.done();
  if (mode === "explore") explore(real * Math.min(1, speed)); // the test bot can freeze the world with speed 0
  else if (mode === "flight") flight(real);
  if (fight) fight.bodies.forEach((b) => b.update(dt));
  else { party.forEach((a) => a.update(dt)); pal?.update(dt); folk.forEach((f) => f.body?.update(dt)); wilds.forEach((w) => w.body.update(dt)); }
  for (let i = live.length - 1; i >= 0; i--) if (!live[i]!.step(dt)) live.splice(i, 1)[0]!.dispose();
  // a full-screen sheet covers the scene, so let the phone rest
  if (mode === "menu" || mode === "starter" || mode === "evolve") return;
  if (speed > 1 && frames % 12) return; // only the test bot runs fast; software rendering would hold it back
  engine.render(dt, time);
  if (mode === "explore" && scene) {
    for (const f of folk) place(f.bubble, f.body ? f.body.mesh.position.clone().setY(f.spot.act === "warden" ? 6 : 3.5) : new THREE.Vector3(f.spot.x, 1.2, f.spot.z));
    for (const w of wilds) if (!w.gone) place(w.bubble, w.body.mesh.position.clone().setY(2.6));
  }
}
addEventListener("error", (e) => log("error", () => ({ message: e.message, at: `${e.filename}:${e.lineno}` })));
addEventListener("unhandledrejection", (e) => log("rejection", () => String(e.reason)));

// a hook for the test bot; release builds do not contain it
if (import.meta.env.DEV || import.meta.env.MODE === "test") {
  Object.assign(window, { __game: {
    snapshot: () => ({ mode, frames, game, stats: engine.stats(), voices: audio.voices, logging: logging(), busy: fight?.busy ?? false, duel: fight && { status: fight.s.status, foes: fight.s.units.filter((u) => u.side === "foe").map((u) => ({ uid: u.uid, ref: u.ref, hp: u.hp, trust: u.trust, cracked: u.cracked })), active: activeUnit(fight.s)?.uid ?? null }, lead: party[0] ? { x: party[0].mesh.position.x, z: party[0].mesh.position.z } : null, wilds: wilds.filter((w) => !w.gone).map((w) => ({ x: w.walk.at.x, z: w.walk.at.z, species: w.species })), rider: air ? { ...air.f.rider, rung: air.f.rung.filter(Boolean).length } : null }),
    speed: (n: number) => (speed = n),
    put: (x: number, z: number) => { trail = trail.map(() => [x, z]); [...party, ...(pal ? [pal] : [])].forEach((a) => a.mesh.position.set(x, 0, z)); },
    set: (s: Partial<GameState>, at?: PlaceId) => { fight = null; game = { ...game, ...s }; enterPlace(at ?? game.place); },
    duel: (foes: FoeEntry[]) => startDuel(foes, null, foes.some((f) => "warden" in f)),
    ride: (x: number, y: number, z: number) => { if (air) Object.assign(air.f.rider, { x, y, z, vx: 0, vy: 0, vz: 0 }); },
    flag: (f: Flag) => (game = setFlag(game, f)),
  } });
}
if ("serviceWorker" in navigator && import.meta.env.PROD && location.protocol === "https:" && import.meta.env.MODE !== "test") {
  void import("./pwa").then((m) => m.register(() => mode === "explore" || mode === "title")).catch(() => {});
}
void title().then(() => requestAnimationFrame(frame));
