# Tollmere: The Long Hush

2.5D pixel-art RPG in the browser about a school built around its bells. Three.js, TypeScript, Vite, installable PWA, no backend.

Status: see `FEATURE_PROGRESS.md`. Do not write game code until Luke has voted.

## Read first
- `SPEC.md`: what to build, with acceptance criteria. It is the source of truth.
- `ARCHITECTURE.md`: modules, boundaries, budgets, build order.
- `.claude/rules/*.md` load by path. Do not copy their content here.

## Rules
- Original work only. Nothing from Harry Potter, including lookalikes and renamed versions (`SPEC.md`, section 15).
- This folder is one game. Never edit Dragonborn's files, which live at the repository root.
- Read a file before editing it. Keep edits small. No abstraction without a second caller.
- Game logic never imports Three.js, `cannon-es` or the DOM.
- Numbers live in `src/data/`. Gameplay randomness uses the seeded RNG.
- Anything allocated on the GPU has an owner that disposes it.
- Logs are off by default and redact secrets.
- Update `FEATURE_PROGRESS.md` when a feature changes state.

## Sessions
- Start Claude Code in `tollmere/`, so that its settings and stop hook apply.
- Plan with `claude --model opusplan`. Subagents default to Haiku.
- The voting card is built with `cd tools/voting-card && npm install && npm run build`.
