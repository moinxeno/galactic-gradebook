# Galactic Gradebook — Tutorial

Build a small but complete Vue 3 application from scratch: **Galactic Gradebook**, a training-records app
for four Star Wars academies. Instructors record assessments from 1 to 5; trainees see their
own results and an anonymous comparison with their cohort. Each academy — Jedi, Sith, Empire,
Rebels — has its own look.

The goal is not the app. The goal is that afterwards you can start your own projects in
JavaScript, TypeScript and Vue without searching for every second step.

## Who this is written for

Someone who **can program, but not in this ecosystem**: scripting, automation, containers and
CI are familiar; JavaScript, TypeScript and Vue are not.

So you won't find explanations of what a variable or a loop is. Instead there are thorough
explanations everywhere JavaScript **behaves differently from what you expect** — that's what
trips people up when they switch, not the basics. Those spots are marked:

> **Not what you're used to**
> A quick comparison with Python, Bash or Go.

## How to work with this

The repository has **three parts**:

| Folder | Role |
| --- | --- |
| `tutorial/` (this one) | lessons, how-to guides, lookup pages, explanations and exercises |
| `tutorial/steps/` | the complete project after each chapter, 00 through 20 — see [tutorial/steps/README.md](../steps/README.md) |
| `reference/` | the finished app, which is also the state after chapter 21 |

Plus **your own project**, which you create in [chapter 00](build/00-scaffold.md) — in a
*separate* repository next to this one, e.g. `~/projects/nodejs/my-gradebook`. Why separate:
your rebuild should have its own history, and you should be able to delete it and start over
without touching this repository.

The reference is **not a template to copy from**. It's a place to look things up: try it
yourself first, and when you get stuck or want to know how it could be done more cleanly, look
there. Concept pages end with the relevant file paths — those start with `reference/` and
always mean the finished app, never your project.

If you want to check an intermediate state rather than the finished app, every chapter ends with
**Code at the end of this chapter**: the full listing of every file it touched (changed files as a
diff), and a `diff` command against the matching snapshot in `tutorial/steps/`. The chapters
themselves show the code you type; if your app doesn't match, `scripts/compare.sh` opens the
differences in VS Code. See [Build track](build/README.md).

> **A note on the code.** Comments in `tutorial/steps/` and `reference/` are English. The app's UI is
> English by default, and German is the second language from chapter 21 on.

## Five kinds of pages

The pages are sorted by what you need them for, following [Diátaxis](https://diataxis.fr/). Each
page does one of these jobs and links to the others for the rest.

| Folder | Kind | Use it when you want to … |
| --- | --- | --- |
| [`build/`](build/README.md) | tutorial | **learn by building**: 22 chapters (00–21) that create the app step by step |
| [`fundamentals/`](fundamentals/README.md) | tutorial | **learn the language** first, with exercises and tests, without Vue |
| [`how-to/`](how-to/README.md) | how-to guide | **get one task done** that you already understand |
| [`lookup/`](lookup/README.md) | reference | **look up** a route, a command, a symptom or a word |
| [`concepts/`](concepts/) | explanation | **understand why** something works the way it does |

The usual way through is: open a chapter, read the concept page it names, build, work through the
review list, commit. The concept pages explain; they don't set tasks, so they are not a second
way of building the app.

> **A word on numbering.** Chapters and concept pages are numbered separately: *chapter 10* always
> means a page from `build/`. Concept pages are referred to by title.

## Concept pages and the chapters they belong to

| Page | Explains | Chapters |
| --- | --- | --- |
| [Setup](concepts/00-setup.md) | why a dev container, Podman, what the template does | [00](build/00-scaffold.md) |
| [Project anatomy and npm](concepts/16-project-anatomy.md) | the scaffold's files, `package.json`, lockfile, semver | [00](build/00-scaffold.md), [02](build/02-first-component.md), [06](build/06-router-two-views.md) |
| [Debugging](concepts/17-debugging.md) | error overlay, console, breakpoints, Vue DevTools, `vue-tsc` | [01](build/01-first-grades.md) |
| [JavaScript fundamentals](concepts/01-js-fundamentals.md) | values, objects and arrays, reference semantics | — |
| [JavaScript, part two](concepts/02-js-advanced.md) | arrow functions, `this`, modules, promises | — |
| [TypeScript](concepts/03-typescript.md) | types, unions, narrowing, generics | [04](build/04-seed-and-types.md) |
| [Vue reactivity](concepts/04-vue-reactivity.md) | SFCs, `ref`, `computed`, `watch`, templates, lifecycle, async data | [01](build/01-first-grades.md), [03](build/03-raw-input.md) |
| [Components](concepts/05-components.md) | props, emits, slots, `v-model`, `provide`/`inject` | [02](build/02-first-component.md), [16](build/16-base-components.md) |
| [Domain model](concepts/06-domain-model.md) | types, sample data, the four academies | [04](build/04-seed-and-types.md), [05](build/05-subject-list.md), [15](build/15-four-academies.md) |
| [Router](concepts/07-router.md) | routes, params, guards, role protection | [06](build/06-router-two-views.md), [07](build/07-login-mock.md), [09](build/09-router-guards.md) |
| [Pinia](concepts/08-pinia.md) | stores, `storeToRefs` | [08](build/08-auth-store.md), [10](build/10-grades-store-and-draft.md) |
| [Composables](concepts/09-composables.md) | logic with state outside components | [12](build/12-localstorage-composable.md), [14](build/14-cohort-comparison-chart.md) |
| [Drafts and derived state](concepts/10-drafts-and-derived-state.md) | edit a copy, derive, write once | [10](build/10-grades-store-and-draft.md), [11](build/11-grade-input.md) |
| [Derived data and empty states](concepts/11-derived-data-and-empty-states.md) | computed screens, anonymity, the bar chart | [13](build/13-trainee-dashboard.md), [14](build/14-cohort-comparison-chart.md) |
| [Styling and theming](concepts/12-styling-tailwind.md) | Tailwind 4, design tokens, four themes on one attribute | [17](build/17-tailwind-layout.md), [18](build/18-academy-themes.md) |
| [Tests](concepts/13-tests-vitest.md) | what is worth testing, and how | [19](build/19-tests-vitest.md) |
| [Build and deployment](concepts/14-build-deployment.md) | production build, Containerfile, nginx, CI | [20](build/20-build-deployment.md) |
| [Internationalisation](concepts/15-i18n.md) | locale files, plurals | [21](build/21-i18n.md) |

## How long does this take?

**Roughly 34–50 hours** if you type everything yourself and don't copy from the reference:

| Part | Time |
| --- | --- |
| [Fundamentals](fundamentals/README.md), if JavaScript and TypeScript are new | ~6–9 h |
| [Build track](build/README.md), chapters 00–21 | ~28–41 h |

Skip the fundamentals if you already know the languages. Unsure? Run the playground tests: if the
exercises feel easy, move on. At two evenings a week, two hours each, that's about **ten weeks**:

| Week | Chapters | What you have at the end of it |
| --- | --- | --- |
| 1 | 00, 01 | project runs in the container, first screen up |
| 2 | — | fundamentals done, TypeScript makes sense |
| 3 | 02–05 | your own components, subject list from the seed |
| 4 | 06–09 | routes work, sign-in works |
| 5 | 10–12 | recording and saving assessments, surviving a reload |
| 6 | 13–14 | own assessments and the comparison chart |
| 7 | 15 | four academies in the data model |
| 8 | 16–18 | the four academies genuinely look different |
| 9 | 19–20 | tests green, container built |
| 10 | 21 | the app speaks two languages |

> **Two sentences to take the pressure off.**
>
> Taking twice as long is normal and no bad sign — the numbers are there so you know whether a
> chapter still fits into tonight. They are not a target.
>
> And: time spent on "why doesn't this work" is not wasted time. That's where most of it
> sticks.

## What you need

- **Podman** (tested with 6.0) and a running machine: `podman machine start`
- **VS Code** with the *Dev Containers* extension — plus this, once, in your user settings:
  <!-- example -->
  ```json
  "dev.containers.dockerPath": "podman"
  ```
- You do **not** need Node on your machine. Everything runs in the container.

## A word about the theme

The academies are more than decoration: they are a real dimension in the data model. A Padawan
must not see Imperial subjects, and the comparison only counts their own cohort. That's what
teaches you how to put such a separation into the *data structure* rather than into careful
programming — and how four completely different designs come out of a single HTML attribute.

Start with [chapter 00](build/00-scaffold.md) — the [Setup](concepts/00-setup.md) page explains
what it does along the way.
