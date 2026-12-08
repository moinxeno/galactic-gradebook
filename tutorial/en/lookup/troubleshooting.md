# Troubleshooting

Symptom → cause. Each section links to the page that explains the mechanism.

## Dev container

Explained in [Setup](../concepts/00-setup.md).

| Symptom | Cause |
| --- | --- |
| *Reopen in Container* does nothing | `dev.containers.dockerPath` not set to `podman` |
| `Cannot connect to Podman` | forgot `podman machine start` |
| Container is up, but the folder has no `package.json` | the scaffold failed (no network) — read the post-create output, then `bash .devcontainer/post-create.sh` |
| Files on the host don't belong to you | rootless machine without `--userns=keep-id` — check with `podman info --format '{{.Host.Security.Rootless}}'` |
| `EACCES` during `npm install` | volume still belongs to `root` — that's what `post-create.sh` is for |
| Browser can't reach 5173 | `host: '0.0.0.0'` missing — not even VS Code gets at `localhost` |
| `localhost:5173` works, `127.0.0.1:5173` hangs | two competing forwards — `appPort` alongside VS Code's own |
| Changes don't show up | `watch.usePolling` missing |
| `Cannot find module 'esbuild-linux-arm64'` | `node_modules` passed through from the host instead of a named volume |

## npm, Vite and TypeScript

Explained in [Project anatomy and npm](../concepts/16-project-anatomy.md) and
[TypeScript](../concepts/03-typescript.md).

| Symptom | Cause |
| --- | --- |
| `vite: command not found` in the terminal | binaries live in `node_modules/.bin`; use `npm run dev` or `npx vite` |
| A type error never shows in the browser | Vite doesn't type-check — run `npm run type-check` |
| `Cannot find module '@/…'` in the editor, but the app runs | alias declared in `vite.config.ts` only, `paths` missing in `tsconfig.app.json` |
| `npm ci` fails with "lock file out of sync" | `package.json` was edited by hand without `npm install` afterwards |
| A colleague gets different versions | `package-lock.json` not committed |
| `import.meta.env.API_URL` is `undefined` | only `VITE_*` variables reach the browser |
| `npm install` stops with `ERESOLVE` | a peer dependency doesn't fit — see [Add a package](../how-to/add-a-package.md) |
| A type error disappears but the bug stays | `any` or `as` used instead of `unknown` and a type guard |
| `filter` result still typed as `(Grade \| null)[]` | the type predicate `(n): n is Grade =>` is missing |
| A `Record<Grade, number>` is rejected | not all five keys are there |

## JavaScript

Explained in [JavaScript fundamentals](../concepts/01-js-fundamentals.md) and
[Advanced JavaScript](../concepts/02-js-advanced.md).

| Symptom | Cause |
| --- | --- |
| The original array changed order | `sort` without copying first |
| `reduce` throws on an empty list | no initial value |
| `0` or `''` is replaced by the default | `\|\|` where `??` was meant |
| A single match comes back as an array | `filter` always returns an array; for one element use `find` |
| A nested array where a flat one was expected | `map` where `flatMap` was meant |
| An empty input counts as `0` | `Number('')` is `0` — check for empty first |
| Requests run one after another | `await` inside a loop instead of `Promise.all` |

## Vue reactivity and templates

Explained in [Vue reactivity](../concepts/04-vue-reactivity.md).

| Symptom | Cause |
| --- | --- |
| Value doesn't change | forgot `.value` in the script |
| `[object Object]` or `RefImpl` in the template | `.value` added in the template, or a ref nested in a plain object (templates only unwrap top-level refs) |
| `Cannot read properties of undefined` on first render | data not there yet — guard with `v-if` or a default |
| The wrong row keeps an input value | `:key="index"` instead of the ID |
| `watch` never fires, or only once | it watches a value (`watch(count.value, …)`) instead of a source (`watch(count, …)` or `() => count.value`) |
| `watch` doesn't fire on nested changes | `deep: true` missing |
| List doesn't update | mutated the array where an assignment was needed |

## Components

Explained in [Components](../concepts/05-components.md).

| Symptom | Cause |
| --- | --- |
| Warning when a child changes a prop | props are read-only — copy into a `ref` |
| `v-model` value never arrives | `modelValue` written in the template instead of `model-value` |
| An empty frame where a slot should be | the slot isn't checked (`$slots.header`) |
| A modal doesn't reopen after Escape | `@close` missing on the `<dialog>` |
| Screen reader reads the wrong label | duplicate IDs — use `useId()` |

## Router

Explained in [Router](../concepts/07-router.md).

| Symptom | Cause |
| --- | --- |
| "no active Pinia" | store fetched outside the guard, at module top level |
| Infinite redirect loop | the guard redirects to a route it redirects again — the exception for `public`/`login` is missing |
| Route param is `undefined` | forgot `props: true` |
| Direct URL gives a 404 in production | no SPA fallback on the server, see [Build and deployment](../concepts/14-build-deployment.md) |
| View keeps the old data when only the param changes | the component is reused — `watch` the prop, don't load in `onMounted` |
| Unsaved work is lost when switching subjects | only `onBeforeRouteLeave` is set — add `onBeforeRouteUpdate` |
| Somebody sees another academy's data | an ID from the URL is looked up without checking who may see it |

## Pinia

Explained in [Pinia](../concepts/08-pinia.md).

| Symptom | Cause |
| --- | --- |
| Value never updates after destructuring a store | `storeToRefs` missing |
| Enter in a form field does nothing, password managers ignore it | a `<div>` with a click handler instead of a `<form>` |
| Stale user data after a seed change | the whole user object is stored instead of the ID |

## Composables and persistence

Explained in [Composables](../concepts/09-composables.md).

| Symptom | Cause |
| --- | --- |
| The result freezes at its first value | no `MaybeRefOrGetter` / `toValue` |
| The grade book is never saved | `deep: true` missing |
| Blank page after the stored data got damaged | no `try`/`catch` around reading `localStorage` |
| Lifecycle or `inject` warnings from a composable | called in a callback instead of at the top level |
| State survives where it shouldn't | a `ref` outside the function, where each caller needed its own |

## Forms, drafts and charts

Explained in [Drafts and derived state](../concepts/10-drafts-and-derived-state.md) and
[Derived data and empty states](../concepts/11-derived-data-and-empty-states.md).

| Symptom | Cause |
| --- | --- |
| Switching subjects shows the old assessments | watcher on `props.subjectId` missing |
| The watcher never fires | `watch(props.subjectId, …)` instead of `watch(() => props.subjectId, …)` |
| Everything is empty on first load | `immediate: true` missing |
| Type error on `v-model` for `draft[id]` | an index access can be `undefined` — write the two halves of `v-model` |
| Infinite loop in `GradeInput` | the comparison before the assignment is missing |
| Random values are saved immediately | written into the store instead of the draft |
| Bars are invisible | a percentage height without a parent of fixed height |
| All bars look short | scaled against the total instead of the tallest bar |
| `NaN` in the chart | division by zero on an empty distribution |

## Styling

Explained in [Styling and theming](../concepts/12-styling-tailwind.md).

| Symptom | Cause |
| --- | --- |
| A colour has no effect | class name assembled at runtime |
| Everything unstyled | `@import 'tailwindcss'` missing, or `main.css` not imported in `main.ts` |
| `tailwind.config.js` is ignored | version 4 no longer reads it |
| Colour doesn't change when switching academies | fixed colour instead of a token, or the token isn't overridden in the `[data-academy]` block |
| Sith and Empire look the same | only the hue differs — surface, shape and type have to differ too |
| Text on the header band barely readable | darkening missing or too weak; check against the **brightest** pixel |
| Text fails on a dark background | contrast guessed instead of measured |
| A different palette flashes on load | `data-academy` missing in `index.html` |
| Modal sticks to the top left | `m-auto` missing — Tailwind's preflight sets `margin: 0` |
| The whole page scrolls horizontally | table without `overflow-x-auto` |
| Numbers jump around | `tabular-nums` missing |

## Tests

Explained in [Tests](../concepts/13-tests-vitest.md).

| Symptom | Cause |
| --- | --- |
| "no active Pinia" | `setActivePinia(createPinia())` missing in `beforeEach` |
| A test depends on the previous one | store or `localStorage` not reset |
| `localStorage` empty although it was saved | `await nextTick()` missing |
| The DOM shows the old state | `await` missing before `trigger`, `setValue` or `setProps` |
| `Property 'at' does not exist` | `tsconfig.vitest.json` has `"lib": []` — set it to `["ESNext"]` |
| `showModal is not a function` | jsdom gap — stand-in in `vitest.setup.ts`, not in the component |
| "no active effect scope" in a composable test | composable with watchers called outside a component — wrap it in `effectScope()` |
| Mounting throws as soon as a component uses `useI18n()` | i18n plugin missing — provide it once in `vitest.setup.ts` via `config.global.plugins` |

## Translations

Explained in [Internationalisation](../concepts/15-i18n.md).

| Symptom | Cause |
| --- | --- |
| A raw key in the interface (`login.title`) | key missing or mistyped — what the completeness test catches |
| The plural is wrong in one language | the `\|` form is missing in the locale file, or `t(key)` was called without a count |
| A new language doesn't appear | locale files listed in code instead of found with `import.meta.glob` |
| The language choice is gone after a reload | not persisted |
| Screen reader reads with the wrong voice | `<html lang>` not kept in sync |
| Type error in `createI18n` | vue-i18n infers a fixed schema from the first locale file; with glob-found files loosen the type |

## Debugging tools

Explained in [Debugging](../concepts/17-debugging.md).

| Symptom | Cause |
| --- | --- |
| Breakpoints don't stop | DevTools closed, or the bundled file is open in *Sources* — open the `.vue` file with `Cmd+P` |
| The Vue logo doesn't appear | `vueDevTools()` missing in `plugins`, or you're on `npm run preview` — DevTools run in dev only |
| A logged object shows a different value than expected | the console evaluates on expand — log a copy |
| Type error in the editor, `type-check` is green (or the other way round) | stale language server — restart it |
