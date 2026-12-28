export const BALANCE = {
  maxLevel: 100,
  maxBp: 5,
  maxSpend: 3,
  bpPerTurn: 1,
  weakness: 1.3,
  breakMult: 2,
  crit: 1.5,
  critChance: 0.08,
  variance: 0.05,
  boostMagic: 0.9,
  sp: { everyLevels: 2 },
  /** Enemy level by crests held. */
  enemyLevel: [12, 28, 44, 60, 80],
  xpPerLevel: (level: number): number => 40 + level * 12,
} as const;
