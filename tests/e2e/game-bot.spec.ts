import { expect, test, type Page } from "@playwright/test";

interface Snapshot {
  mode: string;
  frames: number;
  battle: string | null;
  busy: boolean;
  voices: number;
  stats: { geometries: number; textures: number; calls: number; triangles: number };
  game: { flags: string[]; level: number; location: string };
  lead: { x: number; z: number } | null;
  ship: { x: number; z: number; heading: number } | null;
}
declare global {
  interface Window {
    __game: {
      snapshot(): Snapshot;
      speed(n: number): void;
      warp(id: string, flags?: string[], level?: number): void;
      place(x: number, z: number): void;
      sea(): void;
      fight(foes: string[]): void;
      effects(): number;
      loadEffect(id: string): Promise<string>;
      delve(depth: number): void;
      calm(): void;
      floor(): { chests: { x: number; z: number; opened: boolean }[]; monsters: { x: number; z: number }[]; stairs: { x: number; z: number } } | null;
    };
  }
}

const snap = (page: Page) => page.evaluate(() => window.__game.snapshot());
const mode = (page: Page, m: string) => expect.poll(async () => (await snap(page)).mode, { timeout: 60_000 }).toBe(m);
// a whole battle takes a few hundred frames, and software rendering draws only a few a second
const finished = (page: Page) => expect.poll(async () => (await snap(page)).mode, { timeout: 400_000 }).toBe("result");
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/shots/${test.info().project.name}-${name}.png` });
const frames = async (page: Page, n: number) => {
  const from = (await snap(page)).frames;
  await expect.poll(async () => (await snap(page)).frames, { timeout: 60_000 }).toBeGreaterThan(from + n);
};

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await mode(page, "title");
});
test.afterEach(() => expect(errors).toEqual([]));

test("prologue: talk, move, fight the drake, open the sea", async ({ page }) => {
  await frames(page, 20);
  await shot(page, "01-title");
  await page.getByRole("button", { name: "New journey" }).click();
  await mode(page, "explore");
  await frames(page, 20);
  await shot(page, "02-roost");
  const from = (await snap(page)).lead!;
  await page.keyboard.down("d");
  await frames(page, 20);
  await page.keyboard.up("d");
  expect((await snap(page)).lead!.x).toBeGreaterThan(from.x);

  await page.evaluate(() => window.__game.place(2.5, -0.6));
  await page.getByRole("button", { name: "Talk to Old Shipwright" }).click();
  await mode(page, "dialog");
  await shot(page, "03-dialogue");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "We hunt it now." }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await mode(page, "explore");

  await page.evaluate(() => window.__game.place(4.5, -2.5));
  await page.getByRole("button", { name: "Fight Rogue Drake" }).click();
  await mode(page, "battle");
  await frames(page, 40);
  await shot(page, "04-battle");
  await page.evaluate(() => window.__game.speed(20));
  await page.getByRole("button", { name: "Auto: off" }).click();
  await finished(page);
  await shot(page, "05-victory");
  expect((await snap(page)).battle).toBe("won");
  await page.getByRole("button", { name: "Continue" }).click();
  await mode(page, "explore");
  expect((await snap(page)).game.flags).toContain("ship.repaired");
});

test("menus: party, skills, forge, map, save code round trip", async ({ page }) => {
  await page.getByRole("button", { name: "New journey" }).click();
  await page.getByRole("button", { name: "Menu" }).click();
  await mode(page, "menu");
  await shot(page, "06-party");
  await page.getByRole("button", { name: "Skills" }).click();
  await page.getByRole("button", { name: "Kaelen Drill" }).click();
  await page.getByRole("button", { name: "Learn" }).click();
  await shot(page, "07-skills");
  await page.getByRole("button", { name: "Forge" }).first().click();
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await shot(page, "08-map");
  await page.getByRole("button", { name: "Save and sync" }).click();
  await shot(page, "09-sync");
  const code = await page.locator("#out").inputValue();
  await page.locator("#in").fill(code.slice(0, -3));
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.locator("#note")).toContainText("damaged");
  await page.locator("#in").fill(code);
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.getByRole("button", { name: "Replace my save" }).click();
  await mode(page, "explore");
  await page.reload();
  await mode(page, "title");
  await expect(page.getByRole("button", { name: /Continue/ })).toBeVisible();
});

test("every place loads, scene changes free the GPU, every effect imports", async ({ page }) => {
  await page.getByRole("button", { name: "New journey" }).click();
  const places = ["solis", "fjords", "obsidian", "coral", "gate", "tavern", "roost"];
  const counts: string[] = [];
  for (let round = 0; round < 3; round++)
    for (const p of places) {
      await page.evaluate((id) => window.__game.warp(id), p);
      await frames(page, 12);
      const s = (await snap(page)).stats;
      if (round === 0) await shot(page, `10-${p}`);
      if (p === "roost") counts.push(`${s.geometries}/${s.textures}`);
      expect(s.calls).toBeLessThan(test.info().project.name === "phone" ? 250 : 300);
    }
  console.log("roost geometries/textures per round:", counts.join(" "));
  const nums = counts.map((c) => c.split("/").map(Number));
  expect(nums[2]![0]).toBeLessThanOrEqual(nums[1]![0]!);
  expect(nums[2]![1]).toBeLessThanOrEqual(nums[1]![1]!);
  const total = await page.evaluate(() => window.__game.effects());
  expect(total).toBe(244);
});

test("sailing: wind, broadside, encounter, dock", async ({ page }) => {
  test.setTimeout(500_000);
  await page.getByRole("button", { name: "New journey" }).click();
  await page.evaluate(() => { window.__game.warp("roost", ["prologue.briefed", "ship.repaired"]); window.__game.sea(); });
  await mode(page, "sail");
  const from = (await snap(page)).ship!;
  await page.keyboard.down("w");
  await frames(page, 30);
  await page.keyboard.up("w");
  const to = (await snap(page)).ship!;
  expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(0.5);
  await page.getByRole("button", { name: "Fire starboard" }).click();
  await frames(page, 6);
  await shot(page, "11-sailing");
  await page.evaluate(() => window.__game.speed(6));
  await page.keyboard.down("w");
  await page.keyboard.down("d");
  await mode(page, "battle");
  await page.keyboard.up("w");
  await page.keyboard.up("d");
  await frames(page, 20);
  await shot(page, "12-serpent");
  await page.evaluate(() => window.__game.speed(20));
  await page.getByRole("button", { name: "Auto: off" }).click();
  await finished(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await mode(page, "sail");
});

test("every kingdom boss and Bahamut can be beaten and the story ends", async ({ page }) => {
  test.setTimeout(1_500_000);
  await page.getByRole("button", { name: "New journey" }).click();
  const gates = { solis: "solis.purified", fjords: "fjords.thawed", obsidian: "obsidian.freed", coral: "coral.cannons" };
  const bosses = { solis: "solar", fjords: "glacial", obsidian: "magma", coral: "abyssal", gate: "bahamut" };
  const levels = [14, 30, 46, 62, 90];
  let i = 0;
  for (const [place, boss] of Object.entries(bosses)) {
    const flags = ["prologue.briefed", "ship.repaired", ...(place in gates ? [gates[place as keyof typeof gates]] : [])];
    await page.evaluate(([p, f, l]) => { window.__game.warp(p as string, f as string[], l as number); window.__game.speed(20); }, [place, flags, levels[i++]!] as const);
    await page.evaluate((b) => window.__game.fight([b]), boss);
    await page.getByRole("button", { name: "Auto: off" }).click();
    await finished(page);
    expect((await snap(page)).battle, boss).toBe("won");
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await mode(page, "dialog");
  await shot(page, "13-ending");
  expect((await snap(page)).game.flags).toContain("finale.won");
});

test("delve: chests, monsters, stairs, forge upgrades and gear on the sprite", async ({ page }) => {
  test.setTimeout(600_000);
  await page.getByRole("button", { name: "New journey" }).click();
  await mode(page, "explore");
  await page.evaluate(() => window.__game.warp("solis", [], 40));
  await page.evaluate(() => window.__game.delve(2));
  await mode(page, "explore");
  await frames(page, 10);
  await shot(page, "delve-start");
  const floor = (await page.evaluate(() => window.__game.floor()))!;
  const foe = floor.monsters[0]!;
  await page.evaluate(([x, z]) => { window.__game.speed(20); window.__game.place(x!, z!); }, [foe.x, foe.z]);
  await mode(page, "battle");
  await page.getByRole("button", { name: "Auto: off" }).click();
  await finished(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await mode(page, "explore");
  expect((await page.evaluate(() => window.__game.floor()))!.monsters.length).toBe(floor.monsters.length - 1);
  // the rest of the run checks chests and stairs, so nothing may give chase
  await page.evaluate(() => { window.__game.speed(1); window.__game.calm(); });
  const chest = floor.chests[0]!;
  await page.evaluate(([x, z]) => window.__game.place(x!, z!), [chest.x, chest.z]);
  await expect.poll(async () => (await page.evaluate(() => window.__game.floor()))!.chests[0]!.opened, { timeout: 60_000 }).toBe(true);
  await frames(page, 4);
  await shot(page, "delve-chest");
  await page.evaluate(([x, z]) => window.__game.place(x!, z!), [floor.stairs.x + 0.5, floor.stairs.z + 0.5]);
  await expect(page.getByText("Floor 3.")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Leave" }).click();
  expect((await snap(page)).game.location).toBe("solis");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Forge", exact: true }).click();
  await shot(page, "delve-forge");
});
