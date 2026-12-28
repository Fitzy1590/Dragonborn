# Architecture: Tollmere

## 1. Audit

Checked on 2026-12-28.

- `main` holds only a one-line `README.md`.
- Dragonborn, Luke's other game, is on branch `claude/project-thread-mp9t6u` (draft pull request 1). It has its own `CLAUDE.md`, `SPEC.md`, `ARCHITECTURE.md`, `FEATURE_PROGRESS.md` and voting card at the repository root, and a playable build with unit and browser tests.
- The brief did not say whether this game replaces Dragonborn. This plan assumes it does not. Everything here lives in `tollmere/`, so both branches can merge without a conflict and neither game changes the other's files.

## 2. What carries over from Dragonborn

Modules are copied into `tollmere/src/`, not shared. A shared package would mean editing Dragonborn while its pull request is open. If both games keep growing, extract one later.

| Dragonborn module | Use in Tollmere |
|---|---|
| `core/rng`, `core/log` | As is |
| `engine/world/pathfinding`, `tiled`, `wander` | As is, then add NPC schedules on top |
| `engine/graphics/HD2DEngine`, `BillboardManager`, `materials` | Adapt: camera distance must change in flight |
| `engine/vfx/PixelFxBridge` | As is, with a new spell table |
| `engine/battle/BattleEngine` | Adapt: three-way disciplines replace weapon weaknesses, and the shield changes after a crack |
| `engine/storage/SaveSyncManager` | Adapt: new save schema and database name |
| `engine/audio/SoundEngine` | Adapt: new themes, and buses the Hush can mute |
| `engine/story/DialogueEngine`, `items/LootCraftingSystem` | Adapt: they import Dragonborn's kingdoms and items |
| `ui/controls` | Adapt: add flight controls |
| `NavalEngine`, `DungeonGenerator`, all of `src/data` | Not used |

New work: `FlightEngine`, Steeplering rules and rival riders, the Sand Plate, wand affinity, the castle and its moving rooms, and all content.

## 3. Stack

Same as Dragonborn: TypeScript, Vite, Three.js, `idb-keyval`, Zod, `vite-plugin-pwa`, Vitest, Playwright and `patch-gg/pixelfx`. One addition:

- **`cannon-es`** for the clapper and rider collisions. Its last npm release was 0.20.0 in August 2022, so treat it as finished rather than maintained. It sits behind `FlightEngine`, and nothing else imports it.

Not used: PixiJS, Tone.js, XState. The reasons are in `SPEC.md`, section 14.

## 4. Layout

```
tollmere/
  CLAUDE.md  SPEC.md  ARCHITECTURE.md  FEATURE_PROGRESS.md  THIRD_PARTY.md  VOTING_CARD.html
  .claude/            rules, agents, settings and the stop hook for this game
  src/
    main.ts           modes and flow: title, explore, talk, duel, flight, menu
    core/             seeded RNG, log
    data/             balance, heroes, strays, moves, outfits, wardens, places, story
    engine/
      state.ts                     the saved GameState and every change to it
      battle/DuelEngine.ts         pure logic
      story/StoryEngine.ts         pure logic
      flight/FlightModel.ts        pure logic: riders, wind, bells
      world/                       wandering and A*
      graphics/TollmereEngine.ts   renderer, camera, post chain
      graphics/scenes.ts           places and the flats, built from data
      graphics/people.ts, creatures.ts   sprites drawn in code, outfits included
      graphics/BillboardManager.ts       animated sprites
      vfx/SpellFxBridge.ts         effects and timing
      audio/SoundEngine.ts         synthesis
      storage/SaveSyncManager.ts   saves and codes
    ui/                            menu, portraits, styles, controls
  tests/unit/  tests/e2e/game-bot.spec.ts
  tools/voting-card/  source of VOTING_CARD.html
```

Not built yet: `sport/Steeplering.ts`, `items/WandCrafting.ts`, schedules and the Sand Plate, WebRTC, and the other three house skins. `cannon-es` is not installed: free flight needs no rigid bodies, so it waits for the clapper.

File names follow the brief, except the renderer, which is `TollmereEngine.ts`.

## 5. Boundaries

- `state.ts`, `DuelEngine`, `StoryEngine`, `FlightModel`, `src/data` and the later `Steeplering` and `WandCrafting` never import Three.js, `cannon-es` or the DOM. An import test enforces this.
- Logic returns events. Graphics, audio and UI react to them and never change state.
- `FlightEngine` reports facts, such as "the clapper struck bell 3, last touched by team 0". `Steeplering` decides what they mean. The rules can then be tested without physics.
- The Sand Plate and the 3D scene read the same NPC positions. The plate never simulates its own.
- One `GameState` tree is the only thing saved.

## 6. Frame

1. Read input into intents.
2. Step logic, NPCs and physics at a fixed 60 Hz, with at most 3 steps per frame.
3. Interpolate riders and the clapper between the last two physics steps.
4. Update presentation with real elapsed time. Hit-stop scales this clock only.
5. Move the camera, snap ground sprites to texels, then render, bloom, and one combined post pass.

Physics runs only while someone is flying. Walking uses the tile grid.

## 7. Ground to air

| | Ground | Air |
|---|---|---|
| Camera distance | 30 units | 48 units |
| Pitch | 32 degrees | 32 degrees |
| Castle | Full detail near the player | Merged outer shell, one draw call per material |
| Collision | Tile grid | Spheres for riders and clapper, boxes for the castle |

Both sets are loaded before take-off is allowed, so the 0.8 second camera move hides the swap.

## 8. Budgets

| Metric, worst view | Desktop | Mobile |
|---|---|---|
| Frame time p95 | 16.7 ms | 16.7 ms |
| JavaScript per frame p95 | 6 ms | 10 ms |
| Of which physics | 1 ms | 2 ms |
| Draw calls | 300 | 150 |
| Triangles | 750k | 300k |
| Texture memory | 256 MB | 128 MB |
| First load, compressed | 3 MB | 3 MB |

The voting card's flight scene uses 137 draw calls and about 38,000 triangles, with shadows and post passes included, so the mobile limit is realistic but tight. Frame rate has not been measured on a real device.

## 9. Build order

Each step ends playable or testable. Luke voted on 2026-12-28. Steps 1 to 3 are built, with strays and outfits added, except for the real-phone frame rate in step 2.

1. Scaffold, copied modules, the castle yard, and one house theme
2. **Flight spike**: take off, circle the castle, land, and measure it on a real phone. This is the riskiest claim.
3. Duels with four heroes and the Candle Choir
4. Prologue, dialogue, saves and QR
5. NPC schedules and the Sand Plate
6. Steeplering with rival riders
7. First full chapter, wands and brews
8. Remaining heroes, chapters and themes, then the finale and release checks

## 10. Models and sessions

- Plan with `claude --model opusplan`: Opus plans and Sonnet executes. Subagents default to Haiku in `.claude/settings.json`.
- Start Claude Code inside `tollmere/`. Claude Code reads settings and hooks from the folder it starts in. From the repository root the rules still load when files here are opened, but this stop hook does not run.

## 11. Skill sources

Cloned on 2026-12-28. Guidance is distilled into `.claude/rules/` instead of being copied, so it loads only when it applies.

| # | Named in the brief | Result | Used for |
|---|---|---|---|
| 1 | majidmanzarpour/threejs-game-skills | `def2d5b`, MIT | Budgets, physics loop, hit-stop, bot tests |
| 2 | scottstts/Threejs-Awesome-Graphics-Agent-Skills | `9384ecd`, MIT | Post chain, materials |
| 3 | MengTo/Skills | `e822e1e`, MIT | Measure first, degrade decoration first |
| 4 | mapeditor/tiled-skills | **Not found** | Dragonborn's `tiled.ts` covers it |
| 5 | patch-gg/pixelfx | `5294518`, MIT | 244 effects |
| 6 | iart-ai/webgl-animation-skills | `e4430a8`, MIT | Shader wiring, disposal |
| 7 | heydamir/unslop | `86c7e48`, CC BY 4.0 | House theme rules |
| 7 | font-pool | **Not found**, no owner was given and `heydamir/font-pool` does not resolve | Fonts come from Fontsource |
| 8 | Donchitos/Claude-Code-Game-Studios | `abc0de7`, MIT | Data-driven and narrative rules. It has no duel engine |
| 9 | statelyai/xstate-skills | **Not found**. `statelyai/skills` read instead, `32084ba`, MIT | One status value per machine |
| 10 | gamedev-math/rpg-balancing-skills | **Not found** | Balance numbers are our own |
| 11 | easystarjs/pathfinding-skills | **Not found** | Dragonborn's A* covers it |
| 12 | pmndrs/cannon-es | `dd971c4`, MIT | A library, not a skill. Flight and the clapper |
| 13 | tonejs/skills | **Not found** | Dragonborn's synth covers it |
| 14 | Playgama/gamedev-skills | `1fbad7d`, Apache-2.0 | Order of performance fixes |
| 15 | vercel-labs/agent-browser | `e461e8e`, Apache-2.0 | Exploratory checks. A command-line tool, not a Playwright library |
| 16 | mattpocock/skills | `a4351dd`, MIT | Test-first habits. It has no Zod or `any` skill |
| 17 | vercel-labs/agent-skills, vercel-labs/skills | `18e8440`, `cf40f6e`, MIT | No PWA, IndexedDB or WebRTC guidance in either |
| 18 | anthropics/skills | `719bc4d`, licence varies | Web app testing approach |
| 19 | BKproduct/claude-code-skills | `e417c13`, marked proprietary | Read only, nothing copied |
| 20 | valorisa/Claude-Skills | `698e8ed`, MIT | `rescue-tokens`: short `CLAUDE.md`, one job per session |
| 20 | DeadInternetStudios/100x-engineer-skill | `34b7ad3`, MIT | "Done is shown, not said" |

"Not found" means the clone was refused. GitHub answers the same way for a private repository, so a private one would look identical.

## 12. Risks

| Risk | Plan |
|---|---|
| Flight at 60 FPS on a phone | Step 2 measures it before content is built on top |
| Broom controls on a touch screen | Test in step 2 with one thumb on the stick and one button |
| Rival riders that feel fair | Rules are pure, so 1,000 matches can be simulated to tune win rates |
| Size: 10 heroes, 240 nodes, six chapters | Content is data, and each build step is playable |
| Drift back toward Harry Potter | `SPEC.md` section 15 and the blocklist test |
