import { createStore, get, set } from "idb-keyval";
import { SaveSchema, SCHEMA_VERSION, type GameState } from "../state";

export const MAX_PAYLOAD = 64_000;
export const QR_LIMIT = 2953;
const PREFIX = "DRB1.";

export interface Store {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

/** IndexedDB, or memory where storage is blocked (sandboxed frames, private windows). */
export function defaultStore(): Store & { persistent: boolean } {
  const mem = new Map<string, unknown>();
  let db: ReturnType<typeof createStore> | null = null;
  try {
    if (typeof indexedDB !== "undefined") db = createStore("dragonborn", "saves");
  } catch {
    db = null;
  }
  const self = {
    persistent: !!db,
    async get(k: string) {
      if (db) try { return await get(k, db); } catch { self.persistent = false; db = null; }
      return mem.get(k);
    },
    async set(k: string, v: unknown) {
      mem.set(k, v);
      if (db) try { await set(k, v, db); } catch { self.persistent = false; db = null; }
    },
  };
  return self;
}

export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

export type ImportResult = { ok: true; state: GameState } | { ok: false; error: string };

/** The one door for outside data: size, checksum, then schema (AC-P2, AC-P5). */
export function parsePayload(payload: string): ImportResult {
  if (payload.length > MAX_PAYLOAD) return { ok: false, error: "The code is too large to be a save." };
  const [head, sum, body] = [payload.slice(0, PREFIX.length), payload.slice(PREFIX.length, PREFIX.length + 8), payload.slice(PREFIX.length + 9)];
  if (head !== PREFIX) return { ok: false, error: "This is not a Dragonborn save code." };
  if (checksum(body) !== sum) return { ok: false, error: "The code is damaged. Copy all of it and try again." };
  try {
    const json: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body), (c) => c.charCodeAt(0))));
    return parseSave(json);
  } catch {
    return { ok: false, error: "The code is damaged. Copy all of it and try again." };
  }
}

export function parseSave(json: unknown): ImportResult {
  const version = typeof json === "object" && json && "schemaVersion" in json ? json.schemaVersion : 0;
  // v1 had no chests or dungeon
  if (version === 1) return parseSave({ ...(json as object), schemaVersion: 2, opened: [], deepest: 0 });
  if (typeof version === "number" && version > SCHEMA_VERSION) return { ok: false, error: "This save is from a newer version of the game." };
  const r = SaveSchema.safeParse(json);
  return r.success ? { ok: true, state: r.data } : { ok: false, error: "This save does not match the game's format." };
}

export function toPayload(state: GameState): string {
  const body = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(state))));
  return `${PREFIX}${checksum(body)}.${body}`;
}

export class SaveSyncManager {
  constructor(private readonly store: Store = defaultStore()) {}

  /** Write to the oldest of three slots, verify it, then move the pointer. */
  async save(state: GameState, slot = "auto"): Promise<void> {
    const head = Number((await this.store.get(`${slot}.head`)) ?? -1);
    const nextHead = (head + 1) % 3;
    const record = { ...state, savedAt: Date.now() };
    await this.store.set(`${slot}.${nextHead}`, record);
    if (parseSave(await this.store.get(`${slot}.${nextHead}`)).ok) await this.store.set(`${slot}.head`, nextHead);
  }

  /** The newest record that parses; a corrupt one falls back to the one before. */
  async load(slot = "auto"): Promise<GameState | null> {
    const head = Number((await this.store.get(`${slot}.head`)) ?? -1);
    if (head < 0) return null;
    for (let i = 0; i < 3; i++) {
      const r = parseSave(await this.store.get(`${slot}.${(head - i + 3) % 3}`));
      if (r.ok) return r.state;
    }
    return null;
  }
}

/** WebRTC with no server: offer and answer are carried by hand. Same network only. */
export class PeerLink {
  private readonly pc = new RTCPeerConnection();
  private channel: RTCDataChannel | null = null;
  onPayload: (payload: string) => void = () => {};
  onState: (open: boolean) => void = () => {};

  constructor() {
    this.pc.ondatachannel = (e) => this.bind(e.channel);
  }
  private bind(c: RTCDataChannel): void {
    this.channel = c;
    c.onopen = () => this.onState(true);
    c.onclose = () => this.onState(false);
    c.onmessage = (e: MessageEvent<unknown>) => {
      if (typeof e.data === "string" && e.data.length <= MAX_PAYLOAD) this.onPayload(e.data);
    };
  }
  private async gathered(): Promise<string> {
    if (this.pc.iceGatheringState !== "complete")
      await new Promise<void>((done) => {
        const timer = setTimeout(done, 2000);
        this.pc.addEventListener("icegatheringstatechange", () => {
          if (this.pc.iceGatheringState === "complete") { clearTimeout(timer); done(); }
        });
      });
    return btoa(JSON.stringify(this.pc.localDescription));
  }
  async offer(): Promise<string> {
    this.bind(this.pc.createDataChannel("save"));
    await this.pc.setLocalDescription(await this.pc.createOffer());
    return this.gathered();
  }
  async accept(code: string): Promise<string | null> {
    if (code.length > MAX_PAYLOAD) throw new Error("Code too large");
    const d: unknown = JSON.parse(atob(code.trim()));
    if (typeof d !== "object" || !d || !("type" in d) || !("sdp" in d) || typeof d.sdp !== "string" || (d.type !== "offer" && d.type !== "answer")) throw new Error("Not a link code");
    await this.pc.setRemoteDescription({ type: d.type, sdp: d.sdp });
    if (d.type !== "offer") return null;
    await this.pc.setLocalDescription(await this.pc.createAnswer());
    return this.gathered();
  }
  send(payload: string): boolean {
    if (this.channel?.readyState !== "open") return false;
    this.channel.send(payload);
    return true;
  }
  close(): void {
    this.channel?.close();
    this.pc.close();
  }
}
