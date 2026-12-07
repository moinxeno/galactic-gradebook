# Galactic Gradebook — notes for AI sessions

A Vue 3 tutorial (English and German) that builds one app in 22 chapters, plus the finished
app. Read this before changing anything; the invariants at the bottom are what keeps the
tutorial, the snapshots and the reference consistent.

## Layout

```
tutorial/en/build/NN-slug.md   English build track, chapters 00–21 (source of truth)
tutorial/en/concepts/*.md      English concept pages (explanation, cut by topic)
tutorial/de/build, de/konzepte German translation of the above
tutorial/vorlagen/             template for the learner's own project (.devcontainer + vite.config.ts)
steps/NN-slug/                 complete project after chapter NN (00–20)
reference/                     the finished app = state after chapter 21
scripts/listings.mjs           generates "Code at the end of this chapter" from steps/ + reference/
scripts/verify-steps.sh        npm ci, type-check, lint (no changes allowed), test:unit, build per snapshot
scripts/try-step.sh            run one snapshot from a /tmp copy
tutorial/playground/           JS/TS exercises for the fundamentals pages
.devcontainer/                 the repository's own dev container (reference + playground)
```

Stack: Vue 3 (`<script setup>`), Vite, TypeScript, vue-router, Pinia, Tailwind CSS 4, Vitest,
vue-i18n. Podman, not Docker. No backend; data is seeded and persisted to `localStorage`.

## Invariants

1. **Listings are generated, never edited by hand.** Everything between
   `<!-- listing:start -->` and `<!-- listing:end -->` comes from `node scripts/listings.mjs`.
   After changing a snapshot, regenerate and commit chapter and snapshot together.
   `node scripts/listings.mjs --check` must pass.
2. **Every snapshot builds.** `scripts/verify-steps.sh` must be green for all of `steps/*` and
   `reference/`. Lint runs with `--fix` and must not change any file.
3. **`reference/` is the state after chapter 21.** The listing of chapter 21 is the diff
   `steps/20-… → reference/`.
4. **Changes propagate forward.** A fix in snapshot N usually belongs in N+1 … 20 and
   `reference/` too, and the chapter texts must still describe what the snapshots contain.
5. **Tools arrive on demand.** The scaffold is create-vite `vue-ts` only. Packages are added in
   the chapter that needs them (table in `tutorial/en/build/README.md`). Don't add a package to
   an earlier snapshot than the chapter that introduces it.
6. **Polish sections (chapters 00–16) are part of the snapshot.** They use raw palette colours
   (`bg-slate-100`); chapter 17 replaces them with semantic tokens.
7. **Code comments are English** in `steps/` and `reference/`. UI text is English; German is
   the second locale from chapter 21 on.
8. **English first, then German.** Change `tutorial/en/` first; `tutorial/de/` follows as a
   translation. Listings are language-neutral and generated for both.
9. **Package name `my-gradebook`** everywhere, matching the folder the tutorial recommends, so
   `diff -ru` against a learner's project shows only real differences.

## Working here

- No Node on the host is assumed. Run npm through the dev container or a throwaway Podman
  container (`scripts/verify-steps.sh` does this by itself).
- Chapters link concept pages by title, never by number; "chapter N" always means a build page.
- Commit messages in German. Update `CHANGELOG.md` under `[Unreleased]`.
