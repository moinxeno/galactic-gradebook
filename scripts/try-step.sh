#!/usr/bin/env bash
# Runs a chapter snapshot inside the dev container.
#
#   scripts/try-step.sh 07            dev server for tutorial/steps/07-*
#   scripts/try-step.sh 07 build      any npm script: build, test:unit, ...
#
# The snapshot is copied to /tmp/steps/ first - into the container's own file
# system. There it gets its own node_modules without a bind mount (slow) and
# without touching the repository. Your edits there are throwaway.
#
# Stop the reference dev server first: both want port 5173.
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "usage: scripts/try-step.sh <chapter number> [npm script, default: dev]" >&2
  exit 1
fi

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
number="$(printf '%02d' "$((10#$1))")"
script="${2:-dev}"

match=("$REPO"/tutorial/steps/"$number"-*/)
if [ ! -d "${match[0]}" ]; then
  echo "no snapshot tutorial/steps/$number-* - chapter 21 is reference/ itself" >&2
  exit 1
fi
source="${match[0]%/}"
work="/tmp/steps/$(basename "$source")"

echo "==> $source -> $work"
rm -rf "$work" && mkdir -p "$work"
tar -C "$source" --exclude=node_modules --exclude=dist -cf - . | tar -C "$work" -xf -

cd "$work"
npm ci --no-audit --no-fund
exec npm run "$script"
