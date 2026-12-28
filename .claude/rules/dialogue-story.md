---
paths:
  - "src/engine/story/**"
  - "src/data/story/**"
---

# Dialogue and story

- Dialogue is data: nodes, choices, conditions, effects. No story logic in code.
- Conditions and effects use a closed set of typed operations on story flags. Never evaluate strings.
- The four kingdoms can be finished in any order. No kingdom may require a flag that only another kingdom sets.
- Enemy level follows the number of crests held, not the kingdom.
- Portrait states: `neutral`, `heroic`, `wounded`. A missing state falls back to `neutral`.
- Lines are 120 characters or fewer and live in string tables keyed by node id.
- A test walks every tree and fails on dead ends, unreachable nodes and unknown flags.
