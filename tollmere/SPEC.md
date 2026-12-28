# SPEC: Tollmere: The Long Hush

Package id: `com.fitzy.tollmere`. Targets: Android Chrome and desktop Chrome.

**[BRIEF]** marks a system that Luke's brief asks for. **[PROPOSED]** marks a number or design that fills a gap and can change before the feature is built. Acceptance criteria have ids (`AC-…`), which tests and reviews cite.

The brief described a Harry Potter game. This spec keeps its systems and replaces everything that came from Harry Potter with original work. See section 15.

## 1. Player promise

You are a student at Tollmere, a castle whose bells keep a silence called the Hush away from the coast. Explore it by foot and by broom, win duels by answering your opponent's discipline, and recast four cracked bells in any order.

- Core loop: explore, meet people, duel or fly, earn materials and levels, make wands and brews, recast a bell.
- Party: 4 active heroes from a roster of 10. **[PROPOSED]**
- Session target: one meaningful step in under 3 minutes. **[PROPOSED]**

## 2. World and story

**The premise.** Sound is what magic is made of at Tollmere, so the school is built around bells. Five hang over the tidal flats and hold back the Hush, which takes names first, then voices, then people. The great bell, Old Contrary, vanished a century ago. This winter the other four crack.

**The turn.** The Hush is not an invader. The founders made it. A flood drowned the village of Sallow Weir, the castle could not bear the mourning, and the bells were cast to drown it out. The Hush is that grief, still waiting to be heard.

**The choice.** The finale asks whether to recast Old Contrary and keep the world loud, or to let every bell stop and listen.

| Chapter | Place | Cracked bell | Goal | Warden |
|---|---|---|---|---|
| Prologue: First Toll | The Kettle Court | none | Choose a house, learn to duel and fly | The Tongueless (tutorial) |
| The Late Candle | The Undercroft | Wickering's bell | Find who stops the candles going out | The Candle Choir |
| Ninepenny Cloth | Ninepenny Quay | Loomhall's bell | Trace cloth that remembers its owners | The Loom That Kept Going |
| Low Water | The Stiltmarsh | Saltgate's bell | Follow the trees that walk at low tide | The Undertow Organ |
| Two Stones | Sallow Weir | Cairnfold's bell | Settle a hundred-year quarrel about the flood | The Standing Argument |
| Finale: The Long Hush | The empty belfry | Old Contrary | Recast it, or listen | The Hush, wearing the party's voices |

Places:

- **Tollmere Castle**: brick granaries and open belfries on a rock in the tidal flats. Many rooms hang on chains and ride up and down on **the Counterweight**, so the route through the castle changes with the hour.
- **The Kettle Court**: the yard where everyone eats, around a copper kettle that has never been let go cold.
- **The Undercroft**, **the Splinter Bench** (wands), **the Brewhouse**, **the Broom Loft**.
- **Ninepenny Quay**: a market of moored barges. Stalls swap places with the tide.
- **The Stiltmarsh**: a wood that lifts its roots and walks at low water.
- **Sallow Weir**: a mill village where nobody will say how many people used to live there.

**[BRIEF]** Non-linear story hub. The brief's seven school years become one winter with four chapters in any order. **[PROPOSED]** Enemy level follows the number of bells recast: about 10, 26, 42 and 58, with the finale at 75.

- AC-S1: An automated run completes the four chapters in all 24 orders.
- AC-S2: No dialogue tree has a dead end or an unreachable node.
- AC-S3: Both endings can be reached, and at least one earlier choice changes each.

## 3. Houses and themes

**[BRIEF]** Four switchable UI themes. Crests are objects, not animals. A player picks a house in the prologue and may move house at the start of any chapter. The UI theme can be changed at any time in settings, whatever the house.

| House | Keeps | Crest | Pair | Castle light | HUD shape |
|---|---|---|---|---|---|
| Wickering | The light on | A candle stub on a dish | Persimmon `#E8703A`, damson `#2B1A2E` | Dusk | Arched candle niches |
| Loomhall | Things mended | A shuttle between two threads | Mulberry `#C2588A`, oat `#EADBC0` | Late morning | Linen with a running stitch |
| Saltgate | The gate open | A sluice gate over water | Sea-glass `#3FBFAE`, brick `#A4503A` | Storm tide | Riveted plates |
| Cairnfold | The record straight | A cairn of stones | Lichen `#BFCB62`, slate violet `#3B3552` | Midnight, first snow | Stacked slabs |

Names use one face per house (Young Serif, Josefin Sans, Barlow Condensed, Vollkorn). Text is Outfit and numbers are JetBrains Mono in every theme. Signal colours do not change with the house: HP `#10B981`, active turn `#00F2FE`, crack `#F59E0B`. Loomhall's light panels use darker shades of the first two.

**The Tally Rope** **[PROPOSED]** replaces house points: a rope in the Kettle Court gains a knot for each win. The leading house chooses the next feast, which gives a small party bonus for one chapter.

- AC-T1: Switching theme changes tokens, crest and castle light without a reload, and keeps the current game state.
- AC-T2: Body text contrast is at least 4.5:1 in all four themes.
- AC-T3: HP, breath, turn, shield and bell ownership never depend on colour alone.

## 4. Heroes

### 4.1 Disciplines and elements

**[BRIEF]** Counter-elements and three-branch trees. Each hero's three branches are the three disciplines:

- **Voice**: force, sound, heat. Voice shatters Form.
- **Form**: shape, growth, stone. Form fills Still.
- **Still**: silence, binding, sleep. Still swallows Voice.

Four elements sit across them: Ember, Frost, Gale and Root.

### 4.2 Roster

**[BRIEF]** 10 heroes, levels 1 to 100, `HP = base + level * growth`. **[PROPOSED]** All other stats use the same form, and the numbers are a first balance pass.

| Hero | Who they are | Starts in | Element | Wand | Passive | Ultimate |
|---|---|---|---|---|---|---|
| Odalys Fenn | Bell-founder's apprentice, leather apron, one side of the head shaved | Voice | Ember | Alder, struck bronze | Foundry Hands: the first shield hit of a duel removes 2 | Pour the Great Bell |
| Ibi Tarrow | Marsh guide on short stilts and in yellow oilskins | Form | Root | Driftwood, lodestone | High Ground: ignores floor hazards | The Marsh Gets Up |
| Mina Oke | Deaf since birth, signs every spell | Still | Frost | Pear, river pearl | Never Needed It: immune to Silence | Nobody Speaks |
| Casimir Dray | Runaway tailor who fights with a sewn coat | Form | Gale | Rowan, spider silk | Spare Buttons: survives one lethal hit per duel at 1 HP | The Coat Walks |
| Ngaio Pell | The castle's lift engineer, on the faculty | Form | Root | Bog oak, struck bronze | Load-Bearing: takes a third of the damage aimed at the weakest ally | Drop the East Wing |
| Bram Stott | Castle cook, armed with a ladle | Voice | Ember | Pear, bee amber | Second Sitting: brews affect the whole party | Everybody Eats |
| Suvi Halloran | Steeplering captain with an ash-wood leg | Voice | Gale | Rowan, storm glass | Tailwind: acts first in round one | Full Circle |
| Emeric Lowe | Clerk who collects debts, including magical ones | Still | Frost | Bog oak, river pearl | Interest: stores a tenth of damage taken | Paid in Full |
| Pia Achterberg | Beekeeper in a net veil | Voice | Root | Alder, bee amber | Swarm Sense: sees one hidden flaw at the start | The Queen's Errand |
| Vesper Nine | A copper weathervane that climbed down from the roof | Still | Gale | Driftwood, storm glass | True North: cannot be moved down the turn order | North Is Where I Say |

| Hero | HP | Power | Focus | Guard | Ward | Pace |
|---|---|---|---|---|---|---|
| Odalys | 185 / 40 | 20 / 3.4 | 12 / 1.9 | 14 / 2.3 | 10 / 1.6 | 10 / 0.9 |
| Ibi | 160 / 35 | 16 / 2.7 | 14 / 2.3 | 12 / 1.9 | 12 / 1.9 | 15 / 1.5 |
| Mina | 145 / 31 | 10 / 1.5 | 22 / 3.7 | 9 / 1.4 | 17 / 2.8 | 12 / 1.1 |
| Casimir | 150 / 32 | 15 / 2.5 | 18 / 3.0 | 10 / 1.6 | 12 / 2.0 | 14 / 1.3 |
| Ngaio | 235 / 51 | 14 / 2.3 | 12 / 1.9 | 21 / 3.5 | 14 / 2.3 | 7 / 0.6 |
| Bram | 215 / 47 | 13 / 2.1 | 17 / 2.8 | 15 / 2.4 | 14 / 2.2 | 8 / 0.7 |
| Suvi | 155 / 34 | 20 / 3.4 | 11 / 1.8 | 11 / 1.8 | 10 / 1.6 | 17 / 1.7 |
| Emeric | 170 / 37 | 11 / 1.8 | 20 / 3.4 | 13 / 2.1 | 16 / 2.6 | 9 / 0.8 |
| Pia | 145 / 32 | 14 / 2.3 | 19 / 3.2 | 9 / 1.5 | 13 / 2.1 | 13 / 1.2 |
| Vesper | 180 / 39 | 16 / 2.6 | 16 / 2.6 | 16 / 2.6 | 13 / 2.1 | 11 / 1.0 |

Each cell is base / growth per level. Power and Guard are for spells that strike. Focus and Ward are for spells that work on the mind or body.

### 4.3 Skill trees

**[BRIEF]** Three branches per hero. **[PROPOSED]** Eight nodes per branch (five spells or upgrades, two stat nodes, one capstone), 24 per hero and 240 in all. One point every 2 levels gives 50 points against costs of 1 to 4, enough for about two branches. The first node of each branch is free, so every hero always has a spell in all three disciplines.

| Hero | Voice capstone | Form capstone | Still capstone |
|---|---|---|---|
| Odalys | Strike While Hot: cracking a shield refunds breath | Cast Twice: a barrier copies onto one ally | Quench: Ember spells also slow |
| Ibi | Marsh Call: summons herons that peck each turn | Root and Branch: snared foes lose a shield point per turn | Low Tide: the enemy side loses its element |
| Mina | Felt, Not Heard: Voice spells cannot be countered | Shape of a Word: signs hang in the air and repeat next turn | Snowfall Quiet: Silence spreads to a second foe |
| Casimir | Rip: tears off one enemy buff | Double-Breasted: the coat takes its own turn | Hem: binds two foes so they share damage |
| Ngaio | Brake Squeal: pulls all attacks to Ngaio | Counterweight: stores blocked damage for one blow | Lockout: a foe cannot use its last action again |
| Bram | Dinner Bell: the party acts sooner | Thick Crust: healing past full becomes a barrier | Nap After Lunch: sleep that heals allies nearby |
| Suvi | Slipstream: each hit in a turn is stronger | Splinter: the leg becomes a lance of ash | Glide: dodges the first hit each round |
| Emeric | Final Notice: damage rises with the target's buffs | Collateral: turns stored damage into a wall | Freeze Assets: the target cannot gain breath |
| Pia | Waggle Dance: marks a target the party hits harder | Wax Seal: heals and closes one status for good | Smoke: foes forget who they were targeting |
| Vesper | Gale Warning: announces, then lands, a huge hit | Lightning Rod: takes elemental hits and stores them | Dead Calm: removes every timed effect in play |

- AC-H1: The registry holds 10 heroes with 3 branches of 8 nodes each, and every id is unique.
- AC-H2: Every hero has a usable spell in Voice, Form and Still at level 1.
- AC-H3: Stat functions match section 4.2 at levels 1, 50 and 100.

## 5. Duels

**[BRIEF]** Spell shields broken by the matching counter, a stun on break, and boost points. Here a broken shield is a **crack**, and boost is **breath**.

**[PROPOSED]** rules:

- Every enemy shows a shield with one discipline and 2 to 8 points. It also has one or two hidden **flaws** from the four elements, shown once hit.
- A hit removes one shield point if its discipline beats the shield's, or if its element is a flaw. One hit never removes more than one point, except through Foundry Hands.
- At zero the enemy is cracked: it loses its next turn and takes double damage until then. Its shield returns with the next discipline in the cycle Voice, Form, Still.
- Turn order follows Pace each round and is always visible.
- +1 breath per turn, except the turn after spending. Hold up to 5, spend up to 3. Each point adds one more cast to a chain of small spells, or 0.9x power to one large spell.
- `damage = power * A * A / (A + D) * counter * crack * crit * variance`. Counter 1.3, crack 2.0, crit 1.5, variance 0.95 to 1.05.
- A plain cast is weak and free. Spells cost Focus Points. Ultimates cost 3 breath.
- Bosses have three phases. Each warden changes its shield discipline at a phase change.

**[BRIEF]** A spell plays as wind-up, incantation, flight, impact and recovery. The brief asks for 12-frame chains. Length comes from each effect's own timing data instead, because pixelfx effects run from 0.3 to 9 seconds.

- AC-B1: The same seed and actions always give the same result.
- AC-B2: A cracked enemy loses exactly one turn, then its shield returns.
- AC-B3: One hit cannot skip a boss phase.
- AC-B4: A 50-duel bot run ends with no exception and no stalled state.
- AC-B5: Any party of four can crack any shield.

### 5.1 Strays

**[BRIEF]** Luke asked on 2026-12-28 for creature companions with sprites, battle abilities, evolution, stats, levelling and different outfits. They are original animals called **strays**, each living in a sound the castle lost.

**[PROPOSED]** rules:

- 19 strays in 8 lines: three starter lines with three shapes, and five wild lines with two. Each has a discipline, an element, six stats and its own abilities (`src/data/strays.ts`).
- One stray fights beside the four heroes and takes its own turns. Two more wait and can be sent in. A stray holds up to four abilities, picked from those it has learned.
- **Befriending.** Offer a wild stray a treat instead of a spell. It gains 1 trust, 1 more for its favourite treat and 2 more while cracked. It joins at 3 plus its shape number. Nothing is captured or kept in a container.
- **Levelling.** Heroes share one level. Each stray has its own. Resting strays do not gain XP from a duel.
- **Evolution.** Starters are ready at levels 9 and 20, wild lines at 12. The player chooses when.
- **Outfits.** 8 for heroes and 5 trinkets for strays, all visible on the sprite. Outfits give one small bonus, and trinkets give none. Each is earned by a deed, never bought.
- AC-C1: Every stray can be reached through a starter, a wild place or evolution.
- AC-C2: Evolving keeps level, trinket and known abilities, and never lowers a stat.
- AC-C3: A befriended stray survives a save and reload.
- AC-C4: Changing an outfit changes the sprite on foot, in portraits and on a broom.

## 6. Flight and Steeplering

**[BRIEF]** Seamless change from walking to broom flight, wind, ball physics and collisions.

### 6.1 Flight **[PROPOSED]**

The first build flies over a scaled-down castle, so its speeds are scaled too: 11 units/s and a ceiling of 13 (`src/engine/flight/FlightModel.ts`). Take-off is from a broom rack. Collisions with stone, dives and the numbers below are targets for the full-size map.

- Hold the mount button outdoors to take off. The camera pulls back over 0.8 s and keeps its 32 degree pitch. There is no loading screen between ground and air.
- Top speed 22 m/s, cruise 14 m/s, minimum 5 m/s. A dive adds up to 6 m/s and a climb costs the same.
- Ceiling 60 m. Near it, and at the edge of the flats, wind turns the rider back. There are no invisible walls.
- Wind is a world vector with gusts from the seeded RNG. It pushes riders and, more strongly, the clapper.
- Hitting stone at speed costs breath and spins the rider. It never ends a flight.

### 6.2 Steeplering

Two teams of four, six masts in a ring, one bell on each mast, and one ball, **the clapper**.

- Strike a bell with the clapper and it rings in your colour. It stays yours until the other team rings it.
- A **toll** sounds every 60 seconds. At each toll a team scores 1 for each bell it holds, plus 1 for each pair of its bells that are neighbours in the ring.
- Three tolls make a match. If the score is level, the next bell rung wins.
- A rider carries the clapper for at most 4 seconds. A rival takes it by flying through the carrier's wake, not by hitting them.
- Roles: Striker, Runner, Windreader (sees gusts early) and Warden (guards two bells).

The sport is about holding ground. It has no goals, no hoops, no second ball and no early finish.

- AC-F1: Taking off and landing 20 times leaves the hero on walkable ground each time.
- AC-F2: With the same seed and inputs, a match gives the same score on one device and browser.
- AC-F3: The clapper never leaves the play area or rests where nobody can reach it for more than 3 seconds.
- AC-F4: A full match runs in the bot with no uncaught error.

## 7. The Sand Plate

**[BRIEF]** A live map that tracks NPCs. It is a brass tray of sand that jumps wherever a foot falls.

- Each NPC follows a daily schedule and walks with A* on the same grid the player uses.
- The plate shows rings at each footfall. Every person has their own rhythm: stride time, weight and limp.
- A walker is "Unknown step" until the player has met that person and matched their rhythm once.
- Mina reads the plate faster, because she feels the rhythm. People touched by the Hush leave no rings, so a gap in a crowd is a clue.

- AC-M1: A dot on the plate matches the NPC's real position within one tile.
- AC-M2: No NPC is stuck for more than 5 seconds during a full simulated day.
- AC-M3: 40 tracked NPCs cost at most 1 ms of JavaScript per frame on the reference phone.

## 8. Wands and brews

**[BRIEF]** Wood and core customisation at a wand maker, and potions at a cauldron.

**[PROPOSED]** A wand is a wood, a core and a grip, bound at the Splinter Bench. Affinity is `1 + 0.05 * matches`, where a match is a wood that suits the spell's discipline, a core that suits its element, or a wand first made for that hero. The most it can reach is 1.15.

| Wood | Suits | Core | Suits |
|---|---|---|---|
| Alder | Voice | Struck bronze | Ember |
| Rowan | Voice | Bee amber | Ember |
| Driftwood | Form | River pearl | Frost |
| Bog oak | Form | Storm glass | Gale |
| Pear | Still | Spider silk | Gale |
| Blackthorn | Still | Lodestone | Root |

| Brew | Effect | Key ingredient |
|---|---|---|
| Lantern Broth | Restores HP | Marsh onion |
| Long Breath | +2 breath | Kelp bladder |
| Fair Wind | Pace up for 3 turns | Heron down |
| Clearwater | Removes one status | Sluice ice |
| Borrowed Voice | Your next spell counts as any discipline | A name, freely given |

Drops use weighted tables: common 70, uncommon 22, rare 7, keepsake 1. Rolls use the seeded RNG.

- AC-I1: Every ingredient has a source, and every recipe can be completed in one playthrough.
- AC-I2: Crafting never uses materials without giving the item.
- AC-I3: Reloading a save does not change a drop.

## 9. Visual engine

**[BRIEF]** 3D diorama castle, fixed 32 degree camera, upright pixel sprites, nearest filtering, tilt-shift, bloom on wand tips, soft shadows, fog and vignette. Tiled maps give elevation and collision.

- AC-G1: Sprite texels have hard edges at pixel ratios 1, 2 and 3.
- AC-G2: Sprites stay upright and their feet touch the ground at every camera position.
- AC-G3: Entering and leaving a scene 10 times returns `renderer.info.memory` to its baseline.
- AC-G4: p95 frame time is at most 16.7 ms on the reference phone and desktop, after a 10 second warm-up, on real hardware.

## 10. Audio

**[BRIEF]** Everything is synthesised in the browser. The main theme is original.

**"The Unrung Bell"** is plain hunt on five, a pattern from English change ringing. The bells are A4, G4, F4, D4 and a fifth, C4, that is always a rest. The rows are 12345, 21435, 24153, 42513, 45231, 54321, 53412, 35142, 31524, 13254, over a slow drone of D, D, C, B flat, A. In the finale the fifth bell sounds, or the other four stop one at a time.

- Each house plays the same rows in its own timbre: glass, loom clacks, water pipes, stones.
- The Hush removes sound instead of adding it. Its attacks mute one audio bus at a time.
- Spell crackle, broom wind that follows speed, kettle bubbles, and ground and duel music.
- Because sound carries meaning, every audio cue has a visual equivalent.

- AC-A1: No audio starts before a user gesture, and it stops when the tab is hidden.
- AC-A2: A 10 minute duel does not grow the count of live audio nodes.
- AC-A3: The game can be completed with sound off.

## 11. Controls, saves and sync

**[BRIEF]** Desktop: WASD or arrows, Z/X/C/Space. Android: virtual joystick and touch buttons of at least 44dp. **[PROPOSED]** This project uses 48px on touch screens, and also supports gamepads.

**[BRIEF]** IndexedDB saves, one-tap QR or Base64 export, WebRTC direct transfer, offline install. They ship in this order: paste or file, then QR, then WebRTC. With no backend, WebRTC needs an offer and answer carried by hand and, without a relay server, works only on the same network.

- AC-P1: A save exported on Android imports on desktop with an identical state hash, and the reverse.
- AC-P2: A corrupt, oversized or newer payload is rejected and the current save is untouched.
- AC-P3: After the first load, the game starts with the network off.
- AC-P4: A Dragonborn save is rejected with a clear message, and the two games never share a database, cache or service worker scope.
- AC-U1: Every action can be reached by keyboard, gamepad and touch.

## 12. Diagnostics and QA

- Logging is off by default. When it is off it writes nothing and allocates nothing per frame.
- "Export Diagnostic Package" makes one text file with system data, a state snapshot and timestamped errors. Tokens, passkeys, passwords, keys and cookies become `[REDACTED]`.
- `tests/e2e/game-bot.spec.ts` uses Playwright to play duels, dialogue and flight. `agent-browser` is a separate command-line tool for exploratory checks.
- AC-Q1: The bot completes a duel, a conversation, a take-off and landing, and a Steeplering toll with zero uncaught errors.
- Headless Chrome renders in software, so it cannot prove 60 FPS. AC-G4 is measured on real devices.

## 13. Open questions

1. Settled 2026-12-28: Option A, with Wickering first.
2. Is Tollmere separate from Dragonborn, as assumed here, or does it replace it?
3. Which phone is the 60 FPS reference device?

## 14. Changes from the brief

| Brief | This spec | Why |
|---|---|---|
| Tone.js patches | Plain Web Audio, extending Dragonborn's `SoundEngine` | Already built, and no extra download |
| XState duel timeline | Typed reducer, as in Dragonborn | Already built and tested |
| Fixed 12-frame spell chains | Timing from each effect's data | Effects differ in length |
| Space Grotesk and Inter | Outfit, JetBrains Mono and one face per house | Each house needs its own character |
| PixiJS | Not used | Three.js already draws the sprites |

## 15. Original work only

Nothing in this game may come from Harry Potter or the Wizarding World, including lookalikes and renamed versions.

- No names, spells, creatures, objects, places, plot points, crests, house colour pairs, music or film costumes from it.
- If a new idea is best explained by pointing at that series, choose a different idea.
- The same rule covers Pokémon: no names, creatures, moves, types chart, balls, badges, sounds or lookalike designs. Collecting, befriending and evolving animals are general ideas and are fine.
- General fantasy is fine: magic, schools, castles, brooms, wands, cauldrons and duels.
- "HD-2D" is a Square Enix trademark. Public text says "2.5D pixel art".
- "Tollmere" had no obvious clash in a quick web search on 2026-12-28. That is not a trademark search. Do one before a store release.
- AC-L1: A test scans `src/`, docs and asset names for a blocklist of Wizarding World and Pokémon terms and fails on a match.
- The names of the 19 strays showed no obvious clash in a web search on 2026-12-28. That is not a trademark search either.

## 16. Out of scope

Online multiplayer, accounts, cloud saves, in-app purchases, iOS Safari, and localisation beyond string tables.
