#!/usr/bin/env bash
# Runs once, right after the container has been created (postCreateCommand).
#
# It solves the chicken-and-egg problem of a fresh project: you don't need Node
# on your machine, so the project can't be scaffolded there. The container has
# Node - so the container scaffolds it on first start.
#
# Safe to run again at any time: `bash .devcontainer/post-create.sh`
set -euo pipefail

# Pinned major version, so your scaffold matches tutorial/steps/00-scaffold in the
# tutorial repository. Bump it deliberately, not by accident.
CREATE_VITE_VERSION=9

# A freshly created named volume belongs to root. Without this step
# `npm install` fails with EACCES when it writes to node_modules.
if [ -d node_modules ] && [ ! -w node_modules ]; then
  echo "==> node_modules does not belong to $(whoami), fixing the owner"
  sudo chown "$(id -u):$(id -g)" node_modules
fi

# First start: there is no project yet. Scaffold one with create-vite
# (template vue-ts: Vue 3, Vite, TypeScript - nothing else).
#
# Why the detour through /tmp: create-vite refuses to work in a folder that
# isn't empty, and this one isn't - .devcontainer/, vite.config.ts and the
# node_modules mount point are already here.
if [ ! -f package.json ]; then
  # The folder name becomes the package name in package.json.
  name="$(basename "$PWD")"
  scaffold="/tmp/scaffold/$name"
  rm -rf /tmp/scaffold && mkdir -p /tmp/scaffold

  echo "==> no package.json yet - scaffolding Vue 3 + Vite + TypeScript"
  # create-vite takes the target as a path *relative* to the current folder
  # (even one starting with /), hence the cd in a subshell.
  if ! (cd /tmp/scaffold && npx --yes "create-vite@${CREATE_VITE_VERSION}" "$name" \
      --template vue-ts --no-interactive --no-immediate); then
    echo "!! scaffolding failed (no network?). Fix that, then run:"
    echo "   bash .devcontainer/post-create.sh"
    exit 1
  fi

  # -n: never overwrite. Your vite.config.ts from the template already has
  # the container settings and must win over the scaffold's plain one.
  cp -rn "$scaffold/." .
  rm -rf /tmp/scaffold
fi

echo "==> npm install"
if ! npm install; then
  echo "!! npm install failed. Fix the cause, then run:"
  echo "   bash .devcontainer/post-create.sh"
  exit 1
fi

echo "==> done. Start the dev server with:  npm run dev"
