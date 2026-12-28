import { z } from "zod";
import { BALANCE, ELEMENTS, type Element, type Stats } from "../data/balance";
import { curveAt, HEROES, hero } from "../data/heroes";
import { knownMoves, SPECIES, species, STARTERS } from "../data/strays";
import { OUTFITS, outfit, TRINKETS, type Deeds } from "../data/outfits";
import { FLAGS, type Flag } from "../data/story";
import { PLACE_IDS } from "../data/places";
import { STRAY_MOVES } from "../data/moves";
import { int, next, type Rng } from "../core/rng";
import type { FoeEntry, HeroEntry, StrayEntry } from "./battle/DuelEngine";

export const SCHEMA_VERSION = 1;
const ids = <T extends string>(list: readonly T[]) => z.enum(list as unknown as [T, ...T[]]);
const count = z.number().int().min(0).max(1_000_000_000);
const level = z.number().int().min(1).max(BALANCE.maxLevel);
const Stray = z.strictObject({
  uid: z.number().int().min(1).max(1_000_000),
  species: ids(SPECIES.map((s) => s.id)),
  level, xp: count,
  moves: z.array(ids(STRAY_MOVES.map((m) => m.id))).min(1).max(BALANCE.movesHeld),
  wears: ids(TRINKETS.map((t) => t.id)),
});
export const SaveSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  savedAt: z.number().int().min(0),
  seed: z.number().int().min(0).max(0xffffffff),
  party: z.array(ids(HEROES.map((h) => h.id))).length(4).refine((p) => new Set(p).size === 4),
  level, xp: count,
  strays: z.array(Stray).max(200),
  /** Up to three, by uid. The first walks beside you. */
  team: z.array(z.number().int()).max(BALANCE.teamSize),
  treats: z.strictObject({ Ember: count, Frost: count, Gale: count, Root: count }),
  wears: z.partialRecord(ids(HEROES.map((h) => h.id)), ids(OUTFITS.map((o) => o.id))),
  met: z.array(ids(SPECIES.map((s) => s.id))).max(SPECIES.length),
  flags: z.array(ids(FLAGS)).max(FLAGS.length),
  wins: count, bells: z.number().int().min(0).max(6), evolved: count,
  place: ids(PLACE_IDS),
}).refine((s) => new Set(s.strays.map((x) => x.uid)).size === s.strays.length && s.team.every((u) => s.strays.some((x) => x.uid === u)), "team does not match strays");
export type GameState = z.infer<typeof SaveSchema>;
export type OwnedStray = GameState["strays"][number];

export function newGame(seed: number): GameState {
  return {
    schemaVersion: SCHEMA_VERSION, savedAt: 0, seed: seed >>> 0, party: ["odalys", "mina", "bram", "casimir"], level: BALANCE.startLevel, xp: 0,
    strays: [], team: [], treats: { Ember: 2, Frost: 2, Gale: 2, Root: 2 }, wears: {}, met: [], flags: [], wins: 0, bells: 0, evolved: 0, place: "court",
  };
}
const add = <T>(list: readonly T[], x: T): T[] => (list.includes(x) ? [...list] : [...list, x]);
export const deeds = (s: GameState): Deeds => ({ wins: s.wins, bells: s.bells, friends: s.strays.length, evolved: s.evolved, choir: s.flags.includes("choir.settled"), sands: s.flags.includes("sands.seen") });
export const setFlag = (s: GameState, f: Flag): GameState => ({ ...s, flags: add(s.flags, f) });

export function heroStats(s: GameState, id: string): Stats {
  const stats = curveAt(hero(id).curve, s.level), perk = outfit(s.wears[id as keyof GameState["wears"]]).perk;
  return perk ? { ...stats, [perk[0]]: Math.round(stats[perk[0]] * (1 + perk[1])) } : stats;
}
export const heroEntries = (s: GameState): HeroEntry[] => s.party.map((id) => ({ id, level: s.level, stats: heroStats(s, id) }));
export const teamOf = (s: GameState): OwnedStray[] => s.team.map((u) => s.strays.find((x) => x.uid === u)!);
export const strayEntries = (s: GameState): StrayEntry[] => teamOf(s).map((x) => ({ uid: String(x.uid), species: x.species, level: x.level, moves: x.moves }));

/** A new stray joins the roster, and the team while there is room. */
export function befriend(s: GameState, id: string, lvl: number): GameState {
  const uid = Math.max(0, ...s.strays.map((x) => x.uid)) + 1;
  const stray: OwnedStray = { uid, species: species(id).id as OwnedStray["species"], level: lvl, xp: 0, moves: knownMoves(id, lvl).slice(-BALANCE.movesHeld) as OwnedStray["moves"], wears: "none" };
  return { ...s, strays: [...s.strays, stray], team: s.team.length < BALANCE.teamSize ? [...s.team, uid] : s.team, met: add(s.met, stray.species) };
}
export const chooseStarter = (s: GameState, id: string): GameState => (s.strays.length || !(STARTERS as readonly string[]).includes(id) ? s : befriend(s, id, BALANCE.startLevel));

export const canEvolve = (x: OwnedStray): boolean => { const e = species(x.species).evolves; return !!e && x.level >= e.at; };
export function evolve(s: GameState, uid: number): GameState {
  const x = s.strays.find((o) => o.uid === uid);
  if (!x || !canEvolve(x)) return s;
  const to = species(x.species).evolves!.to as OwnedStray["species"];
  return { ...s, strays: s.strays.map((o) => (o === x ? { ...o, species: to } : o)), met: add(s.met, to), evolved: s.evolved + 1 };
}
function gain(at: { level: number; xp: number }, xp: number): { level: number; xp: number } {
  let { level: l } = at, x = at.xp + xp;
  while (l < BALANCE.maxLevel && x >= BALANCE.xpToNext(l)) x -= BALANCE.xpToNext(l++);
  return { level: l, xp: l >= BALANCE.maxLevel ? 0 : x };
}
export interface Growth { uid: number; from: number; to: number; learned: string[]; ready: boolean; }
export interface Reward { state: GameState; xp: number; heroLevels: number; growth: Growth[]; treats: Element[]; joined: string[]; }

/** Everything a win gives. Rolls use the saved seed, so a reload cannot change them (AC-I3). */
export function reward(s: GameState, foes: readonly FoeEntry[], joined: readonly { species: string; level: number }[]): Reward {
  const r: Rng = { state: s.seed };
  const xp = foes.reduce((n, f) => n + ("warden" in f ? BALANCE.xpFrom(f.level, 0) * 6 : BALANCE.xpFrom(f.level, species(f.species).stage)), 0);
  const treats: Element[] = foes.flatMap((f) => (next(r) < 0.7 ? [ELEMENTS[int(r, 0, 3)]!] : []));
  const party = gain(s, xp), growth: Growth[] = [];
  const strays = s.strays.map((x) => {
    const slot = s.team.indexOf(x.uid);
    if (slot < 0) return x;
    const g = gain(x, slot === 0 ? xp : Math.round(xp * 0.6));
    const learned = species(x.species).learns.filter(([at]) => at > x.level && at <= g.level).map(([, m]) => m);
    // a new ability takes a free slot; with four held, the player chooses in the menu
    const moves = [...x.moves, ...(learned as OwnedStray["moves"])].slice(0, BALANCE.movesHeld);
    const grown = { ...x, ...g, moves };
    growth.push({ uid: x.uid, from: x.level, to: g.level, learned, ready: canEvolve(grown) });
    return grown;
  });
  let state: GameState = { ...s, ...party, strays, seed: r.state, wins: s.wins + 1, treats: { ...s.treats } };
  for (const t of treats) state.treats[t]++;
  for (const f of foes) if ("species" in f) state.met = add(state.met, f.species as OwnedStray["species"]);
  for (const j of joined) state = befriend(state, j.species, j.level);
  return { state, xp, heroLevels: party.level - s.level, growth, treats, joined: joined.map((j) => j.species) };
}

/** Swap which abilities a stray carries. Never fewer than one, never more than four. */
export function toggleMove(s: GameState, uid: number, id: string): GameState {
  return { ...s, strays: s.strays.map((x) => {
    if (x.uid !== uid || !knownMoves(x.species, x.level).includes(id)) return x;
    const m = id as OwnedStray["moves"][number], has = x.moves.includes(m);
    if (has ? x.moves.length === 1 : x.moves.length >= BALANCE.movesHeld) return x;
    return { ...x, moves: has ? x.moves.filter((k) => k !== m) : [...x.moves, m] };
  }) };
}
/** Put a stray first, add it, or take it off the team. The team never goes empty. */
export function setTeam(s: GameState, uid: number, how: "lead" | "add" | "rest"): GameState {
  if (!s.strays.some((x) => x.uid === uid)) return s;
  const others = s.team.filter((u) => u !== uid);
  if (how === "rest") return others.length ? { ...s, team: others } : s;
  if (how === "add") return s.team.includes(uid) || s.team.length >= BALANCE.teamSize ? s : { ...s, team: [...s.team, uid] };
  return { ...s, team: [uid, ...others].slice(0, BALANCE.teamSize) };
}
export function swapHero(s: GameState, slot: number, id: string): GameState {
  const at = s.party.findIndex((p) => p === id), party = [...s.party];
  if (slot < 0 || slot > 3 || !HEROES.some((h) => h.id === id)) return s;
  if (at >= 0) party[at] = party[slot]!;
  party[slot] = id as GameState["party"][number];
  return { ...s, party };
}
export function wearOutfit(s: GameState, heroId: string, id: string): GameState {
  const o = OUTFITS.find((x) => x.id === id);
  return o?.open(deeds(s)) && HEROES.some((h) => h.id === heroId) ? { ...s, wears: { ...s.wears, [heroId]: id } } : s;
}
export function wearTrinket(s: GameState, uid: number, id: string): GameState {
  const t = TRINKETS.find((x) => x.id === id);
  return t?.open(deeds(s)) ? { ...s, strays: s.strays.map((x) => (x.uid === uid ? { ...x, wears: id as OwnedStray["wears"] } : x)) } : s;
}
/** Hob never lets anyone leave with fewer than two of each. */
export const topUpTreats = (s: GameState): GameState => ({ ...s, treats: Object.fromEntries(ELEMENTS.map((e) => [e, Math.max(2, s.treats[e])])) as GameState["treats"] });
