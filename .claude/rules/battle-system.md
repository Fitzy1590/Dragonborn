---
paths:
  - "src/engine/battle/**"
  - "src/data/enemies.ts"
  - "tests/unit/battle/**"
---

# Battle system

- `BattleEngine` is a pure reducer: `(state, action, rng) => { state, events }`. No timers, DOM, audio or Three.js.
- Presentation plays the returned events. It never changes battle state.
- The state machine has an explicit transition table. An illegal action throws in development and is ignored in production.
- Exactly six weakness tags: `fire`, `ice`, `lightning`, `sword`, `spear`, `staff`. Every hero maps to at least one through its weapon family (`SPEC.md`, section 4.2).
- Break lasts for one full enemy turn. Shields refill when the enemy recovers.
- Formula constants live in `src/data/balance.ts`.
- Every formula change needs a unit test at levels 1, 50 and 100.
- Boss phases trigger on HP thresholds after the current action ends. One hit cannot skip a phase.
- Keep one status value for mutually exclusive modes, as a discriminated union. Add a state machine library only for flows with cancellation or concurrency (from statelyai/skills `state-management`).
