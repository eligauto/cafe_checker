#!/usr/bin/env bash
# Hook Stop: corre check.sh si cambió algún archivo desde la última vez que pasó.
# Salir con 2 le devuelve el error a Claude para que lo corrija.
set -uo pipefail
input=$(cat)
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
[ -f package.json ] || exit 0

# Un solo reintento automático por turno, para no entrar en un bucle.
case "$input" in *'"stop_hook_active":true'*|*'"stop_hook_active": true'*) exit 0 ;; esac

stamp="$(git rev-parse --absolute-git-dir)/check-passed"
state=$(git ls-files -co --exclude-standard -z | xargs -0 shasum 2>/dev/null | shasum)
[ "$(cat "$stamp" 2>/dev/null)" = "$state" ] && exit 0

if output=$(./scripts/check.sh 2>&1); then
  echo "$state" > "$stamp"
  exit 0
fi
{
  echo "scripts/check.sh falló. Corregilo, o explicale al usuario por qué queda así:"
  echo "$output" | tail -n 60
} >&2
exit 2
