import * as THREE from "three";
import { PORTS, SHIP, sailSpeed, waveHeight } from "../../data/sea";
import { PLACES, place } from "../../data/places";
import { next, rng as seeded, type Rng } from "../../core/rng";
import { Billboard, TextureOwner } from "./BillboardManager";
import { dragonSprite, heroSprite, lookFor, plantSprite } from "./sprites";
import { boxes, col, rng, tiles, type Box } from "./materials";
import { liquid, weather } from "./effects";
import { FxBoard, loadFx } from "../vfx/PixelFxBridge";
import { enemy } from "../../data/enemies";
import type { View } from "./HD2DEngine";

export interface ShipState { x: number; z: number; heading: number; }
export interface Helm { turn: number; sail: number; }
export type SeaEvent = { type: "dock"; port: string } | { type: "encounter" } | { type: "hit" } | { type: "sunk-serpent" };

export interface Naval extends View {
  ship: ShipState;
  readonly wind: number;
  readonly nearPort: string | null;
  reload(side: "port" | "starboard"): number;
  fire(side: "port" | "starboard"): boolean;
  steer(h: Helm): void;
  drain(): SeaEvent[];
}

const SEA = { ...place("roost"), liquid: { a: "#0a3a46", b: "#17808a", c: "#9ff7e2", glow: 0.55 }, sun: ["#ffe0b0", 2.4, [-10, 14, 6]] as [string, number, [number, number, number]], hemi: ["#3d9ab0", "#1a3040", 1.1] as [string, string, number], fog: ["#3a6a7c", 34, 80] as [string, number, number], weather: "mote" as const, weatherColor: "#cfeeff", rays: undefined };

/** Sailing: the shared renderer and camera, a wave function shared with the water shader, pooled cannonballs. */
export function buildNaval(start: ShipState, cannonsUpgraded: boolean, seed: number): Naval {
  const scene = new THREE.Scene(), owner = new TextureOwner();
  const ticks: ((dt: number, t: number, px: number) => void)[] = [];
  const events: SeaEvent[] = [];
  const random: Rng = seeded(seed);
  const boards: FxBoard[] = [];
  let gone = false;
  scene.background = col(SEA.fog[0]);
  scene.fog = new THREE.Fog(SEA.fog[0], SEA.fog[1], SEA.fog[2]);
  scene.add(new THREE.HemisphereLight(SEA.hemi[0], SEA.hemi[1], SEA.hemi[2] * 1.5));
  const sun = new THREE.DirectionalLight(SEA.sun[0], SEA.sun[1] * 1.35);
  sun.position.set(...SEA.sun[2]);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 60 });
  scene.add(sun, sun.target);
  const water = liquid(SEA, true);
  scene.add(water);
  weather({ ...SEA }, scene, ticks);

  // the Wyrmwing
  const wood = new THREE.MeshStandardMaterial({ map: tiles(owner, ["#7a4f30", "#8d5e39", "#5f3c25"], "#b98552", "plank", 9), roughness: 0.75 });
  const hull: Box[] = [[5.4, 0.5, 1.4, 0, 0, 0], [6.2, 0.55, 2, 0.1, 0.5, 0], [6.8, 0.55, 2.4, 0.2, 1.02, 0], [1.4, 0.55, 1.6, 4, 1.1, 0], [0.9, 0.5, 1, 4.9, 1.4, 0], [2, 1.1, 2.3, -2.5, 1.8, 0], [2.2, 0.25, 2.5, -2.5, 2.45, 0], [0.24, 6, 0.24, 0.7, 4.2, 0], [0.2, 4.2, 0.2, -2.2, 4, 0], [2, 0.16, 0.16, 5.8, 1.9, 0, 0, 0.32], [0.16, 0.16, 4, 0.7, 6, 0], [0.16, 0.16, 3.6, 0.7, 3.2, 0]];
  const boat = new THREE.Group();
  const body = new THREE.Mesh(boxes(hull), wood);
  body.castShadow = body.receiveShadow = true;
  boat.add(body);
  const sailCanvas = document.createElement("canvas");
  sailCanvas.width = 64; sailCanvas.height = 48;
  const g2 = sailCanvas.getContext("2d")!;
  g2.fillStyle = "#e6dcc4"; g2.fillRect(0, 0, 64, 48);
  g2.fillStyle = "#1f7a78"; for (let i = 0; i < 64; i += 16) g2.fillRect(i, 0, 8, 48);
  const sailGeo = new THREE.PlaneGeometry(3.8, 2.7, 8, 6);
  sailGeo.rotateY(Math.PI / 2);
  const sp = sailGeo.attributes["position"] as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) sp.setX(i, Math.cos((sp.getZ(i) / 3.8) * 2.6) * 0.6);
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({ map: owner.pixel(sailCanvas), side: THREE.DoubleSide, roughness: 0.9 }));
  sail.position.set(0.8, 4.6, 0);
  sail.castShadow = true;
  boat.add(sail);
  const crew = new Billboard(owner, [heroSprite(lookFor("kaelen")), heroSprite(lookFor("kaelen"), { b: 1 })], { foot: 5, scale: 0.62 });
  crew.mesh.position.set(2, 1.3, 0.4);
  boat.add(crew.mesh);
  boat.rotation.order = "YXZ";
  scene.add(boat);

  // islands with a landing marker and banner
  const markers: THREE.Mesh[] = [];
  for (const port of PORTS) {
    const p = PLACES[port.id]!, R = rng(port.x * 13 + port.z * 7 + 9999), parts: Box[] = [];
    const cx = port.x, cz = port.z - 7;
    for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
      const d = Math.hypot(i, k) / 3.4;
      if (d > 1) continue;
      const h = Math.max(0.8, Math.floor((1 - d * d) * 2 + R() * 1.4));
      parts.push([1.4, h + 1, 1.4, cx + i * 1.4, h / 2 - 0.4, cz + k * 1.4]);
    }
    const side = new THREE.Mesh(boxes(parts), new THREE.MeshStandardMaterial({ map: tiles(owner, p.side, p.top[1], "strata", 8), roughness: 0.9 }));
    const caps = new THREE.Mesh(boxes(parts.map(([w, h, d, a, b, c]) => [w, 0.2, d, a, b + h / 2, c])), new THREE.MeshStandardMaterial({ map: tiles(owner, p.top, p.accent, "soft", 3), roughness: 0.9 }));
    scene.add(side, caps);
    const pine = new Billboard(owner, [plantSprite(port.id === "coral" ? "coral" : port.id === "gate" ? "dead" : "pine", 2, p.top[2], p.accent)], { scale: 0.9, foot: 3 });
    pine.mesh.position.set(cx - 1, 2.4, cz);
    scene.add(pine.mesh);
    const marker = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color: col("#00f2fe").multiplyScalar(1.8), fog: false }));
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(port.x, 0.6, port.z);
    scene.add(marker);
    markers.push(marker);
  }

  // one sea serpent, shown when it surfaces
  const d = enemy("serpent").look;
  const serpent = new Billboard(owner, [0, 1, 2, 3].map((i) => dragonSprite(d, { f: Math.sin((i / 4) * 6.28), s: Math.sin((i / 4) * 6.28) * 0.6 })), { scale: 0.5, foot: 50, ax: 0.4 });
  serpent.mesh.visible = false;
  scene.add(serpent.mesh);
  let serpentHp = 0, sinceEncounter = 0;

  const ballGeo = new THREE.SphereGeometry(0.22, 8, 6), ballMat = new THREE.MeshStandardMaterial({ color: "#222", emissive: "#ff7a2a", emissiveIntensity: 0.6 });
  const balls = Array.from({ length: 12 }, () => {
    const m = new THREE.Mesh(ballGeo, ballMat);
    m.visible = false;
    scene.add(m);
    return { m, v: new THREE.Vector3() };
  });
  const burst = (x: number, z: number) => void loadFx("explosions/small-explosion").then((mod) => {
    if (gone) return;
    const f = new FxBoard(owner, mod, { scale: 0.5, gain: 1.8 });
    f.mesh.position.set(x, 0.6, z);
    scene.add(f.mesh);
    boards.push(f);
  });

  const ship: ShipState = { ...start };
  const cool = { port: 0, starboard: 0 };
  let helm: Helm = { turn: 0, sail: 0 }, time = 0, near: string | null = null, wind = 0.8;
  const focus = new THREE.Vector3(ship.x, 2.2, ship.z);

  const naval: Naval = {
    scene, focus, fog: SEA.fog, bloom: 0.35, grade: [0.96, 1.02, 1.03], halfWidth: 12, ship,
    get wind() { return wind; },
    get nearPort() { return near; },
    reload: (side) => cool[side],
    steer: (h) => (helm = h),
    drain: () => events.splice(0),
    fire(side) {
      if (cool[side] > 0) return false;
      cool[side] = SHIP.reload * (cannonsUpgraded ? 0.6 : 1);
      // broadsides leave at right angles to the hull
      const a = ship.heading + (side === "starboard" ? Math.PI / 2 : -Math.PI / 2);
      let used = 0;
      for (const b of balls) {
        if (b.m.visible || used >= (cannonsUpgraded ? 4 : 3)) continue;
        const along = (used++ - 1) * 1.3;
        b.m.position.set(ship.x + Math.cos(ship.heading) * along, 1.2, ship.z + Math.sin(ship.heading) * along);
        b.v.set(Math.cos(a) * 16, 3, Math.sin(a) * 16);
        b.m.visible = true;
      }
      return true;
    },
    tick(dt, t, px) {
      time += dt;
      wind = 0.8 + Math.sin(time * 0.05) * 1.6;
      ship.heading += helm.turn * SHIP.turnRate * dt;
      const v = sailSpeed(ship.heading, wind) * helm.sail;
      const nx = ship.x + Math.cos(ship.heading) * v * dt, nz = ship.z + Math.sin(ship.heading) * v * dt;
      const aground = PORTS.some((p) => Math.hypot(nx - p.x, nz - (p.z - 7)) < 4.8);
      if (!aground && Math.hypot(nx, nz) < 90) { ship.x = nx; ship.z = nz; }
      const h = waveHeight(ship.x, ship.z, t);
      const ch = Math.cos(ship.heading), sh = Math.sin(ship.heading);
      boat.position.set(ship.x, 0.05 + h * 0.8, ship.z);
      boat.rotation.set((waveHeight(ship.x - sh * 1.2, ship.z + ch * 1.2, t) - waveHeight(ship.x + sh * 1.2, ship.z - ch * 1.2, t)) * 0.2, -ship.heading, (waveHeight(ship.x + ch * 3, ship.z + sh * 3, t) - waveHeight(ship.x - ch * 3, ship.z - sh * 3, t)) * 0.12);
      crew.mesh.rotation.y = ship.heading;
      crew.frame(Math.floor(t * 2) % 2);
      focus.set(ship.x, 2.2, ship.z);
      water.position.set(Math.round(ship.x), 0, Math.round(ship.z) - 14);
      sun.position.set(ship.x - 10, 14, ship.z + 6);
      sun.target.position.set(ship.x, 0, ship.z);
      const uni = water.material.uniforms;
      uni["t"]!.value = t;
      (uni["ship"]!.value as THREE.Vector4).set(ship.x, ship.z, ch, sh);
      (uni["fogR"]!.value as THREE.Vector2).set((scene.fog as THREE.Fog).near, (scene.fog as THREE.Fog).far);
      markers.forEach((m) => (m.position.y = 0.6 + waveHeight(m.position.x, m.position.z, t)));
      const port = PORTS.find((p) => Math.hypot(ship.x - p.x, ship.z - p.z) < p.r)?.id ?? null;
      if (port && port !== near) events.push({ type: "dock", port });
      near = port;
      cool.port = Math.max(0, cool.port - dt);
      cool.starboard = Math.max(0, cool.starboard - dt);
      // encounters only in open water, while under sail
      if (!serpent.mesh.visible && !near && helm.sail > 0) sinceEncounter += dt;
      if (sinceEncounter > SHIP.encounterEvery) {
        sinceEncounter = 0;
        const a = ship.heading + (next(random) - 0.5) * 1.6;
        serpent.mesh.position.set(ship.x + Math.cos(a) * 14, 0, ship.z + Math.sin(a) * 14);
        serpent.mesh.visible = true;
        serpentHp = 6;
      }
      if (serpent.mesh.visible) {
        const dx = ship.x - serpent.mesh.position.x, dz = ship.z - serpent.mesh.position.z, dist = Math.hypot(dx, dz);
        serpent.mesh.position.x += (dx / dist) * 2.2 * dt;
        serpent.mesh.position.z += (dz / dist) * 2.2 * dt;
        serpent.mesh.position.y = waveHeight(serpent.mesh.position.x, serpent.mesh.position.z, t) - 0.5;
        serpent.frame(Math.floor(t * 4));
        if (dist < 4) { serpent.mesh.visible = false; events.push({ type: "encounter" }); }
      }
      for (const b of balls) {
        if (!b.m.visible) continue;
        b.v.y -= 9 * dt;
        b.m.position.addScaledVector(b.v, dt);
        const hit = serpent.mesh.visible && Math.hypot(b.m.position.x - serpent.mesh.position.x, b.m.position.z - serpent.mesh.position.z) < 2.4;
        if (hit || b.m.position.y < 0) {
          b.m.visible = false;
          burst(b.m.position.x, b.m.position.z);
          if (hit) {
            events.push({ type: "hit" });
            serpentHp -= cannonsUpgraded ? 2 : 1;
            if (serpentHp <= 0) { serpent.mesh.visible = false; events.push({ type: "sunk-serpent" }); }
          }
        }
      }
      ticks.forEach((f) => f(dt, t, px));
      scene.children.forEach((o) => { if (o instanceof THREE.Points) o.position.set(ship.x, 0, ship.z); });
      for (let i = boards.length - 1; i >= 0; i--) if (!boards[i]!.step(dt)) { boards[i]!.dispose(); boards.splice(i, 1); }
    },
    dispose() {
      gone = true;
      const materials = new Set<THREE.Material>([ballMat]);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => materials.add(m));
        }
      });
      ballGeo.dispose();
      materials.forEach((m) => m.dispose());
      owner.dispose();
      sun.shadow.map?.dispose();
    },
  };
  return naval;
}
