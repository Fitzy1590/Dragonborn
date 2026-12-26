---
paths:
  - "src/engine/naval/**"
  - "src/shaders/water/**"
---

# Naval engine

- Sailing uses the shared renderer, camera rig and post chain. Do not create a second renderer.
- One function defines wave height. The vertex shader and the ship's buoyancy use the same constants, or the hull clips.
- Wind is a world vector. Speed depends on the angle between heading and wind, with a floor so the player is never stuck.
- Broadsides fire perpendicular to the hull. Cannonballs are pooled.
- Islands load by distance ring. Landing hands over through one `SceneDirector` transition.
- Sea encounters hand over to the same `BattleEngine` as land encounters.
