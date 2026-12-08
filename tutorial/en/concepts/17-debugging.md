# 17 — Debugging

> **Time:** about 45 minutes · worth it in week one, not after the first lost afternoon

## Goal

When something doesn't work, you know where to look first: the error overlay, the console, the
Vue DevTools, a breakpoint. You can read a `vue-tsc` error message, and you've stopped
debugging by staring at code.

---

## The order that saves time

| Symptom | Look here first |
| --- | --- |
| Red overlay over the page | the overlay — it names file and line |
| Blank page, no overlay | browser console (`Cmd+Option+I` → *Console*) |
| Page renders, but a value is wrong | Vue DevTools → the component's state |
| Value is right in the DevTools, wrong on screen | the template — a typo, a missing `.value` in the script |
| Clicking does nothing | console for errors, then a breakpoint in the handler |
| Navigation goes somewhere unexpected | Vue DevTools → *Router*, then a breakpoint in the guard |
| `npm run type-check` fails | the first error, not the last — later ones are often follow-ups |

## The Vite error overlay

A syntax error or a failed import in a `.vue` or `.ts` file makes Vite cover the page with a
red overlay: message, file, line, and a code excerpt. It disappears on its own once you save a
fix. Type errors **don't** show up there — Vite strips types without checking them (see
[Project anatomy](16-project-anatomy.md#what-vite-does-in-development--and-in-the-build)).

## Browser DevTools

### Console

`console.log` is fine for a quick look. Two variants are more useful than people think:

<!-- example -->
```ts
console.log({ grades: grades.value, average: average.value })   // labels for free
console.table(rows)                                             // arrays of objects as a table
```

Logging a `ref` or a reactive object shows a `Proxy`. Expand `[[Target]]`, or log
`toRaw(obj)` / a spread copy `{ ...obj }` to see a snapshot rather than the live object — the
console otherwise shows the value at the moment you **expand** it, not when it was logged.

Vue's own warnings (`[Vue warn]: …`) appear here in yellow, with a component trace below them.
Read them: "Missing required prop", "Extraneous non-props attributes" and "Invalid prop type"
point straight at the bug.

### Breakpoints in `.vue` files

Vite delivers source maps, so the *Sources* tab (Chrome) or *Debugger* (Firefox) shows your
`.vue` and `.ts` files as you wrote them. `Cmd+P` and the file name opens one. Click a line
number to set a breakpoint, trigger the action, and you can inspect every variable in scope and
step through line by line.

Faster than clicking around: write

<!-- example -->
```ts
function save() {
  debugger
  // …
}
```

and the browser stops there as long as the DevTools are open. Lint rules flag a forgotten
`debugger`, so it doesn't slip into a commit.

### Network and Application

- **Network** — every request with status and response. Here the app has none, but the Vite
  dev server's module requests show you that `npm run dev` really serves single files.
- **Application → Local Storage** — what `useLocalStorage` wrote. Edit or delete a key here to
  test what happens with broken or missing data.

## Vue DevTools

Added in [chapter 01](../build/01-first-grades.md) as `vite-plugin-vue-devtools`. The Vue logo
at the bottom of the page opens them.

| Tab | Shows |
| --- | --- |
| Components | the component tree; select one to see props, `ref`s, `computed`s — live and editable |
| Pinia | every store's state and getters; edit state directly (from chapter 08) |
| Router | the current route, params, `meta`, and the route table (from chapter 06) |
| Timeline | events, store mutations and navigations in order |

The inspector (the crosshair icon) picks a component by clicking it on the page — the quickest
way to find out which file renders what.

Editing a value in the DevTools and watching the page follow is the best way to test a
`computed` or a template condition without touching code.

## Reading `vue-tsc` errors

```
src/views/student/DashboardView.vue:42:9 - error TS2322:
  Type 'string | undefined' is not assignable to type 'string'.
    Type 'undefined' is not assignable to type 'string'.
```

- **File, line, column** first — in VS Code, `Cmd`-click jumps there.
- The **first line** of the message is the claim, the indented lines are the reasoning — read
  them from the bottom up when they get long: the bottom line names the concrete mismatch.
- Errors in a template point at the attribute or interpolation, e.g. `:grade="row.grade"`.
- One root cause often produces a cascade. Fix the first error, run again.

The editor shows the same errors as you type, through the Vue extension (Volar). If the editor
and `npm run type-check` disagree, restart the Vue language server (command palette → *Vue:
Restart Vue and TS servers*) — the command line is the truth.

## Common Vue bugs and how they look

| What you see | Usual cause |
| --- | --- |
| Value never updates on screen | destructured a reactive object or store without `storeToRefs` — you hold a copy |
| `[object Object]` or `RefImpl` in the template | a ref nested in a plain object; templates only unwrap top-level refs |
| `Cannot read properties of undefined` on first render | data not there yet — guard with `v-if` or a default |
| List items swap their input contents | `:key="index"` on a list that changes order |
| A watcher fires once and never again | it watches a value (`watch(count.value, …)`) instead of a source (`watch(count, …)` or `() => count.value`) |
| Component doesn't reload when the route param changes | same component instance is reused — `watch` the prop, don't load in `onMounted` |

## Pitfalls

| Symptom | Cause |
| --- | --- |
| Breakpoints don't stop | DevTools closed, or the file in *Sources* is the bundled one — open the `.vue` file via `Cmd+P` |
| The Vue logo doesn't appear | `vueDevTools()` missing in `plugins`, or you're on `npm run preview` — DevTools run in dev only |
| Logged object shows a different value than expected | the console evaluates on expand — log a copy |
| Type error in the editor, `type-check` is green (or vice versa) | stale language server — restart it |

## Self-check

- [ ] You've set a breakpoint in a `.vue` file and stepped through a function
- [ ] You've changed a `ref` in the Vue DevTools and watched the page follow
- [ ] You can find which component renders a given element in under ten seconds
- [ ] Given a `vue-tsc` error, you can say which line is the actual mismatch

## In the reference

- `reference/vite.config.ts` — `vueDevTools()` in `plugins`
- `reference/.oxlintrc.json` — the `correctness` category includes `no-debugger`
