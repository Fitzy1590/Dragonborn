---
paths:
  - "src/engine/items/**"
  - "src/data/items/**"
---

# Wands and brews

- A wand is wood, core and grip. Affinity is `1 + 0.05 * matches`, at most 1.15. Compute it in one function.
- Crafting is atomic: check every cost, then deduct and grant in one state update.
- Drops use the seeded RNG, and the seed is saved, so reloading does not reroll.
- Every ingredient has at least one source. A test checks this.
- Stats add up first. Percentages apply once, at the end.
- Woods and cores are ordinary materials with a place in this world. No feathers, hairs or heartstrings from magical beasts.
