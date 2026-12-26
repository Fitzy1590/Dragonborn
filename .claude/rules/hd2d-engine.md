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
- Post chain: render, bloom, one combined pass (tilt-shift, fog tint, vignette, grade), output. Do not add a pass per effect. Mobile gets the combined pass only.
- `PCFSoftShadowMap` was removed from Three.js. Use `PCFShadowMap`. One shadow-casting light; other lights are unshadowed.
- Instance or merge static scenery. Budgets are in `ARCHITECTURE.md`, section 6.
- `scene.remove()` frees no GPU memory. Dispose geometry, materials, textures and render targets on scene exit, and check that `renderer.info.memory` returns to its baseline.
