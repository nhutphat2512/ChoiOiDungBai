#!/bin/zsh
cd "${0:A:h}" || exit 1
if command -v node >/dev/null 2>&1; then
  exec node --import tsx server.ts
fi
RUNTIME_NODE="/Users/doannhutphat/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
if [[ -x "$RUNTIME_NODE" ]]; then
  exec "$RUNTIME_NODE" --import tsx server.ts
fi
print 'Cần Node.js 22.12+ và dependencies. Xem GAME_RESOURCES_README.md.'
read -r '?Nhấn Enter để đóng.'
