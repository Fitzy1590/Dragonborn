import { heroSprite, dragonSprite, lookFor, NPCS, type Look } from "../engine/graphics/sprites";
import { enemy } from "../data/enemies";

const cache = new Map<string, HTMLCanvasElement>();
let worn: Record<string, Look> = {};
export const looks = (id: string): Look => NPCS[id] ?? lookFor(id);
/** Portraits follow the party's current gear. */
export function wear(next: Record<string, Look>): void {
  worn = next;
  cache.clear();
}
const dressed = (id: string): Look => worn[id] ?? looks(id);

function crop(key: string, make: () => HTMLCanvasElement, x: number, y: number, w: number, h: number): HTMLCanvasElement {
  let src = cache.get(key);
  if (!src) cache.set(key, (src = make()));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d")!.drawImage(src, x, y, w, h, 0, 0, w, h);
  return c;
}
export const face = (id: string): HTMLCanvasElement => crop(`h:${id}`, () => heroSprite(dressed(id)).color, 15, 11, 22, 20);
export const figure = (id: string): HTMLCanvasElement => crop(`h:${id}`, () => heroSprite(dressed(id)).color, 0, 4, 56, 56);
export function bossFace(id: string): HTMLCanvasElement {
  const { figure, look } = enemy(id);
  return figure ? crop(`h:${figure}`, () => heroSprite(looks(figure)).color, 15, 11, 22, 20) : crop(`d:${id}`, () => dragonSprite(look).color, 22, 26, 44, 40);
}
/** Fills every [data-face] / [data-figure] / [data-boss] placeholder under root. */
export function paint(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>("[data-face]").forEach((e) => e.append(face(e.dataset["face"]!)));
  root.querySelectorAll<HTMLElement>("[data-figure]").forEach((e) => e.append(figure(e.dataset["figure"]!)));
  root.querySelectorAll<HTMLElement>("[data-boss]").forEach((e) => e.append(bossFace(e.dataset["boss"]!)));
}
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
