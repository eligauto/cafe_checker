#!/usr/bin/env bash
# Verificación completa: typecheck, lint y tests. Falla si falta algún script.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f package.json ]; then
  echo "check: todavía no hay package.json, nada que verificar"
  exit 0
fi

for task in typecheck lint test; do
  echo "== $task"
  CI=1 pnpm run "$task"
done
echo "check: OK"
