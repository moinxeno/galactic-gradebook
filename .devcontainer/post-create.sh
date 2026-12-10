#!/usr/bin/env bash
# Runs once, right after the container has been created (postCreateCommand).
set -euo pipefail

# A freshly created named volume belongs to root. Without this step
# `npm install` fails with EACCES when it writes to node_modules.
for dir in reference/node_modules tutorial/playground/node_modules; do
  if [ -d "$dir" ] && [ ! -w "$dir" ]; then
    echo "==> fixing the owner of $dir"
    sudo chown "$(id -u):$(id -g)" "$dir"
  fi
done

echo "==> npm install (reference)"
npm --prefix reference install

echo "==> npm install (tutorial/playground)"
npm --prefix tutorial/playground install

echo "==> done. Start the dev server with:  npm --prefix reference run dev"
echo "    Try a chapter snapshot with:       scripts/try-step.sh 07"
