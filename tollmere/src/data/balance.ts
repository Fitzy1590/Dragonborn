export type Discipline = "Voice" | "Form" | "Still";
export type Element = "Ember" | "Frost" | "Gale" | "Root";
export type Stat = "hp" | "power" | "focus" | "guard" | "ward" | "pace";
export type Stats = Record<Stat, number>;

export const DISCIPLINES: readonly Discipline[] = ["Voice", "Form", "Still"];
export const ELEMENTS: readonly Element[] = ["Ember", "Frost", "Gale", "Root"];
/** The only place the triangle is written down: Voice shatters Form, Form fills Still, Still swallows Voice. */
export const BEATS: Record<Discipline, Discipline> = { Voice: "Form", Form: "Still", Still: "Voice" };
/** What a stray of each element cannot stand. */
export const FLAW: Record<Element, Element> = { Ember: "Frost", Frost: "Ember", Gale: "Root", Root: "Gale" };

export const BALANCE = {
  maxLevel: 100,
  startLevel: 4,
  maxBreath: 5,
  maxSpend: 3,
  counter: 1.3,
  crack: 2,
  crit: 1.5,
  critChance: 0.08,
  variance: 0.05,
  /** Extra power per breath spent on one large spell. */
  breathPower: 0.9,
  ultimateCost: 3,
  resisted: 0.8,
  wild: { hp: 1.9, blow: 1.4 },
  /** A stray joins when its trust reaches this, plus one for each stage it has grown. */
  trust: 3,
  teamSize: 3,
  movesHeld: 4,
  xpToNext: (level: number): number => 30 + level * 16,
  xpFrom: (level: number, stage: number): number => 16 + level * 9 + stage * 24,
  focusPoints: (level: number): number => 24 + level,
} as const;
