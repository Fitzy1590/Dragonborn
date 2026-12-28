---
paths:
  - "src/data/characters.ts"
  - "src/data/skills/**"
  - "src/data/story/**"
  - "src/engine/story/**"
---

# Heroes and story

- Ten heroes. Names, wands, passives and ultimates are fixed by `SPEC.md`, section 4.
- Every stat is `base + level * growth`, levels 1 to 100. Do not special-case a level.
- Three branches each: Voice, Form, Still. The first node of each is free.
- Skills are data with typed effects. A new effect type needs a second skill that uses it.
- Mina is deaf and signs. Write her lines as signed speech, never as something to be cured. The Hush does not frighten her, and the others learn from that.
- Dialogue is data: nodes, choices, conditions, effects. No story logic in code.
- The four chapters can be finished in any order. None may need a flag that only another one sets.
- Original work only (`SPEC.md`, section 15). Before adding a name, creature, object or plot point, check that it is not from Harry Potter or a renamed version of something that is.
