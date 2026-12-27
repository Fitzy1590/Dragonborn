# Feature progress

States: `todo`, `doing`, `done`, `blocked`.

## Phase 1: architecture

| Item | State |
|---|---|
| Repository audit | done |
| Skill repositories read and distilled (14, second pass included) | done |
| `CLAUDE.md`, `.claude/rules/`, settings, hook, agents | done |
| `SPEC.md`, `ARCHITECTURE.md` | done |
| `VOTING_CARD.html` | done |
| Luke picks an option and a theme | done: Option A, Tidewrought (2026-12-26), replaced by the 2026-12-27 vote |

## Second brief (2026-12-27)

| Item | State |
|---|---|
| Source search and rules | done: 5 named sources not found, see `ARCHITECTURE.md` section 9 |
| Spec deltas | done: `SPEC.md` section 12a |
| Refreshed voting card | done |
| Luke votes again | done: Option A, Gilded Reliquary (2026-12-27) |
| Gilded Reliquary theme | done |
| Tiled JSON maps | partial: terrain only, props are placed in code |
| Wandering townsfolk, line of sight, A* | done |

## Phase 2: build

"done" means built and exercised by the unit or browser tests, not that every acceptance criterion has its own test. "partial" names the gap.

| Area | Spec | State |
|---|---|---|
| Diorama renderer and post chain | AC-G1 to G5 | partial: frame rate not measured on a real device |
| Sprites and animation | | partial: code-drawn art, 4 drawn facings mirrored to 8 directions, lower detail than the mock visuals |
| Effects (pixelfx) | | partial: all 244 load by id, only a curated set is wired to skills |
| Break and Boost battle, bosses | AC-B1 to B4 | done |
| 15 heroes and skill trees | AC-H1 to H3 | done |
| Dialogue, four kingdoms, finale | AC-S1 to S3 | done |
| Sailing and sea battles | AC-N1 to N4 | done |
| Equipment, Dragon Forge, upgrades | AC-I1 to I5 | done |
| Chests and loot drops | AC-I4 | done |
| Gear shown on the sprite | AC-I6 | done |
| The Delve (random dungeons) | AC-D1 to D3 | done |
| Saves, save code, QR, WebRTC | AC-P1 to P5 | partial: no animated multi-part QR, WebRTC not tested between two devices |
| Offline install (PWA) | | partial: built, install not tested on a phone |
| Synth audio | AC-A1, A2 | partial: not judged by ear |
| Browser test bot | AC-Q1, Q2 | done |
