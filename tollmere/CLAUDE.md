# Tollmere: The Long Hush

2.5D pixel-art RPG in the browser about a school built around its bells. Three.js, TypeScript, Vite, installable PWA, no backend.

Status: see `FEATURE_PROGRESS.md`. Luke voted for Option A with the Wickering theme first.

## Read first
- `SPEC.md`: what to build, with acceptance criteria. It is the source of truth.
- `ARCHITECTURE.md`: modules, boundaries, budgets, build order.
- `.claude/rules/*.md` load by path. Do not copy their content here.

## Rules
- Original work only. Nothing from Harry Potter or Pokémon, including lookalikes and renamed versions (`SPEC.md`, section 15).
- This folder is one game. Never edit Dragonborn's files, which live at the repository root.
- Read a file before editing it. Keep edits small. No abstraction without a second caller.
- Game logic never imports Three.js, `cannon-es` or the DOM.
- Numbers live in `src/data/`. Gameplay randomness uses the seeded RNG.
- Anything allocated on the GPU has an owner that disposes it.
- Logs are off by default and redact secrets.
- Update `FEATURE_PROGRESS.md` when a feature changes state.

## Commands
- `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`
- `npm run e2e` plays the game. Set `PW_CHROMIUM` to use an installed browser. It renders in software and is slow, so rerun single tests with `-- -g "name"`.
- `npm run artifact` makes one self-contained HTML file for sharing.

## Sessions
- Start Claude Code in `tollmere/`, so that its settings and stop hook apply.
- Plan with `claude --model opusplan`. Subagents default to Haiku.
- The voting card is built with `cd tools/voting-card && npm install && npm run build`.
