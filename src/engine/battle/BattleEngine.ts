import { BALANCE } from "../../data/balance";
import { hero, type Stat, type Weakness } from "../../data/characters";
import { enemy } from "../../data/enemies";
import { next, range, type Rng } from "../../core/rng";

export type Phase = 1 | 2 | 3;
export interface Unit {
  uid: string;
  side: "party" | "foe";
  ref: string;
  name: string;
  hp: number;
  maxHp: number;
  stats: Record<Stat, number>;
  power: number;
  level: number;
  bp: number;
  boosted: boolean;
  guarding: boolean;
  shields: number;
  maxShields: number;
  broken: number;
  revealed: Weakness[];
}
export interface BattleState {
  units: Unit[];
  round: number;
  queue: string[];
  rng: Rng;
  phase: Phase;
  countdown: number;
  status: "active" | "won" | "lost";
}
export type Action =
  | { type: "attack"; target: string; boost: number }
  | { type: "skill"; target: string; boost: number }
  | { type: "ultimate"; target: string }
  | { type: "defend" }
  | { type: "item"; target: string }
  | { type: "enemy" };

export type BattleEvent =
  | { type: "act"; uid: string; name: string; fx: string; targets: string[] }
  | { type: "damage"; uid: string; amount: number; weak: boolean; crit: boolean }
  | { type: "heal"; uid: string; amount: number }
  | { type: "break"; uid: string }
  | { type: "recover"; uid: string }
  | { type: "phase"; phase: Phase }
  | { type: "ko"; uid: string }
  | { type: "end"; status: "won" | "lost" };

export interface PartyMember {
  id: string;
  level: number;
  stats: Record<Stat, number>;
  power: number;
  hp?: number;
}

const ULT_COST = 3;
const unit = (p: Partial<Unit> & Pick<Unit, "uid" | "side" | "ref" | "name" | "stats" | "level">): Unit => ({
  hp: p.stats.hp, maxHp: p.stats.hp, power: 1, bp: 1, boosted: false, guarding: false, shields: 0, maxShields: 0, broken: 0, revealed: [], ...p,
});

export function createBattle(party: readonly PartyMember[], foes: readonly string[], level: number, seed: number): BattleState {
  const units: Unit[] = party.map((m, i) => unit({ uid: `p${i}`, side: "party", ref: m.id, name: hero(m.id).name, stats: m.stats, level: m.level, power: m.power, ...(m.hp !== undefined ? { hp: Math.max(1, Math.min(m.hp, m.stats.hp)) } : {}) }));
  foes.forEach((id, i) => {
    const d = enemy(id);
    const at = (p: readonly [number, number]) => Math.round(p[0] + p[1] * level);
    const stats = { hp: at(d.hp), atk: at(d.atk), mag: at(d.atk), def: at(d.def), res: at(d.def), spd: at(d.spd) };
    units.push(unit({ uid: `e${i}`, side: "foe", ref: id, name: d.name, stats, level, shields: d.shields, maxShields: d.shields, bp: 0 }));
  });
  const s: BattleState = { units, round: 0, queue: [], rng: { state: seed >>> 0 }, phase: 1, countdown: 0, status: "active" };
  newRound(s);
  return s;
}

function newRound(s: BattleState): void {
  s.round++;
  s.queue = s.units.filter((u) => u.hp > 0).sort((a, b) => b.stats.spd - a.stats.spd || a.uid.localeCompare(b.uid)).map((u) => u.uid);
}

export const unitById = (s: BattleState, uid: string): Unit | undefined => s.units.find((u) => u.uid === uid);
export const activeUnit = (s: BattleState): Unit | undefined => unitById(s, s.queue[0] ?? "");
export const alive = (s: BattleState, side: Unit["side"]): Unit[] => s.units.filter((u) => u.side === side && u.hp > 0);
export const canUltimate = (u: Unit): boolean => u.bp >= ULT_COST;

/** Turn order: what is left this round, then the next round. */
export function timeline(s: BattleState, length = 8): string[] {
  const order = [...s.units].filter((u) => u.hp > 0).sort((a, b) => b.stats.spd - a.stats.spd || a.uid.localeCompare(b.uid)).map((u) => u.uid);
  return order.length ? [...s.queue, ...order, ...order].slice(0, length) : [];
}

interface Strike {
  power: number;
  magic: boolean;
  tags: readonly Weakness[];
  hits: number;
  shieldDamage: number;
}

function strike(s: BattleState, from: Unit, to: Unit, k: Strike, out: BattleEvent[]): void {
  for (let i = 0; i < k.hits && to.hp > 0; i++) {
    const weak = k.tags.find((t) => to.side === "foe" && enemy(to.ref).weak.includes(t));
    const a = k.magic ? from.stats.mag : from.stats.atk;
    const d = k.magic ? to.stats.res : to.stats.def;
    const crit = next(s.rng) < BALANCE.critChance;
    let dmg = ((k.power * a * a) / (a + d)) * range(s.rng, 1 - BALANCE.variance, 1 + BALANCE.variance);
    if (weak) dmg *= BALANCE.weakness;
    if (to.broken > 0) dmg *= BALANCE.breakMult;
    if (crit) dmg *= BALANCE.crit;
    if (to.guarding) dmg *= 0.5;
    const amount = Math.max(1, Math.round(dmg));
    // a hit can empty at most the current phase: it cannot skip one (AC-B3)
    const floor = to.side === "foe" && enemy(to.ref).boss ? (to.hp > to.maxHp * (2 / 3) ? Math.floor(to.maxHp / 3) + 1 : to.hp > to.maxHp / 3 ? 1 : 0) : 0;
    to.hp = Math.max(floor, to.hp - amount);
    out.push({ type: "damage", uid: to.uid, amount, weak: !!weak, crit });
    if (weak && to.broken === 0 && to.shields > 0) {
      if (!to.revealed.includes(weak)) to.revealed.push(weak);
      to.shields = Math.max(0, to.shields - k.shieldDamage);
      if (to.shields === 0) {
        to.broken = 1;
        out.push({ type: "break", uid: to.uid });
      }
    }
    if (to.hp <= 0) out.push({ type: "ko", uid: to.uid });
  }
}

function checkPhase(s: BattleState, out: BattleEvent[]): void {
  const b = s.units.find((u) => u.side === "foe" && enemy(u.ref).boss);
  if (!b || b.hp <= 0) return;
  const phase: Phase = b.hp > (b.maxHp * 2) / 3 ? 1 : b.hp > b.maxHp / 3 ? 2 : 3;
  if (phase <= s.phase) return;
  s.phase = (s.phase + 1) as Phase;
  out.push({ type: "phase", phase: s.phase });
  if (s.phase === 2) {
    b.maxShields += 2;
    b.shields = b.maxShields;
    b.broken = 0;
  } else s.countdown = 3;
}

function enemyTurn(s: BattleState, me: Unit, out: BattleEvent[]): void {
  const d = enemy(me.ref);
  const targets = alive(s, "party");
  if (!targets.length) return;
  const wipe = s.phase === 3 && d.boss && --s.countdown <= 0;
  const all = wipe || (d.boss && s.round % 3 === 0);
  const pick = all ? targets : [targets[Math.floor(next(s.rng) * targets.length)] as Unit];
  out.push({ type: "act", uid: me.uid, name: wipe ? `${d.attack}: Cataclysm` : d.attack, fx: d.attackFx, targets: pick.map((t) => t.uid) });
  const power = wipe ? 2.2 : all ? 0.55 : s.phase === 3 ? 1.1 : 0.85;
  for (const t of pick) strike(s, me, t, { power, magic: all, tags: [], hits: 1, shieldDamage: 0 }, out);
  if (wipe) s.countdown = 3;
}

function heroTurn(s: BattleState, me: Unit, action: Exclude<Action, { type: "enemy" }>, out: BattleEvent[]): boolean {
  const h = hero(me.ref);
  if (action.type === "defend") {
    me.guarding = true;
    out.push({ type: "act", uid: me.uid, name: "Defend", fx: "holy/divine-shield", targets: [me.uid] });
    return true;
  }
  const to = unitById(s, action.target);
  if (!to) return false;
  if (action.type === "item") {
    if (to.side !== "party") return false;
    const amount = Math.round(to.maxHp * 0.4);
    to.hp = Math.min(to.maxHp, Math.max(0, to.hp) + amount);
    out.push({ type: "act", uid: me.uid, name: "Healing Draught", fx: "holy/heal", targets: [to.uid] }, { type: "heal", uid: to.uid, amount });
    return true;
  }
  if (to.hp <= 0) return false;
  if (action.type === "ultimate") {
    if (!canUltimate(me) || to.side !== "foe") return false;
    me.bp -= ULT_COST;
    me.boosted = true;
    out.push({ type: "act", uid: me.uid, name: h.ult, fx: h.ultFx, targets: [to.uid] });
    strike(s, me, to, { power: 3.6 * me.power, magic: !h.physical, tags: h.tags, hits: 1, shieldDamage: 2 }, out);
    if (h.heals) for (const a of s.units.filter((u) => u.side === "party")) {
      const amount = Math.round(a.maxHp * 0.35);
      a.hp = Math.min(a.maxHp, a.hp + amount);
      out.push({ type: "heal", uid: a.uid, amount });
    }
    return true;
  }
  if (to.side !== "foe") return false;
  const boost = Math.max(0, Math.min(action.boost, BALANCE.maxSpend, me.bp));
  me.bp -= boost;
  me.boosted = boost > 0;
  const skill = action.type === "skill";
  out.push({ type: "act", uid: me.uid, name: skill ? h.skill : "Attack", fx: skill ? h.skillFx : "impacts/hit-spark", targets: [to.uid] });
  const magic = skill && !h.physical;
  strike(s, me, to, {
    power: (skill ? 1.5 * me.power : 1) * (magic ? 1 + BALANCE.boostMagic * boost : 1),
    magic,
    tags: skill ? h.tags : [h.family],
    hits: magic ? 1 : 1 + boost,
    shieldDamage: 1,
  }, out);
  return true;
}

/** Pure reducer: returns a new state and the events presentation should play. Illegal actions change nothing. */
export function step(prev: BattleState, action: Action): { state: BattleState; events: BattleEvent[] } {
  const none = { state: prev, events: [] };
  if (prev.status !== "active") return none;
  const s: BattleState = structuredClone(prev);
  const out: BattleEvent[] = [];
  const me = activeUnit(s);
  if (!me) return none;
  if (me.side === "foe") {
    if (action.type !== "enemy") return none;
    if (me.broken > 0) {
      me.broken = 0;
      me.shields = me.maxShields;
      out.push({ type: "recover", uid: me.uid });
    } else enemyTurn(s, me, out);
  } else {
    if (action.type === "enemy") return none;
    me.guarding = false;
    if (!heroTurn(s, me, action, out)) return none;
  }
  checkPhase(s, out);
  if (!alive(s, "foe").length) s.status = "won";
  else if (!alive(s, "party").length) s.status = "lost";
  if (s.status !== "active") {
    out.push({ type: "end", status: s.status });
    return { state: s, events: out };
  }
  s.queue.shift();
  s.queue = s.queue.filter((id) => (unitById(s, id)?.hp ?? 0) > 0);
  if (!s.queue.length) {
    newRound(s);
    // +1 BP per round for everyone who did not boost last turn
    for (const u of alive(s, "party")) {
      if (!u.boosted) u.bp = Math.min(BALANCE.maxBp, u.bp + BALANCE.bpPerTurn);
      u.boosted = false;
    }
  }
  return { state: s, events: out };
}

/** A plain, competent player: used by auto-battle and the headless tests. */
export function autoAction(s: BattleState): Action {
  const me = activeUnit(s);
  if (!me || me.side === "foe") return { type: "enemy" };
  const foe = alive(s, "foe")[0];
  const hurt = alive(s, "party").find((u) => u.hp < u.maxHp * 0.35);
  if (hurt) return { type: "item", target: hurt.uid };
  if (!foe) return { type: "defend" };
  if (canUltimate(me) && foe.broken > 0) return { type: "ultimate", target: foe.uid };
  const h = hero(me.ref);
  const weakSkill = h.tags.some((t) => enemy(foe.ref).weak.includes(t));
  return { type: weakSkill ? "skill" : "attack", target: foe.uid, boost: foe.broken > 0 ? me.bp : me.bp >= 4 ? 2 : 0 };
}
