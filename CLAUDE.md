# Galactic Gradebook — notes for AI sessions

A Vue 3 tutorial (English and German) that builds one app in 22 chapters, plus the finished
app. Read this before changing anything; the invariants at the bottom are what keeps the
tutorial, the snapshots and the reference consistent.

## Layout

```
tutorial/en/build/NN-slug.md   English build track, chapters 00–21 (source of truth) - tutorial
tutorial/en/fundamentals/*.md  JS/TS lessons around the playground                    - tutorial
tutorial/en/how-to/*.md        one task per page                                      - how-to
tutorial/en/lookup/*.md        facts, commands, symptoms, glossary                    - reference
tutorial/en/concepts/*.md      why things work, cut by topic                          - explanation
tutorial/de/...                German translation: same folders and file names as tutorial/en/
tutorial/templates/            template for the learner's own project (.devcontainer + vite.config.ts)
tutorial/steps/NN-slug/        complete project after chapter NN (00–20)
reference/                     the finished app = state after chapter 21
scripts/listings.mjs           generates "Code at the end of this chapter" from tutorial/steps/ + reference/
scripts/check-docs.mjs         checks quoted code, tables of facts, paths and links against the code
scripts/verify-steps.sh        npm ci, type-check, lint (no changes allowed), test:unit, build per
                               snapshot, then both doc checks
scripts/try-step.sh            run one snapshot from a /tmp copy
scripts/compare.sh             learner tool: opens a project's files that differ from a snapshot in VS Code's
                               diff editor (--list, --copy <file>); runs on the host, bash only
scripts/lib/linediff.mjs       line diff shared by listings.mjs and check-docs.mjs
tutorial/playground/           JS/TS exercises for the fundamentals pages
.devcontainer/                 the repository's own dev container (reference + playground)
```

Stack: Vue 3 (`<script setup>`), Vite, TypeScript, vue-router, Pinia, Tailwind CSS 4, Vitest,
vue-i18n. Podman, not Docker. No backend; data is seeded and persisted to `localStorage`.

## Invariants

1. **Listings are generated, never edited by hand.** Everything between
   `<!-- listing:start -->` and `<!-- listing:end -->` comes from `node scripts/listings.mjs`.
   After changing a snapshot, regenerate and commit chapter and snapshot together.
   `node scripts/listings.mjs --check` must pass. A changed file is listed as a ```` ```diff ````
   block of the whole file (`+` new, `-` removed); a new file as a normal block.
2. **Every snapshot builds.** `scripts/verify-steps.sh` must be green for all of `tutorial/steps/*` and
   `reference/`. Lint runs with `--fix` and must not change any file.
3. **`reference/` is the state after chapter 21.** The listing of chapter 21 is the diff
   `tutorial/steps/20-… → reference/`.
4. **Changes propagate forward.** A fix in snapshot N usually belongs in N+1 … 20 and
   `reference/` too, and the chapter texts must still describe what the snapshots contain.
5. **Tools arrive on demand.** The scaffold is create-vite `vue-ts` only. Packages are added in
   the chapter that needs them (table in `tutorial/en/build/README.md`). Don't add a package to
   an earlier snapshot than the chapter that introduces it.
6. **Polish sections (chapters 00–16) are part of the snapshot.** They use raw palette colours
   (`bg-slate-100`); chapter 17 replaces them with semantic tokens.
7. **Folder names, file names and code are English**, also under `tutorial/de/`. That covers
   comments in `tutorial/steps/`, `reference/` and `tutorial/playground/`, and the `git commit` commands
   the learner copies from a chapter. UI text is English; German is the second locale from
   chapter 21 on.
8. **English first, then German.** Change `tutorial/en/` first; `tutorial/de/` follows as a
   translation: same pages under the same names (checked by `check-docs.mjs`), German text
   inside. Code in code blocks and backticks is the same as in English;
   only comments and the surrounding text are translated. Listings are language-neutral and
   generated for both.
9. **Package name `my-gradebook`** everywhere, matching the folder the tutorial recommends, so
   `diff -ru` against a learner's project shows only real differences.
10. **Each page is one Diátaxis type.** `build/` and `fundamentals/` teach, `how-to/` does,
    `lookup/` states, `concepts/` explains. No tasks, check lists or symptom tables on concept
    pages. How-to and lookup pages link to explanations instead of repeating them.
11. **Docs match the code.** `node scripts/check-docs.mjs` must pass. Every `ts`, `js`, `vue`,
    `css`, `html`, `json`, `yaml`, `nginx` and `dockerfile` block has one of these on the line
    above:
    - `<!-- from: reference/src/stores/grades.ts -->` — every line of the block occurs in that
      file, in order. Comments, indentation, wrapping, `…` and (if the block has none) `class`
      attributes are ignored. Build chapter N may only quote `tutorial/steps/N`, `tutorial/steps/N−1` or the
      templates; concept pages quote `reference/`, or a snapshot when they show an earlier stage
      (say so in the text).
    - `<!-- example -->` — free-standing example code. Don't use it to silence a mismatch.
    Tables under `<!-- facts: … -->` in `lookup/` are compared with `reference/` in both
    directions. Prose about behaviour isn't checked: read it against the code when you change
    either.
12. **Build chapters can be typed along.** The learner learns by typing, so chapter N shows every
    line that `tutorial/steps/N` adds or changes compared with `N−1`, in `from:` blocks of that file,
    each step saying which file and where. Only files that are pure data or boilerplate (long seed
    lists, locale JSON) may instead be marked `<!-- copy: tutorial/steps/N-…/path -->`, and the text
    then says "copy it". `check-docs.mjs` enforces this for every chapter except 00, the create-vite
    scaffold. Each `from:` block has a bold label above it, `**✎ \`src/App.vue\`** — changed` (★ new,
    ✎ changed, no mark if unchanged), and blocks of changed files start with unchanged anchor lines
    from the file so the learner finds the place; check-docs checks the label. When a snapshot changes, the chapter's blocks change with it. The code blocks are the same in `tutorial/en/` and `tutorial/de/`. Every chapter closes
    with 1–2 "Try it" experiments, and notes `scripts/compare.sh NN` for when the app doesn't match.

## Working here

- No Node on the host is assumed. Run npm through the dev container or a throwaway Podman
  container (`scripts/verify-steps.sh` does this by itself).
- Chapters link concept pages by title, never by number; "chapter N" always means a build page.
- Run the doc checks with `node scripts/check-docs.mjs` and `node scripts/listings.mjs --check`.
- Commit messages in German. Update `CHANGELOG.md` under `[Unreleased]`.
