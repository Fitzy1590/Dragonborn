import { int, next, rng } from "../../core/rng";

export interface Cell { x: number; z: number; }
export interface Room extends Cell { w: number; h: number; }
export interface Pack extends Cell { id: string; foes: string[]; boss: boolean; }
export interface Floor {
  w: number;
  h: number;
  /** 1 where the party can walk. */
  open: Uint8Array;
  rooms: Room[];
  start: Cell;
  stairs: Cell;
  chests: (Cell & { id: string; rich: boolean })[];
  packs: Pack[];
  torches: Cell[];
}

export const isOpen = (f: Floor, x: number, z: number): boolean => x >= 0 && z >= 0 && x < f.w && z < f.h && f.open[Math.floor(z) * f.w + Math.floor(x)] === 1;

const MOBS = ["skeleton", "cultist", "brute", "whelp"];

/** Rooms joined by corridors, like a Diablo floor. The same seed and depth give the same floor. */
export function generateFloor(seed: number, depth: number): Floor {
  const r = rng((seed ^ Math.imul(depth, 0x9e3779b1)) >>> 0);
  const w = 48, h = 36, open = new Uint8Array(w * h);
  const rooms: Room[] = [];
  const want = Math.min(11, 6 + Math.floor(depth / 2));
  for (let tries = 0; tries < 300 && rooms.length < want; tries++) {
    const room = { w: int(r, 5, 9), h: int(r, 5, 8), x: 0, z: 0 };
    room.x = int(r, 2, w - room.w - 3);
    room.z = int(r, 2, h - room.h - 3);
    if (rooms.some((o) => room.x < o.x + o.w + 2 && o.x < room.x + room.w + 2 && room.z < o.z + o.h + 2 && o.z < room.z + room.h + 2)) continue;
    rooms.push(room);
  }
  rooms.sort((a, b) => a.x - b.x);
  const mid = (a: Room): Cell => ({ x: a.x + Math.floor(a.w / 2), z: a.z + Math.floor(a.h / 2) });
  const dig = (x: number, z: number) => {
    for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) open[(z + dz) * w + x + dx] = 1;
  };
  for (const a of rooms) for (let z = a.z; z < a.z + a.h; z++) for (let x = a.x; x < a.x + a.w; x++) open[z * w + x] = 1;
  for (let i = 1; i < rooms.length; i++) {
    const a = mid(rooms[i - 1]!), b = mid(rooms[i]!);
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) dig(x, a.z);
    for (let z = Math.min(a.z, b.z); z <= Math.max(a.z, b.z); z++) dig(b.x, z);
  }
  const tag = `d${depth}-${(seed >>> 0).toString(36)}`;
  const last = rooms[rooms.length - 1]!;
  const chests: Floor["chests"] = [], packs: Pack[] = [], torches: Cell[] = [];
  rooms.forEach((room, i) => {
    torches.push({ x: room.x + 1, z: room.z });
    if (room.w > 6) torches.push({ x: room.x + room.w - 2, z: room.z });
    if (i === 0) return;
    const boss = i === rooms.length - 1 && depth % 3 === 0;
    if (boss) packs.push({ id: `${tag}-boss`, ...mid(room), foes: ["bonelord"], boss: true });
    else if (next(r) < 0.85) {
      const foe = () => MOBS[int(r, 0, MOBS.length - 1)]!;
      packs.push({ id: `${tag}-p${i}`, ...mid(room), foes: next(r) < 0.35 + depth * 0.03 ? [foe(), foe()] : [foe()], boss: false });
    }
    if (next(r) < 0.45 || boss) chests.push({ id: `${tag}-c${i}`, x: room.x + room.w - 2, z: room.z + 1, rich: boss });
  });
  if (!chests.length) chests.push({ id: `${tag}-c0`, x: last.x + 1, z: last.z + 1, rich: false });
  return { w, h, open, rooms, start: mid(rooms[0]!), stairs: { x: last.x + last.w - 2, z: last.z + last.h - 2 }, chests, packs, torches };
}
