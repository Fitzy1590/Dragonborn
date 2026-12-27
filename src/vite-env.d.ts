/// <reference types="vite/client" />
declare module "pixelfx" {
  export interface Frame { w: number; h: number; color: Uint32Array; light: Uint32Array; }
  export interface Fx { t: number; update(dt: number): void; draw(frame: Frame): void; done(): boolean; }
  export function createFrame(w: number, h: number): Frame;
  export function clearFrame(f: Frame): Frame;
  export function createFx(mod: unknown, options?: Record<string, unknown>): Fx;
  export function composite(f: Frame, out: Uint8ClampedArray, bg: number | null, lightK?: number): void;
}
