#!/usr/bin/env node
// Checks that the tutorial pages still match the code.
//
//   node scripts/check-docs.mjs            every check, every language
//   node scripts/check-docs.mjs --lang en  only one language
//   node scripts/check-docs.mjs --coverage also list, per build chapter, the lines of its
//                                           snapshot that the text does not show (see 4.)
//
// 1. Snippets. Every code block in a language listed in CODE_LANGS carries an
//    invisible marker on the line above it:
//      <!-- from: reference/src/stores/grades.ts -->   the block quotes that file
//      <!-- example -->                                 free-standing example code
//    For `from:`, every line of the block must occur in the file, in order.
//    Ignored: comments, indentation, where lines are wrapped, lines containing
//    "…", and - if the block shows none - the file's `class` attributes (build
//    chapters add them later, in their Polish step).
// 2. Facts. A table marked <!-- facts: routes|stores|composables|components|
//    storage|logins|scripts --> must list exactly what reference/ contains.
// 3. Paths and links. `src/…`, `reference/…` and `tutorial/steps/…` paths in the text
//    exist; relative links and #anchors resolve.
//
// 4. Coverage. A build chapter shows everything its snapshot adds or changes
//    (`from:` blocks), or marks a file with <!-- copy: path --> ("copy, don't type").
//    Only chapters in COVERAGE_ENFORCED fail; --coverage reports the others.
//
// Generated listings are skipped - scripts/listings.mjs --check covers them.
// Only Node built-ins, no dependencies: runs on the host and in the container.

import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { join, relative, dirname, basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { diffLines } from './lib/linediff.mjs'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

export const CODE_LANGS = new Set([
  'ts', 'js', 'vue', 'css', 'html', 'json', 'jsonc', 'yaml', 'yml', 'nginx', 'dockerfile',
])
const HASH_COMMENTS = new Set(['yaml', 'yml', 'nginx', 'dockerfile'])
const IGNORED_DIRS = new Set(['node_modules', 'dist', 'coverage', '.git', '.claude'])

export function markdownFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) out.push(...markdownFiles(path))
    } else if (entry.name.endsWith('.md')) {
      out.push(path)
    }
  }
  return out.sort()
}

/**
 * Splits a page into code blocks and prose lines. Lines of generated listings
 * belong to neither.
 */
export function parsePage(text) {
  const lines = text.split('\n')
  const blocks = []
  const prose = []
  let open = null
  let inListing = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (open === null) {
      if (line.includes('<!-- listing:start -->')) inListing = true
      if (line.includes('<!-- listing:end -->')) inListing = false
    }
    const fence = line.match(/^((?:\s*>)*\s*)(`{3,}|~{3,})\s*([\w+-]*)/)
    if (open !== null) {
      if (fence && fence[2].startsWith(open.fence) && fence[3] === '') {
        if (!open.listing) blocks.push(open)
        open = null
      } else {
        open.body.push(line.slice(Math.min(open.indent, line.length)))
      }
      continue
    }
    if (fence) {
      const above = (lines[i - 1] ?? '').replace(/^(\s*>)*\s*/, '').trim()
      open = {
        fence: fence[2],
        lang: fence[3].toLowerCase(),
        indent: fence[1].length,
        line: i + 1,
        above,
        body: [],
        listing: inListing,
      }
      continue
    }
    if (!inListing) prose.push({ text: line, line: i + 1 })
  }
  return { blocks, prose }
}

const isPunctuation = (norm) => /^[[\](){}<>/,;:]*$/.test(norm) || /^<\/[\w-]+>$/.test(norm)

/**
 * The lines of a piece of code that a comparison looks at, without comments and
 * whitespace. `all` keeps punctuation-only and "…" lines.
 */
export function codeLines(source, lang, all = false) {
  let text = source
  if (!HASH_COMMENTS.has(lang)) {
    text = text.replace(/<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1')
  }
  const lineComment = HASH_COMMENTS.has(lang)
    ? /(^\s*#.*$)|(\s#\s.*$)/
    : /(^\s*\/\/.*$)|(\s\/\/(\s.*)?$)/
  return text
    .split('\n')
    .map((raw) => ({
      raw: raw.trim(),
      // `\u0300` in a page and the literal character in the code are the same.
      norm: raw
        .replace(lineComment, '')
        .replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/\s+/g, ''),
    }))
    .filter(({ norm }) => norm !== '' && (all || (!norm.includes('…') && !isPunctuation(norm))))
}

const sources = new Map()
function sourceLines(path, lang, withoutClasses) {
  const key = `${lang} ${withoutClasses} ${path}`
  if (!sources.has(key)) {
    let text = readFileSync(join(ROOT, path), 'utf8')
    // Blanks only, never a line break: a line that held nothing but the
    // class attribute disappears, all others keep their place (see classFreeIndexes).
    if (withoutClasses) text = text.replace(/[ \t]+class="[^"]*"/g, '')
    sources.set(
      key,
      codeLines(text, lang, true).map((l) => l.norm),
    )
  }
  return sources.get(key)
}

/** Longest run of lines that is treated as one wrapped line. */
const MAX_WRAP = 12

const joined = (lines) =>
  lines
    .join('')
    .replace(/,(?=[\])}>])/g, '')
    .replace(/[,;]+$/, '')

/**
 * Finds `wanted[at…]` in `have`, starting at line `from`. Lines may be wrapped
 * differently on either side. Returns how far both sides advance, or null.
 */
function findRun(wanted, at, have, from) {
  for (let start = from; start < have.length; start++) {
    for (let w = 1; w <= MAX_WRAP && at + w <= wanted.length; w++) {
      const target = joined(wanted.slice(at, at + w))
      for (let h = 1; h <= MAX_WRAP && start + h <= have.length; h++) {
        const found = joined(have.slice(start, start + h))
        if (found === target) return { wanted: w, start, next: start + h }
        if (found.length > target.length + 2) break
      }
    }
  }
  return null
}

/** The first line of the block that the file does not contain (in order), or null. */
export function firstMismatch(block, path) {
  return matchBlock(block, path).mismatch
}

/**
 * Matches a block against the file it quotes. `mismatch` is the first line the
 * file does not contain (or null); `covered` are the indices (into the file's
 * lines as `sourceLines` sees them) that the block shows. A block without any
 * `class` attribute is compared against the file without its classes, so it
 * does not cover lines that carry one.
 */
export function matchBlock(block, path) {
  const body = block.body.join('\n')
  const withoutClasses = !/\sclass=/.test(body)
  const haystack = sourceLines(path, block.lang, withoutClasses)
  const covered = new Set()
  // A line with "…" is an omission: the parts before and after it are
  // searched one after the other.
  const lines = codeLines(body, block.lang, true)
  let from = 0
  let at = 0
  while (at < lines.length) {
    if (lines[at].norm.includes('…')) {
      at++
      continue
    }
    let end = at
    while (end < lines.length && !lines[end].norm.includes('…')) end++
    const wanted = lines.slice(0, end).map((l) => l.norm)
    const run = findRun(wanted, at, haystack, from)
    if (run === null) {
      if (isPunctuation(lines[at].norm)) {
        at++
        continue
      }
      return { mismatch: lines[at].raw, covered, withoutClasses }
    }
    for (let k = run.start; k < run.next; k++) covered.add(k)
    at += run.wanted
    from = run.next
  }
  return { mismatch: null, covered, withoutClasses }
}

/**
 * The snapshots of a build chapter: `own` is the state after it (`reference/`
 * for the last chapter), `prev` the state after the chapter before.
 */
function chapterSnapshots(file) {
  const match = relative(ROOT, file).match(/^tutorial\/\w+\/build\/(\d\d)-/)
  if (!match) return null
  const steps = readdirSync(join(ROOT, 'tutorial', 'steps'))
  const folder = (number) => {
    const name = steps.find((entry) => entry.startsWith(`${String(number).padStart(2, '0')}-`))
    return name === undefined ? null : `tutorial/steps/${name}/`
  }
  const number = Number(match[1])
  return { number: match[1], own: folder(number) ?? 'reference/', prev: folder(number - 1) }
}

/** The snapshot folders a build chapter may quote: its own and the one before. */
export function allowedForBuild(file) {
  const snapshots = chapterSnapshots(file)
  if (!snapshots) return null
  return [snapshots.own, snapshots.prev, 'tutorial/templates/'].filter(Boolean)
}

function checkSnippets(file, page, report) {
  const allowed = allowedForBuild(file)
  for (const block of page.blocks) {
    if (!CODE_LANGS.has(block.lang)) continue
    if (block.above === '<!-- example -->') continue
    const from = block.above.match(/^<!-- from: (\S+) -->$/)
    if (!from) {
      report(block.line, 'code block without a `from:` or `example` marker')
      continue
    }
    const path = from[1]
    if (!existsSync(join(ROOT, path))) {
      report(block.line, `marker points to a missing file: ${path}`)
      continue
    }
    if (allowed && !allowed.some((prefix) => path.startsWith(prefix))) {
      report(block.line, `this chapter may only quote ${allowed.join(', ')} - not ${path}`)
      continue
    }
    const mismatch = firstMismatch(block, path)
    if (mismatch !== null) report(block.line, `not in ${path}: ${mismatch}`)
  }
}

// ---------------------------------------------------------------- coverage

// A build chapter has to show everything the learner types: every line that its
// snapshot adds or changes compared with the previous one occurs in a `from:`
// block that quotes that file - or the file is marked
//   <!-- copy: tutorial/steps/05-subject-list/src/data/seed.ts -->
// somewhere in the text, which says "copy this file from the snapshot, don't type it"
// (seed data, translations, long boilerplate).
//
// Chapters are listed here while they are being reworked; `--coverage` reports the
// gaps of all the others without failing.
const COVERAGE_ENFORCED = new Set(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'])

const FILE_LANGS = {
  '.vue': 'vue',
  '.ts': 'ts',
  '.mts': 'ts',
  '.js': 'js',
  '.mjs': 'js',
  '.css': 'css',
  '.html': 'html',
  '.json': 'json',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.conf': 'nginx',
}
// Written by `npm install`, not typed.
const NOT_TYPED = new Set(['package.json', 'package-lock.json'])
const WALK_IGNORED = new Set(['node_modules', 'dist', 'dist-ssr', 'coverage', '.git', '.devcontainer'])

function langOfFile(name) {
  if (name === 'Containerfile') return 'dockerfile'
  const dot = name.lastIndexOf('.')
  return dot === -1 ? null : (FILE_LANGS[name.slice(dot)] ?? null)
}

/** Code files of a snapshot (relative paths), sorted. */
function codeFilesOf(dir, base = dir) {
  const out = []
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!WALK_IGNORED.has(entry.name)) out.push(...codeFilesOf(`${dir}/${entry.name}`, base))
    } else if (!NOT_TYPED.has(entry.name) && langOfFile(entry.name) !== null) {
      out.push(relative(join(ROOT, base), join(ROOT, dir, entry.name)))
    }
  }
  return out.sort()
}

function checkCoverage(file, page, report, showAll) {
  const snapshots = chapterSnapshots(file)
  // Chapter 00 is the create-vite scaffold.
  if (!snapshots || snapshots.prev === null) return
  const enforced = COVERAGE_ENFORCED.has(snapshots.number)
  if (!enforced && !showAll) return

  const own = snapshots.own
  const copies = new Map()
  for (const { text, line } of page.prose) {
    const match = text.match(/<!-- copy: (\S+) -->/)
    if (match) copies.set(match[1], line)
  }
  const blocksOf = (path) =>
    page.blocks.filter((block) => block.above === `<!-- from: ${path} -->` && CODE_LANGS.has(block.lang))

  const say = enforced
    ? report
    : (line, message) => console.log(`${relative(ROOT, file)}:${line}  ${message}`)
  const used = new Set()
  let missingLines = 0
  let addedLines = 0

  for (const rel of codeFilesOf(own)) {
    const path = `${own}${rel}`
    const lang = langOfFile(basename(rel))
    const now = sourceLines(path, lang, false)
    const before = existsSync(join(ROOT, snapshots.prev, rel)) ? sourceLines(`${snapshots.prev}${rel}`, lang, false) : []
    const added = diffLines(before, now)
      .filter((entry) => entry.op === '+')
      .map((entry) => entry.b)
      .filter((index) => !isPunctuation(now[index]) && !now[index].includes('…'))
    if (added.length === 0) continue
    addedLines += added.length

    if (copies.has(path)) {
      used.add(path)
      continue
    }

    const withClasses = sourceLines(path, lang, false)
    const without = sourceLines(path, lang, true)
    // Index in `withClasses` of every line of `without` (lines that held only a
    // class attribute are gone from `without`).
    const rawLines = codeLines(readFileSync(join(ROOT, path), 'utf8'), lang, true)
    const originOf = []
    rawLines.forEach((line, index) => {
      if (!/^class="[^"]*"$/.test(line.raw)) originOf.push(index)
    })
    const shown = new Set()
    for (const block of blocksOf(path)) {
      const { covered, withoutClasses } = matchBlock(block, path)
      for (const index of covered) {
        if (!withoutClasses) shown.add(index)
        // A block without classes does not show the classes of a line.
        else if (withClasses[originOf[index]] === without[index]) shown.add(originOf[index])
      }
    }
    const missing = added.filter((index) => !shown.has(index))
    if (missing.length === 0) continue
    missingLines += missing.length
    const raw = codeLines(readFileSync(join(ROOT, path), 'utf8'), lang, true)
    say(
      1,
      `${rel}: ${missing.length} of ${added.length} new or changed lines are not in the text ` +
        `(first: ${raw[missing[0]].raw}) - show them in a \`from:\` block or mark the file <!-- copy: ${path} -->`,
    )
  }

  for (const [path, line] of copies) {
    if (!path.startsWith(own) || !existsSync(join(ROOT, path))) {
      say(line, `copy: marker for a file that is not in ${own}: ${path}`)
    } else if (!used.has(path)) {
      say(line, `copy: marker for a file that this chapter does not change: ${path}`)
    }
  }
  if (!enforced) {
    console.log(`${relative(ROOT, file)}  ${missingLines} of ${addedLines} new or changed lines not shown`)
  }
}

// ---------------------------------------------------------------- facts

const read = (path) => readFileSync(join(ROOT, path), 'utf8')
const filesIn = (dir, extension) =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return entry.name === '__tests__' ? [] : filesIn(`${dir}/${entry.name}`, extension)
    }
    return entry.name.endsWith(extension) ? [basename(entry.name, extension)] : []
  })

/** Same rules as toUsername() in reference/src/lib/strings.ts. */
const toUsername = (name) =>
  name
    .toLowerCase()
    .replace(/[äöüß]/g, (char) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[char])
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '')

const FACTS = {
  routes: () =>
    [...read('reference/src/router/index.ts').matchAll(/path: '([^']+)',\s*name: '([^']+)'/g)].map(
      ([, path, name]) => `${name} ${path}`,
    ),
  stores: () =>
    filesIn('reference/src/stores', '.ts').flatMap((store) => {
      const body = read(`reference/src/stores/${store}.ts`).match(/\n  return \{([^}]*)\}\n\}\)/)
      return body[1]
        .split(',')
        .map((member) => member.trim())
        .filter(Boolean)
        .map((member) => `${store} ${member}`)
    }),
  composables: () => filesIn('reference/src/composables', '.ts'),
  components: () => filesIn('reference/src/components', '.vue'),
  storage: () => {
    const keys = new Set()
    for (const dir of ['stores', 'composables']) {
      for (const name of filesIn(`reference/src/${dir}`, '.ts')) {
        for (const [, key] of read(`reference/src/${dir}/${name}.ts`).matchAll(
          /'(gradebook\.\w+)'/g,
        )) {
          keys.add(key)
        }
      }
    }
    return [...keys]
  },
  logins: () =>
    ['lecturers', 'students'].flatMap((name) =>
      [...read(`reference/src/data/${name}.ts`).matchAll(/lastName: (['"])(.*?)\1/g)].map((match) =>
        toUsername(match[2]),
      ),
    ),
  scripts: () => Object.keys(JSON.parse(read('reference/package.json')).scripts),
}

const ticked = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((match) => match[1])

/** What a marked table claims, in the same shape as FACTS produces. */
function claimed(kind, rows) {
  const cells = rows.map((row) =>
    row.replace(/\\\|/g, ' ').split('|').slice(1, -1).map((cell) => cell.trim()),
  )
  if (kind === 'logins') return cells.flatMap((row) => row.flatMap(ticked))
  if (kind === 'routes') return cells.map((row) => `${ticked(row[0])[0]} ${ticked(row[1])[0]}`)
  if (kind === 'stores') {
    return cells.flatMap((row) => ticked(row[1]).map((member) => `${ticked(row[0])[0]} ${member}`))
  }
  return cells.map((row) => ticked(row[0])[0])
}

function checkFacts(page, report, seen) {
  const { prose } = page
  for (let i = 0; i < prose.length; i++) {
    const marker = prose[i].text.trim().match(/^<!-- facts: (\w+) -->$/)
    if (!marker) continue
    const kind = marker[1]
    if (!FACTS[kind]) {
      report(prose[i].line, `unknown facts kind: ${kind}`)
      continue
    }
    seen.add(kind)
    let j = i + 1
    while (j < prose.length && !prose[j].text.startsWith('|')) j++
    const rows = []
    while (j < prose.length && prose[j].text.startsWith('|')) rows.push(prose[j++].text)
    const stated = new Set(claimed(kind, rows.slice(2)))
    const actual = new Set(FACTS[kind]())
    for (const fact of actual) {
      if (!stated.has(fact)) report(prose[i].line, `${kind}: missing "${fact}"`)
    }
    for (const fact of stated) {
      if (!actual.has(fact)) report(prose[i].line, `${kind}: "${fact}" is not in reference/`)
    }
  }
}

// ---------------------------------------------------------------- paths and links

let codeRoots
function pathExists(path) {
  codeRoots ??= [
    'reference',
    ...readdirSync(join(ROOT, 'tutorial', 'steps'))
      .filter((name) => /^\d\d-/.test(name))
      .map((name) => `tutorial/steps/${name}`),
    'tutorial/playground',
  ]
  if (path === 'src' || path.startsWith('src/')) return codeRoots.some((root) => existsSync(join(ROOT, root, path)))
  return existsSync(join(ROOT, path))
}

function checkPaths(page, report) {
  for (const { text, line } of page.prose) {
    for (const [, path] of text.matchAll(/`((?:src|reference|tutorial\/steps)\/[^`\s]*)`/g)) {
      if (/[*{<…]|NN/.test(path)) continue
      if (!pathExists(path.replace(/:\d+$/, '').replace(/\/$/, ''))) {
        report(line, `path does not exist: ${path}`)
      }
    }
  }
}

/** GitHub's heading anchors. */
export function anchorsOf(text) {
  const seen = new Map()
  const anchors = new Set()
  for (const { text: line } of parsePage(text).prose) {
    const heading = line.match(/^#{1,6}\s+(.*)$/)
    if (!heading) continue
    const slug = heading[1]
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-')
    const count = seen.get(slug) ?? 0
    seen.set(slug, count + 1)
    anchors.add(count === 0 ? slug : `${slug}-${count}`)
  }
  return anchors
}

function checkLinks(file, page, report) {
  for (const { text, line } of page.prose) {
    const withoutCode = text.replace(/`[^`]*`/g, '``')
    for (const [, target] of withoutCode.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:)/.test(target)) continue
      const [path, anchor] = target.split('#')
      const full = path === '' ? file : resolve(dirname(file), decodeURIComponent(path))
      if (!existsSync(full)) {
        report(line, `broken link: ${target}`)
      } else if (anchor && full.endsWith('.md') && statSync(full).isFile()) {
        if (!anchorsOf(readFileSync(full, 'utf8')).has(decodeURIComponent(anchor))) {
          report(line, `missing anchor: ${target}`)
        }
      }
    }
  }
}

// ---------------------------------------------------------------- main

function main() {
  const args = process.argv.slice(2)
  const only = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : null
  const languages = only ? [only] : ['en', 'de']
  let problems = 0

  const check = (file, { tutorial, seen }) => {
    const page = parsePage(readFileSync(file, 'utf8'))
    const report = (line, message) => {
      problems++
      console.error(`${relative(ROOT, file)}:${line}  ${message}`)
    }
    if (tutorial) {
      checkSnippets(file, page, report)
      checkCoverage(file, page, report, args.includes('--coverage'))
      checkPaths(page, report)
      checkFacts(page, report, seen)
    }
    checkLinks(file, page, report)
  }

  for (const lang of languages) {
    const dir = join(ROOT, 'tutorial', lang)
    const seen = new Set()
    for (const file of markdownFiles(dir)) check(file, { tutorial: true, seen })

    // A language with lookup pages has to state every kind of fact.
    const hasLookup = existsSync(join(dir, 'lookup'))
    if (hasLookup) {
      for (const kind of Object.keys(FACTS)) {
        if (seen.has(kind)) continue
        problems++
        console.error(`tutorial/${lang}: no table marked <!-- facts: ${kind} -->`)
      }
    }
  }

  // A translation has the same pages under the same names as the English source.
  if (!only) {
    const pagesOf = (lang) => {
      const dir = join(ROOT, 'tutorial', lang)
      return new Set(markdownFiles(dir).map((file) => relative(dir, file)))
    }
    const source = pagesOf('en')
    const translation = pagesOf('de')
    const missing = [
      ...[...source].filter((page) => !translation.has(page)).map((page) => `tutorial/de/${page}`),
      ...[...translation].filter((page) => !source.has(page)).map((page) => `tutorial/en/${page}`),
    ]
    for (const page of missing) {
      problems++
      console.error(`${page}: missing, the other language has this page`)
    }
  }

  for (const name of ['README.md', 'README.de.md', 'tutorial/README.md', 'tutorial/steps/README.md']) {
    check(join(ROOT, name), { tutorial: false })
  }

  if (problems > 0) {
    console.error(`\n${problems} problem(s)`)
    process.exit(1)
  }
  console.log('docs match the code')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
