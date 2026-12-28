---
paths:
  - "src/engine/graphics/NavalEngine.ts"
  - "src/data/sea.ts"
  - "src/shaders/water/**"
---

# Naval engine

- Sailing uses the shared renderer, camera rig and post chain. Do not create a second renderer.
- One function defines wave height. The vertex shader and the ship's buoyancy use the same constants, or the hull clips.
- Wind is a world vector. Speed depends on the angle between heading and wind, with a floor so the player is never stuck.
- Ball flight is a closed-form arc. Do not add a physics engine for it; if one is ever needed, it is `cannon-es` with a fixed time step.
- Broadsides fire perpendicular to the hull. Cannonballs are pooled.
- Islands load by distance ring. Landing hands over through one `SceneDirector` transition.
- Sea encounters hand over to the same `BattleEngine` as land encounters.

## Water shader

- Keep one short list of directional waves in `src/data/`. Displacement, normals, foam and buoyancy all read it. Never scroll a separate normal or foam texture.
- Derive normals from the same phases as the displacement. Drop waves that are smaller than a pixel, or the sea sparkles.
- Mix reflection and body colour with Fresnel, not a constant opacity. Deepen the colour with distance through the water.
- Quantise the final shading to the texel grid so the sea matches the pixel art.
- No FFT ocean, planar reflection or screen-space refraction. They do not fit the mobile budget.
