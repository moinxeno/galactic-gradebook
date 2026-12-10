#!/usr/bin/env bash
# Checks that every chapter snapshot (and reference/) installs, type-checks,
# lints, tests and builds, and that the tutorial pages still match the code.
#
#   scripts/verify-steps.sh                 every snapshot + reference
#   scripts/verify-steps.sh 03 07 reference only these (by number or name)
#
# On the host it starts itself in a throwaway Podman container (no Node
# needed on your machine). Inside the dev container it runs directly.
#
# Every snapshot is copied to /tmp first: npm ci into the bind mount would be
# slow, and `lint` runs with --fix - if it changes anything, the snapshot was
# not clean, and that counts as a failure.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IMAGE="mcr.microsoft.com/devcontainers/typescript-node:24-bookworm"

in_container() { [ -f /run/.containerenv ] || [ -f /.dockerenv ]; }

if [ "${1:-}" != "--inside" ] && ! in_container; then
  exec podman run --rm \
    -v "$REPO":/repo:ro \
    -v galactic-gradebook-npm-cache:/root/.npm \
    -w /repo "$IMAGE" bash scripts/verify-steps.sh --inside "$@"
fi
[ "${1:-}" = "--inside" ] && shift

cd "$REPO"

targets=()
if [ $# -eq 0 ]; then
  for dir in tutorial/steps/[0-9][0-9]-*/; do targets+=("${dir%/}"); done
  targets+=(reference)
else
  for arg in "$@"; do
    if [ "$arg" = reference ]; then targets+=(reference); continue; fi
    match=(tutorial/steps/"${arg%%-*}"-*/)
    targets+=("${match[0]%/}")
  done
fi

has_script() { node -e "process.exit(require('./package.json').scripts?.['$1'] ? 0 : 1)"; }

failed=()
for target in "${targets[@]}"; do
  echo
  echo "================ $target"
  work="/tmp/verify/$(basename "$target")"
  rm -rf "$work" && mkdir -p "$work"
  tar -C "$target" --exclude=node_modules --exclude=dist -cf - . | tar -C "$work" -xf -
  cp -a "$work" "$work.orig"

  if (
    set -e
    cd "$work"
    npm ci --no-audit --no-fund --loglevel=error
    has_script type-check && { echo "-- type-check"; npm run --silent type-check; }
    has_script lint && { echo "-- lint"; npm run --silent lint >/dev/null; }
    has_script test:unit && { echo "-- test:unit"; npm run --silent test:unit; }
    echo "-- build"
    npm run --silent build >/dev/null
    # Did lint --fix (or anything else) touch the sources?
    if ! diff -r -q -x node_modules -x dist -x .eslintcache -x '*.tsbuildinfo' "$work.orig" "$work"; then
      echo "!! the checks changed files - the snapshot is not lint-clean"
      exit 1
    fi
  ); then
    echo "OK   $target"
  else
    echo "FAIL $target"
    failed+=("$target")
  fi
done

# The tutorial pages: generated listings, and every other quote of the code.
echo
echo "================ docs"
if node scripts/listings.mjs --check && node scripts/check-docs.mjs; then
  echo "OK   docs"
else
  echo "FAIL docs"
  failed+=(docs)
fi

echo
if [ ${#failed[@]} -gt 0 ]; then
  echo "failed: ${failed[*]}"
  exit 1
fi
echo "all ${#targets[@]} snapshot(s) OK"
