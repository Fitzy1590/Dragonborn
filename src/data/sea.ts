/** One wave list drives the water shader and the hull (AC-N2). dir, length, amplitude, speed */
export const WAVES: readonly [number, number, number, number, number][] = [
  [1, 0, 15, 0.34, 1.1],
  [0.34, 0.94, 11.4, 0.26, -0.8],
  [0.71, 0.71, 6.6, 0.1, 1.7],
];
export function waveHeight(x: number, z: number, t: number): number {
  return WAVES.reduce((h, [dx, dz, len, amp, sp]) => h + amp * Math.sin(((x * dx + z * dz) * 6.2832) / len + t * sp), 0);
}
export const waveGlsl = WAVES.map(([dx, dz, len, amp, sp]) => `${amp.toFixed(3)}*sin(dot(p.xz,vec2(${dx.toFixed(3)},${dz.toFixed(3)}))*${(6.2832 / len).toFixed(4)}+t*${sp.toFixed(3)})`).join("+");

export const SHIP = { maxSpeed: 7, turnRate: 1.4, reload: 3, range: 18, encounterEvery: 22 };

export const PORTS: readonly { id: string; x: number; z: number; r: number }[] = [
  { id: "roost", x: 0, z: 9, r: 6 },
  { id: "solis", x: 42, z: -18, r: 7 },
  { id: "fjords", x: 8, z: -58, r: 7 },
  { id: "obsidian", x: -46, z: -20, r: 7 },
  { id: "coral", x: -22, z: 40, r: 7 },
  { id: "gate", x: 34, z: 38, r: 7 },
];
/** Speed depends on heading against the wind, with a floor so the player is never stuck (AC-N1). */
export function sailSpeed(heading: number, wind: number): number {
  const align = (Math.cos(heading - wind) + 1) / 2;
  return SHIP.maxSpeed * (0.35 + 0.65 * align);
}
