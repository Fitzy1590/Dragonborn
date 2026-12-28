import { expect, test, type Page } from "@playwright/test";
import { knownMoves } from "../../src/data/strays";
import { FLIGHT } from "../../src/engine/flight/FlightModel";

interface Snapshot {
  mode: string; frames: number; busy: boolean; voices: number;
  stats: { geometries: number; textures: number };
  game: { flags: string[]; level: number; place: string; wins: number; bells: number; evolved: number; party: string[]; team: number[]; treats: Record<string, number>; wears: Record<string, string>; strays: { uid: number; species: string; level: number; wears: string }[] };
  duel: { status: string; active: string | null; foes: { uid: string; ref: string; hp: number; trust: number; cracked: boolean }[] } | null;
  lead: { x: number; z: number } | null;
  wilds: { x: number; z: number; species: string }[];
  rider: { x: number; y: number; z: number; rung: number } | null;
}
interface Hook {
  snapshot(): Snapshot; speed(n: number): void; put(x: number, z: number): void;
  set(s: Record<string, unknown>, at?: string): void;
  duel(foes: ({ species: string; level: number } | { warden: string; level: number })[]): void;
  ride(x: number, y: number, z: number): void;
}
const snap = (page: Page) => page.evaluate(() => (window as unknown as { __game: Hook }).__game.snapshot());
const hook = <K extends keyof Hook>(page: Page, name: K, ...args: Parameters<Hook[K]>) =>
  page.evaluate(([n, a]) => ((window as unknown as { __game: Record<string, (...x: unknown[]) => unknown> }).__game[n as string]!(...(a as unknown[])), undefined), [name, args] as const);
const mode = (page: Page, m: string, timeout = 60_000) => expect.poll(async () => (await snap(page)).mode, { timeout }).toBe(m);
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/shots/${test.info().project.name}-${name}.png` });
const frames = async (page: Page, n: number) => {
  const from = (await snap(page)).frames;
  await expect.poll(async () => (await snap(page)).frames, { timeout: 60_000 }).toBeGreaterThan(from + n);
};
const stray = (uid: number, species: string, level: number) => ({ uid, species, level, xp: 0, moves: knownMoves(species, level).slice(-4), wears: "none" });
const act = (page: Page, a: string) => page.locator(`[data-act="${a}"]`);

let errors: string[], outside: string[];
test.beforeEach(async ({ page, baseURL }) => {
  errors = [];
  outside = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (r) => { if (!r.url().startsWith(baseURL!) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
  await page.goto("/");
  await page.waitForFunction(() => "__game" in window);
  await mode(page, "title");
});
test.afterEach(() => { expect(errors).toEqual([]); expect(outside).toEqual([]); });

/** Through the opening talk to the first step in the court. */
async function begin(page: Page, starter = "sootle"): Promise<void> {
  await act(page, "new").click();
  for (let i = 0; i < 20 && (await snap(page)).mode === "dialog"; i++) await page.locator(".dialog button").first().click();
  await mode(page, "starter");
  await page.locator(`[data-starter="${starter}"]`).click();
  await mode(page, "explore");
}

test("opening: choose a stray, walk, talk, save and come back", async ({ page }) => {
  await frames(page, 5);
  await shot(page, "01-title");
  await begin(page);
  const from = (await snap(page)).lead!;
  await page.keyboard.down("KeyD");
  await expect.poll(async () => (await snap(page)).lead!.x).toBeGreaterThan(from.x + 1);
  await page.keyboard.up("KeyD");
  await shot(page, "02-court");
  await hook(page, "put", 3, -2.6);
  const hob = page.getByRole("button", { name: "Talk to Hob" });
  await hob.click();
  await mode(page, "dialog");
  await shot(page, "03-talk");
  for (let i = 0; i < 20 && (await snap(page)).mode === "dialog"; i++) await page.locator(".dialog button").first().click();
  await mode(page, "explore");
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForFunction(() => "__game" in window);
  await act(page, "load").click();
  await mode(page, "explore");
  expect((await snap(page)).game.strays.map((s) => s.species)).toEqual(["sootle"]);
});

test("a wild duel can be won and levels the party and the stray", async ({ page }) => {
  await begin(page, "stiltlet");
  await hook(page, "speed", 30);
  await hook(page, "set", { level: 4, xp: 80, strays: [{ ...stray(1, "stiltlet", 4), xp: 80 }] , team: [1] }, "undercroft");
  const { wilds, game } = await snap(page);
  expect(wilds.length).toBeGreaterThan(0);
  await expect.poll(async () => { const w = (await snap(page)).wilds[0]; if (w) await hook(page, "put", w.x, w.z); return (await snap(page)).mode; }, { timeout: 60_000 }).toBe("duel");
  await expect.poll(async () => page.locator("[data-cast]:not(:disabled)").count(), { timeout: 60_000 }).toBeGreaterThan(0);
  await shot(page, "04-duel");
  await act(page, "auto").or(act(page, "guard")).first().click();
  await expect.poll(async () => {
    const s = await snap(page);
    if (s.mode === "duel" && !s.busy) await page.evaluate(() => { const on = document.querySelector<HTMLElement>("[data-act=auto]"); if (on && on.getAttribute("aria-pressed") === "false") on.click(); });
    return s.mode;
  }, { timeout: 150_000 }).toBe("result");
  await shot(page, "05-result");
  await act(page, "continue").click();
  await mode(page, "explore");
  const after = await snap(page);
  expect(after.game.wins).toBe(game.wins + 1);
  expect(after.game.level).toBeGreaterThan(4);
  expect(after.game.strays[0]!.level).toBeGreaterThan(4);
  expect(after.wilds.length).toBe(wilds.length - 1);
});

test("treats win a wild stray over, and it joins", async ({ page }) => {
  await begin(page);
  await hook(page, "speed", 30);
  await hook(page, "set", { level: 12, treats: { Ember: 9, Frost: 9, Gale: 9, Root: 9 } });
  await hook(page, "duel", [{ species: "kilnewt", level: 3 }]);
  await expect.poll(async () => {
    await page.evaluate(() => {
      const free = (s: string) => document.querySelector<HTMLButtonElement>(`${s}:not(:disabled)`);
      (free("[data-act=offer]") ?? free("[data-act=guard]"))?.click();
    });
    return (await snap(page)).mode;
  }, { timeout: 150_000 }).toBe("result");
  await expect(page.getByText("A new friend")).toBeVisible();
  const { game } = await snap(page);
  expect(game.strays.map((s) => s.species)).toEqual(["sootle", "kilnewt"]);
  expect(game.team).toHaveLength(2);
});

test("a stray evolves, wears a trinket, and a hero changes clothes", async ({ page }) => {
  await begin(page);
  await hook(page, "set", { strays: [stray(1, "sootle", 9)], team: [1] });
  await frames(page, 2);
  await act(page, "menu").click();
  await page.getByRole("button", { name: "Evolve into Flumole" }).click();
  await mode(page, "evolve");
  await act(page, "evolved").click({ timeout: 30_000 });
  await mode(page, "menu");
  await expect(page.getByRole("heading", { name: "Flumole" })).toBeVisible();
  const trinket = page.locator('[data-trinket]:not([data-trinket="none"]):not(:disabled)').first();
  const id = await trinket.getAttribute("data-trinket");
  await trinket.click();
  await shot(page, "06-strays");
  await page.locator("#tab-clothes").click();
  await page.locator('[data-wear]:not([data-wear="own"]):not(:disabled)').first().click();
  await shot(page, "07-clothes");
  await page.locator("#tab-book").click();
  await shot(page, "08-book");
  await page.locator("[data-close]").click();
  await mode(page, "explore");
  await frames(page, 3);
  await shot(page, "09-dressed");
  const { game } = await snap(page);
  expect(game.strays[0]).toMatchObject({ species: "flumole", wears: id });
  expect(game.evolved).toBe(1);
  expect(Object.keys(game.wears)).toEqual(["odalys"]);
});

test("broom flight rings all six bells and lands on the sands", async ({ page }) => {
  await begin(page);
  await hook(page, "put", 10.6, -0.2);
  await page.getByRole("button", { name: "Take off" }).click();
  await mode(page, "flight");
  const low = (await snap(page)).rider!.y;
  await page.keyboard.down("Space");
  await expect.poll(async () => (await snap(page)).rider!.y).toBeGreaterThan(low + 1);
  await page.keyboard.up("Space");
  await shot(page, "10-flight");
  const masts = await page.locator("[data-bell]").count();
  expect(masts).toBe(6);
  for (const [x, z, y] of FLIGHT.masts) {
    const before = (await snap(page)).rider!.rung;
    await expect.poll(async () => { await hook(page, "ride", x + 1.1, y - 0.4, z); await frames(page, 1); return (await snap(page)).rider!.rung; }).toBeGreaterThan(before);
  }
  await hook(page, "ride", 15, 5, 3);
  await frames(page, 2);
  await page.getByRole("button", { name: "Land on sands" }).click();
  await mode(page, "explore");
  await frames(page, 5);
  await shot(page, "11-sands");
  const { game } = await snap(page);
  expect(game).toMatchObject({ bells: 6, place: "sands" });
  expect(game.flags).toContain("sands.seen");
});

test("the Candle Choir waits for three strays, then can be settled", async ({ page }) => {
  await begin(page);
  await hook(page, "speed", 30);
  await hook(page, "set", { level: 14 }, "undercroft");
  await hook(page, "put", 10.4, -1.2);
  const face = page.getByRole("button", { name: "Face the Candle Choir" });
  await face.click();
  await expect(page.getByText("The door opens to three strays")).toBeVisible();
  expect((await snap(page)).mode).toBe("explore");
  await hook(page, "set", { strays: [stray(1, "flumole", 14), stray(2, "wadewillow", 14), stray(3, "dozemantle", 14)], team: [1, 2, 3] }, "undercroft");
  await hook(page, "put", 10.4, -1.2);
  await face.click();
  for (let i = 0; i < 20 && (await snap(page)).mode === "dialog"; i++) await page.locator(".dialog button").first().click();
  await mode(page, "duel");
  await frames(page, 10);
  await shot(page, "12-choir");
  await expect.poll(async () => {
    await page.evaluate(() => { const on = document.querySelector<HTMLElement>("[data-act=auto]"); if (on && on.getAttribute("aria-pressed") === "false") on.click(); });
    return (await snap(page)).mode;
  }, { timeout: 160_000 }).toBe("result");
  await act(page, "continue").click();
  await mode(page, "dialog");
  for (let i = 0; i < 20 && (await snap(page)).mode === "dialog"; i++) await page.locator(".dialog button").first().click();
  await mode(page, "explore");
  expect((await snap(page)).game.flags).toContain("choir.settled");
});

test("saves: a code round-trips, and a bad or foreign code changes nothing", async ({ page }) => {
  await begin(page, "nodkin");
  await act(page, "menu").click();
  await page.locator("#tab-save").click();
  const code = await page.locator("#out").inputValue();
  expect(code.startsWith("TLM1.")).toBe(true);
  for (const bad of ["RVN1.00000000.e30", code.slice(0, -4) + "AAAA", "nonsense"]) {
    await page.locator("#in").fill(bad);
    await page.locator("[data-import]").click();
    await expect(page.locator("#note")).not.toBeEmpty();
    await expect(page.getByRole("button", { name: "Replace my save" })).toHaveCount(0);
  }
  await page.locator("#in").fill(code);
  await page.locator("[data-import]").click();
  await page.getByRole("button", { name: "Replace my save" }).click();
  await mode(page, "explore");
  expect((await snap(page)).game.strays[0]!.species).toBe("nodkin");
});

test("controls are big enough to touch and stay on the screen", async ({ page }) => {
  const check = async (where: string) => {
    const bad = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("#hud button")].map((b) => ({ t: b.textContent!.slice(0, 20), r: b.getBoundingClientRect(), scrolls: !!b.closest(".sheet") })).filter(({ r }) => r.width > 0).filter(({ r, scrolls }) => r.width < 43.5 || r.height < 43.5 || (!scrolls && (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1))).map(({ t, r }) => `${t} ${r.width}x${r.height} at ${r.left},${r.top}`));
    expect(bad, where).toEqual([]);
  };
  await check("title");
  await begin(page);
  await check("court");
  for (const size of [page.viewportSize()!, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    await hook(page, "set", {});
    await hook(page, "duel", [{ species: "whistoat", level: 3 }, { species: "lintle", level: 3 }]);
    await expect.poll(async () => page.locator("[data-cast]:not(:disabled)").count(), { timeout: 60_000 }).toBeGreaterThan(0);
    await check(`duel ${size.width}`);
    // no foe card may sit under the commands
    const [foe, cmds] = await Promise.all([page.locator(".foe-card").last().boundingBox(), page.locator(".cmds").boundingBox()]);
    expect(foe!.y + foe!.height <= cmds!.y || foe!.x + foe!.width <= cmds!.x, `foe card is covered at ${size.width}`).toBe(true);
    await hook(page, "set", {});
  }
  await act(page, "menu").click();
  await expect(page.locator("[data-close]")).toBeInViewport();
});

test("moving between places leaks nothing", async ({ page }) => {
  await begin(page);
  // textures reach the GPU when a pose is first shown, so freeze the world: one pose each, every visit
  await hook(page, "speed", 0);
  const visit = async (rounds: number) => {
    for (let i = 0; i < rounds; i++) for (const at of ["undercroft", "sands", "court"]) { await hook(page, "set", {}, at); await frames(page, 2); }
    await frames(page, 10);
    return (await snap(page)).stats;
  };
  const first = await visit(1), last = await visit(5);
  expect(last.geometries).toBeLessThanOrEqual(first.geometries + 2);
  expect(last.textures).toBeLessThanOrEqual(first.textures + 2);
});
