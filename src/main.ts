import * as THREE from "three";
import "./ui/styles.css";
import { BALANCE } from "./data/balance";
import { hero } from "./data/characters";
import { enemy } from "./data/enemies";
import { NPC_SETS, visible, type Npc } from "./data/npcs";
import { PLACES, place } from "./data/places";
import { KINGDOMS, KINGDOM_DATA, type Flag } from "./data/story";
import { PORTS } from "./data/sea";
import { log } from "./core/log";
import { HD2DEngine } from "./engine/graphics/HD2DEngine";
import { buildDiorama, type Diorama } from "./engine/graphics/scenes";
import { buildNaval, type Naval } from "./engine/graphics/NavalEngine";
import { Actor, Billboard } from "./engine/graphics/BillboardManager";
import { chestSprite, dragonSprite, enemyFrames, type Look } from "./engine/graphics/sprites";
import { FxBoard, loadFx, timing, FX_IDS } from "./engine/vfx/PixelFxBridge";
import { SoundEngine, sfxFor } from "./engine/audio/SoundEngine";
import { activeUnit, autoAction, canUltimate, createBattle, step, timeline, unitById, type Action, type BattleEvent, type BattleState } from "./engine/battle/BattleEngine";
import { advance, enemyLevel, line, objective, seaOpen } from "./engine/story/DialogueEngine";
import { Wanderer } from "./engine/world/wander";
import { newGame, openChest, partyMembers, reward, type GameState, type Haul } from "./engine/state";
import { buildDungeon, dungeonLook, type Dungeon } from "./engine/graphics/DungeonView";
import { gearLook, type Inventory } from "./engine/items/LootCraftingSystem";
import { SaveSyncManager } from "./engine/storage/SaveSyncManager";
import { Controls, type Button } from "./ui/controls";
import { Menu, type Tab } from "./ui/screens";
import { esc, looks, paint, wear } from "./ui/art";

type Mode = "title" | "explore" | "dialog" | "battle" | "sail" | "menu" | "result";
interface Figure { npc: Npc; board: Billboard | Actor; bubble: HTMLElement | null; walk: Wanderer | null; }
interface Combat {
  s: BattleState;
  foes: string[];
  level: number;
  boards: Map<string, Billboard>;
  target: string;
  boost: number;
  auto: boolean;
  busy: boolean;
  npc: Npc | null;
  fromSea: boolean;
}

const $ = <T extends HTMLElement>(s: string): T => document.querySelector(s) as T;
const stage = $("#stage"), hud = $("#hud"), marks = $("#marks"), joy = $("#joy");
const SPOTS: [number, number][] = [[-5.6, -2.6], [-3.8, -0.6], [-7, 0.4], [-5.2, 2.4]];
const FOE_SPOTS: [number, number][] = [[5, -1.2], [6.4, 2.4]];

const engine = new HD2DEngine(stage, $<HTMLCanvasElement>("#gl"));
const audio = new SoundEngine();
const saves = new SaveSyncManager();
const controls = new Controls(joy);

let game: GameState = newGame(Date.now() >>> 0);
let mode: Mode = "title";
let under: Mode = "explore"; // what the menu returns to
let diorama: Diorama | null = null;
let naval: Naval | null = null;
/** The dungeon run in progress. Floors are rebuilt from the seed after each fight. */
let run: { seed: number; depth: number; cleared: Set<string>; x: number; z: number; from: string; fighting: string | null } | null = null;
let dungeon: Dungeon | null = null;
let actors: Actor[] = [];
let figures: Figure[] = [];
let trail: [number, number][] = [];
let combat: Combat | null = null;
let talk: { tree: string; node: string; done: () => void } | null = null;
let near: Npc | null = null;
let frames = 0, time = 0, speed = 1, freeze = 0;
const waits: { left: number; done: () => void }[] = [];
const live: FxBoard[] = [];

const wait = (s: number) => new Promise<void>((done) => waits.push({ left: s, done }));
const flags = () => game.flags as Flag[];
const dress = (id: string): Look => {
  const g = gearLook(id, game.inventory as Inventory), base = looks(id);
  return { ...base, ...g, plate: g.plate ?? base.plate ?? 0 };
};
/** Menus and portraits draw the same gear the world does. */
const redress = () => wear(Object.fromEntries(game.party.map((h) => [h, dress(h)])));
const short = (id: string) => hero(id).name.replace("Prof. ", "").split(" ")[0]!;

function commit(next: GameState): void {
  game = next;
  void saves.save(game).then(() => log("saved")).catch(() => banner("Could not save. Export your code from the menu."));
}

function banner(text: string, seconds = 1.6): void {
  hud.querySelector(".banner")?.remove();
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

function clearFx(): void {
  live.splice(0).forEach((f) => f.dispose());
}

// ---------- places
function enterPlace(id: string): void {
  clearFx();
  marks.innerHTML = "";
  naval = null;
  dungeon = null;
  redress();
  diorama = buildDiorama(place(id));
  engine.show(diorama);
  audio.music(diorama.place.music);
  actors = game.party.map((h, i) => {
    const a = new Actor(diorama!.owner, dress(h));
    const [x, z] = [-1 - i * 1.1, 2.5];
    a.mesh.position.set(x, 0, z);
    diorama!.scene.add(a.mesh);
    return a;
  });
  trail = Array.from({ length: 60 }, (_, i) => [-1 - i * 0.075, 2.5]);
  figures = (NPC_SETS[id] ?? []).filter((n) => visible(n, flags())).map((npc) => {
    let board: Billboard | Actor;
    if (npc.kind === "boss" || npc.kind === "mob") {
      board = new Billboard(diorama!.owner, enemyFrames(enemy(npc.foes![0]!), 4), { scale: npc.kind === "boss" ? 0.8 : 0.36, foot: 4, ax: 0.42, glow: 1.9 });
    } else if (npc.kind === "chest") {
      board = new Billboard(diorama!.owner, [chestSprite(game.opened.includes(npc.id)), chestSprite(true)], { foot: 3 });
    } else if (npc.kind === "ship" || npc.kind === "door" || npc.kind === "dungeon") {
      const marker = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.9, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color("#00f2fe").multiplyScalar(2), depthWrite: false }));
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(npc.x, 0.05, npc.z);
      diorama!.scene.add(marker);
      board = new Billboard(diorama!.owner, [dragonlessMarker()], { scale: 0.01 });
    } else {
      board = new Actor(diorama!.owner, looks(npc.look!));
      board.dir = 3;
    }
    const mesh = board instanceof Actor ? board.mesh : board.mesh;
    mesh.position.set(npc.x, 0, npc.z);
    diorama!.scene.add(mesh);
    const bubble = document.createElement("div");
    bubble.className = `bubble ${npc.kind === "boss" || npc.kind === "mob" ? "foe" : ""}`;
    bubble.textContent = npc.kind === "talk" ? "…" : npc.kind === "boss" ? "!" : npc.label;
    if (npc.kind !== "chest") marks.append(bubble);
    return { npc, board, bubble, walk: npc.kind === "talk" ? new Wanderer(npc, npc.x * 31 + npc.z * 7 + 999) : null };
  });
  // the crypt is only a battle backdrop; a save made underground resumes where the party went down
  if (id !== "crypt") game = { ...game, location: id };
  mode = "explore";
  drawExplore();
  banner(diorama.place.name);
}

function dragonlessMarker() {
  const c = () => { const k = document.createElement("canvas"); k.width = k.height = 2; return k; };
  return { color: c(), normal: c(), glow: c() };
}

function clearMarks(): void {
  marks.innerHTML = "";
  figures.forEach((f) => (f.bubble = null));
}

function drawExplore(): void {
  joy.classList.add("on");
  near = null;
  hud.innerHTML = `<div class="top-left"><div class="panel"><b>${esc(diorama!.place.name)}</b><br><span class="dim">${esc(objective(flags()))}</span></div></div>
    <div class="top-right"><span class="panel num">${game.inventory.gold} gold</span><button data-act="menu">Menu</button></div>
    <div class="party-mini">${game.party.map((h) => `<div class="panel"><i class="diamond" data-face="${h}"></i><span class="bar"><i style="width:100%"></i></span></div>`).join("")}</div>`;
  paint(hud);
}

function interact(npc: Npc): void {
  audio.play("ui");
  if (npc.kind === "talk") {
    openDialog(npc.tree!, () => enterPlace(game.location));
  } else if (npc.kind === "boss" || npc.kind === "mob") {
    startBattle(npc.foes!, npc, false);
  } else if (npc.kind === "chest") {
    const haul = openChest(game, npc.id, enemyLevel(flags()));
    if (!haul) return;
    const f = figures.find((x) => x.npc === npc)!;
    (f.board as Billboard).frame(1);
    loot(haul, f.board.mesh.position);
  } else if (npc.kind === "dungeon") {
    run = { seed: (game.seed ^ frames) >>> 0, depth: Math.max(1, game.deepest), cleared: new Set(), x: 0, z: 0, from: game.location, fighting: null };
    enterDungeon(true);
  } else if (npc.kind === "forge") openMenu("forge");
  else if (npc.kind === "door") enterPlace(npc.to!);
  else if (seaOpen(flags())) enterSea();
  else banner("The Wyrmwing is not repaired yet.");
}

function explore(dt: number): void {
  const [x, z] = controls.axis(), lead = actors[0]!;
  const moving = Math.hypot(x, z) > 0.1;
  if (moving) {
    const p = lead.mesh.position, v = 4.6 * dt, ground = dungeon ?? diorama!;
    if (ground.walkable(p.x + x * v, p.z)) p.x += x * v;
    if (ground.walkable(p.x, p.z + z * v)) p.z += z * v;
    lead.face(x, z);
    if (Math.hypot(p.x - trail[0]![0], p.z - trail[0]![1]) > 0.09) {
      trail.unshift([p.x, p.z]);
      trail.length = 60;
    }
  }
  lead.play(moving ? "walk" : "idle");
  actors.slice(1).forEach((a, i) => {
    const t = trail[(i + 1) * 13] ?? trail[trail.length - 1]!;
    const p = a.mesh.position, dx = t[0] - p.x, dz = t[1] - p.z;
    const gap = Math.hypot(dx, dz);
    if (gap > 0.08) {
      p.x += dx * Math.min(1, dt * 8);
      p.z += dz * Math.min(1, dt * 8);
      a.face(dx, dz);
    }
    a.play(moving && gap > 0.05 ? "walk" : "idle");
  });
  if (dungeon) return delveStep();
  stroll(dt, lead.mesh.position);
  diorama!.focus.set(lead.mesh.position.x * 0.55, 2, -0.6 + (lead.mesh.position.z) * 0.35);
  const found = figures.filter((f) => !(f.npc.kind === "chest" && game.opened.includes(f.npc.id))).find((f) => Math.hypot(f.board.mesh.position.x - lead.mesh.position.x, f.board.mesh.position.z - lead.mesh.position.z) < (f.npc.kind === "boss" ? 3.4 : 1.9))?.npc ?? null;
  if (found !== near) {
    near = found;
    hud.querySelector(".prompt")?.remove();
    if (near) {
      const b = document.createElement("button");
      b.className = "prompt go";
      b.textContent = near.kind === "talk" ? `Talk to ${near.label}` : near.kind === "boss" || near.kind === "mob" ? `Fight ${near.label}` : near.kind === "ship" ? "Set sail" : near.kind === "door" ? near.label : near.kind === "chest" ? near.label : near.kind === "dungeon" ? "Enter the Delve" : "Use the Dragon Forge";
      const n = near;
      b.onclick = () => interact(n);
      hud.append(b);
    }
  }
}

/** Townspeople walk their rounds, and stop to face the party when it comes close. */
function stroll(dt: number, party: THREE.Vector3): void {
  for (const f of figures) {
    if (!f.walk || !(f.board instanceof Actor)) continue;
    const p = f.board.mesh.position, close = Math.hypot(p.x - party.x, p.z - party.z) < 3;
    const way = close ? null : f.walk.step(dt, diorama!.walkable);
    if (way) f.board.face(way.x, way.z);
    else if (close) f.board.face(party.x - p.x, party.z - p.z);
    f.board.play(way ? "walk" : "idle");
    p.set(f.walk.at.x, diorama!.height(f.walk.at.x, f.walk.at.z), f.walk.at.z);
  }
}

function loot(haul: Haul, at: THREE.Vector3): void {
  commit(haul.state);
  audio.play("fanfare");
  popup(at.clone().setY(2), `+${haul.gold} gold`, "", "heal");
  banner(haul.loot.join(", "), 3.5);
  near = null;
  hud.querySelector(".prompt")?.remove();
}

// ---------- the dungeon
function enterDungeon(atStart: boolean): void {
  clearFx();
  marks.innerHTML = "";
  naval = null;
  diorama = null;
  figures = [];
  redress();
  const r = run!;
  dungeon = buildDungeon(r.seed, r.depth, r.cleared, game.opened);
  engine.show(dungeon);
  audio.music("dire");
  if (atStart) { r.x = dungeon.floor.start.x + 0.5; r.z = dungeon.floor.start.z + 0.5; }
  actors = game.party.map((h) => {
    const a = new Actor(dungeon!.owner, dress(h));
    a.mesh.position.set(r.x, 0, r.z);
    dungeon!.scene.add(a.mesh);
    return a;
  });
  trail = Array.from({ length: 60 }, () => [r.x, r.z]);
  dungeon.focus.set(r.x, 1, r.z);
  if (r.depth > game.deepest) commit({ ...game, deepest: r.depth });
  mode = "explore";
  joy.classList.add("on");
  near = null;
  hud.innerHTML = `<div class="top-left"><div class="panel"><b>${dungeonLook(r.depth).name}</b><br><span class="dim">Floor ${r.depth}. Find the glowing stairs.${r.depth % 3 === 0 ? " Something large waits here." : ""}</span></div></div>
    <div class="top-right"><button data-act="leave">Leave</button></div>
    <div class="party-mini">${game.party.map((h) => `<div class="panel"><i class="diamond" data-face="${h}"></i></div>`).join("")}</div>`;
  paint(hud);
}

function leaveDungeon(): void {
  const from = run?.from ?? game.location;
  run = null;
  enterPlace(from);
}

function delveStep(): void {
  const d = dungeon!, r = run!, p = actors[0]!.mesh.position;
  d.focus.set(p.x, 1, p.z);
  const chest = d.chests.find((c) => !c.opened && Math.hypot(c.x - p.x, c.z - p.z) < 1.2);
  if (chest) {
    const haul = openChest(game, chest.id, game.level + r.depth * 2, chest.rich);
    chest.open();
    if (haul) loot(haul, new THREE.Vector3(chest.x, 0, chest.z));
  }
  if (Math.hypot(d.floor.stairs.x + 0.5 - p.x, d.floor.stairs.z + 0.5 - p.z) < 0.8) {
    r.depth++;
    r.cleared.clear();
    enterDungeon(true);
    banner(`Floor ${r.depth}`);
    return;
  }
  const caught = d.hunt(lastDt, p.x, p.z);
  if (caught) {
    Object.assign(r, { x: p.x, z: p.z, fighting: caught.id });
    startBattle(caught.foes, null, false);
    return;
  }
}

// ---------- dialogue
function openDialog(tree: string, done: () => void): void {
  clearMarks();
  talk = { tree, node: "a", done };
  mode = "dialog";
  joy.classList.remove("on");
  drawDialog();
}

const SPEAKERS: Record<string, string> = { "Old Shipwright": "shipwright", "King Reginald": "reginald", "Queen Freya": "freya", "Miner Orsa": "orsa", "Queen Thalassa": "thalassa", Kaelen: "kaelen", Lyra: "lyra", Seraphina: "seraphina", Gromm: "gromm", Zephyr: "zephyr", Valerie: "valerie" };

function drawDialog(): void {
  const t = talk!, l = line(t.tree, t.node, { flags: flags(), codex: game.codex });
  const who = SPEAKERS[l.speaker];
  hud.innerHTML = `<div class="dialog"><div class="face panel ${l.portrait}">${who ? `<i data-figure="${who}"></i>` : l.speaker === "Bahamut" ? `<i data-boss="bahamut"></i>` : ""}<b>${l.speaker}</b></div>
    <div class="say panel"><p>${l.text}</p><div class="choices">${l.choices.length ? l.choices.map((c) => `<button data-choice="${c.index}">${c.text}</button>`).join("") : `<button class="go" data-act="next">Continue</button>`}</div></div></div>`;
  paint(hud);
  hud.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
}

function nextLine(choice?: number): void {
  const t = talk;
  if (!t) return;
  audio.play("ui");
  const r = advance(t.tree, t.node, { flags: flags(), codex: game.codex }, choice);
  game = { ...game, flags: r.story.flags, codex: r.story.codex };
  if (r.next) {
    t.node = r.next;
    drawDialog();
  } else {
    talk = null;
    commit(game);
    t.done();
  }
}

// ---------- battle
function startBattle(foes: string[], npc: Npc | null, fromSea: boolean): void {
  if (fromSea) enterPlace("roost");
  if (run) enterPlace("crypt");
  clearMarks();
  const d = diorama!;
  figures.forEach((f) => (f.board.mesh.visible = false));
  actors.forEach((a, i) => {
    a.mesh.position.set(SPOTS[i]![0], 0, SPOTS[i]![1]);
    a.dir = 0;
    a.play("idle");
  });
  d.focus.set(0.3, 2, -0.6);
  const level = run ? game.level + run.depth * 2 - 2 : enemyLevel(flags());
  const s = createBattle(partyMembers(game), foes, level, game.seed ^ (frames * 2654435761));
  const boards = new Map<string, Billboard>();
  foes.forEach((id, i) => {
    const def = enemy(id);
    const idle = enemyFrames(def, 6);
    const b = new Billboard(d.owner, [...idle, def.figure ? idle[1]! : dragonSprite(def.look, { j: 1, s: 1.6, f: -1 })], { scale: def.boss ? 1.06 : def.figure ? 1.15 : 0.55, foot: def.figure ? 5 : 4, ax: 0.42, glow: 1.9 });
    b.mesh.position.set(FOE_SPOTS[i]![0], 0, FOE_SPOTS[i]![1]);
    d.scene.add(b.mesh);
    boards.set(`e${i}`, b);
  });
  combat = { s, foes, level, boards, target: "e0", boost: 0, auto: false, busy: false, npc, fromSea };
  mode = "battle";
  joy.classList.remove("on");
  audio.music("battle");
  audio.play("growl");
  drawBattle();
  void turn();
}

function drawBattle(): void {
  const c = combat!, s = c.s, me = activeUnit(s);
  const mine = me?.side === "party" && !c.busy && s.status === "active";
  const turns = timeline(s).map((uid) => unitById(s, uid)!).map((u) => `<li class="side-${u.side}" title="${u.name}"><i class="diamond" ${u.side === "party" ? `data-face="${u.ref}"` : `data-boss="${u.ref}"`}></i></li>`).join("");
  const foes = s.units.filter((u) => u.side === "foe" && u.hp > 0).map((u) => {
    const known = u.revealed;
    return `<button class="panel foe-card ${u.uid === c.target ? "sel" : ""}" data-target="${u.uid}"><b>${u.name}${enemy(u.ref).boss ? ` · phase ${s.phase}` : ""}</b><span class="bar foe"><i style="width:${(u.hp / u.maxHp) * 100}%"></i></span>
      <span class="weak"><span class="shield ${u.broken ? "broken" : ""}">${u.broken ? "BREAK" : `Shield ${u.shields}`}</span>${known.map((w) => `<span class="tag known">${w}</span>`).join("")}${"<span class=\"tag\">?</span>".repeat(Math.max(0, enemy(u.ref).weak.length - known.length))}</span>${s.countdown && enemy(u.ref).boss ? `<span class="shield broken">Cataclysm in ${s.countdown}</span>` : ""}</button>`;
  }).join("");
  const party = s.units.filter((u) => u.side === "party").map((u) => {
    const spend = u.uid === me?.uid ? c.boost : 0;
    return `<div class="${u.uid === me?.uid ? "on" : ""} ${u.hp <= 0 ? "ko" : ""}"><i class="diamond" data-face="${u.ref}"></i><span class="info"><b>${short(u.ref)}</b><span class="num">${u.hp}/${u.maxHp}</span><span class="bar"><i style="width:${(u.hp / u.maxHp) * 100}%"></i></span><span class="bp" aria-label="${u.bp} Boost Points">${Array.from({ length: BALANCE.maxBp }, (_, i) => `<u class="${i < u.bp ? (i >= u.bp - spend ? "s" : "f") : ""}"></u>`).join("")}</span></span></div>`;
  }).join("");
  const h = me && me.side === "party" ? hero(me.ref) : null;
  const off = mine ? "" : "disabled";
  hud.innerHTML = `<ol class="turns panel" aria-label="Turn order">${turns}</ol><div class="foes">${foes}</div><div class="party panel">${party}</div>
    <div class="cmds panel"><button data-act="skill" class="go wide" ${off}>${h?.skill ?? "Skill"}</button><button data-act="attack" ${off}>Attack</button><button data-act="boost" ${off}>Boost ${c.boost}</button>
    <button data-act="ult" class="wide" ${mine && me && canUltimate(me) ? "" : "disabled"}>${h?.ult ?? "Ultimate"} · 3 BP</button><button data-act="defend" ${off}>Defend</button><button data-act="item" ${off}>Heal</button><button data-act="auto" class="wide" aria-pressed="${c.auto}">${c.auto ? "Auto: on" : "Auto: off"}</button></div>`;
  paint(hud);
  clearOfMenus();
}

/** Frames the fight inside whatever the battle menus leave open. */
function clearOfMenus(): void {
  const box = (sel: string) => hud.querySelector<HTMLElement>(sel)!.getBoundingClientRect();
  const view = hud.getBoundingClientRect(), turns = box(".turns"), foes = box(".foes"), cmds = box(".cmds"), party = box(".party");
  // on a tall phone the commands span the width, so they count against the height instead
  const side = [foes, cmds].filter((r) => r.left - view.left > view.width / 2).map((r) => view.right - r.left);
  engine.uncover({
    right: Math.max(0, ...side) / view.width,
    top: (turns.bottom - view.top) / view.height,
    bottom: (view.bottom - party.top) / view.height,
    halfWidth: 8.8,
  });
}

function command(act: string): void {
  const c = combat;
  if (!c || mode !== "battle") return;
  if (act === "auto") {
    c.auto = !c.auto;
    drawBattle();
    void turn();
    return;
  }
  const me = activeUnit(c.s);
  if (c.busy || !me || me.side !== "party") return;
  if (act === "boost") {
    c.boost = c.boost >= Math.min(BALANCE.maxSpend, me.bp) ? 0 : c.boost + 1;
    audio.play("ui");
    drawBattle();
    return;
  }
  const weakest = c.s.units.filter((u) => u.side === "party").sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]!;
  const action: Action | null =
    act === "attack" || act === "skill" ? { type: act, target: c.target, boost: c.boost }
    : act === "ult" ? { type: "ultimate", target: c.target }
    : act === "defend" ? { type: "defend" }
    : act === "item" ? { type: "item", target: weakest.uid }
    : null;
  if (action) void perform(action);
}

async function turn(): Promise<void> {
  const c = combat;
  if (!c || c.busy || c.s.status !== "active") return;
  const me = activeUnit(c.s);
  if (!me) return;
  if (me.side === "foe") {
    c.busy = true;
    await wait(0.35);
    if (combat !== c) return;
    c.busy = false;
    await perform({ type: "enemy" });
  } else if (c.auto) await perform(autoAction(c.s));
}

const meshOf = (uid: string): THREE.Mesh => (uid.startsWith("p") ? actors[Number(uid.slice(1))]!.mesh : combat!.boards.get(uid)!.mesh);
const above = (uid: string): THREE.Vector3 => meshOf(uid).position.clone().add(new THREE.Vector3(0, uid.startsWith("p") ? 3 : 4.5, 0));

async function perform(action: Action): Promise<void> {
  const c = combat!;
  const r = step(c.s, action);
  if (!r.events.length) return;
  c.busy = true;
  drawBattle();
  const act = r.events.find((e): e is Extract<BattleEvent, { type: "act" }> => e.type === "act");
  const actor = act?.uid.startsWith("p") ? actors[Number(act.uid.slice(1))]! : null;
  if (act) {
    banner(`${c.s.units.find((u) => u.uid === act.uid)!.name.split(" ")[0]}: ${act.name}`, 1.2);
    const mod = await loadFx(act.fx).catch(() => null);
    if (combat !== c) return;
    const boss = c.boards.get(act.uid);
    actor?.play("windup");
    boss?.frame(6);
    if (boss) audio.play("growl");
    if (actor) actor.mesh.position.x += 1.2;
    await wait(0.3);
    actor?.play("strike");
    if (mod && combat === c) {
      const t = timing(mod);
      for (const uid of act.targets) {
        const f = new FxBoard(diorama!.owner, mod, { scale: 0.8, gain: 1.4 });
        f.mesh.position.copy(meshOf(uid).position).add(new THREE.Vector3(0, 0.05, 0.6));
        diorama!.scene.add(f.mesh);
        live.push(f);
      }
      audio.play(sfxFor(act.fx));
      await wait(t.hit);
      freeze = t.stop; // actors and effects hold together on contact
      engine.impact();
    }
  }
  if (combat !== c) return;
  c.s = r.state;
  c.boost = 0;
  let broke = r.events.some((e) => e.type === "break");
  for (const e of r.events) {
    if (e.type === "damage") {
      popup(above(e.uid), String(e.amount), broke && e.uid.startsWith("e") ? "BREAK" : e.weak ? "WEAK" : e.crit ? "CRITICAL" : "");
      if (e.uid.startsWith("p")) actors[Number(e.uid.slice(1))]!.play("hurt");
      audio.play("hit");
      await wait(0.12);
    } else if (e.type === "heal") {
      popup(above(e.uid), `+${e.amount}`, "", "heal");
      audio.play("heal");
    } else if (e.type === "break") audio.play("break");
    else if (e.type === "recover") banner("Shields restored");
    else if (e.type === "phase") banner(e.phase === 2 ? "The shields harden!" : "Enraged: the cataclysm counts down!", 2);
    else if (e.type === "ko" && e.uid.startsWith("e")) c.boards.get(e.uid)!.mesh.visible = false;
  }
  broke = false;
  drawBattle();
  await wait(0.55);
  if (combat !== c) return;
  actors.forEach((a, i) => {
    a.mesh.position.x = SPOTS[i]![0];
    a.play((c.s.units.find((u) => u.uid === `p${i}`)?.hp ?? 0) > 0 ? "idle" : "ko");
  });
  c.boards.forEach((b) => b.frame(0));
  c.target = c.s.units.find((u) => u.uid === c.target && u.hp > 0)?.uid ?? c.s.units.find((u) => u.side === "foe" && u.hp > 0)?.uid ?? "e0";
  c.busy = false;
  if (c.s.status !== "active") return finishBattle();
  drawBattle();
  await turn();
}

function finishBattle(): void {
  const c = combat!;
  mode = "result";
  clearFx();
  if (c.s.status === "lost") {
    hud.innerHTML = `<div class="modal"><div class="sheet panel" style="width:min(420px,100%);text-align:center"><h1>Defeated</h1><p class="dim">The party limps back. Spend skill points, change heroes or forge better gear.</p><button class="go" data-act="continue">Continue</button></div></div>`;
    return;
  }
  audio.play("fanfare");
  actors.forEach((a) => a.play("victory"));
  const r = reward(game, c.foes, c.level);
  let next = r.state;
  const got: Flag[] = [];
  if (c.foes.includes("rogue")) got.push("ship.repaired");
  for (const k of KINGDOMS) if (c.foes.includes(KINGDOM_DATA[k].boss)) got.push(KINGDOM_DATA[k].crest);
  if (c.foes.includes("bahamut")) got.push("finale.won");
  // a crest lifts the party toward the next kingdom's level, whatever the order
  const crestNow = got.some((f) => f.startsWith("crest.")) || got.includes("ship.repaired");
  next = { ...next, flags: [...new Set([...next.flags, ...got])] as GameState["flags"] };
  if (crestNow) next = { ...next, level: Math.max(next.level, enemyLevel(next.flags as Flag[]) + 2) };
  commit(next);
  hud.innerHTML = `<div class="modal"><div class="sheet panel" style="width:min(460px,100%);text-align:center"><h1>Victory!</h1>
    <p class="num">XP ${r.xp} · ${r.gold} gold${next.level > c.s.units[0]!.level ? ` · level ${next.level}` : ""}</p>
    <div class="row" style="justify-content:center">${game.party.map((h) => `<span style="display:grid;justify-items:center"><i class="diamond" data-face="${h}"></i><span class="num">Lv ${game.level}</span></span>`).join("")}</div>
    ${r.loot.length ? `<h3>Loot</h3><p>${r.loot.join("<br>")}</p>` : ""}<button class="go" data-act="continue">Continue</button></div></div>`;
  paint(hud);
}

function afterBattle(): void {
  const c = combat!;
  const ending = c.foes.includes("bahamut") && c.s.status === "won";
  c.boards.forEach((b) => b.mesh.removeFromParent());
  combat = null;
  if (c.fromSea) return enterSea();
  if (run) {
    if (c.s.status !== "won") return leaveDungeon();
    if (run.fighting) run.cleared.add(run.fighting);
    return enterDungeon(false);
  }
  enterPlace(game.location);
  if (ending) openDialog("ending", () => enterPlace("roost"));
}

// ---------- sailing
function enterSea(): void {
  clearFx();
  marks.innerHTML = "";
  figures = [];
  actors = [];
  diorama = null;
  const port = PORTS.find((p) => p.id === game.location);
  if (port && Math.hypot(game.ship.x - port.x, game.ship.z - port.z) > port.r) game = { ...game, ship: { x: port.x, z: port.z + 1, heading: Math.PI / 2 } };
  naval = buildNaval(game.ship, game.flags.includes("coral.cannons"), game.seed);
  engine.show(naval);
  audio.music("sea");
  mode = "sail";
  drawSea();
}

function drawSea(): void {
  joy.classList.add("on");
  hud.innerHTML = `<div class="top-left"><div class="panel"><b>The Wyrmwing</b><br><span class="dim">Steer left and right. Up raises sail.</span></div></div>
    <div class="top-right"><span class="panel compass" title="Wind"><svg viewBox="0 0 48 48" id="wind"><path d="M24 4l8 22-8-5-8 5z"/></svg></span><button data-act="menu">Menu</button></div>
    <div class="sea-cmds panel"><button data-act="port">Fire port</button><button data-act="starboard">Fire starboard</button><button data-act="dock" class="go wide" hidden>Dock</button></div>`;
}

function sail(): void {
  const n = naval!;
  const [x, y] = controls.axis();
  n.steer({ turn: x, sail: Math.max(0, -y) });
  // the arrow shows where the wind blows, turned with the screen (north is up)
  hud.querySelector<SVGElement>("#wind path")?.setAttribute("transform", `rotate(${(n.wind * 180) / Math.PI + 90} 24 24)`);
  const dock = hud.querySelector<HTMLElement>('[data-act="dock"]');
  if (dock) {
    dock.hidden = !n.nearPort;
    if (n.nearPort) dock.textContent = `Dock at ${PLACES[n.nearPort]!.name}`;
  }
  for (const e of n.drain()) {
    if (e.type === "hit") audio.play("hit");
    else if (e.type === "sunk-serpent") {
      banner("Sea serpent driven off: +120 gold");
      commit({ ...game, inventory: { ...game.inventory, gold: game.inventory.gold + 120 } });
    } else if (e.type === "encounter") {
      game = { ...game, ship: { ...n.ship } };
      banner("A sea serpent!");
      startBattle(["serpent"], null, true);
      return;
    }
  }
}

function seaCommand(act: string): void {
  const n = naval;
  if (!n) return;
  if ((act === "port" || act === "starboard") && n.fire(act)) {
    audio.play("cannon");
    navigator.vibrate?.(15);
  }
  if (act === "dock" && n.nearPort) {
    const id = n.nearPort;
    commit({ ...game, ship: { ...n.ship }, location: id });
    enterPlace(id);
  }
}

// ---------- menu and title
const menu = new Menu(document.createElement("div"), {
  get state() { return naval ? { ...game, ship: { ...naval.ship } } : game; },
  commit(next) { commit(next); redress(); },
  load(next) {
    commit(next);
    menu.dispose();
    combat = null;
    enterPlace(next.location);
    banner("Save loaded");
  },
  close: () => closeMenu(),
  get muted() { return audio.muted; },
  setMuted: (m) => audio.setMuted(m),
  renderStats: () => engine.stats(),
});
const menuRoot = (menu as unknown as { root: HTMLElement }).root;
menuRoot.className = "modal";

function openMenu(tab?: Tab): void {
  if (mode !== "explore" && mode !== "sail") return;
  under = mode;
  mode = "menu";
  joy.classList.remove("on");
  marks.innerHTML = "";
  hud.innerHTML = "";
  hud.append(menuRoot);
  menu.open(tab);
}

function closeMenu(): void {
  menu.dispose();
  if (under === "sail") {
    mode = "sail";
    drawSea();
  } else enterPlaceKeepingPosition();
}

function enterPlaceKeepingPosition(): void {
  const p = actors[0]?.mesh.position.clone();
  enterPlace(game.location);
  if (p && diorama!.walkable(p.x, p.z)) {
    actors.forEach((a) => a.mesh.position.set(p.x, 0, p.z));
    trail = trail.map(() => [p.x, p.z]);
  }
}

async function title(): Promise<void> {
  const saved = await saves.load().catch(() => null);
  enterPlace("gate");
  clearMarks();
  mode = "title";
  joy.classList.remove("on");
  diorama!.focus.set(0, 3, -3);
  hud.innerHTML = `<div class="title"><h1>Dragonborn</h1><p>Realms of the Wyrm</p>
    ${saved ? `<button class="go" data-act="load">Continue (level ${saved.level})</button>` : ""}<button class="${saved ? "" : "go"}" data-act="new">New journey</button><button data-act="import">Import a save</button></div>`;
  hud.querySelector<HTMLElement>('[data-act="load"]')?.addEventListener("click", () => { game = saved!; audio.unlock(); enterPlace(game.location); });
  hud.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
}

function start(): void {
  audio.unlock();
  commit(newGame(Date.now() >>> 0));
  enterPlace("roost");
}

function button(act: string): void {
  if (mode === "title") {
    if (act === "new") start();
    if (act === "import") { enterPlace("roost"); openMenu("sync"); }
  } else if (mode === "explore") {
    if (act === "menu") openMenu();
    if (act === "leave") leaveDungeon();
  } else if (mode === "dialog") {
    if (act === "next") nextLine();
  } else if (mode === "battle") command(act);
  else if (mode === "result") {
    if (act === "continue") afterBattle();
  } else if (mode === "sail") {
    if (act === "menu") openMenu("map");
    else seaCommand(act);
  }
}

hud.addEventListener("click", (e) => {
  audio.unlock();
  const t = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (!t || menuRoot.contains(t)) return;
  if (t.dataset["choice"] !== undefined) return nextLine(Number(t.dataset["choice"]));
  if (t.dataset["target"] && combat) {
    combat.target = t.dataset["target"];
    return drawBattle();
  }
  if (t.dataset["act"]) {
    if (matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(15);
    button(t.dataset["act"]);
  }
});

controls.onButton = (b: Button) => {
  audio.unlock();
  if (mode === "menu") {
    if (b === "cancel" || b === "menu") closeMenu();
  } else if (mode === "explore") {
    if (b === "confirm" && near) interact(near);
    else if (b === "menu" && !dungeon) openMenu();
    else if (b === "cancel" && dungeon) leaveDungeon();
  } else if (mode === "dialog") {
    if (b === "confirm" && !hud.querySelector("[data-choice]")) nextLine();
    else if (b === "confirm") (document.activeElement as HTMLElement | null)?.click();
  } else if (mode === "battle") {
    command(b === "confirm" ? "skill" : b === "cancel" ? "defend" : b === "menu" ? "boost" : "attack");
  } else if (mode === "result") {
    if (b === "confirm") afterBattle();
  } else if (mode === "sail") {
    if (b === "confirm") seaCommand(naval?.nearPort ? "dock" : "starboard");
    else if (b === "alt" || b === "cancel") seaCommand("port");
    else openMenu("map");
  } else if (b === "confirm") (document.activeElement as HTMLElement | null)?.click();
};
// arrows move the focus in lists of choices
controls.onDirection = (x, y) => {
  if (mode !== "dialog" && mode !== "title" && mode !== "menu") return;
  const list = [...hud.querySelectorAll<HTMLElement>("button:not(:disabled)")];
  const i = list.indexOf(document.activeElement as HTMLElement);
  list[(i + (x + y > 0 ? 1 : -1) + list.length) % list.length]?.focus();
};

// ---------- loop
let last = 0, lastDt = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 15) return;
  const real = Math.min(0.05, (now - last) / 1000);
  last = now;
  let dt = real * speed;
  lastDt = real;
  frames++;
  controls.poll();
  if (freeze > 0) {
    freeze -= dt;
    dt = 0;
  }
  time += dt;
  for (let i = waits.length - 1; i >= 0; i--) if ((waits[i]!.left -= dt) <= 0) waits.splice(i, 1)[0]!.done();
  if (mode === "explore") explore(real);
  else if (mode === "sail") sail();
  actors.forEach((a) => a.update(dt));
  figures.forEach((f) => (f.board instanceof Actor ? f.board.update(dt) : f.board.frame(Math.floor(time * 5))));
  combat?.boards.forEach((b) => { if (!combat!.busy) b.frame(Math.floor(time * 6) % 6); });
  for (let i = live.length - 1; i >= 0; i--) if (!live[i]!.step(dt)) live.splice(i, 1)[0]!.dispose();
  engine.render(dt, time);
  if (mode === "explore") for (const f of figures) if (f.bubble) {
    const p = engine.project(f.board.mesh.position.clone().setY(f.npc.kind === "boss" ? 5.4 : 3.2));
    f.bubble.style.left = `${p.x}px`;
    f.bubble.style.top = `${p.y}px`;
  }
}

addEventListener("error", (e) => log("error", () => ({ message: e.message, at: `${e.filename}:${e.lineno}` })));
addEventListener("unhandledrejection", (e) => log("rejection", () => String(e.reason)));

// a hook for the test bot; release builds do not contain it
if (import.meta.env.DEV || import.meta.env.MODE === "test") {
  Object.assign(window, {
    __game: {
      snapshot: () => ({ mode, frames, game, stats: engine.stats(), battle: combat?.s.status ?? null, busy: combat?.busy ?? false, voices: audio.voices, lead: actors[0] ? { x: actors[0].mesh.position.x, z: actors[0].mesh.position.z } : null, ship: naval ? { ...naval.ship } : null }),
      speed: (n: number) => (speed = n),
      warp: (id: string, extra: Flag[] = [], level?: number) => {
        game = { ...game, flags: [...new Set([...game.flags, ...extra])] as GameState["flags"], level: level ?? game.level };
        combat = null;
        enterPlace(id);
      },
      place: (x: number, z: number) => { actors.forEach((a) => a.mesh.position.set(x, 0, z)); trail = trail.map(() => [x, z]); },
      sea: () => enterSea(),
      delve: (depth: number) => { run = { seed: 1234, depth, cleared: new Set(), x: 0, z: 0, from: game.location, fighting: null }; enterDungeon(true); },
      floor: () => dungeon && { chests: dungeon.chests.map((c) => ({ x: c.x, z: c.z, opened: c.opened })), monsters: dungeon.monsters.map((c) => ({ x: c.x, z: c.z })), stairs: dungeon.floor.stairs },
      calm: () => dungeon?.monsters.splice(0),
      fight: (foes: string[]) => startBattle(foes, null, false),
      effects: () => FX_IDS.length,
      loadEffect: (id: string) => loadFx(id).then((m) => m.meta.name),
    },
  });
}
if ("serviceWorker" in navigator && import.meta.env.PROD && !import.meta.env["VITE_SINGLE"]) {
  // the update prompt: a new version waits until the player is out of battle and taps it
  void import("./pwa").then((m) => m.register(() => mode === "explore")).catch(() => {});
}

void title().then(() => requestAnimationFrame(frame));
