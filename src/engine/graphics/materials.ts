import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { TextureOwner } from "./BillboardManager";

export const col = (h: string): THREE.Color => new THREE.Color(h);
export const rng = (s: number) => (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
export const hash = (x: number, z: number): number => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

export type TileKind = "flag" | "soft" | "strata" | "plank" | "roof";
/** 4 x 4 tiles of 16 texels, tiling. */
export function tiles(owner: TextureOwner, cols: [string, string, string], accent: string, kind: TileKind, seed: number): THREE.Texture {
  const S = 64, [c, g] = canvas(S, S), r = rng(seed);
  const pick = () => cols[(r() * 3) | 0] as string;
  g.fillStyle = cols[0];
  g.fillRect(0, 0, S, S);
  g.globalAlpha = 0.5;
  for (let i = 0; i < 520; i++) { g.fillStyle = pick(); g.fillRect((r() * S) | 0, (r() * S) | 0, 1 + ((r() * 3) | 0), 1); }
  g.globalAlpha = 1;
  if (kind === "flag") {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const ox = x * 16, oy = y * 16;
      g.globalAlpha = 0.55; g.fillStyle = pick(); g.fillRect(ox, oy, 16, 16); g.globalAlpha = 1;
      g.fillStyle = cols[2]; g.fillRect(ox, oy + 15, 16, 1); g.fillRect(ox + 15, oy, 1, 16);
      g.globalAlpha = 0.5; g.fillStyle = accent; g.fillRect(ox + 1, oy, 13, 1); g.fillRect(ox, oy + 1, 1, 12); g.globalAlpha = 1;
      if (r() > 0.55) { g.fillStyle = cols[2]; let px = ox + 3 + r() * 8, py = oy + 2; for (let i = 0; i < 9; i++) { g.fillRect(px | 0, py | 0, 1, 1); px += (r() - 0.4) * 2; py += 1; } }
    }
  } else if (kind === "soft") {
    g.globalAlpha = 0.6;
    for (let i = 0; i < 42; i++) { g.fillStyle = r() > 0.4 ? accent : cols[2]; const x = (r() * S) | 0, y = (r() * S) | 0; g.fillRect(x, y, 2 + ((r() * 3) | 0), 1); g.fillRect(x + 1, y - 1, 1, 1); }
  } else if (kind === "plank") {
    for (let y = 0; y < S; y += 8) { g.fillStyle = cols[2]; g.fillRect(0, y + 7, S, 1); g.fillRect((r() * S) | 0, y, 1, 7); g.globalAlpha = 0.4; g.fillStyle = accent; g.fillRect(0, y, S, 1); g.globalAlpha = 1; }
  } else if (kind === "roof") {
    for (let y = 0; y < S; y += 8) for (let x = (y / 8) % 2 ? -4 : 0; x < S; x += 8) { g.fillStyle = pick(); g.fillRect(x, y, 7, 7); g.fillStyle = cols[2]; g.fillRect(x, y + 6, 7, 2); }
  } else {
    for (let y = 0; y < S; y += 4 + ((r() * 4) | 0)) for (let x = 0; x < S; ) {
      const w = 6 + ((r() * 12) | 0);
      g.fillStyle = pick(); g.fillRect(x, y, w, 7); g.fillStyle = cols[2]; g.fillRect(x, y + 6, w, 1); g.fillRect(x + w - 1, y, 1, 6);
      g.globalAlpha = 0.35; g.fillStyle = accent; g.fillRect(x, y, w - 1, 1); g.globalAlpha = 1; x += w;
    }
  }
  const t = owner.pixel(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** w, h, d, x, y, z, turn, tilt */
export type Box = [number, number, number, number, number, number, number?, number?];
export function boxes(parts: Box[]): THREE.BufferGeometry {
  const list = parts.map(([w, h, d, x, y, z, ry = 0, rz = 0]) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const u = g.attributes["uv"] as THREE.BufferAttribute;
    for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * Math.max(w, d)) / 4, (u.getY(i) * h) / 4);
    g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z);
    return g;
  });
  const out = mergeGeometries(list);
  list.forEach((g) => g.dispose());
  return out;
}

export function causticTexture(owner: TextureOwner): THREE.Texture {
  const S = 128, [c, g] = canvas(S, S), im = new ImageData(S, S), r = rng(3);
  const pts = Array.from({ length: 26 }, () => [r() * S, r() * S] as const);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let a = 1e9, b = 1e9;
    for (const [px, py] of pts) {
      let dx = Math.abs(x - px), dy = Math.abs(y - py);
      dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy);
      const d = Math.hypot(dx, dy);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    const v = Math.max(0, 1 - (b - a) / 3.4) * 255;
    im.data.set([v, v, v, 255], (y * S + x) * 4);
  }
  g.putImageData(im, 0, 0);
  const t = owner.pixel(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
