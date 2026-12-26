# Dragonborn: Realms of the Wyrm

2.5D pixel-art, turn-based RPG in the browser. Three.js + TypeScript + Vite, installable PWA, no backend.

Status: see `FEATURE_PROGRESS.md`. No `src/` code until Luke picks an option on `VOTING_CARD.html`.

## Read first
- `SPEC.md`: what to build, with acceptance criteria. It is the source of truth.
- `ARCHITECTURE.md`: modules, boundaries, budgets, decisions.
- `.claude/rules/*.md` load by path. Do not copy their content here.

## Commands (exist from Phase 2)
- `npm run dev`, `npm run build`, `npm run typecheck`
- `npm test` for unit tests, `npm run e2e` for Playwright

## Rules
- Read a file before editing it. Keep edits small. No abstraction without a second caller.
- Game logic (`battle`, `story`, `items`, `data`) never imports Three.js or the DOM.
- Numbers live in `src/data/`, never inline in engine code.
- Gameplay randomness goes through the seeded RNG, never `Math.random`.
- Anything allocated on the GPU has an owner that disposes it.
- UI: 44px minimum targets, 8px grid, no layout animation.
- Logs are off by default and redact secrets.
- Update `FEATURE_PROGRESS.md` when a feature changes state.

## Models
Plan with `claude --model opusplan` (Opus plans, Sonnet executes). Subagents default to Haiku in `.claude/settings.json`.
