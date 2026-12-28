import { BALANCE, BEATS, DISCIPLINES, FLAW, type Discipline, type Element, type Stats } from "../../data/balance";
import { curveAt, hero, plainCast } from "../../data/heroes";
import { move, type Move } from "../../data/moves";
import { knownMoves, species } from "../../data/strays";
import { WARDENS } from "../../data/wardens";
import { next, range, type Rng } from "../../core/rng";

export type Kind = "hero" | "stray" | "warden";
export interface Unit {
  uid: string; side: "party" | "foe"; kind: Kind; ref: string; name: string; level: number;
  element: Element | null;
  stats: Stats; hp: number; fp: number;
  breath: number; spent: boolean; guarding: boolean; wall: number; asleep: boolean;
  /** Foes only. */
  shield: number; maxShield: number; against: Discipline; cracked: boolean; flaws: Element[]; seen: Element[]; trust: number;
  /** Party strays waiting their turn at your side. */
  benched: boolean;
  /** A wild stray that has made up its mind. */
  joined: boolean;
  moves: string[];
}
export interface DuelState {
  units: Unit[]; queue: string[]; round: number; rng: Rng; phase: 1 | 2 | 3; status: "active" | "won" | "lost";
}
export type Action =
  | { type: "cast"; move: string; target: string; breath: number }
  | { type: "ultimate"; target: string }
  | { type: "guard" }
  | { type: "offer"; target: string; treat: Element }
  | { type: "swap"; target: string }
  | { type: "foe" };
export type DuelEvent =
  | { type: "act"; uid: string; name: string; fx: string; targets: string[] }
  | { type: "damage"; uid: string; amount: number; counter: boolean; crit: boolean; blocked: boolean }
  | { type: "shield"; uid: string; left: number }
  | { type: "crack"; uid: string }
  | { type: "recover"; uid: string; against: Discipline }
  | { type: "heal"; uid: string; amount: number }
  | { type: "wall"; uid: string }
  | { type: "sleep"; uid: string }
  | { type: "wake"; uid: string }
  | { type: "breath"; uid: string; amount: number }
  | { type: "trust"; uid: string; trust: number; needed: number; liked: boolean }
  | { type: "join"; uid: string }
  | { type: "swap"; from: string; to: string }
  | { type: "phase"; phase: 2 | 3; against: Discipline }
  | { type: "ko"; uid: string }
  | { type: "end"; status: "won" | "lost" };

export interface HeroEntry { id: string; level: number; stats: Stats; }
export interface StrayEntry { uid: string; species: string; level: number; moves: string[]; }
export type FoeEntry = { species: string; level: number } | { warden: string; level: number };

const blank = { breath: 1, spent: false, guarding: false, wall: 0, asleep: false, shield: 0, maxShield: 0, against: "Voice" as Discipline, cracked: false, flaws: [] as Element[], seen: [] as Element[], trust: 0, benched: false, joined: false };

export function createDuel(heroes: readonly HeroEntry[], strays: readonly StrayEntry[], foes: readonly FoeEntry[], seed: number): DuelState {
  const units: Unit[] = heroes.map((h, i) => ({ ...structuredClone(blank), uid: `h${i}`, side: "party", kind: "hero", ref: h.id, name: hero(h.id).name.split(" ")[0]!, level: h.level, element: hero(h.id).element, stats: h.stats, hp: h.stats.hp, fp: BALANCE.focusPoints(h.level), moves: hero(h.id).spells.map((s) => s.id) }));
  strays.slice(0, BALANCE.teamSize).forEach((s, i) => {
    const d = species(s.species), stats = curveAt(d.curve, s.level);
    units.push({ ...structuredClone(blank), uid: `s${i}`, side: "party", kind: "stray", ref: d.id, name: d.name, level: s.level, element: d.element, stats, hp: stats.hp, fp: BALANCE.focusPoints(s.level), moves: [...s.moves], benched: i > 0 });
  });
  foes.forEach((f, i) => {
    if ("warden" in f) {
      const w = WARDENS[f.warden]!, stats = curveAt(w.curve, f.level);
      units.push({ ...structuredClone(blank), uid: `f${i}`, side: "foe", kind: "warden", ref: w.id, name: w.name, level: f.level, element: null, stats, hp: stats.hp, fp: 0, shield: w.shield, maxShield: w.shield, against: w.phases[0], flaws: [...w.flaws], moves: [...w.moves] });
    } else {
      const d = species(f.species), stats = curveAt(d.curve, f.level), shield = 2 + d.stage;
      // a wild stray faces five at once, so it is tougher than one that has company
      const wild = { ...stats, hp: Math.round(stats.hp * BALANCE.wild.hp), power: Math.round(stats.power * BALANCE.wild.blow), focus: Math.round(stats.focus * BALANCE.wild.blow) };
      units.push({ ...structuredClone(blank), uid: `f${i}`, side: "foe", kind: "stray", ref: d.id, name: d.name, level: f.level, element: d.element, stats: wild, hp: wild.hp, fp: 0, shield, maxShield: shield, against: d.discipline, flaws: [FLAW[d.element]], moves: knownMoves(d.id, f.level).slice(-BALANCE.movesHeld) });
    }
  });
  const s: DuelState = { units, queue: [], round: 0, rng: { state: seed >>> 0 }, phase: 1, status: "active" };
  newRound(s);
  return s;
}

const inPlay = (u: Unit): boolean => u.hp > 0 && !u.benched && !u.joined;
const order = (s: DuelState): string[] => s.units.filter(inPlay).sort((a, b) => b.stats.pace - a.stats.pace || a.uid.localeCompare(b.uid)).map((u) => u.uid);
function newRound(s: DuelState): void {
  s.round++;
  s.queue = order(s);
}
export const unitById = (s: DuelState, uid: string): Unit | undefined => s.units.find((u) => u.uid === uid);
export const activeUnit = (s: DuelState): Unit | undefined => unitById(s, s.queue[0] ?? "");
export const standing = (s: DuelState, side: Unit["side"]): Unit[] => s.units.filter((u) => u.side === side && inPlay(u));
export const trustNeeded = (u: Unit): number => BALANCE.trust + species(u.ref).stage;
export const isWild = (u: Unit): boolean => u.side === "foe" && u.kind === "stray";
export const ultimateReady = (u: Unit): boolean => u.kind === "hero" && u.breath >= BALANCE.ultimateCost;
export function timeline(s: DuelState, length = 9): string[] {
  const o = order(s);
  return o.length ? [...s.queue, ...o, ...o].slice(0, length) : [];
}
/** The moves a unit can pick from, the free one first. */
export function movesOf(u: Unit): Move[] {
  if (u.kind !== "hero") return u.moves.map(move);
  const h = hero(u.ref);
  return [plainCast(h), ...h.spells];
}
/** Would this move take a point off that shield? */
export const answers = (m: Move, u: Unit): boolean => (m.kind === "strike" || m.kind === "focus") && (BEATS[m.discipline] === u.against || (!!m.element && u.flaws.includes(m.element)));

function hit(s: DuelState, from: Unit, to: Unit, m: Move, power: number, shieldHits: number, out: DuelEvent[]): void {
  const mind = m.kind === "focus", a = mind ? from.stats.focus : from.stats.power, d = mind ? to.stats.ward : to.stats.guard;
  const flawed = !!m.element && to.flaws.includes(m.element);
  const counter = to.side === "foe" ? answers(m, to) : !!m.element && to.kind === "stray" && !!to.element && FLAW[to.element] === m.element;
  const resisted = to.side === "foe" && !counter && BEATS[to.against] === m.discipline;
  const crit = next(s.rng) < BALANCE.critChance;
  let n = ((power * a * a) / (a + d)) * range(s.rng, 1 - BALANCE.variance, 1 + BALANCE.variance);
  if (counter) n *= BALANCE.counter;
  if (resisted) n *= BALANCE.resisted;
  if (to.cracked) n *= BALANCE.crack;
  if (crit) n *= BALANCE.crit;
  if (to.guarding) n *= 0.5;
  let amount = Math.max(1, Math.round(n));
  const blocked = Math.min(to.wall, amount);
  to.wall -= blocked;
  amount -= blocked;
  // one hit can empty at most the current phase of a warden (AC-B3)
  const floor = to.kind !== "warden" ? 0 : s.phase === 1 ? Math.floor((to.stats.hp * 2) / 3) : s.phase === 2 ? Math.floor(to.stats.hp / 3) : 0;
  to.hp = Math.max(floor, to.hp - amount);
  out.push({ type: "damage", uid: to.uid, amount, counter, crit, blocked: blocked > 0 });
  if (to.asleep) {
    to.asleep = false;
    out.push({ type: "wake", uid: to.uid });
  }
  if (flawed && !to.seen.includes(m.element!)) to.seen.push(m.element!);
  if (to.side === "foe" && counter && !to.cracked && to.shield > 0) {
    to.shield = Math.max(0, to.shield - shieldHits);
    out.push({ type: "shield", uid: to.uid, left: to.shield });
    if (to.shield === 0) {
      to.cracked = true;
      out.push({ type: "crack", uid: to.uid });
    }
  }
  if (to.hp <= 0) out.push({ type: "ko", uid: to.uid });
}

const worst = (list: Unit[]): Unit | undefined => [...list].sort((a, b) => a.hp / a.stats.hp - b.hp / b.stats.hp)[0];

/** Runs one move. Returns false if it cannot be used, having changed nothing. */
function use(s: DuelState, me: Unit, m: Move, targetId: string, breath: number, ultimate: boolean, out: DuelEvent[]): boolean {
  const mine = standing(s, me.side), theirs = standing(s, me.side === "party" ? "foe" : "party"), chosen = unitById(s, targetId);
  const hostile = m.kind === "strike" || m.kind === "focus" || m.kind === "lull";
  const target = hostile ? (chosen && theirs.includes(chosen) ? chosen : undefined) : m.kind === "hasten" ? (chosen && mine.includes(chosen) && chosen !== me ? chosen : [...mine].filter((u) => u !== me && u.kind === "hero").sort((a, b) => a.breath - b.breath)[0] ?? me) : worst(mine);
  if (!target) return false;
  // an ultimate that heals also reaches heroes who are down
  const targets = m.all ? (hostile ? theirs : ultimate ? s.units.filter((u) => u.side === me.side && !u.benched) : mine) : [target];
  out.push({ type: "act", uid: me.uid, name: m.name, fx: m.fx, targets: targets.map((t) => t.uid) });
  // breath repeats a small spell and swells a large one
  const chain = !ultimate && hostile && !m.all && m.power > 0 && m.power <= 1.3 && m.cost <= 4;
  const casts = chain ? 1 + breath : 1, power = m.power * (chain ? 1 : 1 + BALANCE.breathPower * breath * (m.all ? 0.6 : 1));
  for (const t of targets) {
    switch (m.kind) {
      case "strike":
      case "focus":
        for (let i = 0; i < casts && t.hp > 0; i++) hit(s, me, t, m, power, ultimate ? 2 : 1, out);
        break;
      case "heal": {
        const amount = Math.min(t.stats.hp - t.hp, Math.round(power * (24 + me.stats.focus * 1.1)));
        t.hp += amount;
        out.push({ type: "heal", uid: t.uid, amount });
        break;
      }
      case "wall":
        t.wall = Math.max(t.wall, Math.round(power * (18 + Math.max(me.stats.guard, me.stats.ward))));
        out.push({ type: "wall", uid: t.uid });
        break;
      case "lull":
        // wardens do not sleep, but it still takes a shield point
        if (t.kind === "warden") {
          if (t.shield > 1) { t.shield--; out.push({ type: "shield", uid: t.uid, left: t.shield }); }
        } else { t.asleep = true; out.push({ type: "sleep", uid: t.uid }); }
        break;
      case "hasten":
        t.breath = Math.min(BALANCE.maxBreath, t.breath + 2 + breath);
        out.push({ type: "breath", uid: t.uid, amount: 2 + breath });
        break;
      default:
        m.kind satisfies never;
    }
  }
  return true;
}

function checkPhase(s: DuelState, out: DuelEvent[]): void {
  const b = s.units.find((u) => u.kind === "warden");
  if (!b || b.hp <= 0 || s.phase === 3) return;
  if (b.hp > Math.ceil((b.stats.hp * (3 - s.phase)) / 3)) return;
  s.phase = (s.phase + 1) as 2 | 3;
  b.against = WARDENS[b.ref]!.phases[s.phase - 1]!;
  b.maxShield++;
  b.shield = b.maxShield;
  b.cracked = false;
  out.push({ type: "phase", phase: s.phase as 2 | 3, against: b.against });
}

function foeTurn(s: DuelState, me: Unit, out: DuelEvent[]): void {
  const party = standing(s, "party");
  const target = party[Math.floor(next(s.rng) * party.length)]!;
  if (me.kind === "warden") {
    const every = s.phase === 3 ? 2 : 3, id = s.round % every === 0 ? me.moves[1]! : s.round % 4 === 1 && s.round > 1 ? me.moves[2]! : me.moves[0]!;
    use(s, me, move(id), target.uid, 0, false, out);
    if (id === me.moves[2] && target.breath > 0 && target.hp > 0) {
      target.breath--;
      out.push({ type: "breath", uid: target.uid, amount: -1 });
    }
    // from the second verse on, the Choir sings twice
    if (s.phase > 1 && target.hp > 0 && id === me.moves[0]) {
      const again = standing(s, "party");
      hit(s, me, again[Math.floor(next(s.rng) * again.length)]!, move(id), 0.7, 0, out);
    }
    return;
  }
  const id = me.moves[Math.floor(next(s.rng) * me.moves.length)]!;
  use(s, me, move(id), target.uid, 0, false, out);
}

/** Pure reducer: a new state and the events to play. An illegal action changes nothing. */
export function step(prev: DuelState, action: Action): { state: DuelState; events: DuelEvent[] } {
  const none = { state: prev, events: [] };
  if (prev.status !== "active") return none;
  const s = structuredClone(prev), out: DuelEvent[] = [], me = activeUnit(s);
  if (!me) return none;
  if (me.side === "foe") {
    if (action.type !== "foe") return none;
    if (me.cracked) {
      // a crack costs exactly one turn, then the shield returns a discipline further on (AC-B2)
      me.cracked = false;
      me.shield = me.maxShield;
      me.against = DISCIPLINES[(DISCIPLINES.indexOf(me.against) + 1) % 3]!;
      out.push({ type: "recover", uid: me.uid, against: me.against });
    } else if (me.asleep) {
      me.asleep = false;
      out.push({ type: "wake", uid: me.uid });
    } else foeTurn(s, me, out);
  } else if (me.asleep) {
    me.asleep = false;
    out.push({ type: "wake", uid: me.uid });
  } else {
    me.guarding = false;
    if (!partyTurn(s, me, action, out)) return none;
  }
  checkPhase(s, out);
  // when the stray at your side drops, the next one steps up
  const side = s.units.find((u) => u.uid.startsWith("s") && !u.benched);
  if (side && side.hp <= 0) {
    const sub = s.units.find((u) => u.uid.startsWith("s") && u.benched && u.hp > 0);
    if (sub) {
      side.benched = true;
      sub.benched = false;
      out.push({ type: "swap", from: side.uid, to: sub.uid });
    }
  }
  if (!standing(s, "foe").length) s.status = "won";
  else if (!s.units.some((u) => u.kind === "hero" && u.hp > 0)) s.status = "lost";
  if (s.status !== "active") {
    out.push({ type: "end", status: s.status });
    return { state: s, events: out };
  }
  s.queue.shift();
  s.queue = s.queue.filter((id) => inPlay(unitById(s, id)!));
  if (!s.queue.length) newRound(s);
  const upNext = activeUnit(s)!;
  if (upNext.side === "party") {
    // +1 breath at the start of a turn, except the turn after spending
    if (!upNext.spent && s.round > 1) upNext.breath = Math.min(BALANCE.maxBreath, upNext.breath + 1);
    upNext.spent = false;
  }
  return { state: s, events: out };
}

function partyTurn(s: DuelState, me: Unit, a: Action, out: DuelEvent[]): boolean {
  switch (a.type) {
    case "guard":
      me.guarding = true;
      out.push({ type: "act", uid: me.uid, name: "Guard", fx: "impacts/shield-block", targets: [me.uid] });
      return true;
    case "cast": {
      const m = movesOf(me).find((x) => x.id === a.move);
      if (!m || m.cost > me.fp) return false;
      const breath = Math.max(0, Math.min(Math.floor(a.breath), BALANCE.maxSpend, me.breath));
      if (!use(s, me, m, a.target, breath, false, out)) return false;
      me.fp -= m.cost;
      me.breath -= breath;
      me.spent = breath > 0;
      return true;
    }
    case "ultimate":
      if (!ultimateReady(me) || !use(s, me, hero(me.ref).ultimate, a.target, 0, true, out)) return false;
      me.breath -= BALANCE.ultimateCost;
      me.spent = true;
      return true;
    case "offer": {
      const to = unitById(s, a.target);
      if (!to || me.kind !== "hero" || !isWild(to) || !standing(s, "foe").includes(to)) return false;
      const liked = to.element === a.treat, needed = trustNeeded(to);
      to.trust = Math.min(needed, to.trust + 1 + (liked ? 1 : 0) + (to.cracked ? 2 : 0));
      out.push({ type: "act", uid: me.uid, name: "Offer a treat", fx: "pickups/heart-pickup", targets: [to.uid] }, { type: "trust", uid: to.uid, trust: to.trust, needed, liked });
      if (to.trust >= needed) {
        to.joined = true;
        out.push({ type: "join", uid: to.uid });
      }
      return true;
    }
    case "swap": {
      const to = unitById(s, a.target);
      if (me.kind !== "stray" || !to?.benched || to.hp <= 0 || to.kind !== "stray" || to.side !== "party") return false;
      me.benched = true;
      to.benched = false;
      out.push({ type: "swap", from: me.uid, to: to.uid });
      return true;
    }
    case "foe":
      return false;
    default:
      return a satisfies never;
  }
}

/** A plain, competent player: auto-duel and the headless tests use it. */
export function autoAction(s: DuelState): Action {
  const me = activeUnit(s);
  if (!me || me.side === "foe") return { type: "foe" };
  const foes = standing(s, "foe"), foe = foes.find((f) => f.cracked) ?? foes[0]!;
  const usable = movesOf(me).filter((m) => m.cost <= me.fp), hurt = worst(standing(s, "party"))!;
  const heal = usable.find((m) => m.kind === "heal");
  if (ultimateReady(me) && (foe.cracked || hero(me.ref).ultimate.kind === "heal") && (hero(me.ref).ultimate.kind !== "heal" || hurt.hp < hurt.stats.hp * 0.5)) return { type: "ultimate", target: foe.uid };
  if (heal && hurt.hp < hurt.stats.hp * 0.45) return { type: "cast", move: heal.id, target: hurt.uid, breath: 0 };
  const blows = usable.filter((m) => m.kind === "strike" || m.kind === "focus");
  if (!blows.length) return { type: "guard" };
  const score = (m: Move) => m.power * (m.kind === "focus" ? me.stats.focus : me.stats.power) * (answers(m, foe) ? (foe.cracked ? 1.3 : 2.4) : 1) * (m.all ? foes.length * 0.8 : 1) - m.cost * 0.4;
  const best = blows.sort((a, b) => score(b) - score(a))[0]!;
  return { type: "cast", move: best.id, target: foe.uid, breath: foe.cracked && !ultimateReady(me) ? me.breath : me.breath >= 4 ? 2 : 0 };
}
