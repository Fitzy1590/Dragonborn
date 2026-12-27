# SPEC: Dragonborn: Realms of the Wyrm

Package id: `com.fitzy.dragonborn`. Targets: Android Chrome and desktop Chrome.

Items marked **[BRIEF]** come from Luke's brief and are fixed. Items marked **[PROPOSED]** fill a gap in the brief and can change before the feature that uses them is built. Acceptance criteria have ids (`AC-…`), which tests and reviews cite.

## 1. Player promise

Lead a party of dragon-marked heroes across four kingdoms, in any order, by land and sea. Win fights by reading weaknesses, breaking shields and choosing when to spend Boost.

- Core loop: explore, fight or talk, earn materials and levels, forge and build the party, reach a kingdom's dragon.
- Party: 4 active heroes from a roster of 15. **[PROPOSED]**
- Session target: one meaningful step (a fight, a conversation, a landing) in under 3 minutes. **[PROPOSED]**

## 2. Visual engine

**[BRIEF]** 3D diorama, fixed 32 degree camera, Y-axis billboard sprites, nearest filtering, capped pixel ratio, tilt-shift, bloom, soft shadows, fog, vignette.

- AC-G1: Sprite texels have hard edges at pixel ratios 1, 2 and 3 on both targets.
- AC-G2: Sprites stay upright, and their feet touch the ground at every camera position.
- AC-G3: The tilt-shift focus band follows the active subject.
- AC-G4: Entering and leaving a scene 10 times returns `renderer.info.memory` to its baseline.
- AC-G5: p95 frame time is at most 16.7 ms on the reference phone and desktop, measured after a 10 second warm-up on real hardware.

The reference phone has not been chosen (see section 13).

## 3. Naval exploration

**[BRIEF]** Sail *The Wyrmwing*, with dynamic water, wind, broadside cannons, island landings and sea monsters.

- Speed is `maxSpeed * lerp(0.35, 1, windAlignment)`. Broadsides have separate port and starboard reloads. **[PROPOSED]**
- AC-N1: The ship can always make headway in any wind.
- AC-N2: The hull follows the same wave function that the water shader draws.
- AC-N3: Landing and sea encounters return the player to the same position and heading.
- AC-N4: Sailing is locked until the Rogue Drake is defeated.

## 4. Heroes

### 4.1 Stats

**[BRIEF]** `HP = BaseHP + Level * GrowthHP`, levels 1 to 100. **[PROPOSED]** All other stats use the same form, and the numbers below are a first balance pass.

| # | Hero | HP base/growth | ATK | MAG | DEF | RES | SPD |
|---|---|---|---|---|---|---|---|
| 1 | Kaelen Pyreheart | 220 / 48 | 20 / 3.4 | 10 / 1.6 | 18 / 2.8 | 10 / 1.7 | 10 / 0.9 |
| 2 | Lyra Frostweaver | 130 / 28 | 8 / 1.2 | 22 / 3.8 | 8 / 1.3 | 16 / 2.7 | 11 / 1.1 |
| 3 | Seraphina Lightbringer | 180 / 39 | 12 / 1.9 | 18 / 3.0 | 15 / 2.4 | 18 / 2.9 | 9 / 0.8 |
| 4 | Vane Nightshade | 140 / 31 | 19 / 3.3 | 10 / 1.6 | 9 / 1.4 | 10 / 1.6 | 17 / 1.7 |
| 5 | Roderick Stormlance | 175 / 38 | 20 / 3.4 | 12 / 2.0 | 13 / 2.1 | 11 / 1.8 | 13 / 1.2 |
| 6 | Thorin Thunderhand | 205 / 45 | 22 / 3.7 | 9 / 1.4 | 14 / 2.2 | 10 / 1.6 | 11 / 1.0 |
| 7 | Malakor Voidwalker | 145 / 32 | 14 / 2.2 | 21 / 3.6 | 9 / 1.4 | 15 / 2.5 | 10 / 0.9 |
| 8 | Gromm Stonebreaker | 260 / 56 | 16 / 2.6 | 8 / 1.2 | 22 / 3.6 | 13 / 2.1 | 6 / 0.5 |
| 9 | Elowen Whisperwind | 150 / 33 | 9 / 1.4 | 19 / 3.2 | 10 / 1.6 | 17 / 2.8 | 12 / 1.1 |
| 10 | Aurelia Vane | 160 / 35 | 18 / 3.0 | 16 / 2.7 | 11 / 1.8 | 12 / 2.0 | 15 / 1.4 |
| 11 | Zephyr Fizzlewick | 150 / 33 | 17 / 2.8 | 17 / 2.8 | 11 / 1.7 | 11 / 1.8 | 12 / 1.1 |
| 12 | Kieran Wildfang | 155 / 34 | 20 / 3.4 | 10 / 1.6 | 10 / 1.6 | 11 / 1.8 | 16 / 1.5 |
| 13 | Prof. Timothy Clockwork | 135 / 29 | 7 / 1.1 | 20 / 3.4 | 9 / 1.4 | 17 / 2.8 | 14 / 1.4 |
| 14 | Valerie Songweaver | 150 / 33 | 12 / 1.9 | 17 / 2.8 | 11 / 1.7 | 15 / 2.4 | 15 / 1.4 |
| 15 | Astrid Star-Gazer | 135 / 29 | 8 / 1.2 | 23 / 3.9 | 8 / 1.3 | 16 / 2.6 | 10 / 1.0 |

### 4.2 Combat identity

**[BRIEF]** Weapon, element, passive and ultimate. **[PROPOSED]** The weakness tags.

The brief fixes six weaknesses: Fire, Ice, Lightning, Sword, Spear and Staff. Read literally, only six of the 15 heroes (Kaelen, Lyra, Roderick, Thorin, Aurelia, Zephyr) could ever break a shield. So each weapon belongs to one of three families, and every hero can contribute:

- **Sword** (edged): greatsword, daggers, battleaxes, scythe, rapier
- **Spear** (piercing): dragon spear, longbow, hand cannon
- **Staff** (blunt or focus): staff, mace, warhammer, wand, grimoire, lute, astrolabe

| Hero | Weapon / element | Weakness tags | Passive | Ultimate |
|---|---|---|---|---|
| Kaelen Pyreheart, Ignis Dragon-Knight | Greatsword / Fire | sword, fire | Dragon Armor | Inferno Cleave |
| Lyra Frostweaver, Glacial Cryomancer | Staff / Ice | staff, ice | Chilling Touch | Absolute Zero Blizzard |
| Seraphina Lightbringer, Radiant Dawn-Cleric | Mace and shield / Light | staff | Sacred Grace | Divine Dragon Revival |
| Vane Nightshade, Shadow Wyrm-Thief | Dual daggers / Dark | sword | Shadow Step | Eclipse Execution |
| Roderick Stormlance, Arcane Dragoon | Dragon spear / Lightning | spear, lightning | Sky Hunter | Skystrike Dragon Dive |
| Thorin Thunderhand, Storm Sovereign | Dual battleaxes / Lightning | sword, lightning | Static Feedback | Chain Maelstrom |
| Malakor Voidwalker, Abyssal Necromancer | Scythe / Void | sword | Nether Drain | Summon Skeletal Wyrm |
| Gromm Stonebreaker, Tectonic Paladin | Warhammer and shield / Earth | staff | Unyielding Granite | Fissure Wall |
| Elowen Whisperwind, Vernal Druid | Wand / Nature | staff | Photosynthesis | Grasping Vine Tangle |
| Aurelia Vane, Spellblade Duelist | Rapier / Fire and Ice | sword, fire, ice | Dual Affinity | Elemental Blade Cascade |
| Zephyr Fizzlewick, Alchemic Bomb-Master | Hand cannon / Acid and Fire | spear, fire | Volatile Compound | Chemical Supernova |
| Kieran Wildfang, Beastmaster Huntsman | Longbow / Wind | spear | Eagle Eye | Arrow Rain Volley |
| Prof. Timothy Clockwork, Chrono Scholar | Grimoire / Time and Cosmic | staff | Quickened Tempo | Time Stop Epoch |
| Valerie Songweaver, Skald War-Bard | Lute / Sound and Wind | staff | Harmonate | Song of the Wyrm-King |
| Astrid Star-Gazer, Celestial Astrologer | Astrolabe / Cosmic | staff | Stellar Alignment | Supernova Meteor Fall |

Elements outside the six still deal damage and apply statuses. They do not remove shield points.

### 4.3 Skill trees

**[BRIEF]** Three branches per hero: A class mastery, B dragon awakening, C team synergy. **[PROPOSED]** Eight nodes per branch (five skills or upgrades, two stat nodes, one capstone), 24 per hero and 360 in total. One skill point every 2 levels gives 50 points for costs of 1 to 4, so a hero can finish about two branches.

| Hero | A capstone | B capstone | C capstone |
|---|---|---|---|
| Kaelen | Ember Guard: counter while armoured | Ignis Form: cleaves burn | Shared Scales: party takes less fire damage |
| Lyra | Deep Freeze: frozen foes lose a shield point | Rime Wyrm: ice hits all foes | Cold Snap: allies crit frozen foes |
| Seraphina | Dawn Ward: overheal becomes a barrier | Radiant Wings: revive with full BP | Benediction: heals grant 1 BP |
| Vane | Opened Vein: bleeding stacks | Umbral Scales: untargetable after a kill | Marked: next ally hit is a crit |
| Roderick | High Jump: strike after a turn airborne | Storm Wing: dives chain lightning | Vanguard: party acts sooner after a break |
| Thorin | Twin Storm: basic attacks hit twice | Thunder Scales: attackers are shocked | Conductor: lightning allies gain power |
| Malakor | Soul Harvest: kills restore MP | Bone Drake: summon stays an extra turn | Blood Pact: party gains lifesteal |
| Gromm | Bulwark: guards the weakest ally | Stone Wyrm: immune to stagger | Bedrock: party cannot be one-shot |
| Elowen | Overgrowth: regeneration spreads | Verdant Coil: roots delay turns | Symbiosis: healing also cleanses |
| Aurelia | Riposte: dodge, then counter | Twin Flame: fire and ice in one hit | Prismatic Edge: allies borrow Aurelia's element |
| Zephyr | Unstable Mix: bombs chain | Acid Breath: defence down on all foes | Field Kit: items affect the party |
| Kieran | Called Shot: choose the shield hit | Sky Drake: pet attacks each turn | Pack Tactics: bonus per ally on one target |
| Timothy | Rewind: undo one ally's turn | Epoch Scales: extra turn below half HP | Tempo: party speed up after a boost |
| Valerie | Encore: repeat the last song | Wyrmsong: songs also damage | Chorus: two songs at once |
| Astrid | Constellation: spells gain power in sequence | Comet Heart: meteors remove 2 shield points | Fate Thread: party crits are shared |

- AC-H1: The registry holds 15 heroes, 3 branches each, with unique ids.
- AC-H2: Every hero has at least one weakness tag.
- AC-H3: Stat functions match section 4.1 at levels 1, 50 and 100.

## 5. Battle

**[BRIEF]** Shield points, six weaknesses, a one-turn stun on break, and Boost Points.

**[PROPOSED]** numbers:

- Turn order is by SPD each round and is always visible.
- +1 BP per turn, except the turn after boosting. Hold up to 5, spend up to 3.
- Boosting adds one hit per BP to physical attacks, or 0.9x power per BP to magic.
- `damage = power * A * A / (A + D) * weakness * break * crit * variance`
  - `A` is ATK or MAG, and `D` is DEF or RES
  - weakness 1.3, break 2.0, crit 1.5, variance 0.95 to 1.05
- Each hit that matches a weakness removes one shield point. A weakness is hidden until it is struck once.

- AC-B1: The same seed and actions always give the same result.
- AC-B2: A broken enemy loses exactly one turn, then its shields refill.
- AC-B3: A boss passes through all three phases, and one hit cannot skip a phase.
- AC-B4: A 50-battle bot run ends with no exception and no stalled state.

## 6. Story

**[BRIEF]** Prologue, four kingdoms in any order, then the finale.

| Chapter | Ruler | Goal | Boss | Crest |
|---|---|---|---|---|
| Prologue: Dragon's Roost | none | Repair *The Wyrmwing* | Rogue Drake | none |
| Sun-Kingdom of Solis | King Reginald | Purify the Solar Spire, or depose the King | Solar Emperor Drake | Sun |
| Glacial Iron Fjords | Queen Freya | Thaw the throne's frozen egg | Glacial Leviathan | Frost |
| Volcanic Atoll of Obsidian | King Valerius | Free the enslaved miners | Magma Titan Wyrm | Ember |
| Sunken Citadel of Coral | Queen Thalassa | Upgrade the naval cannons | Abyssal Leviathan | Tide |
| Finale: the Wyrm-Gate | none | Place the four Royal Crests | Void Wyrm-King Bahamut | none |

**[PROPOSED]** Enemy level follows crests held, so any order stays fair: 0 crests is about level 12, then 28, 44 and 60, with the finale at 80.

**[BRIEF]** Dialogue branches, portraits have three states (Neutral, Heroic, Wounded), and there are main and side quest trackers.

- AC-S1: An automated run completes the kingdoms in all 24 orders.
- AC-S2: No dialogue tree has a dead end or an unreachable node.
- AC-S3: The choice in Solis changes at least one later scene and the ending.

## 7. Items and Dragon Forge

**[BRIEF]** Five slots (weapon, off-hand, armor, accessory, dragon relic), boss materials and tier 10 Mythic gear.

**[PROPOSED]** sources, because the brief names three materials for four kingdom bosses:

| Material | Sources |
|---|---|
| Volcanic Scales | Magma Titan Wyrm, Solar Emperor Drake |
| Frost Core Shards | Glacial Leviathan |
| Storm Teeth | Abyssal Leviathan, Rogue Drake |

- AC-I1: Every ingredient has a source, and every recipe can be completed in one playthrough.
- AC-I2: Crafting never consumes materials without granting the item.
- AC-I3: Reloading a save does not change a loot roll.

### 7.1 Chests, upgrades and worn gear

- Every land scene except the tavern has two chests. A chest pays out once per save.
- A dropped item has a rarity (Common, Magic, Rare, Legendary), an item level and 0 to 3 extra stats.
- Any owned item can be upgraded to +5. Each level adds 15% to its stats and costs gold, plus a material from +4.
- The bag holds 60 items. Drops beyond that are sold.
- AC-I4: Opening a chest, reloading and opening it again pays nothing.
- AC-I5: Equipping or upgrading changes the hero's stats shown in the party menu.
- AC-I6: The equipped weapon, armour and shield change the hero's sprite in the world, in battle and in portraits.

### 7.2 The Delve

- A dungeon entrance stands in each outdoor land scene except the cathedral.
- Floors are generated from a seed: rooms, corridors, torches, roaming monsters, chests and stairs. Every third floor has a boss.
- Monsters chase the party when close. Item level rises with depth. The save records the deepest floor reached.
- AC-D1: The same seed and depth give the same floor.
- AC-D2: Stairs, chests and monsters are always reachable.
- AC-D3: Leaving or losing returns the party to the place it entered from.

## 8. Visual effects

**[BRIEF]** `patch-gg/pixelfx` effects and attack chains: wind-up, strike, freeze on impact, target hit, recovery.

The library has 244 effects, of which 12 are full chained moves. A chain does not have a fixed 12 frames. Its length and freeze times come from the effect's own data.

- AC-V1: Each hero's ultimate has its own effect or chain.
- AC-V2: At each hit, the actor, target and effect freeze together for the time the effect declares.
- AC-V3: Reduced motion removes shake and full-screen flashes.

## 9. Audio

**[BRIEF]** Fully synthesised sword, fire, growl, sea and battle music, with no audio downloads. The brief says both 16-bit and 32-bit. This spec uses a 16-bit console sound.

- AC-A1: No audio starts before a user gesture, and it stops when the tab is hidden.
- AC-A2: A 10 minute battle does not grow the count of live audio nodes.

## 10. Controls and HUD

**[BRIEF]** Desktop: WASD or arrows, Z/X/C/Space, and the Gamepad API. Android: virtual joystick or D-pad, touch buttons of at least 44dp, `navigator.vibrate(15)`.

**[BRIEF]** HUD: Obsidian `#0B0E14`, HP/BP `#10B981`, active turn `#00F2FE`, break `#F59E0B`, instant transitions. The theme that Luke picks sets the type and materials around those signals.

- AC-U1: Every action can be reached by keyboard, gamepad and touch.
- AC-U2: Touch targets are at least 44 by 44 CSS pixels with 8 pixels between them.
- AC-U3: HP, BP, turn and break states never depend on colour alone.
- AC-U4: Text contrast is at least 4.5:1.

## 11. Saves, sync and PWA

**[BRIEF]** IndexedDB autosave, one-tap QR or Base64 export, WebRTC direct transfer, offline launch.

Sync ships in this order, because each step works without the next:

1. **Copy and paste, or a file.** Always works.
2. **QR.** A compact save fits one code if it stays under 2,953 bytes. Above that it becomes an animated sequence.
3. **WebRTC.** With no backend, the two devices must exchange an offer and an answer by QR or paste. With no STUN or TURN server it works only on the same network.

- AC-P1: A save exported on Android imports on desktop with an identical state hash, and the reverse.
- AC-P2: A corrupt, oversized or newer-schema payload is rejected and the current save is untouched.
- AC-P3: After the first load, the game starts with the network off.
- AC-P4: An update never interrupts a battle.
- AC-P5: Every imported or stored save is parsed by one strict schema before it reaches game state. Unknown keys, wrong types and out-of-range numbers are rejected.

## 12. Diagnostics and QA

- Logging is off by default. When it is off, it writes nothing and allocates nothing per frame.
- "Export diagnostics" makes one text file with system data, a state snapshot and errors. Tokens, keys, passwords and cookies become `[REDACTED]`.
- `tests/e2e/game-bot.spec.ts` uses Playwright. `agent-browser` is a separate command-line tool that drives Chrome directly. It is used for exploratory checks, not as a Playwright plugin.
- AC-Q1: The bot completes battle, dialogue, menu and sailing loops with zero uncaught errors.
- AC-Q2: Heap and GPU resource counts are stable across 20 scene changes.
- Headless Chrome in CI renders in software, so it cannot prove 60 FPS. CI checks JavaScript time and draw calls. AC-G5 is measured on real devices.

## 12a. Second brief (2026-12-27), waiting on a vote

No code for these until Luke picks on the refreshed voting card. All are **[PROPOSED]**.

| Brief asks for | Build today | Proposal |
|---|---|---|
| Tiled `.tmx` / JSON maps | Scenes built in code | Add a Tiled JSON loader for layers, elevation and collision |
| A* pathfinding, NPC wandering, line of sight | NPCs stand still, monsters chase directly | Own small A*, no library |
| `cannon-es` arcs and collisions | Closed-form arcs | Keep |
| Tone.js | Web Audio | Keep |
| XState-style battle timeline | Typed state in `BattleEngine` | Keep |
| Space Grotesk or Inter, obsidian HUD `#0B0E14` | Rajdhani, Tidewrought colors | Follows the theme vote |
| 60 FPS | Not measured on a device | Needs a named reference phone |

## 13. Open questions

1. Which phone is the 60 FPS reference device?
2. "HD-2D" is a live registered US trademark of Square Enix (serial 88279578, classes 9 and 41). It is safe as internal shorthand. Store pages and marketing should say "2.5D pixel art". "Dragonborn" is also prominent in *The Elder Scrolls V: Skyrim*, so check the title before a store release. This is a flag, not legal advice.
3. `com.fitzy.dragonborn` suggests a Play Store build. A Trusted Web Activity wrapper is not in this scope.

## 14. Out of scope

Multiplayer, accounts, cloud saves, in-app purchases, iOS Safari and localisation beyond string tables.
