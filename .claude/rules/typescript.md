---
paths:
  - "src/**/*.ts"
  - "tests/**/*.ts"
  - "tsconfig*.json"
---

# TypeScript

- `tsconfig.json` sets `strict`, `noUncheckedIndexedAccess`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax` and `noEmit`.
- No `any` or `@ts-ignore`. Non-null `!` only for an index or lookup the code has just bounded (`noUncheckedIndexedAccess`). Use `unknown` at a boundary and narrow it.
- Data from outside the program (imports, IndexedDB, WebRTC, QR) is `unknown` until a Zod schema parses it. Do not run Zod on internal calls or per frame.
- Model states and events as discriminated unions with an exhaustive `switch`.
- Each folder under `src/engine/` exposes a small public file. Other folders import only that file. No import cycles.
- Test through the public file, not internals. Write one failing test, make it pass, then write the next. Expected values come from the spec, not from the code under test.
