# The build track — the project in 22 chapters

This is the tutorial of the set: chapters that cut **work** into steps. Every chapter ends in a
state you can see in the browser, and every one deliberately leaves something simplified that a
later chapter cleans up. Assessments start hardcoded in `App.vue`. Then they come from a seed.
Then from a store. Then they survive a reload. And right at the end there are four academies
instead of one.

## How to use a chapter

```
open a chapter  →  read "What's new"  →  read the linked concept page  →  build  →  review
```

The chapter tells you **what, and in what order**. The concept page explains **why and how**.
For single tasks there are [how-to guides](../how-to/README.md), and for facts and symptoms the
[lookup pages](../lookup/README.md).

## Snapshots: the code after every chapter

For every chapter there is a complete, runnable project in
[`tutorial/steps/`](../../steps/README.md): `tutorial/steps/00-scaffold/` through `tutorial/steps/20-build-deployment/`,
and `reference/` is the state after chapter 21. Each chapter ends with a section **Code at the
end of this chapter** that shows every new or changed file in full, changed files as a diff, plus a
`diff` command to compare your project with the snapshot.

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/07-login-mock
```

The listings are generated from the snapshots by `scripts/listings.mjs`, so they can't drift
apart. In a changed file, new lines are marked `+` (green) and removed lines `-` (red), so you see
the whole file the way an editor shows uncommitted changes.

You learn most by typing and experimenting, so a chapter works in three steps, in this order:

1. **Type along.** The chapter shows the code you write, file by file, and says where it goes. Type
   it, save, look at the browser. Where a file is only data (long seed lists, translations), the text
   says so and tells you to copy it instead of typing it.
2. **Compare.** If your app doesn't match, run `scripts/compare.sh 07` in the tutorial repository.
   It opens each file that differs in VS Code's diff editor, yours on the left and the snapshot on
   the right, so you see only the difference.
3. **Copy one file.** Only if you are completely stuck:
   `scripts/compare.sh 07 --copy src/App.vue` copies a single file from the snapshot into your
   project. See [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

**How to read a code block.** Above every block, in bold, is the file it belongs to, with the mark
from the file tree at the end of the chapter: **★** means you create the file, **✎** that you change
an existing one. The first mention in a chapter adds "new file" or "changed"; further blocks of the
same file carry just the path. A ✎ block is not only new lines: what is already in your file shows
you the **place**, and you type what is missing or different. A line `…` stands for code you leave
as it is.

The **Code at the end of this chapter** listing is for checking when you're done, or for looking
up a file in full.

> **Two words, two meanings.** *Chapter* in this tutorial always means a page from here — the
> numbers 00 through 21. The explainer pages in [`concepts/`](../concepts/) have their own
> numbers and are therefore referred to by title, never by number.

> **Every chapter ends with a commit.** One chapter, one commit: your rebuild gets a history in
> which you can find every intermediate state — and you can always go back to something that
> runs, instead of rescuing a half-rebuilt app. A message is suggested each time;
> [chapter 00](00-scaffold.md) creates the repo.

## The chapter map

```mermaid
flowchart TD
  subgraph A["A · One screen (00–03)"]
    direction LR
    S00["00 scaffold"] --> S01["01 first grades"] --> S02["02 first component"] --> S03["03 raw input"]
  end
  subgraph B["B · Data and structure (04–05)"]
    direction LR
    S04["04 seed and types"] --> S05["05 subject list"]
  end
  subgraph C["C · Routing and sign-in (06–09)"]
    direction LR
    S06["06 router, two views"] --> S07["07 login mock"] --> S08["08 auth store"] --> S09["09 guards"]
  end
  subgraph D["D · The domain (10–15)"]
    direction LR
    S10["10 grades store, draft"] --> S11["11 GradeInput"] --> S12["12 localStorage"]
    S12 --> S13["13 dashboard"] --> S14["14 cohort comparison"] --> S15["15 four academies"]
  end
  subgraph E["E · Polish and shipping (16–21)"]
    direction LR
    S16["16 base components"] --> S17["17 Tailwind layout"] --> S18["18 academy themes"]
    S18 --> S19["19 tests"] --> S20["20 build"] --> S21["21 i18n"]
  end

  A --> B --> C --> D --> E
```

## Chapter → Concepts

| Chapter | What runs at the end | Time | Concepts |
| --- | --- | --- | --- |
| [00 — Scaffold](00-scaffold.md) | an empty Vue 3 + Vite project with Tailwind, in a dev container | 1–1.5 h | [Setup](../concepts/00-setup.md), [Project anatomy and npm](../concepts/16-project-anatomy.md) |
| [01 — First grades](01-first-grades.md) | a list of assessments with an average, all in `App.vue`; Vue DevTools | 1–1.5 h | [Vue reactivity](../concepts/04-vue-reactivity.md), [Debugging](../concepts/17-debugging.md) |
| [02 — First component](02-first-component.md) | `GradeBadge` and `StatTile` as their own files; ESLint and Prettier | 1–1.5 h | [Components](../concepts/05-components.md), [Project anatomy and npm](../concepts/16-project-anatomy.md) |
| [03 — Raw input](03-raw-input.md) | adding and removing assessments | 0.5–1 h | [Vue reactivity](../concepts/04-vue-reactivity.md), [Components](../concepts/05-components.md) |
| [04 — Seed and types](04-seed-and-types.md) | real subjects and trainees from `src/data/` | 1.5–2.5 h | [TypeScript](../concepts/03-typescript.md), [Domain model](../concepts/06-domain-model.md) |
| [05 — Subject list](05-subject-list.md) | a table with progress and average | 1–1.5 h | [Domain model](../concepts/06-domain-model.md) |
| [06 — Router, two views](06-router-two-views.md) | list and assessment form under their own URLs | 1–1.5 h | [Router](../concepts/07-router.md) |
| [07 — Login mock](07-login-mock.md) | a sign-in screen that checks nothing yet | 0.5–1 h | [Router](../concepts/07-router.md) |
| [08 — Auth store](08-auth-store.md) | a real sign-in against the master data, with Pinia | 1–1.5 h | [Pinia](../concepts/08-pinia.md) |
| [09 — Guards](09-router-guards.md) | protected routes, roles, sign-out | 1–1.5 h | [Router](../concepts/07-router.md), [Pinia](../concepts/08-pinia.md) |
| [10 — Grades store and draft](10-grades-store-and-draft.md) | recording, saving, discarding assessments | 1.5–2 h | [Pinia](../concepts/08-pinia.md), [Drafts and derived state](../concepts/10-drafts-and-derived-state.md) |
| [11 — GradeInput](11-grade-input.md) | robust input, random fill, a leave-page confirmation | 1.5–2 h | [Drafts and derived state](../concepts/10-drafts-and-derived-state.md) |
| [12 — localStorage](12-localstorage-composable.md) | everything survives a reload | 1–1.5 h | [Composables](../concepts/09-composables.md) |
| [13 — Trainee dashboard](13-trainee-dashboard.md) | your own assessments across every subject | 1–1.5 h | [Derived data and empty states](../concepts/11-derived-data-and-empty-states.md) |
| [14 — Cohort comparison](14-cohort-comparison-chart.md) | an anonymous comparison with a bar chart | 1.5–2 h | [Composables](../concepts/09-composables.md), [Derived data and empty states](../concepts/11-derived-data-and-empty-states.md) |
| [15 — Four academies](15-four-academies.md) | the academy as a dimension in the data model | 2–3 h | [Domain model](../concepts/06-domain-model.md) |
| [16 — Base components](16-base-components.md) | `components/base/`, slots, a generic table | 2–3 h | [Components](../concepts/05-components.md) |
| [17 — Tailwind layout](17-tailwind-layout.md) | design tokens, navigation, banner | 1.5–2.5 h | [Styling and theming](../concepts/12-styling-tailwind.md) |
| [18 — Academy themes](18-academy-themes.md) | four looks from a single attribute | 1.5–2 h | [Styling and theming](../concepts/12-styling-tailwind.md) |
| [19 — Tests](19-tests-vitest.md) | Vitest across `lib/`, stores and components | 2–3 h | [Tests](../concepts/13-tests-vitest.md) |
| [20 — Build and deployment](20-build-deployment.md) | a production build in a container | 1–1.5 h | [Build and deployment](../concepts/14-build-deployment.md) |
| [21 — i18n](21-i18n.md) | the app speaks two languages | 2–3 h | [Internationalisation](../concepts/15-i18n.md) |

**Roughly 28–41 hours in total.** That includes the surcharge for touching some files twice: once
simplified, once for real. That's not wasted effort — it's the point of the exercise.

[Chapter 00](00-scaffold.md) creates the project; you don't need Node on your machine for it.

## Tools arrive when they're needed

The scaffold is Vue 3 + Vite + TypeScript, nothing else. Every further tool comes in the chapter
where it solves a problem you've just had, and you install it yourself. The full list:
[Tools by chapter](../lookup/tools-by-chapter.md).

## Concepts → Chapter

| Concept page | Chapter |
| --- | --- |
| [Setup](../concepts/00-setup.md) | [00](00-scaffold.md) |
| [Project anatomy and npm](../concepts/16-project-anatomy.md) | [00](00-scaffold.md), [02](02-first-component.md), [06](06-router-two-views.md), and every chapter that installs a package |
| [Debugging](../concepts/17-debugging.md) | [01](01-first-grades.md), and whenever something doesn't work |
| [JavaScript fundamentals](../concepts/01-js-fundamentals.md) through [TypeScript](../concepts/03-typescript.md) | the [fundamentals lessons](../fundamentals/README.md), before chapter 00 |
| [Vue reactivity](../concepts/04-vue-reactivity.md) | [01](01-first-grades.md), [03](03-raw-input.md) |
| [Components](../concepts/05-components.md) | [02](02-first-component.md), [03](03-raw-input.md), [16](16-base-components.md) |
| [Domain model](../concepts/06-domain-model.md) | [04](04-seed-and-types.md), [05](05-subject-list.md), [15](15-four-academies.md) |
| [Router](../concepts/07-router.md) | [06](06-router-two-views.md), [07](07-login-mock.md), [09](09-router-guards.md) |
| [Pinia](../concepts/08-pinia.md) | [08](08-auth-store.md), [09](09-router-guards.md), [10](10-grades-store-and-draft.md) |
| [Composables](../concepts/09-composables.md) | [12](12-localstorage-composable.md), [14](14-cohort-comparison-chart.md) |
| [Drafts and derived state](../concepts/10-drafts-and-derived-state.md) | [10](10-grades-store-and-draft.md), [11](11-grade-input.md) |
| [Derived data and empty states](../concepts/11-derived-data-and-empty-states.md) | [13](13-trainee-dashboard.md), [14](14-cohort-comparison-chart.md) |
| [Styling and theming](../concepts/12-styling-tailwind.md) | [17](17-tailwind-layout.md), [18](18-academy-themes.md) |
| [Tests](../concepts/13-tests-vitest.md) | [19](19-tests-vitest.md) |
| [Build and deployment](../concepts/14-build-deployment.md) | [20](20-build-deployment.md) |
| [Internationalisation](../concepts/15-i18n.md) | [21](21-i18n.md) |

## Two deliberate deviations from chapter order

Both are intentional.

**The four academies don't arrive until chapter 15.** The
[domain model](../concepts/06-domain-model.md) page introduces them right away because they
belong to the data model on paper. For building, that's the wrong moment: you'd be fighting
`Grade`, `Subject`, `Student` **and** the question of who may see whom, all at once. So chapters
04–14 build with *one* academy, and chapter 15 pulls the dimension in afterwards. That's
uncomfortable — which is the point: you feel, first-hand, how many places a forgotten dimension
resurfaces, and why the concept page would rather have had it in the type system from the
start.

**Base components and styling move to the back (16–18).** Up to chapter 16 each chapter has a
short **Polish** section with a handful of Tailwind utilities — typography, spacing, a colour
accent — using raw palette colours like `bg-slate-100`. Design tokens only pay off once you
know which components actually exist; chapter 17 then replaces the raw colours with tokens, and
you see first-hand why that's worth it. The background is in
[Tailwind basics](../concepts/12-styling-tailwind.md#tailwind-basics).

## The shape of a chapter

Every file has the same sections:

| Section | For |
| --- | --- |
| Header | time, and the concept pages this chapter belongs to |
| Where you stand | the state after the previous chapter |
| What's new | one sentence |
| Diagram | the architecture as it looks after this chapter |
| The path | the individual steps, each concrete enough to type |
| Polish (00–16) | two to five Tailwind utilities — part of the snapshot, so type them too |
| What's still simplified | **the most important section** — with a pointer to the chapter that cleans it up |
| Review | what has to work in the browser |
| Commit | the suggested commit for this state |
| Further reading | concept pages |
| Code at the end of this chapter | generated listing: snapshot link, `diff` command, file tree, every new or changed file |

In the diagram, anything new is **bold-bordered** and marked with `+`:

```mermaid
flowchart LR
  Old["App.vue"] --> New["+ GradeBadge.vue"]
  classDef new stroke-width:3px
  class New new
```

Start with [chapter 00](00-scaffold.md).
