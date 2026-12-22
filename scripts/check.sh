#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node -e "if(+process.versions.node.split('.')[0] !== 24) throw Error('Use Node 24 LTS for the host checks')"
for file in app/*.mjs scripts/*.mjs tests/*.mjs; do node --check "$file"; done
node --test tests/*.test.mjs
bash -n scripts/compose-smoke.sh
bash -n scripts/references.sh
node --check app/vendor/jsQR.js
if command -v docker >/dev/null && docker compose version >/dev/null 2>&1; then
    docker compose config --quiet
else
    echo 'Docker Compose unavailable. Container validation outstanding.'
fi
