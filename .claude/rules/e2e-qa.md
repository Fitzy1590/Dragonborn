---
paths:
  - "tests/e2e/**"
  - "playwright.config.ts"
---

# Browser QA

- `game-bot.spec.ts` uses Playwright. `agent-browser` is a separate command-line tool for exploratory checks.
- The game exposes a test hook in test builds only: seed, state snapshot, frame count and renderer counts. Release builds do not contain it.
- Always set the seed. Wait on game state or frame count, never on a fixed delay.
- Run one worker, so that runs do not compete for the CPU.
- Fail on any page error, console error, or stretch of play where the state stops changing.
- Drive the bot through real inputs: keyboard on desktop, touch on a phone viewport, in portrait and landscape.
- Also cover rotation, return from background, audio unlock and reduced motion.
- Check whether rendering is in software before you report a frame rate. If it is, report no frame rate.
- Visual checks use a fixed seed, camera and time.
