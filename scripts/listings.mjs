#!/usr/bin/env node
// Generates the "Code at the end of this chapter" listing of every build
// chapter from the snapshots in tutorial/steps/ (and reference/ for the last chapter).
//
//   node scripts/listings.mjs           rewrite the listings in tutorial/<lang>/build/
//   node scripts/listings.mjs --check   exit 1 if any listing is out of date
//   node scripts/listings.mjs --lang de only one language (default: every language)
//
// A chapter tutorial/<lang>/build/NN-slug.md belongs to tutorial/steps/NN-slug/. The
// chapter with the highest number belongs to reference/ instead. Each listing
// shows the file tree plus every file that is new or changed compared with the
// previous snapshot - so listing and snapshot can never drift apart.
//
// Only Node built-ins, no dependencies: runs on the host and in the container.

import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, relative, extname, basename, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { diffLines } from './lib/linediff.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const START = '<!-- listing:start -->'
const END = '<!-- listing:end -->'

// Every piece of text the listing writes, per tutorial language. A language
// without an entry falls back to English.
const STRINGS = {
  en: {
    heading: '## Code at the end of this chapter',
    snapshot: 'the complete project at this point.',
    compare:
      "Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:",
    orTerminal: 'Or in the terminal:',
    none: 'No files changed in this chapter.',
    legend:
      'In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.',
    summary: (changed, deleted) =>
      `**${changed} new or changed, ${deleted} deleted** (🟢 new, 🟡 changed, 🔴 deleted):`,
    deleted: 'deleted',
    new: 'new',
    changed: 'changed',
    generated: 'generated',
    binary: 'binary',
    copyBinary: 'Binary file — copy it from',
  },
  de: {
    heading: '## Code am Ende dieses Kapitels',
    snapshot: 'das vollständige Projekt an dieser Stelle.',
    compare:
      'Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:',
    orTerminal: 'Oder im Terminal:',
    none: 'In diesem Kapitel hat sich keine Datei geändert.',
    legend:
      'In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.',
    summary: (changed, deleted) =>
      `**${changed} neu oder geändert, ${deleted} gelöscht** (🟢 neu, 🟡 geändert, 🔴 gelöscht):`,
    deleted: 'gelöscht',
    new: 'neu',
    changed: 'geändert',
    generated: 'generiert',
    binary: 'binär',
    copyBinary: 'Binärdatei — kopiere sie aus',
  },
}
const stringsFor = (lang) => STRINGS[lang] ?? STRINGS.en

const args = process.argv.slice(2)
const check = args.includes('--check')
const langArg = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : null

// Never part of a listing (or a snapshot comparison). .devcontainer/ comes
// from the template and never changes; the READMEs are documentation, not code.
const IGNORED_DIRS = new Set(['node_modules', 'dist', 'dist-ssr', 'coverage', '.git', '.devcontainer'])
const IGNORED_FILES = new Set(['.eslintcache', '.DS_Store', 'README.md', 'README.de.md'])
// Shown in the tree, but never printed in full.
const GENERATED = new Set(['package-lock.json'])
const BINARY = new Set(['.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp', '.woff', '.woff2'])

const FENCE_LANG = {
  '.vue': 'vue',
  '.ts': 'ts',
  '.mts': 'ts',
  '.js': 'js',
  '.mjs': 'js',
  '.json': 'json',
  '.css': 'css',
  '.html': 'html',
  '.md': 'md',
  '.sh': 'bash',
  '.conf': 'nginx',
  '.svg': 'svg',
  '.yml': 'yaml',
  '.yaml': 'yaml',
}
const FENCE_LANG_BY_NAME = {
  Containerfile: 'dockerfile',
  '.editorconfig': 'ini',
  '.gitignore': 'gitignore',
  '.containerignore': 'gitignore',
  '.gitattributes': 'text',
}

/** All files of a snapshot, relative paths, sorted. */
function walk(dir, base = dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue
      out.push(...walk(join(dir, entry.name), base))
    } else if (!IGNORED_FILES.has(entry.name) && !entry.name.endsWith('.tsbuildinfo')) {
      out.push(relative(base, join(dir, entry.name)))
    }
  }
  return out.sort(comparePaths)
}

/** Folders before files, then alphabetical - like a file explorer. */
function comparePaths(a, b) {
  const pa = a.split('/')
  const pb = b.split('/')
  for (let i = 0; i < Math.min(pa.length, pb.length); i++) {
    if (pa[i] === pb[i]) continue
    const aIsDir = i < pa.length - 1
    const bIsDir = i < pb.length - 1
    if (aIsDir !== bIsDir) return aIsDir ? -1 : 1
    return pa[i].localeCompare(pb[i], 'en')
  }
  return pa.length - pb.length
}

const isBinary = (file) => BINARY.has(extname(file).toLowerCase())

function read(dir, file) {
  return readFileSync(join(dir, file))
}

/** Map chapter files to their snapshot folders. */
function chaptersOf(lang) {
  const buildDir = join(ROOT, 'tutorial', lang, 'build')
  const chapters = readdirSync(buildDir)
    .filter((name) => /^\d\d-.+\.md$/.test(name))
    .sort()
  return chapters.map((name, index) => {
    const slug = name.slice(0, -'.md'.length)
    const isLast = index === chapters.length - 1
    return {
      file: join(buildDir, name),
      slug,
      // The snapshot is shared by all languages and found by its number.
      snapshot: isLast ? 'reference' : snapshotByNumber(slug.slice(0, 2)),
    }
  })
}

function snapshotByNumber(number) {
  const match = readdirSync(join(ROOT, 'tutorial', 'steps')).find((name) => name.startsWith(`${number}-`))
  return match === undefined ? null : join('tutorial', 'steps', match)
}

function fenceFor(text) {
  let fence = '```'
  while (text.includes(fence)) fence += '`'
  return fence
}

function langFor(file) {
  return FENCE_LANG_BY_NAME[basename(file)] ?? FENCE_LANG[extname(file)] ?? 'text'
}

// Markdown cannot colour text, but a coloured square in front of the line reads
// the same everywhere: green = new, yellow = changed, red = deleted.
const DOT = { new: '🟢', changed: '🟡', deleted: '🔴' }

/** Every folder on the way to the given files. */
function dirsOf(files) {
  const dirs = new Set()
  for (const file of files) {
    const parts = file.split('/')
    for (let depth = 1; depth < parts.length; depth++) dirs.add(parts.slice(0, depth).join('/'))
  }
  return dirs
}

/**
 * `status` maps files and folders to 'new' | 'changed' | 'deleted'. Deleted
 * files are part of `files`, so they show up in the tree, too.
 */
function tree(files, status, s) {
  const lines = []
  const seenDirs = new Set()
  const dot = (path) => (DOT[status.get(path)] ? `${DOT[status.get(path)]} ` : '   ')
  const label = (path) => (status.has(path) ? `  ${s[status.get(path)]}` : '')
  for (const file of files) {
    const parts = file.split('/')
    for (let depth = 0; depth < parts.length - 1; depth++) {
      const dir = parts.slice(0, depth + 1).join('/')
      if (seenDirs.has(dir)) continue
      seenDirs.add(dir)
      lines.push(`${dot(dir)}${'  '.repeat(depth)}${parts[depth]}/${label(dir)}`)
    }
    const note = GENERATED.has(basename(file))
      ? `  (${s.generated})`
      : isBinary(file)
        ? `  (${s.binary})`
        : ''
    lines.push(`${dot(file)}${'  '.repeat(parts.length - 1)}${parts.at(-1)}${label(file)}${note}`)
  }
  return lines.join('\n')
}

function listing(previousDir, currentDir, pageDir, s) {
  const link = (path) => relative(pageDir, join(ROOT, path))

  const prevFiles = previousDir === null ? [] : walk(join(ROOT, previousDir))
  const currFiles = walk(join(ROOT, currentDir))
  const prevSet = new Set(prevFiles)
  const currSet = new Set(currFiles)

  const status = new Map()
  for (const file of currFiles) {
    if (!prevSet.has(file)) status.set(file, 'new')
    else if (!read(join(ROOT, previousDir), file).equals(read(join(ROOT, currentDir), file))) {
      status.set(file, 'changed')
    }
  }
  const deleted = prevFiles.filter((file) => !currSet.has(file))

  // The tree also shows folders (new or deleted) and the deleted files.
  const treeStatus = new Map(status)
  for (const file of deleted) treeStatus.set(file, 'deleted')
  const prevDirs = dirsOf(prevFiles)
  const currDirs = dirsOf(currFiles)
  if (previousDir !== null) {
    for (const dir of currDirs) if (!prevDirs.has(dir)) treeStatus.set(dir, 'new')
    for (const dir of prevDirs) if (!currDirs.has(dir)) treeStatus.set(dir, 'deleted')
  }
  const treeFiles = [...currFiles, ...deleted].sort(comparePaths)

  const out = [START, '']
  out.push(
    `Snapshot: [\`${currentDir}/\`](${link(currentDir)}/) — ${s.snapshot}`,
    s.compare,
    '',
    '```bash',
    `scripts/compare.sh ${currentDir === 'reference' ? '21' : basename(currentDir).slice(0, 2)}`,
    '```',
    '',
    s.orTerminal,
    '',
    '```bash',
    `diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook ${currentDir}`,
    '```',
    '',
  )

  const changedCount = status.size
  out.push(
    changedCount === 0 && deleted.length === 0
      ? s.none
      : s.summary(changedCount, deleted.length),
    '',
    '```text',
    tree(treeFiles, treeStatus, s),
    '```',
    '',
  )
  if ([...status.values()].includes('changed')) out.push(s.legend, '')

  for (const file of currFiles) {
    const state = status.get(file)
    if (state === undefined) continue
    const summary = `<code>${file}</code> — ${s[state]}`
    if (GENERATED.has(basename(file))) continue
    if (isBinary(file)) {
      out.push(
        `<details><summary>${summary} (${s.binary})</summary>`,
        '',
        `${s.copyBinary} [\`${currentDir}/${file}\`](${link(`${currentDir}/${file}`)}).`,
        '',
        '</details>',
        '',
      )
      continue
    }
    const text = read(join(ROOT, currentDir), file).toString('utf8').replace(/\n$/, '')
    // A changed file is shown as a diff of the whole file (like an editor's
    // "uncommitted changes" view); a new file is just shown.
    const isDiff = state === 'changed'
    const shown = isDiff
      ? diffLines(
          read(join(ROOT, previousDir), file).toString('utf8').replace(/\n$/, '').split('\n'),
          text.split('\n'),
        )
          .map(({ op, line }) => `${op}${line}`)
          .join('\n')
      : text
    const fence = fenceFor(shown)
    out.push(
      `<details${isDiff ? ' open' : ''}><summary>${summary}</summary>`,
      '',
      `${fence}${isDiff ? 'diff' : langFor(file)}`,
      shown,
      fence,
      '',
      '</details>',
      '',
    )
  }

  out.push(END)
  return out.join('\n')
}

function languages() {
  if (langArg) return [langArg]
  return readdirSync(join(ROOT, 'tutorial')).filter((name) =>
    existsSync(join(ROOT, 'tutorial', name, 'build')),
  )
}

let stale = 0
let missing = 0
for (const lang of languages()) {
  const chapters = chaptersOf(lang)
  chapters.forEach((chapter, index) => {
    if (chapter.snapshot === null) {
      console.error(`missing snapshot for ${relative(ROOT, chapter.file)}`)
      missing++
      return
    }
    const previousDir = index === 0 ? null : chapters[index - 1].snapshot
    const s = stringsFor(lang)
    const generated = listing(previousDir, chapter.snapshot, dirname(chapter.file), s)
    const original = readFileSync(chapter.file, 'utf8')

    let updated
    const start = original.indexOf(START)
    const end = original.indexOf(END)
    if (start === -1 || end === -1) {
      updated = `${original.replace(/\s*$/, '')}\n\n${s.heading}\n\n${generated}\n`
    } else {
      updated = original.slice(0, start) + generated + original.slice(end + END.length)
    }

    if (updated === original) return
    stale++
    const where = relative(ROOT, chapter.file)
    if (check) {
      console.error(`stale listing: ${where}`)
    } else {
      writeFileSync(chapter.file, updated)
      console.log(`updated ${where}`)
    }
  })
}

if (missing > 0) process.exitCode = 1
if (check && stale > 0) {
  console.error(`\n${stale} listing(s) out of date - run: node scripts/listings.mjs`)
  process.exit(1)
}
if (!check && stale === 0) console.log('all listings up to date')

