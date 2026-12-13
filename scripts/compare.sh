#!/usr/bin/env bash
# Compare your project with the snapshot of a chapter - file by file, in VS Code's diff editor.
#
#   scripts/compare.sh 05                 open every differing file in VS Code (yours left, snapshot right)
#   scripts/compare.sh 05 --list          only list the differing files
#   scripts/compare.sh 05 --copy src/App.vue   copy ONE file from the snapshot into your project
#   scripts/compare.sh 05 ~/code/my-app   your project is somewhere else
#
# Chapter 21 compares with reference/. Default project folder: ~/projects/nodejs/my-gradebook
# (override with MY_GRADEBOOK=... or pass the folder as an argument).
# Runs on the host: bash, diff and the `code` command of VS Code are enough, no Node needed.
#
# Left of the diff is always YOUR file, right is the snapshot: green on the right is what you
# are missing, red on the left is what you have extra.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT="${MY_GRADEBOOK:-$HOME/projects/nodejs/my-gradebook}"
EDITOR_CMD="${CODE_CMD:-code}"

usage() {
  sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'
  exit "${1:-1}"
}

[ $# -ge 1 ] || usage
chapter="$1"
shift

mode=open
copy_file=""
while [ $# -gt 0 ]; do
  case "$1" in
    --list) mode=list ;;
    --copy)
      mode=copy
      shift
      [ $# -gt 0 ] || { echo "--copy needs a file path (relative to the project, e.g. src/App.vue)" >&2; exit 1; }
      copy_file="$1"
      ;;
    -h | --help) usage 0 ;;
    *) PROJECT="${1/#\~/$HOME}" ;;
  esac
  shift
done

# --- find the snapshot ------------------------------------------------------
if [ "$chapter" = "21" ] || [ "$chapter" = "reference" ]; then
  snapshot="$ROOT/reference"
else
  number="$(printf '%02d' "$((10#$chapter))" 2>/dev/null)" || { echo "unknown chapter: $chapter" >&2; exit 1; }
  snapshot=""
  for dir in "$ROOT"/tutorial/steps/"$number"-*; do
    [ -d "$dir" ] && snapshot="$dir"
  done
  [ -n "$snapshot" ] || { echo "no snapshot for chapter $number in tutorial/steps/" >&2; exit 1; }
fi
[ -d "$PROJECT" ] || { echo "project folder not found: $PROJECT (pass it as an argument or set MY_GRADEBOOK)" >&2; exit 1; }

# --- copy one file ----------------------------------------------------------
if [ "$mode" = copy ]; then
  [ -f "$snapshot/$copy_file" ] || { echo "not in the snapshot: $copy_file" >&2; exit 1; }
  mkdir -p "$(dirname "$PROJECT/$copy_file")"
  cp "$snapshot/$copy_file" "$PROJECT/$copy_file"
  echo "copied $copy_file  (snapshot -> your project)"
  exit 0
fi

# --- which files differ? ----------------------------------------------------
# Same exclusions as the generated listings (scripts/listings.mjs).
differ=()
missing=()
extra=()
while IFS= read -r line; do
  case "$line" in
    "Files "*" differ")
      file="${line#Files }"
      file="${file%% and *}"
      differ+=("${file#"$PROJECT"/}")
      ;;
    "Only in $snapshot"*)
      rest="${line#Only in $snapshot}"
      dir="${rest%%: *}"
      name="${rest#*: }"
      missing+=("${dir#/}${dir:+/}$name")
      ;;
    "Only in $PROJECT"*)
      rest="${line#Only in $PROJECT}"
      dir="${rest%%: *}"
      name="${rest#*: }"
      extra+=("${dir#/}${dir:+/}$name")
      ;;
  esac
done < <(diff -rq \
  --exclude=node_modules --exclude=.git --exclude=dist --exclude=dist-ssr --exclude=coverage \
  --exclude=.devcontainer --exclude='README*' --exclude=package-lock.json \
  --exclude=.eslintcache --exclude=.DS_Store --exclude='*.tsbuildinfo' \
  "$PROJECT" "$snapshot" || true)

# "Only in …: router" names a whole folder - list the files inside instead.
expand() {
  local base="$1" entry="$2"
  if [ -d "$base/$entry" ]; then
    (cd "$base" && find "$entry" -type f ! -name '.DS_Store' ! -name 'README*' | sort)
  else
    echo "$entry"
  fi
}
expanded=()
for f in "${missing[@]-}"; do
  [ -n "$f" ] || continue
  while IFS= read -r file; do expanded+=("$file"); done < <(expand "$snapshot" "$f")
done
missing=("${expanded[@]-}")
expanded=()
for f in "${extra[@]-}"; do
  [ -n "$f" ] || continue
  while IFS= read -r file; do expanded+=("$file"); done < <(expand "$PROJECT" "$f")
done
extra=("${expanded[@]-}")

echo "Snapshot: ${snapshot#"$ROOT"/}"
echo "Project:  $PROJECT"
echo

count=$((${#differ[@]} + ${#missing[@]}))
if [ "$count" -eq 0 ]; then
  echo "No differences. Your project matches the snapshot."
  [ ${#extra[@]} -eq 0 ] || printf 'Only in your project (fine): %s\n' "${extra[@]}"
  exit 0
fi

for f in "${differ[@]-}"; do [ -n "$f" ] && echo "  differs   $f"; done
for f in "${missing[@]-}"; do [ -n "$f" ] && echo "  missing   $f"; done
for f in "${extra[@]-}"; do [ -n "$f" ] && echo "  extra     $f"; done
echo

if [ "$mode" = list ]; then
  exit 0
fi

command -v "$EDITOR_CMD" >/dev/null 2>&1 || {
  echo "The \`$EDITOR_CMD\` command was not found. In VS Code: Cmd+Shift+P -> 'Shell Command: Install code command in PATH'." >&2
  echo "Without it, use:  diff -u <your file> <snapshot file>   (or --list for the file list)." >&2
  exit 1
}

empty="$(mktemp -d)"
trap 'rm -rf "$empty"' EXIT

for f in "${differ[@]-}"; do
  [ -n "$f" ] && "$EDITOR_CMD" --diff "$PROJECT/$f" "$snapshot/$f"
done
for f in "${missing[@]-}"; do
  # A file you do not have yet: nothing on the left, the snapshot on the right.
  [ -n "$f" ] && : > "$empty/$(basename "$f")" && "$EDITOR_CMD" --diff "$empty/$(basename "$f")" "$snapshot/$f"
done
echo "Opened $count file(s) in VS Code. Left = yours, right = snapshot."
echo "Stuck on one file? scripts/compare.sh $chapter --copy <file>"
