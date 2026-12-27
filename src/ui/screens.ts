import qrcode from "qrcode-generator";
import { HEROES, hero } from "../data/characters";
import { ITEMS, MATERIALS, RARITIES, RECIPES, SLOTS } from "../data/items";
import { BRANCHES, BRANCH_NAMES, SKILLS, canUnlock, skillPoints, spentPoints } from "../data/skills";
import { PORTS } from "../data/sea";
import { PLACES } from "../data/places";
import { canCraft, canEquip, craft, equip, heroStats, itemOf, sell, sellValue, statText, upgrade, upgradeCost, type Inventory, type Item } from "../engine/items/LootCraftingSystem";
import { unlock, type GameState } from "../engine/state";
import { objective } from "../engine/story/DialogueEngine";
import { parsePayload, PeerLink, QR_LIMIT, toPayload } from "../engine/storage/SaveSyncManager";
import { diagnosticPackage, logging, setLogging } from "../core/log";
import { esc, paint } from "./art";

export type Tab = "party" | "skills" | "forge" | "map" | "sync" | "settings";
const TABS: [Tab, string][] = [["party", "Party"], ["skills", "Skills"], ["forge", "Forge"], ["map", "Map"], ["sync", "Save and sync"], ["settings", "Settings"]];

export interface Host {
  get state(): GameState;
  /** Apply a change and autosave. */
  commit(next: GameState): void;
  load(next: GameState): void;
  close(): void;
  muted: boolean;
  setMuted(m: boolean): void;
  renderStats(): unknown;
}

export class Menu {
  private tab: Tab = "party";
  private who = "kaelen";
  private node: string | null = null;
  private peer: PeerLink | null = null;
  private note = "";
  private camera: MediaStream | null = null;

  constructor(private readonly root: HTMLElement, private readonly host: Host) {}

  open(tab: Tab = this.tab): void {
    this.tab = tab;
    this.who = this.host.state.party.includes(this.who) ? this.who : this.host.state.party[0]!;
    this.note = "";
    this.draw();
  }
  dispose(): void {
    this.peer?.close();
    this.peer = null;
    this.stopCamera();
  }
  private stopCamera(): void {
    this.camera?.getTracks().forEach((t) => t.stop());
    this.camera = null;
  }

  private draw(): void {
    this.stopCamera();
    const s = this.host.state;
    this.root.innerHTML = `<div class="sheet panel" role="dialog" aria-label="Menu">
      <div class="row spread"><div class="row">${TABS.map(([id, name]) => `<button data-tab="${id}" class="${id === this.tab ? "go" : ""}">${name}</button>`).join("")}</div><button data-close aria-label="Close menu">Close</button></div>
      <p class="dim">${esc(objective(s.flags))} <span class="num">Lv ${s.level} · ${s.inventory.gold} gold</span></p>
      <div id="tab"></div></div>`;
    const body = this.root.querySelector<HTMLElement>("#tab")!;
    this.root.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => (b.onclick = () => this.open(b.dataset["tab"] as Tab)));
    this.root.querySelector<HTMLElement>("[data-close]")!.onclick = () => this.host.close();
    this[this.tab](body);
    paint(body);
  }

  private who_(body: HTMLElement, ids: readonly string[]): void {
    body.querySelectorAll<HTMLElement>("[data-who]").forEach((b) => (b.onclick = () => { this.who = b.dataset["who"]!; this.node = null; this.draw(); }));
    void ids;
  }

  private party(body: HTMLElement): void {
    const s = this.host.state, inv = s.inventory as Inventory;
    const st = heroStats(this.who, s.level, inv, s.skills), h = hero(this.who);
    const worn = inv.equipped[this.who] ?? {};
    body.innerHTML = `<div class="row" style="justify-content:center"><i data-figure="${this.who}" class="doll"></i></div><div class="grid">${HEROES.map((x) => `<button class="card" data-pick="${x.id}" aria-pressed="${s.party.includes(x.id)}"><i data-face="${x.id}" class="diamond"></i><span><b>${x.name.replace("Prof. ", "")}</b><small class="dim">${x.weapon} · ${x.element}</small></span></button>`).join("")}</div>
      <div class="panel"><h3>${h.name}, ${h.title}</h3><p class="dim">Passive: ${h.passive}. Ultimate: ${h.ult}. Breaks: ${h.tags.join(", ")}.</p>
      <p class="num">HP ${st.hp} · ATK ${st.atk} · MAG ${st.mag} · DEF ${st.def} · RES ${st.res} · SPD ${st.spd}</p>
      <div class="row">${SLOTS.map((slot) => {
        const options = [...new Set(inv.items)].map(itemOf).filter((i): i is Item => !!i && i.slot === slot && canEquip(this.who, i));
        return `<label>${slot} <select data-slot="${slot}"><option value="">none</option>${options.map((i) => `<option value="${i.code}" ${worn[slot] === i.code ? "selected" : ""}>${i.name} (${statText(i)})</option>`).join("")}</select></label>`;
      }).join("")}</div></div>
      <p class="dim">Tap a hero to view them. Tap a party member again to bench them; up to four fight.</p>`;
    body.querySelectorAll<HTMLElement>("[data-pick]").forEach((b) => (b.onclick = () => {
      const id = b.dataset["pick"]!, inParty = s.party.includes(id);
      if (this.who !== id) { this.who = id; if (!inParty && s.party.length < 4) this.host.commit({ ...s, party: [...s.party, id] }); }
      else if (inParty && s.party.length > 1) this.host.commit({ ...s, party: s.party.filter((p) => p !== id) });
      else if (!inParty && s.party.length < 4) this.host.commit({ ...s, party: [...s.party, id] });
      this.draw();
    }));
    body.querySelectorAll<HTMLSelectElement>("select[data-slot]").forEach((sel) => (sel.onchange = () => {
      const inventory = structuredClone(inv);
      if (!sel.value) delete inventory.equipped[this.who]?.[sel.dataset["slot"] as (typeof SLOTS)[number]];
      this.host.commit({ ...s, inventory: sel.value ? equip(inventory, this.who, sel.value) : inventory });
      this.draw();
    }));
  }

  /** The skill tree as a constellation: one strand per branch. */
  private skills(body: HTMLElement): void {
    const s = this.host.state;
    const nodes = SKILLS.filter((n) => n.hero === this.who);
    const at = (branch: number, tier: number) => ({ x: 50 + tier * 90, y: 60 + branch * 90 + Math.sin(tier * 2.1 + branch) * 24 });
    const sel = nodes.find((n) => n.id === this.node);
    body.innerHTML = `<div class="row">${s.party.map((id) => `<button data-who="${id}" class="${id === this.who ? "go" : ""}">${hero(id).name.replace("Prof. ", "").split(" ")[0]}</button>`).join("")}<span class="num">Points ${skillPoints(s.level) - spentPoints(s.skills, this.who)}</span></div>
      <svg class="stars" viewBox="0 0 740 330">${BRANCHES.map((b, bi) => {
        const own = nodes.filter((n) => n.branch === b);
        return `<text x="16" y="${22 + bi * 100}">${BRANCH_NAMES[b]}</text>` + own.map((n, i) => {
          const p = at(bi, i), q = at(bi, i - 1);
          return (i ? `<line x1="${q.x}" y1="${q.y}" x2="${p.x}" y2="${p.y}" class="${s.skills.includes(n.id) ? "on" : ""}"/>` : "");
        }).join("") + own.map((n, i) => {
          const p = at(bi, i);
          return `<circle cx="${p.x}" cy="${p.y}" r="${i === 7 ? 16 : 11}" data-node="${n.id}" tabindex="0" role="button" aria-label="${n.name}" class="${s.skills.includes(n.id) ? "own" : canUnlock(s.skills, n, s.level) ? "can" : ""} ${n.id === this.node ? "sel" : ""}"/>`;
        }).join("");
      }).join("")}</svg>
      <div class="panel row spread">${sel ? `<span><b>${sel.name}</b><br><span class="dim">${sel.desc} · cost ${sel.cost}</span></span><button data-learn class="go" ${canUnlock(s.skills, sel, s.level) ? "" : "disabled"}>${s.skills.includes(sel.id) ? "Learned" : "Learn"}</button>` : `<span class="dim">Tap a star to read it.</span>`}</div>`;
    this.who_(body, s.party);
    body.querySelectorAll<SVGElement>("[data-node]").forEach((c) => {
      const pick = () => { this.node = c.getAttribute("data-node"); this.draw(); };
      c.addEventListener("click", pick);
      c.addEventListener("keydown", (e) => { if (e.key === "Enter") pick(); });
    });
    const learn = body.querySelector<HTMLElement>("[data-learn]");
    if (learn && sel) learn.onclick = () => { this.host.commit(unlock(s, sel.id)); this.draw(); };
  }

  private forge(body: HTMLElement): void {
    const s = this.host.state, inv = s.inventory as Inventory;
    body.innerHTML = `<p class="num">${MATERIALS.map((m) => `${m} ${inv.materials[m] ?? 0}`).join(" · ")}</p>
      <h3>Upgrade your gear</h3><div class="grid">${inv.items.map((code) => {
        const i = itemOf(code)!, cost = upgradeCost(code);
        const wearer = Object.entries(inv.equipped).find(([, slots]) => Object.values(slots).includes(code))?.[0];
        const can = cost && inv.gold >= cost.gold && (!cost.material || (inv.materials[cost.material] ?? 0) >= 1);
        return `<div class="panel"><h3 style="color:${RARITIES[i.rarity]!.color}">${i.name}</h3><p class="dim">${statText(i)}${wearer ? ` · worn by ${hero(wearer).name.split(" ")[0]}` : ""}</p>
          <div class="row">${cost ? `<button data-up="${code}" ${can ? "" : "disabled"}>+${i.upgrade + 1}: ${cost.gold}g${cost.material ? ` and 1 ${cost.material}` : ""}</button>` : `<span class="dim">Fully upgraded</span>`}${wearer ? "" : `<button data-sell="${code}">Sell ${sellValue(i)}g</button>`}</div></div>`;
      }).join("")}</div>
      <h3>Dragon Forge</h3><div class="grid">${RECIPES.map((r) => {
        const item = ITEMS[r.item]!;
        return `<div class="panel"><h3>${item.name}</h3><p class="dim">Tier ${item.tier} ${item.slot}. ${Object.entries(item.stats).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(" ")}</p><p class="num">${Object.entries(r.cost).map(([m, n]) => `${n} ${m}`).join(", ")} · ${r.gold}g</p><button data-craft="${r.item}" class="go" ${canCraft(inv, r.item) ? "" : "disabled"}>${inv.items.includes(r.item) ? "Forge another" : "Forge"}</button></div>`;
      }).join("")}</div>`;
    body.querySelectorAll<HTMLElement>("[data-up]").forEach((b) => (b.onclick = () => { this.host.commit({ ...s, inventory: upgrade(inv, b.dataset["up"]!) }); this.draw(); }));
    body.querySelectorAll<HTMLElement>("[data-sell]").forEach((b) => (b.onclick = () => { this.host.commit({ ...s, inventory: sell(inv, b.dataset["sell"]!) }); this.draw(); }));
    body.querySelectorAll<HTMLElement>("[data-craft]").forEach((b) => (b.onclick = () => { this.host.commit({ ...s, inventory: craft(inv, b.dataset["craft"]!) }); this.draw(); }));
  }

  private map(body: HTMLElement): void {
    const s = this.host.state;
    const xy = (x: number, z: number) => ({ x: 400 + x * 6, y: 250 + z * 3.6 });
    const ship = xy(s.ship.x, s.ship.z);
    body.innerHTML = `<svg class="map" viewBox="0 0 800 460" role="img" aria-label="World map of Aethelgard">
      <rect width="800" height="460" fill="#d9c394"/><rect x="14" y="14" width="772" height="432" fill="#9db6b4" stroke="#6b4a24" stroke-width="3"/>
      ${PORTS.map((p) => { const c = xy(p.x, p.z); return `<path d="M${c.x - 62} ${c.y - 6}q20 -46 66 -36t58 30q-4 30 -62 30t-62 -24z" fill="#cdb27c" stroke="#8a6a3a" stroke-width="2"/><circle cx="${c.x}" cy="${c.y}" r="6" fill="#0b8f9c"/><text x="${c.x}" y="${c.y - 16}" text-anchor="middle">${PLACES[p.id]!.name}</text>`; }).join("")}
      <path d="M${ship.x - 12} ${ship.y}h24l-6 9h-12zM${ship.x} ${ship.y - 20}l11 17h-11z" fill="#8f2f2a"/>
      <text x="160" y="34" text-anchor="middle">World Map of Aethelgard</text></svg>
      <p class="dim">The red ship marks where the Wyrmwing lies.</p>`;
  }

  private sync(body: HTMLElement): void {
    const s = this.host.state, code = toPayload(s);
    let qr = "";
    if (code.length <= QR_LIMIT) {
      const q = qrcode(0, "L");
      q.addData(code);
      q.make();
      qr = `<img class="qr" alt="Save code as a QR image" src="${q.createDataURL(4, 8)}">`;
    }
    body.innerHTML = `<div class="row" style="align-items:flex-start">${qr || `<p class="dim">This save is too large for one QR code. Use copy and paste.</p>`}
      <div style="flex:1;min-width:220px;display:grid;gap:8px"><textarea id="out" readonly aria-label="Your save code">${code}</textarea>
      <div class="row"><button data-copy class="go">Copy save code</button></div>
      <textarea id="in" placeholder="Paste a save code here" aria-label="Save code to import"></textarea>
      <div class="row"><button data-import>Import</button><button data-scan>Scan with camera</button><label class="row">QR image <input type="file" accept="image/*" data-file></label></div></div></div>
      <video hidden playsinline muted class="qr"></video>
      <div class="panel"><h3>Direct transfer (same Wi-Fi)</h3><p class="dim">No server: each device pastes the other's link code once.</p>
      <div class="row"><button data-offer>1. Make link code</button><button data-accept>2. Use pasted link code</button><button data-send>3. Send my save</button></div></div>
      <p role="status" id="note">${esc(this.note)}</p>`;
    const input = body.querySelector<HTMLTextAreaElement>("#in")!, out = body.querySelector<HTMLTextAreaElement>("#out")!;
    const say = (t: string) => { this.note = t; body.querySelector("#note")!.textContent = t; };
    const take = (payload: string) => {
      const r = parsePayload(payload.trim());
      if (!r.ok) return say(r.error);
      const when = (t: number) => (t ? new Date(t).toLocaleString() : "never saved");
      // show both times and ask before replacing
      say(`Incoming: level ${r.state.level}, ${when(r.state.savedAt)}. Current: level ${s.level}, ${when(s.savedAt)}.`);
      const yes = document.createElement("button");
      yes.className = "go";
      yes.textContent = "Replace my save";
      yes.onclick = () => this.host.load(r.state);
      body.querySelector("#note")!.append(" ", yes);
    };
    body.querySelector<HTMLElement>("[data-copy]")!.onclick = async () => {
      try { await navigator.clipboard.writeText(code); say("Copied."); } catch { out.select(); say("Selected. Copy it with your keyboard."); }
    };
    body.querySelector<HTMLElement>("[data-import]")!.onclick = () => take(input.value);
    body.querySelector<HTMLInputElement>("[data-file]")!.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const bmp = await createImageBitmap(file);
      const read = await readQr(bmp, bmp.width, bmp.height);
      if (read) take(read);
      else say("No QR code found in that image.");
    };
    body.querySelector<HTMLElement>("[data-scan]")!.onclick = async () => {
      const video = body.querySelector("video")!;
      try {
        this.camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      } catch {
        return say("The camera is not available here. Paste the code instead.");
      }
      video.srcObject = this.camera;
      video.hidden = false;
      await video.play();
      const tick = async () => {
        if (!this.camera || !video.isConnected) return this.stopCamera();
        const read = video.videoWidth ? await readQr(video, video.videoWidth, video.videoHeight) : null;
        if (read) { this.stopCamera(); video.hidden = true; take(read); } else setTimeout(() => void tick(), 250);
      };
      void tick();
    };
    const link = () => {
      this.peer?.close();
      this.peer = new PeerLink();
      this.peer.onState = (open) => say(open ? "Devices linked." : "Link closed.");
      this.peer.onPayload = take;
      return this.peer;
    };
    body.querySelector<HTMLElement>("[data-offer]")!.onclick = async () => {
      try { out.value = await link().offer(); say("Copy this link code to the other device, then paste its answer below."); } catch { say("Direct transfer is not available here."); }
    };
    body.querySelector<HTMLElement>("[data-accept]")!.onclick = async () => {
      try {
        const peer = this.peer ?? link();
        const answer = await peer.accept(input.value);
        if (answer) { out.value = answer; say("Copy this answer back to the first device."); }
      } catch { say("That is not a link code."); }
    };
    body.querySelector<HTMLElement>("[data-send]")!.onclick = () => say(this.peer?.send(code) ? "Save sent." : "Link the devices first.");
  }

  private settings(body: HTMLElement): void {
    body.innerHTML = `<div class="row"><button data-mute>${this.host.muted ? "Turn sound on" : "Turn sound off"}</button>
      <button data-log>${logging() ? "Stop logging" : "Start logging"}</button><button data-export>Export diagnostics</button></div>
      <p class="dim">Controls: WASD or arrows move. Z or Space confirms. X goes back. C opens this menu. V fires the port cannons.</p>
      <p class="dim">Pixel effects by patch-gg/pixelfx (MIT). Rendering by three.js (MIT).</p>`;
    body.querySelector<HTMLElement>("[data-mute]")!.onclick = () => { this.host.setMuted(!this.host.muted); this.draw(); };
    body.querySelector<HTMLElement>("[data-log]")!.onclick = () => { setLogging(!logging()); this.draw(); };
    body.querySelector<HTMLElement>("[data-export]")!.onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([diagnosticPackage(this.host.state, this.host.renderStats())], { type: "text/plain" }));
      a.download = "dragonborn-diagnostics.txt";
      a.click();
      URL.revokeObjectURL(a.href);
    };
  }
}

async function readQr(source: CanvasImageSource, w: number, h: number): Promise<string | null> {
  const { default: jsQR } = await import("jsqr");
  const k = Math.min(1, 1000 / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(source, 0, 0, c.width, c.height);
  return jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data ?? null;
}
