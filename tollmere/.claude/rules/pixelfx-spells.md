---
paths:
  - "src/engine/vfx/**"
  - "src/data/spells.ts"
  - "tools/bake-vfx/**"
---

# Spell effects

Source: `patch-gg/pixelfx`, MIT, pinned to `5294518`. Keep its notice in `THIRD_PARTY.md`. Do not ship its Patch Pixel font, which the MIT licence does not cover.

- Stages: wind-up, incantation, flight, impact, recovery. Read lengths from the effect's own data. Never hardcode a frame count.
- Search the library before drawing an effect, and recolour with `palette` before writing a new one.
- Each discipline has a look. Voice moves outward in rings, Form rises from the ground, Still draws inward and removes light.
- At impact, freeze actors and effect together. Never freeze UI or audio.
- Pool canvas textures and upload one frame per live effect. Bake common effects to atlases.
- With reduced motion on, drop shake and full-screen flashes.
- Spell names are plain English phrases, such as Snuff, Knell or Raise the Causeway. No mock Latin.
