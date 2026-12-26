---
paths:
  - "src/engine/vfx/**"
  - "tools/bake-vfx/**"
  - "public/vfx/**"
---

# PixelFX

Source: `patch-gg/pixelfx`, MIT, pinned to commit `5294518`. Keep its LICENSE and NOTICE text in `THIRD_PARTY.md`. Do not ship its Patch Pixel font, which the MIT licence does not cover.

- The library has 244 effects. 12 of those are full moves (wind-up to recovery). "12" counts the moves, not the frames in a move.
- Look for an existing effect first: `node tools/list.mjs <words>` in a pixelfx checkout. Recolour with `palette` before writing a new one.
- Bake what a scene needs into atlases: `node tools/render.mjs <id> --sheet`. Run effects live only when they need runtime options.
- Read timing from `meta.pixelfx.act` (`windup`, `hits[].t`, `hits[].freeze`, `recovery`). Do not hardcode it.
- At each hit, freeze actors and effects together for `freeze` seconds. Never freeze UI or audio.
- Upload one composited frame per live effect. Pool the canvas textures.
- With reduced motion on, drop shake and full-screen flashes.
