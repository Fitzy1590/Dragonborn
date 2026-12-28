import { FOLK } from "../data/story";
import { hero, type Look } from "../data/heroes";
import { species } from "../data/strays";
import { dressed } from "../data/outfits";
import type { GameState } from "../engine/state";
import { choirSprite, heroSprite } from "../engine/graphics/people";
import { straySprite } from "../engine/graphics/creatures";

let wears: GameState["wears"] = {};
const cache = new Map<string, HTMLCanvasElement>();
/** Portraits follow what the party is wearing. */
export const dressAll = (next: GameState["wears"]): void => void (wears = next);
export const lookOf = (id: string): Look => FOLK[id]?.look ?? dressed(hero(id).look, wears[id as keyof typeof wears]);

function sheet(key: string, make: () => HTMLCanvasElement): HTMLCanvasElement {
  let c = cache.get(key);
  if (!c) cache.set(key, (c = make()));
  if (cache.size > 160) cache.delete(cache.keys().next().value!);
  return c;
}
function cut(src: HTMLCanvasElement, x: number, y: number, w: number, h: number, flat = ""): HTMLCanvasElement {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = w; c.height = h;
  g.drawImage(src, x, y, w, h, 0, 0, w, h);
  if (flat) { g.globalCompositeOperation = "source-in"; g.fillStyle = flat; g.fillRect(0, 0, w, h); }
  return c;
}
const person = (id: string, outfit?: string) => { const look = outfit === undefined ? lookOf(id) : dressed(hero(id).look, outfit); return sheet(`p:${JSON.stringify(look)}`, () => heroSprite(look).color); };
const stray = (id: string, w: string) => sheet(`s:${id}:${w}`, () => straySprite(id, {}, w).color);
/** The part of a stray's sheet that has something on it, so small ones are not lost in their card. */
function trim(src: HTMLCanvasElement): [number, number, number, number] {
  const { width: w, height: h } = src, d = src.getContext("2d")!.getImageData(0, 0, w, h).data;
  let l = w, t = h, r = 0, b = 0;
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) { const x = i % w, y = (i / w) | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  return [l, t, r - l + 1, b - t + 1];
}
/**
 * Fills placeholders: data-face (a head), data-figure (a whole person), data-try="hero:outfit",
 * data-stray="species:trinket", data-shade (an unmet stray's outline), data-foe (a warden's head).
 */
export function paint(root: ParentNode): void {
  const each = (k: string, draw: (v: string) => HTMLCanvasElement) => root.querySelectorAll<HTMLElement>(`[data-${k}]`).forEach((e) => e.replaceChildren(draw(e.dataset[k]!)));
  each("face", (id) => cut(person(id), 17, 12, 24, 22));
  each("figure", (id) => cut(person(id), 2, 6, 56, 60));
  each("try", (v) => { const [h, o] = v.split(":"); return cut(person(h!, o), 2, 6, 56, 60); });
  each("stray", (v) => { const [id, w = "none"] = v.split(":"), s = stray(id!, w); return cut(s, ...trim(s)); });
  each("shade", (id) => { const s = stray(id, "none"); return cut(s, ...trim(s), "#4d3856"); });
  each("foe", () => cut(sheet("choir", () => choirSprite(0).color), 46, 40, 60, 54));
}
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const lineOf = (id: string): string => species(id).line;

const P: Record<string, string> = {
  Voice: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11",
  Form: "M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9",
  Still: "M19 14.500A8 8 0 1 1 9.500 5a6.500 6.500 0 0 0 9.500 9.500z",
  Ember: "M12 3c4 5 6 7 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2.500-5 .5 1.500 1 2 2 2.500C10 8 10.500 5.500 12 3z",
  Frost: "M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500",
  Gale: "M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 11.500h6",
  Root: "M12 3v9M12 12c0 4-6 3-6 9M12 12c0 4 6 3 6 9M12 12v9M12 8c-3 0-5-1-6-4 4 0 6 1 6 4zM12 6c3 0 5 0 6-3-4 0-6 0-6 3z",
};
/** Disciplines and elements always come with a name for screen readers, never colour alone (AC-T3). */
export const icon = (id: string): string => `<svg class="ic" viewBox="0 0 24 24" role="img" aria-label="${id}"><title>${id}</title><path d="${P[id]}"/></svg>`;
