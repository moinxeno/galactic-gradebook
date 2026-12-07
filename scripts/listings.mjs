#!/usr/bin/env node
// Generates the "Code at the end of this chapter" listing of every build
// chapter from the snapshots in steps/ (and reference/ for the last chapter).
//
//   node scripts/listings.mjs           rewrite the listings in tutorial/<lang>/build/
//   node scripts/listings.mjs --check   exit 1 if any listing is out of date
//   node scripts/listings.mjs --lang de only one language (default: every language)
//
// A chapter tutorial/<lang>/build/NN-slug.md belongs to steps/NN-slug/. The
// chapter with the highest number belongs to reference/ instead. Each listing
// shows the file tree plus every file that is new or changed compared with the
// previous snapshot - so listing and snapshot can never drift apart.
//
// Only Node built-ins, no dependencies: runs on the host and in the container.

import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, relative, extname, basename, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const START = '<!-- listing:start -->'
const END = '<!-- listing:end -->'
const HEADING = '## Code at the end of this chapter'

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
      // The German chapters carry German slugs; the snapshot is shared, so it
      // is found by its number.
      snapshot: isLast ? 'reference' : snapshotByNumber(slug.slice(0, 2)),
    }
  })
}

function snapshotByNumber(number) {
  const match = readdirSync(join(ROOT, 'steps')).find((name) => name.startsWith(`${number}-`))
  return match === undefined ? null : join('steps', match)
}

function fenceFor(text) {
  let fence = '```'
  while (text.includes(fence)) fence += '`'
  return fence
}

function langFor(file) {
  return FENCE_LANG_BY_NAME[basename(file)] ?? FENCE_LANG[extname(file)] ?? 'text'
}

function tree(files, status) {
  const lines = []
  const seenDirs = new Set()
  for (const file of files) {
    const parts = file.split('/')
    for (let depth = 0; depth < parts.length - 1; depth++) {
      const dir = parts.slice(0, depth + 1).join('/')
      if (seenDirs.has(dir)) continue
      seenDirs.add(dir)
      lines.push(`${'  '.repeat(depth)}${parts[depth]}/`)
    }
    const mark = { new: '  ★ new', changed: '  ✎ changed' }[status.get(file)] ?? ''
    const note = GENERATED.has(basename(file)) ? '  (generated)' : isBinary(file) ? '  (binary)' : ''
    lines.push(`${'  '.repeat(parts.length - 1)}${parts.at(-1)}${mark}${note}`)
  }
  return lines.join('\n')
}

function listing(previousDir, currentDir, linkPrefix) {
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

  const out = [START, '']
  out.push(
    `Snapshot: [\`${currentDir}/\`](${linkPrefix}${currentDir}/) — the complete project at this point.`,
    'Compare it with yours (run from the tutorial repository):',
    '',
    '```bash',
    `diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook ${currentDir}`,
    '```',
    '',
  )

  const changedCount = status.size
  out.push(
    changedCount === 0 && deleted.length === 0
      ? 'No files changed in this chapter.'
      : `**${changedCount} new or changed, ${deleted.length} deleted** (★ new, ✎ changed):`,
    '',
    '```text',
    tree(currFiles, status),
    '```',
    '',
  )

  if (deleted.length > 0) {
    out.push(`**Deleted:** ${deleted.map((file) => `\`${file}\``).join(', ')}`, '')
  }

  for (const file of currFiles) {
    const state = status.get(file)
    if (state === undefined) continue
    const summary = `<code>${file}</code> — ${state}`
    if (GENERATED.has(basename(file))) continue
    if (isBinary(file)) {
      out.push(
        `<details><summary>${summary} (binary)</summary>`,
        '',
        `Binary file — copy it from [\`${currentDir}/${file}\`](${linkPrefix}${currentDir}/${file}).`,
        '',
        '</details>',
        '',
      )
      continue
    }
    const text = read(join(ROOT, currentDir), file).toString('utf8').replace(/\n$/, '')
    const fence = fenceFor(text)
    out.push(
      `<details><summary>${summary}</summary>`,
      '',
      `${fence}${langFor(file)}`,
      text,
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
    // tutorial/<lang>/build/ -> repository root
    const generated = listing(previousDir, chapter.snapshot, '../../../')
    const original = readFileSync(chapter.file, 'utf8')

    let updated
    const start = original.indexOf(START)
    const end = original.indexOf(END)
    if (start === -1 || end === -1) {
      updated = `${original.replace(/\s*$/, '')}\n\n${HEADING}\n\n${generated}\n`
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

