---
paths:
  - "src/engine/items/**"
  - "src/data/items/**"
---

# Items and forge

- Five slots: `weapon`, `offhand`, `armor`, `accessory`, `relic`.
- Crafting is atomic: check all costs, then deduct and grant in one state update.
- Loot rolls use the seeded RNG, and the seed is saved, so reloading does not reroll.
- Every recipe ingredient must have at least one source. A test checks this.
- Item stats are additive. Percentages apply once, after all additions.
