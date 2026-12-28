---
paths:
  - "src/engine/audio/**"
---

# Audio

- All sound is synthesised with Web Audio. No audio files.
- Create or resume the `AudioContext` inside a user gesture. Suspend it on `visibilitychange`.
- Graph: voices, then `sfx`, `music` and `ambience` buses, then a limiter, then output.
- Schedule music ahead against `AudioContext.currentTime`. Never time notes with `setTimeout` alone.
- Ramp every gain change to avoid clicks. Stop and disconnect voices when they end.
- Cap polyphony at 24 voices on desktop and 16 on mobile, and steal the oldest SFX first.
