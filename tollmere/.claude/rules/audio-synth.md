---
paths:
  - "src/engine/audio/**"
---

# Audio

- Everything is synthesised with Web Audio. No audio files, no Tone.js.
- Create or resume the `AudioContext` inside a user gesture. Suspend it on `visibilitychange`.
- Buses: voice, form, still, music, ambience, ui. The Hush mutes buses, so never connect a sound straight to the output.
- "The Unrung Bell" comes from the row table in `SPEC.md`, section 10. The fifth bell is a rest everywhere except the finale. Do not fill the gap.
- Bells are additive: a hum an octave below, a strike note, a minor third, a fifth and an octave, each with its own decay.
- Schedule ahead against `AudioContext.currentTime`. Never time notes with `setTimeout` alone.
- Ramp every gain change. Stop and disconnect voices when they end.
- Cap polyphony at 24 voices on desktop and 16 on mobile, and drop the oldest effect first.
- Every sound that carries information also has a visual cue.
- No melody may quote or imitate a film score.
