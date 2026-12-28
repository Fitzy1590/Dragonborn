---
paths:
  - "src/engine/graphics/**"
  - "src/engine/world/**"
  - "src/data/maps/**"
---

# Castle engine

- Perspective camera, pitch fixed at 32 degrees below horizontal on the ground and in the air. Only distance changes. Never expose free orbit.
- Set `NearestFilter` on both `magFilter` and `minFilter`, and `generateMipmaps = false`. `magFilter` defaults to linear, so `minFilter` alone leaves enlarged sprites blurred.
- Set `colorSpace = SRGBColorSpace` on every colour texture.
- Sprites are planes turned around Y only. Do not use `THREE.Sprite`: it also pitches, which lifts feet off the ground. `BILLBOARD_FIXED_Y` is a Godot name and does not exist in Three.js.
- Sprite materials use `alphaTest`, not `transparent`. Only effects and water are transparent.
- Post chain: render, bloom, then one combined pass for tilt-shift, fog tint, tone map, grade and vignette. Mobile skips bloom.
- Keep the bloom threshold above lit stone. Bloom is for wand tips, lamps and spells.
- Use `PCFShadowMap` with one shadow-casting light. `PCFSoftShadowMap` was removed from Three.js.
- Merge or instance static scenery, one mesh per material. Budgets are in `ARCHITECTURE.md`, section 8.
- `scene.remove()` frees no GPU memory. Dispose geometry, materials, textures and render targets on scene exit.
- Maps are Tiled JSON with `elevation` and `collision` layers, parsed once with Zod.
- Rooms on the Counterweight move between fixed stops. While one moves, its doors are closed in the collision grid. A test checks that every room can be reached at every hour.
- NPC schedules are data. The Sand Plate reads real NPC positions and never simulates its own.
