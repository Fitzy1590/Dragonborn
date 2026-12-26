---
paths:
  - "src/engine/graphics/**"
  - "src/shaders/**"
---

# 2.5D graphics engine

- Perspective camera, pitch fixed at 32 degrees below horizontal. Yaw is fixed per scene. Never expose free orbit.
- Set `NearestFilter` on **both** `magFilter` and `minFilter`, and `generateMipmaps = false`. `magFilter` defaults to linear in Three.js, so setting only `minFilter` leaves enlarged sprites blurred.
- Set `colorSpace = SRGBColorSpace` on every colour texture.
- Sprites are planes rotated around Y only. Do not use `THREE.Sprite`: it also pitches toward the camera, so feet lift off the ground. `BILLBOARD_FIXED_Y` is a Godot name; Three.js has no equivalent constant.
- Sprite materials use `alphaTest`, not `transparent`, so depth sorting and shadows work. Only VFX and water are transparent.
- One world unit is 16 texels. Snap sprite positions to the texel grid after camera movement is resolved, not before.
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` on desktop, 1.5 on the mobile tier.
- Post chain: HDR render, bloom, then one combined pass. Do not add a pass per effect. Mobile gets the combined pass only.
- The combined pass runs in this order: tilt-shift, fog tint, exposure, tone map, grade, vignette, sRGB output. It replaces `OutputPass`. Tone-map exactly once.
- Set the bloom threshold above the brightest surface that should not glow. Bloom is for spells, lamps and lava, never for lit stone.
- No temporal anti-aliasing. It smears texels when the camera moves.
- `PCFSoftShadowMap` was removed from Three.js. Use `PCFShadowMap`. One shadow-casting light; other lights are unshadowed.
- Instance or merge static scenery. Budgets are in `ARCHITECTURE.md`, section 6.
- Pool transient effects and cull what is off-screen. Allocate nothing per frame.
- Measure before you optimise: same scene, seed, camera and tier before and after. When over budget, reduce decoration first, never combat readability or controls.
- Every pass can be switched off by a debug flag, and the scene must still read with all of them off.
- `scene.remove()` frees no GPU memory. Dispose geometry, materials, textures and render targets on scene exit, and check that `renderer.info.memory` returns to its baseline.

## Materials

- Default to `MeshStandardMaterial` with nearest-filtered texel maps. Stone and wood are rough and non-metal. Variation comes from the texture, not from noise in the shader.
- `MeshPhysicalMaterial` (clearcoat for polished armour, relics and wet hulls) is for a few hero props on the desktop tier. Each extra lobe costs shader time. The mobile tier uses the standard material.
- Sprites are unlit or use one simple light term. Never give them physical materials.
