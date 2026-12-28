---
paths:
  - "src/**/*.ts"
  - "tests/**/*.ts"
  - "tsconfig*.json"
---

# TypeScript and tests

- `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`. No `any` and no `@ts-ignore`.
- Data from outside (imports, IndexedDB, QR, WebRTC, Tiled) is `unknown` until a Zod schema parses it. No Zod per frame.
- Expected values in tests come from `SPEC.md`, not from the code under test.
- The Playwright bot sets a seed, waits on game state and never on a fixed delay, and uses real keyboard and touch input.
- If the browser renders in software, report no frame rate.
