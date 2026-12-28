import * as THREE from "three";
import { generateFloor, isOpen, type Floor } from "../dungeon/DungeonGenerator";
import { findPath, lineOfSight } from "../world/pathfinding";
import { Billboard, TextureOwner } from "./BillboardManager";
import { chestSprite, enemyFrames } from "./sprites";
import { col, tiles } from "./materials";
import { FxBoard, loadFx } from "../vfx/PixelFxBridge";
import { enemy } from "../../data/enemies";
import type { View } from "./HD2DEngine";

interface Look { floor: [string, string, string]; wall: [string, string, string]; accent: string; fog: string; light: string; name: string; }
const LOOKS: Look[] = [
  { name: "The Sunken Crypt", floor: ["#3b5a5c", "#466a6a", "#2d484c"], wall: ["#4a5a64", "#586a74", "#343f4a"], accent: "#8cc4bd", fog: "#06161c", light: "#ffb45a" },
  { name: "The Root Caverns", floor: ["#4a4434", "#585040", "#383226"], wall: ["#4a4a34", "#5a5a40", "#323224"], accent: "#a8c08a", fog: "#0c1008", light: "#9ff7c0" },
  { name: "The Ember Deep", floor: ["#3a2c30", "#48363a", "#2a1e22"], wall: ["#4a2c2a", "#5c3830", "#341c1c"], accent: "#c98a86", fog: "#160806", light: "#ff7a3a" },
];
export const dungeonLook = (depth: number): Look => LOOKS[Math.floor((depth - 1) / 3) % LOOKS.length]!;

export interface Monster { id: string; foes: string[]; boss: boolean; x: number; z: number; }
export interface Chest { id: string; x: number; z: number; rich: boolean; open(): void; opened: boolean; }
export interface Dungeon extends View {
  floor: Floor;
  owner: TextureOwner;
  monsters: Monster[];
  chests: Chest[];
  walkable(x: number, z: number): boolean;
  /** Monsters that see the party give chase; returns one that has reached it. */
  hunt(dt: number, x: number, z: number): Monster | null;
}

export function buildDungeon(seed: number, depth: number, cleared: ReadonlySet<string>, opened: readonly string[]): Dungeon {
  const floor = generateFloor(seed, depth), look = dungeonLook(depth);
  const scene = new THREE.Scene(), owner = new TextureOwner();
  scene.background = col(look.fog);
  scene.fog = new THREE.Fog(look.fog, 30, 50);
  scene.add(new THREE.HemisphereLight("#7aa0c0", "#20140c", 1.3));
  const moon = new THREE.DirectionalLight("#b8d0ff", 0.9);
  moon.position.set(-5, 10, 6);
  scene.add(moon);

  const floorCells: [number, number][] = [], wallCells: [number, number, number][] = [];
  for (let z = 0; z < floor.h; z++) for (let x = 0; x < floor.w; x++) {
    if (isOpen(floor, x, z)) floorCells.push([x, z]);
    else {
      let touches = false;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (isOpen(floor, x + dx, z + dz)) touches = true;
      // walls toward the camera are kept low so they never hide the party
      if (touches) wallCells.push([x, z, isOpen(floor, x, z - 1) ? 0.5 : 2.4]);
    }
  }
  const m = new THREE.Matrix4();
  const slab = new THREE.BoxGeometry(1, 1, 1);
  const floorMat = new THREE.MeshStandardMaterial({ map: tiles(owner, look.floor, look.accent, "flag", 31 + depth), roughness: 0.9 });
  const wallMat = new THREE.MeshStandardMaterial({ map: tiles(owner, look.wall, look.accent, "strata", 57 + depth), roughness: 0.85 });
  const ground = new THREE.InstancedMesh(slab, floorMat, floorCells.length);
  floorCells.forEach(([x, z], i) => ground.setMatrixAt(i, m.makeTranslation(x + 0.5, -0.5, z + 0.5)));
  const walls = new THREE.InstancedMesh(slab, wallMat, wallCells.length);
  wallCells.forEach(([x, z, h], i) => walls.setMatrixAt(i, m.makeScale(1, h, 1).setPosition(x + 0.5, h / 2 - 0.5, z + 0.5)));
  ground.receiveShadow = walls.receiveShadow = true;
  scene.add(ground, walls);

  // one lantern travels with the party; a fixed handful of lights move to the nearest torches
  const lantern = new THREE.PointLight("#ffe0b0", 11, 11, 1.5);
  scene.add(lantern);
  const lamps = Array.from({ length: 4 }, () => {
    const l = new THREE.PointLight(look.light, 34, 9, 1.6);
    scene.add(l);
    return l;
  });
  const boards: FxBoard[] = [];
  let gone = false;
  void loadFx("fire/torch").then((mod) => {
    if (gone) return;
    for (const t of floor.torches) {
      const f = new FxBoard(owner, { ...mod, meta: { ...mod.meta, loop: true } }, { scale: 0.55, gain: 1.8, seed: t.x });
      f.mesh.position.set(t.x + 0.5, 1.1, t.z + 0.15);
      f.step(0.5);
      scene.add(f.mesh);
      boards.push(f);
    }
  });

  const stairs = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 24), new THREE.MeshBasicMaterial({ color: col("#00f2fe").multiplyScalar(2) }));
  stairs.rotation.x = -Math.PI / 2;
  stairs.position.set(floor.stairs.x + 0.5, 0.03, floor.stairs.z + 0.5);
  scene.add(stairs);

  const shut = chestSprite(false), ajar = chestSprite(true);
  const chests: Chest[] = floor.chests.map((c) => {
    const board = new Billboard(owner, [shut, ajar], { foot: 3, glow: 1.6 });
    board.mesh.position.set(c.x + 0.5, 0, c.z + 0.5);
    scene.add(board.mesh);
    const chest: Chest = { id: c.id, x: c.x + 0.5, z: c.z + 0.5, rich: c.rich, opened: opened.includes(c.id), open() { chest.opened = true; board.frame(1); } };
    if (chest.opened) board.frame(1);
    return chest;
  });

  const living = floor.packs.filter((p) => !cleared.has(p.id)).map((p) => {
    const def = enemy(p.foes[0]!);
    const board = new Billboard(owner, enemyFrames(def, 4), { scale: p.boss ? 0.62 : def.figure ? 1.1 : 0.34, foot: def.figure ? 5 : 4, ax: 0.43, glow: 1.9 });
    board.mesh.position.set(p.x + 0.5, 0, p.z + 0.5);
    scene.add(board.mesh);
    return { id: p.id, foes: p.foes, boss: p.boss, x: p.x + 0.5, z: p.z + 0.5, board, alert: false };
  });

  const focus = new THREE.Vector3(floor.start.x, 1, floor.start.z);
  const walkable = (x: number, z: number) => [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].every(([dx, dz]) => isOpen(floor, x + dx!, z + dz!));
  return {
    floor, owner, scene, focus, monsters: living, chests, walkable,
    fog: [look.fog, 30, 50], bloom: 0.5, grade: [1, 1, 1.02], halfWidth: 9,
    hunt(dt, x, z) {
      let caught: Monster | null = null;
      for (const mon of living) {
        let dx = x - mon.x, dz = z - mon.z, d = Math.hypot(dx, dz);
        const seen = d < 8 && lineOfSight((a, b) => isOpen(floor, a, b), mon, { x, z });
        // a monster that has seen the party follows it round corners until it gets far away
        mon.alert = seen || (mon.alert && d < 11);
        const around = mon.alert && !seen ? findPath((a, b) => isOpen(floor, a, b), mon, { x, z })[0] : undefined;
        if (around) { dx = around.x - mon.x; dz = around.z - mon.z; }
        const len = Math.hypot(dx, dz);
        if (mon.alert && len > 0.01) {
          const step = Math.min(len, (mon.boss ? 1.2 : 2.1) * dt), nx = mon.x + (dx / len) * step, nz = mon.z + (dz / len) * step;
          if (walkable(nx, mon.z)) mon.x = nx;
          if (walkable(mon.x, nz)) mon.z = nz;
          mon.board.mesh.position.set(mon.x, 0, mon.z);
          mon.board.mesh.scale.x = dx < 0 === !!enemy(mon.foes[0]!).figure ? -1 : 1;
        }
        if (d < (mon.boss ? 2.2 : 1.1) && mon.alert) caught = mon;
      }
      return caught;
    },
    tick(dt, t) {
      lantern.position.set(focus.x, 2.4, focus.z + 0.6);
      const near = [...floor.torches].sort((a, b) => Math.hypot(a.x - focus.x, a.z - focus.z) - Math.hypot(b.x - focus.x, b.z - focus.z));
      lamps.forEach((l, i) => {
        const at = near[i];
        l.visible = !!at;
        if (at) l.position.set(at.x + 0.5, 2, at.z + 0.9);
        l.intensity = 32 + Math.sin(t * 11 + i) * 4;
      });
      living.forEach((mon, i) => mon.board.frame(Math.floor(t * 4 + i) % 4));
      boards.forEach((b) => b.step(dt));
    },
    dispose() {
      gone = true;
      const materials = new Set<THREE.Material>();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((mat: THREE.Material) => materials.add(mat));
        }
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      materials.forEach((mat) => mat.dispose());
      owner.dispose();
    },
  };
}
