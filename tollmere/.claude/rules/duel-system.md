---
paths:
  - "src/engine/battle/**"
  - "src/data/enemies.ts"
  - "src/data/balance.ts"
  - "tests/unit/battle/**"
---

# Duels

- `DuelEngine` is a pure reducer: `(state, action, rng) => { state, events }`. No timers, DOM, audio or Three.js.
- Presentation plays the returned events. It never changes duel state.
- Voice beats Form, Form beats Still, Still beats Voice. Define this once, in `src/data/balance.ts`.
- One hit removes at most one shield point. Foundry Hands is the only exception.
- A crack lasts for exactly one enemy turn. The shield returns with the next discipline in the cycle.
- Boss phases change on HP thresholds after the current action ends, so one hit cannot skip a phase.
- Keep one status value for mutually exclusive modes, as a discriminated union with an exhaustive `switch`.
- Every formula change needs a unit test at levels 1, 50 and 100.
- The words in the UI are shield, crack, breath and flaw. Do not mix in "break" or "BP".
