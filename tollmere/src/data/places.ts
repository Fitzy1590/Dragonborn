export const PLACE_IDS = ["court", "undercroft", "sands"] as const;
export type PlaceId = (typeof PLACE_IDS)[number];
export type Colors = [string, string, string];
/** A house's light on one place. Wickering is the first of four (SPEC.md, section 3). */
export interface Theme {
  top: Colors; side: Colors; accent: string; roof: Colors; stone: Colors; sand: Colors; house: [string, string]; rival: [string, string];
  sun: [string, number, [number, number, number]]; hemi: [string, string, number]; fog: [string, number, number]; points: string;
  liquid: { a: string; b: string; c: string; glow: number };
  weather: "ember" | "snow" | "mote" | "bubble" | "rain" | "leaf"; weatherColor: string; rays?: string; bloom: number; grade: [number, number, number];
}
export const WICKERING: Theme = {
  house: ["#E8703A", "#2B1A2E"], rival: ["#3FBFAE", "#f2efe4"],
  top: ["#6f6478", "#7e7286", "#5d5366"], side: ["#5d5168", "#6b5e76", "#4b4056"], accent: "#a796a8", roof: ["#4a3a66", "#584776", "#392c52"], stone: ["#857584", "#968593", "#6f606f"], sand: ["#a58a78", "#b89c86", "#8d7466"],
  sun: ["#ffb483", 2.5, [-13, 9, 7]], hemi: ["#8478c0", "#4a3444", 1.15], fog: ["#4a2f4c", 30, 74], points: "#ffb05a",
  liquid: { a: "#2a1c3c", b: "#5d3a5c", c: "#ffc48a", glow: 0.5 }, weather: "mote", weatherColor: "#ffc890", rays: "#ff9a5a", bloom: 0.42, grade: [1.05, 0.99, 0.97],
};
const { rays: _rays, ...indoors } = WICKERING;
const SEA = { a: "#2c2344", b: "#7a4a66", c: "#ffc48a", glow: 0.55 };

export type SpotAct = "talk" | "door" | "broom" | "warden";
export interface Spot { id: string; act: SpotAct; label: string; x: number; z: number; tree?: string; to?: PlaceId; look?: string; }
export interface Place {
  id: PlaceId; name: string; theme: Theme;
  bounds: { x: number; near: number; far: number };
  start: [number, number];
  spots: readonly Spot[];
  /** Wild strays, and how far above or below the party they run. */
  wild?: { species: readonly string[]; count: number; levels: [number, number]; base: number };
}
export const PLACES: Record<PlaceId, Place> = {
  court: {
    id: "court", name: "The Kettle Court", theme: WICKERING, bounds: { x: 12, near: 6.6, far: -5 }, start: [0, 3],
    spots: [
      { id: "tansy", act: "talk", label: "Tansy Wray", x: -3.4, z: -2.2, tree: "tansy", look: "tansy" },
      { id: "hob", act: "talk", label: "Hob Marrable", x: 3, z: -4, tree: "hob", look: "hob" },
      { id: "jory", act: "talk", label: "Jory Pike", x: 7.2, z: 1.4, tree: "jory", look: "jory" },
      { id: "stair", act: "door", label: "Undercroft", x: -10.6, z: 1.2, to: "undercroft" },
      { id: "rack", act: "broom", label: "Broom rack", x: 10.6, z: -1 },
    ],
  },
  undercroft: {
    id: "undercroft", name: "The Undercroft", bounds: { x: 15, near: 6.6, far: -5.6 }, start: [-12, 4],
    theme: { ...indoors, top: ["#554a5c", "#625668", "#463c4c"], side: ["#463b52", "#52465f", "#382e43"], accent: "#8d7c90", sun: ["#b98aa8", 1.1, [-9, 14, 7]], hemi: ["#6a5c9a", "#3a2834", 1.0], fog: ["#241729", 26, 62], weather: "mote", bloom: 0.5 },
    spots: [
      { id: "up", act: "door", label: "Kettle Court", x: -13.6, z: 4.4, to: "court" },
      { id: "choir", act: "warden", label: "The Candle Choir", x: 11.4, z: -3.4 },
    ],
    wild: { species: ["kilnewt", "lintle", "whistoat"], count: 5, levels: [-2, 1], base: 3 },
  },
  sands: {
    id: "sands", name: "The Low Sands", bounds: { x: 16, near: 7, far: -6 }, start: [0, 4],
    theme: { ...WICKERING, top: WICKERING.sand, side: ["#7d6458", "#8d7466", "#6a5248"], accent: "#d8b894", liquid: SEA },
    spots: [{ id: "broom", act: "broom", label: "Your broom", x: 0, z: 5.6 }],
    wild: { species: ["whistoat", "cobblet", "clinkrab"], count: 6, levels: [-2, 1], base: 3 },
  },
};
export const FLATS: Theme = { ...WICKERING, liquid: SEA };
