#!/usr/bin/env bash
# Stop hook: typecheck, build and unit tests must pass before a turn ends.
# Exit 2 is the only code that blocks. A bare `cmd | head` would always exit 0,
# because a pipeline returns the status of its last command.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# Phase 1 has no app yet, and a repeat stop must not loop.
[ -f package.json ] && [ -d node_modules ] || exit 0
grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true' && exit 0

# Skip when nothing relevant changed since the last pass.
paths=(src tests public index.html package.json package-lock.json tsconfig.json vite.config.ts)
stamp="$(git rev-parse --git-dir)/verify-stop-tollmere.ok"
key="$({ git ls-files -co --exclude-standard -- "${paths[@]}" | sort | while read -r f; do
  [ -f "$f" ] && sha1sum "$f"
done; } | sha1sum)"
[ -f "$stamp" ] && [ "$(cat "$stamp")" = "$key" ] && exit 0

for script in typecheck build test; do
  if ! out="$(npm run --silent --if-present "$script" 2>&1)"; then
    { echo "npm run $script failed:"; printf '%s\n' "$out" | tail -n 50; } >&2
    exit 2
  fi
done
printf '%s' "$key" > "$stamp"
