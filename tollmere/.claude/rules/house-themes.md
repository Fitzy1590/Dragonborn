---
paths:
  - "src/ui/**"
---

# HUD and house themes

- A theme is a token file plus a crest. Components read tokens and never test which house is active.
- Signal colours do not belong to a house: HP, active turn, crack. Pair each with a shape or a word, because Saltgate teal is near the active cyan and Wickering orange is near the crack amber.
- Names use the house face. Text is Outfit and numbers are JetBrains Mono in every theme.
- Touch targets are at least 48px on touch screens and 44px elsewhere, on an 8px grid.
- Text contrast is at least 4.5 to 1 in all four themes. Loomhall is light, so check it separately.
- The painted scene carries the colour and the menus stay quiet. No emoji icons, purple-to-pink gradients or glow blobs.
- Check every screen at 390 by 844, 844 by 390 and 1280 by 800. Menus must not cover combatants.
- Crests are objects. No animals.
- Partly adapted from unslop by Damir Sokolovsky (CC BY 4.0), https://heydamir.design/unslop
