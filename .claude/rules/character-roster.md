---
paths:
  - "src/data/characters.ts"
  - "src/data/skills/**"
---

# Characters

- 15 heroes. Names, weapons, elements, passives and ultimates are fixed by `SPEC.md`, section 4. Do not rename them.
- Every stat is `base + level * growth`, levels 1 to 100. Do not special-case a level.
- Each hero has three branches: A class mastery, B dragon awakening, C team synergy.
- Skills are data with typed effects. A new effect type needs a second skill that uses it.
- The registry test checks for 15 heroes, three branches each, unique ids, and at least one weakness tag per hero.
