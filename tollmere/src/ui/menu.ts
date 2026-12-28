import qrcode from "qrcode-generator";
import { BALANCE, ELEMENTS, type Stat } from "../data/balance";
import { curveAt, HEROES, hero } from "../data/heroes";
import { move } from "../data/moves";
import { OUTFITS, outfit, TRINKETS } from "../data/outfits";
import { knownMoves, SPECIES, species, TREATS } from "../data/strays";
import { canEvolve, deeds, heroStats, setTeam, swapHero, toggleMove, wearOutfit, wearTrinket, type GameState, type OwnedStray } from "../engine/state";
import { parsePayload, toPayload } from "../engine/storage/SaveSyncManager";
import { diagnosticPackage, logging, setLogging } from "../core/log";
import { dressAll, esc, icon, paint } from "./art";

export type Tab = "strays" | "party" | "clothes" | "book" | "save" | "settings";
const TABS: [Tab, string][] = [["strays", "Strays"], ["party", "Party"], ["clothes", "Clothes"], ["book", "Field book"], ["save", "Save"], ["settings", "Settings"]];
const STATS: [Stat, string][] = [["hp", "HP"], ["power", "Power"], ["focus", "Focus"], ["guard", "Guard"], ["ward", "Ward"], ["pace", "Pace"]];
export interface Host { state: GameState; commit(s: GameState): void; load(s: GameState): void; close(): void; evolve(uid: number): void; muted: boolean; setMuted(m: boolean): void; stats(): unknown; }

const bar = (x: number, max: number, cls = "") => `<span class="bar ${cls}"><i style="transform:scaleX(${Math.min(1, x / max)})"></i></span>`;
const table = (s: Record<Stat, number>) => `<div class="stats">${STATS.map(([k, n]) => `<span><span>${n}</span><b class="num">${s[k]}</b></span>`).join("")}</div>`;
export const moveRow = (id: string): string => { const m = move(id); return `${icon(m.discipline)}${m.element ? icon(m.element) : "<span></span>"}<span>${m.name}<small>${m.text}</small></span><span class="num">${m.cost ? `${m.cost} FP` : "Free"}</span>`; };

export class Menu {
  readonly root = document.createElement("div");
  private tab: Tab = "strays";
  private uid = 0;
  private who = "";
  private note = "";
  constructor(private readonly host: Host) {
    this.root.className = "modal";
  }
  open(tab?: Tab): void {
    if (tab) this.tab = tab;
    this.note = "";
    this.draw();
    this.root.querySelector<HTMLElement>("[aria-selected=true]")?.focus({ preventScroll: true });
  }
  private on(sel: string, fn: (v: string, e: HTMLElement) => void): void {
    this.root.querySelectorAll<HTMLElement>(`[data-${sel}]`).forEach((e) => (e.onclick = () => fn(e.dataset[sel]!, e)));
  }
  /** On a narrow screen the details sit under the list, so bring them up after a pick. */
  private reveal(): void {
    if (matchMedia("(max-width: 700px)").matches) this.root.querySelector(".detail")?.scrollIntoView({ block: "start" });
  }
  private set(s: GameState): void {
    this.host.commit(s);
    this.draw();
  }
  private draw(): void {
    const keep = this.root.querySelector(".body")?.scrollTop ?? 0, at = document.activeElement as HTMLElement | null, key = at && this.root.contains(at) ? at.id : "";
    dressAll(this.host.state.wears);
    this.root.innerHTML = `<div class="sheet panel menu" role="dialog" aria-label="Menu"><div class="tabs" role="tablist">${TABS.map(([id, n]) => `<button role="tab" id="tab-${id}" data-tab="${id}" aria-selected="${id === this.tab}">${n}</button>`).join("")}<button class="close" data-close="1">Close</button></div><div class="body" style="overflow:auto;touch-action:pan-y"></div></div>`;
    const body = this.root.querySelector<HTMLElement>(".body")!;
    this[this.tab](body);
    paint(this.root);
    // redrawing must not lose the keyboard's place
    body.querySelectorAll("button").forEach((b, i) => (b.id ||= `b-${this.tab}-${i}`));
    body.scrollTop = keep;
    if (key) document.getElementById(key)?.focus({ preventScroll: true });
    this.on("tab", (t) => { this.tab = t as Tab; this.draw(); this.root.querySelector(".body")!.scrollTop = 0; });
    this.on("close", () => this.host.close());
    this.root.querySelector(".tabs [aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }

  private strays(body: HTMLElement): void {
    const s = this.host.state, d = deeds(s), order = [...s.strays].sort((a, b) => (s.team.indexOf(a.uid) + 99 * +!s.team.includes(a.uid)) - (s.team.indexOf(b.uid) + 99 * +!s.team.includes(b.uid)));
    if (!order.length) return void (body.innerHTML = `<p>No strays yet. Talk to Tansy in the Kettle Court.</p>`);
    const x = order.find((o) => o.uid === this.uid) ?? order[0]!, kind = species(x.species), at = s.team.indexOf(x.uid);
    this.uid = x.uid;
    const place = (o: OwnedStray) => { const i = s.team.indexOf(o.uid); return i === 0 ? "At your side" : i > 0 ? "On the team" : "Resting"; };
    body.innerHTML = `<div class="split"><div class="list">${order.map((o) => `<button id="stray-${o.uid}" data-pick="${o.uid}" aria-pressed="${o === x}"><i data-stray="${o.species}:${o.wears}"></i><span><b>${species(o.species).name}</b><br><span class="dim small">${place(o)}</span></span><span class="num">Lv ${o.level}</span></button>`).join("")}</div>
      <div class="detail"><div class="hero-art"><i data-stray="${x.species}:${x.wears}"></i><div class="stack" style="flex:1;min-width:240px"><h2>${kind.name}</h2><p>${icon(kind.discipline)} ${kind.discipline} &nbsp; ${icon(kind.element)} ${kind.element}</p><p class="dim">${kind.note}</p>
      <span class="num">Level ${x.level} · ${x.level >= BALANCE.maxLevel ? "highest level" : `${x.xp}/${BALANCE.xpToNext(x.level)} XP`}</span>${bar(x.xp, BALANCE.xpToNext(x.level), "xp")}
      ${kind.evolves ? (canEvolve(x) ? `<button class="go" data-evolve="${x.uid}">Evolve into ${species(kind.evolves.to).name}</button>` : `<p class="small dim">Ready to evolve at level ${kind.evolves.at}</p>`) : `<p class="small dim">Fully grown</p>`}</div></div>
      <div class="row">${at !== 0 ? `<button data-team="lead">Walk beside me</button>` : ""}${at < 0 && s.team.length < BALANCE.teamSize ? `<button data-team="add">Join the team</button>` : ""}${at >= 0 && s.team.length > 1 ? `<button data-team="rest">Rest</button>` : ""}</div>
      ${table(curveAt(kind.curve, x.level))}
      <h3>Abilities <span class="num dim">${x.moves.length}/${BALANCE.movesHeld}</span></h3><div class="moves">${knownMoves(x.species, x.level).map((m) => `<button data-move="${m}" aria-pressed="${x.moves.includes(m as never)}">${moveRow(m)}</button>`).join("")}</div>
      ${kind.learns.filter(([l]) => l > x.level).slice(0, 1).map(([l, m]) => `<p class="small dim">Learns ${move(m).name} at level ${l}</p>`).join("")}
      <h3>Something to wear</h3><div class="wardrobe">${TRINKETS.map((t) => { const open = t.open(d); return `<button data-trinket="${t.id}" aria-pressed="${x.wears === t.id}" ${open ? "" : "disabled"}><i class="st" data-stray="${x.species}:${t.id}"></i><b>${t.name}</b><span class="small dim">${open ? "" : t.how}</span></button>`; }).join("")}</div></div></div>`;
    this.on("pick", (v) => { this.uid = Number(v); this.draw(); this.reveal(); });
    this.on("team", (v) => this.set(setTeam(s, x.uid, v as "lead" | "add" | "rest")));
    this.on("move", (v) => this.set(toggleMove(s, x.uid, v)));
    this.on("trinket", (v) => this.set(wearTrinket(s, x.uid, v)));
    this.on("evolve", () => this.host.evolve(x.uid));
  }

  private party(body: HTMLElement): void {
    const s = this.host.state, pick = HEROES.find((h) => h.id === this.who) ?? hero(s.party[0]!), slot = s.party.indexOf(pick.id);
    this.who = pick.id;
    const rows = [...s.party.map(hero), ...HEROES.filter((h) => !s.party.includes(h.id))];
    body.innerHTML = `<div class="split"><div class="list">${rows.map((h, i) => `${i === 4 ? `<h3 style="margin-top:12px">At the castle</h3>` : ""}<button id="hero-${h.id}" data-pick="${h.id}" aria-pressed="${h === pick}"><i data-face="${h.id}"></i><span><b>${h.name}</b><br><span class="dim small">${h.role}</span></span><span>${icon(h.element)}</span></button>`).join("")}</div>
      <div class="detail"><div class="hero-art"><i data-figure="${pick.id}"></i><div class="stack" style="flex:1;min-width:240px"><h2>${pick.name}</h2><p class="dim">${pick.role}</p><p>${icon(pick.start)} ${pick.start} &nbsp; ${icon(pick.element)} ${pick.element}</p><span class="num">Level ${s.level} · ${s.level >= BALANCE.maxLevel ? "highest level" : `${s.xp}/${BALANCE.xpToNext(s.level)} XP`}</span>${bar(s.xp, BALANCE.xpToNext(s.level), "xp")}</div></div>
      ${slot < 0 ? `<div class="row"><span>Take the place of</span>${s.party.map((id, i) => `<button data-swap="${i}">${hero(id).name.split(" ")[0]}</button>`).join("")}</div>` : slot > 0 ? `<div class="row"><button data-swap="0">Lead the party</button></div>` : ""}
      ${table(heroStats(s, pick.id))}<h3>Spells</h3><ul class="book" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${[...pick.spells, pick.ultimate].map((m) => `<li><b>${icon(m.discipline)} ${m.element ? icon(m.element) : ""} ${m.name}</b><span class="small dim">${m.text}</span><span class="num">${m === pick.ultimate ? "3 breath" : `${m.cost} FP`}</span></li>`).join("")}</ul></div></div>`;
    this.on("pick", (v) => { this.who = v; this.draw(); this.reveal(); });
    this.on("swap", (v) => this.set(swapHero(s, Number(v), pick.id)));
  }

  private clothes(body: HTMLElement): void {
    const s = this.host.state, d = deeds(s), id = HEROES.some((h) => h.id === this.who) ? this.who : s.party[0]!, now = outfit(s.wears[id as keyof GameState["wears"]]).id;
    body.innerHTML = `<div class="detail"><div class="row">${[...s.party, ...HEROES.map((h) => h.id).filter((h) => !s.party.includes(h as never))].map((h) => `<button id="wear-${h}" data-pick="${h}" class="${h === id ? "go" : ""}" aria-pressed="${h === id}">${hero(h).name.split(" ")[0]}</button>`).join("")}</div>
      <div class="wardrobe">${OUTFITS.map((o) => { const open = o.open(d); return `<button data-wear="${o.id}" aria-pressed="${o.id === now}" ${open ? "" : "disabled"}><i data-try="${id}:${o.id}"></i><b>${o.name}</b><span class="small dim">${open ? (o.perk ? `${STATS.find(([k]) => k === o.perk![0])![1]} +${Math.round(o.perk[1] * 100)}%` : "No bonus") : o.how}</span></button>`; }).join("")}</div></div>`;
    this.on("pick", (v) => { this.who = v; this.draw(); });
    this.on("wear", (v) => this.set(wearOutfit(s, id, v)));
  }

  private book(body: HTMLElement): void {
    const s = this.host.state, own = new Set(s.strays.map((x) => x.species));
    body.innerHTML = `<div class="stack"><p class="num">${s.met.length} of ${SPECIES.length} met · treats: ${ELEMENTS.map((e) => `${TREATS[e].toLowerCase()} ${s.treats[e]}`).join(", ")}</p><ul class="book">${SPECIES.map((k) => { const seen = s.met.includes(k.id); return `<li><i ${seen ? "data-stray" : "data-shade"}="${k.id}"></i><b>${seen ? k.name : "Not met"}</b>${seen ? `<span>${icon(k.discipline)} ${k.discipline} &nbsp; ${icon(k.element)} ${k.element}</span><span class="small dim">Sounds like ${k.sound}. ${own.has(k.id) ? "With you." : ""}</span>` : `<span class="small dim">${k.home ? `Lives in ${k.home === "sands" ? "the Low Sands" : "the Undercroft"}` : k.stage ? "Someone's next shape" : "Waits by the door"}</span>`}</li>`; }).join("")}</ul></div>`;
  }

  private save(body: HTMLElement): void {
    const s = this.host.state, code = toPayload(s);
    let qr = "";
    try { const q = qrcode(0, "L"); q.addData(code); q.make(); qr = `<img class="qr" alt="Your save as a QR code" src="${q.createDataURL(3, 6)}">`; } catch { qr = ""; }
    body.innerHTML = `<div class="split"><div class="stack">${qr || `<p class="dim">This save is too big for one QR code. Copy the code instead.</p>`}<p class="small dim">The game saves on this device by itself. To move to another device, copy the code or scan it with that device's camera, then paste it there.</p></div>
      <div class="stack"><label for="out">Your save code</label><textarea id="out" readonly>${code}</textarea><div class="row"><button class="go" data-copy="1">Copy code</button></div><label for="in">Code from another device</label><textarea id="in"></textarea><div class="row"><button data-import="1">Load this code</button></div><div id="note" role="status">${esc(this.note)}</div></div></div>`;
    const say = (t: string) => { this.note = t; body.querySelector("#note")!.textContent = t; }, out = body.querySelector<HTMLTextAreaElement>("#out")!;
    this.on("copy", () => void navigator.clipboard?.writeText(code).then(() => say("Copied."), () => { out.select(); say("Selected. Copy it with your keyboard."); }));
    this.on("import", () => {
      const r = parsePayload(body.querySelector<HTMLTextAreaElement>("#in")!.value.trim());
      if (!r.ok) return say(r.error);
      say(`That save is level ${r.state.level} with ${r.state.strays.length} strays. Yours is level ${s.level} with ${s.strays.length}.`);
      const yes = document.createElement("button");
      yes.className = "go";
      yes.textContent = "Replace my save";
      yes.onclick = () => this.host.load(r.state);
      body.querySelector("#note")!.append(document.createElement("br"), yes);
    });
  }

  private settings(body: HTMLElement): void {
    body.innerHTML = `<div class="detail"><div class="row"><button data-mute="1">${this.host.muted ? "Turn sound on" : "Turn sound off"}</button><button data-log="1">${logging() ? "Stop diagnostic log" : "Start diagnostic log"}</button><button data-export="1">Export diagnostic package</button></div>
      <dl class="stack"><div><dt><b>Move</b></dt><dd>WASD, arrow keys, or the stick on a touch screen</dd></div><div><dt><b>Talk, choose, cast</b></dt><dd>Z, Space or Enter</dd></div><div><dt><b>Back, guard, dive</b></dt><dd>X or Escape</dd></div><div><dt><b>Menu, breath</b></dt><dd>C</dd></div><div><dt><b>Offer a treat, land</b></dt><dd>V</dd></div></dl>
      <p class="small dim">Spell effects come from pixelfx by Patch (MIT). Rendering is three.js (MIT). Fonts are under the SIL Open Font License.</p></div>`;
    this.on("mute", () => { this.host.setMuted(!this.host.muted); this.draw(); });
    this.on("log", () => { setLogging(!logging()); this.draw(); });
    this.on("export", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([diagnosticPackage(this.host.state, this.host.stats())], { type: "text/plain" }));
      a.download = "tollmere-diagnostics.txt";
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }
}
