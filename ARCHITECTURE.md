# Architecture

Phase 1 audit result: the repository held one file, a 12-byte `README.md`. This is a greenfield build.

## 1. Stack

| Part | Choice | Why |
|---|---|---|
| Renderer | Three.js `0.187.x`, WebGL2 | One renderer for land, sea and battle |
| HUD | HTML and CSS over the canvas | Sharp text, accessibility and touch targets for free |
| Language and build | TypeScript, Vite | Standard for Three.js games |
| Storage | `idb-keyval` | Small, enough for whole-save records |
| Save validation | `zod` | One schema gives both the runtime check and the type |
| Offline | `vite-plugin-pwa` | Generates the precache manifest |
| Tests | Vitest, Playwright | Logic is tested without a browser |
| Effects | `patch-gg/pixelfx`, pinned | MIT, no dependencies |

PixiJS is not used. A second WebGL renderer would need its own context, atlas and state, and Three.js already draws the sprites. Exact versions are pinned when Phase 2 creates `package.json`.

## 2. Layout

```
src/
  main.ts                    boot and composition root
  core/                      loop, seeded RNG, typed event bus, input intents
  data/                      characters, skills, enemies, items, story, balance
  engine/
    battle/BattleEngine.ts   pure logic
    story/DialogueEngine.ts  pure logic
    items/LootCraftingSystem.ts  pure logic
    graphics/HD2DEngine.ts   renderer, camera, sprites, post chain
    naval/                   sailing, water, broadsides  (built as graphics/NavalEngine.ts)
    dungeon/                 seeded floor generator, no Three.js
    world/                   pathfinding, wandering, Tiled map reader, no Three.js
    vfx/PixelFxBridge.ts     effects and act timing
    audio/SoundEngine.ts     synthesis
    storage/SaveSyncManager.ts  saves, QR, WebRTC
  shaders/
  ui/                        HUD, menus, touch controls
tests/unit/  tests/e2e/game-bot.spec.ts
tools/bake-vfx/              pixelfx to atlas
```

## 3. Boundaries

```mermaid
flowchart LR
  Input[Input intents] --> Logic[Battle / Story / Items / Naval rules]
  Data[src/data] --> Logic
  Logic -- events --> Bus((Event bus))
  Bus --> Gfx[Graphics + VFX]
  Bus --> Audio
  Bus --> UI
  Logic -- state --> Save[SaveSyncManager]
```

- Logic modules import only `core` and `data`. An import test enforces this.
- Logic emits events and never waits for presentation. A battle can run headless at full speed, which is what the QA bot uses.
- One `GameState` tree is the only thing that is saved. Presentation state is derived.

## 4. Frame

1. Read input into intents.
2. Step logic at a fixed 60 Hz with a capped accumulator.
3. Update presentation with real elapsed time. Hit-stop scales this clock, not the logic.
4. Move the camera, then snap sprites to texels.
5. Render, bloom, combined post pass (which also tone-maps and writes sRGB).

Touch devices are capped at 60 FPS so a 120 Hz phone does not do double work. Hidden tabs stop the loop and suspend audio.

## 5. Post chain

| Tier | Pixel ratio | Shadows | Passes |
|---|---|---|---|
| Desktop | up to 2 | 2048 | bloom + combined |
| Mobile | up to 1.5 | 1024 | combined, with sprite glow baked in |

The combined pass holds tilt-shift, fog tint, tone mapping, grade and vignette in one shader. Folding in the output step saves mobile one full-screen pass. Quality steps down one level at a time, never in the first 10 seconds, and only when JavaScript time is under 10 ms.

## 6. Budgets

| Metric, worst active view | Desktop | Mobile |
|---|---|---|
| Frame time p95 | 16.7 ms | 16.7 ms |
| JavaScript per frame p95 | 6 ms | 10 ms |
| Draw calls | 300 | 150 |
| Triangles | 750k | 300k |
| Texture memory | 256 MB | 128 MB |
| First load, compressed | 3 MB | 3 MB |
| Compact save | 2.5 KB | 2.5 KB |

## 7. Decisions

| # | Decision | Alternative rejected |
|---|---|---|
| 1 | Battle engine is a pure reducer that returns events | Logic driven by animation callbacks cannot be simulated or replayed |
| 2 | Sprites are Y-rotated planes with alpha test | `THREE.Sprite` also pitches, which lifts feet off the ground |
| 3 | Set both texture filters to nearest | `minFilter` alone leaves enlarged sprites blurred, because `magFilter` defaults to linear |
| 4 | DOM HUD | A canvas HUD loses accessibility and text quality |
| 5 | One combined post pass | A pass per effect costs a full-screen read each on mobile |
| 6 | Bake common effects to atlases | 244 live simulations are not needed at runtime |
| 7 | Paste and QR before WebRTC | WebRTC needs hand-carried signalling with no backend |
| 8 | Skills distilled into rules, not copied in | See section 9 |

## 8. Build order

Each step ends playable or testable.

1. Scaffold, renderer, one diorama, sprites and post chain, measured on a real phone
2. Battle engine with 4 heroes and the Rogue Drake
3. Overworld, dialogue and quests for the prologue
4. Saves, paste and QR sync, offline install
5. Sailing and one landing
6. First full kingdom, with forge and loot
7. Remaining heroes, then the other three kingdoms
8. Finale, WebRTC, full audio score, release checks

The full brief is large: 15 heroes, 360 skill nodes, six chapters. Step 1 is first because it proves the riskiest claim, 60 FPS on a phone.

## 9. Skill ingestion

All 14 repositories were cloned and read on 2026-12-26. Their useful guidance is distilled into `.claude/rules/`. They are not copied in, for three reasons: their descriptions would load in every session, one is marked proprietary, and some contain steps this project does not want, such as publishing to a third-party site.

| Repository | Commit | Licence | What it gave this project |
|---|---|---|---|
| patch-gg/pixelfx | `5294518` | MIT | Effects, act timing, baking workflow |
| majidmanzarpour/threejs-game-skills | `def2d5b` | MIT | Budgets, hit-stop, disposal, bot playtests |
| Donchitos/Claude-Code-Game-Studios | `abc0de7` | MIT | Path-scoped rule format, data-driven and narrative rules |
| Playgama/gamedev-skills | `1fbad7d` | Apache-2.0 | Order of performance fixes, 60 FPS cap, warm-up rule |
| iart-ai/webgl-animation-skills | `e4430a8` | MIT | Shader wiring, GPU disposal |
| vercel-labs/agent-browser | `e461e8e` | Apache-2.0 | Exploratory browser checks |
| BKproduct/claude-code-skills | `e417c13` | Marked proprietary | Read only, nothing copied |
| valorisa/Claude-Skills | `698e8ed` | MIT | General workflow, no game content |
| anthropics/skills | `719bc4d` | Varies by skill | `webapp-testing` approach |
| vercel-labs/agent-skills | `18e8440` | MIT, stated in README | React and Vercel focus, not applicable |
| mattpocock/skills | `688f28b` | MIT | Test-first habits, small public surfaces per module |
| scottstts/Threejs-Awesome-Graphics-Agent-Skills | `9384ecd` | MIT | Post-chain order, bloom threshold, shared wave function, material limits |
| MengTo/Skills | `e822e1e` | MIT | `optimize-threejs-games` and `build-mobile-threejs-games`: measure first, degrade decoration first |
| vercel-labs/skills | `cf40f6e` | MIT | Installer for skills. Its `tsconfig` flags were used as a reference |

### Where each guideline applies

The ten subsystems are those in section 1 of the brief.

| # | Subsystem | Rule files | Main sources |
|---|---|---|---|
| 1 | 2.5D and naval engine | `hd2d-engine`, `naval-engine` | threejs-game-skills, scottstts, MengTo, webgl-animation-skills |
| 2 | PixelFX | `pixelfx-vfx` | pixelfx |
| 3 | Hero roster | `character-roster` | Luke's brief, Claude-Code-Game-Studios (data-driven rules) |
| 4 | Story and dialogue | `dialogue-story` | Luke's brief, Claude-Code-Game-Studios (narrative rules) |
| 5 | Break and Boost combat | `battle-system` | Luke's brief, Claude-Code-Game-Studios (data-driven rules), mattpocock (tests) |
| 6 | Equipment and forge | `crafting-items` | Luke's brief, Claude-Code-Game-Studios (data-driven rules) |
| 7 | Automated QA | `e2e-qa` | threejs-game-skills, agent-browser, anthropics, MengTo |
| 8 | Controls, saves and PWA | `pwa-sync` | This project's design, see below |
| 9 | Audio | `audio-synth` | This project's design |
| 10 | HUD | `CLAUDE.md` UI line, `SPEC.md` | Luke's brief, MengTo |

`typescript` applies to all ten.

Where a repository did not match the brief:

- **threejs-game-skills** has no 2.5D billboard or diorama recipe. That design is ours, and `VOTING_CARD.html` proves it.
- **Claude-Code-Game-Studios** is a studio process (agents, reviews, documents). It has no battle engine or dialogue code to reuse.
- **webgl-animation-skills** has no tilt-shift shader. Three.js ships one, which is the starting point.
- **agent-browser** is a Rust command-line tool, not a Playwright library.
- **gamedev-skills** covers performance and assets. It has no Playwright QA skill.
- **mattpocock/skills** has no Zod, strict-compiler or zero-`any` skill. Those rules were written here.
- **vercel-labs/agent-skills** and **vercel-labs/skills** have no guidance on PWA manifests, `idb-keyval`, WebRTC data channels or offline caching. Those rules were written here.
- **scottstts** targets realistic rendering, partly on WebGPU. Its FFT oceans, refraction and wide physical materials are left out, because they fit neither pixel art nor the mobile budget.
- **MengTo** `optimize-threejs-games` is a short checklist. It does not mention instancing or `NearestFilter`. Those rules came from the other sources and the Three.js source.
- **`BILLBOARD_FIXED_Y`** appears in none of the 14 repositories.

### Second brief (2026-12-27): added sources

| Source | Commit | Licence | Result |
|---|---|---|---|
| heydamir/unslop | `86c7e48` | CC BY 4.0 | `ui-hud` rule |
| statelyai/skills (found in place of `statelyai/xstate-skills`) | `713b311` | MIT | One line in `battle-system` |
| pmndrs/cannon-es | `dd971c4` | MIT | Library, not a skill. One line in `naval-engine` |
| DeadInternetStudios/100x-engineer-skill | `34b7ad3` | MIT | Process skill. "Done is shown, not said" matches `e2e-qa` |
| mapeditor/tiled-skills | | | Not found (clone refused) |
| gamedev-math/rpg-balancing-skills | | | Not found |
| easystarjs/pathfinding-skills | | | Not found |
| tonejs/skills | | | Not found |
| font-pool | | | No repository named. It is a font catalog service, not ingested |
