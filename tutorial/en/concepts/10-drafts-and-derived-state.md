# 10 — Drafts and derived state

This page explains the pattern behind the assessment form: edit a copy, derive everything that can
be derived, write once. It also covers the two places where input from outside, a typed character
or an ID in the URL, must not be trusted. You build it in chapters
[10](../build/10-grades-store-and-draft.md) and [11](../build/11-grade-input.md).

## Draft versus saved state

The form does not write into the store while you type. It works on a **local copy**:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
const draft = ref<Record<StudentId, Grade | null>>({})

function loadDraft() {
  draft.value = gradesStore.gradeMapForSubject(props.subjectId)
  savedAt.value = null
}
```

That's why *Fill at random* changes nothing in the real data yet: the generator fills the fields,
you see the result and confirm it. The copy has to be a real copy, which is why
`gradeMapForSubject` builds a new object instead of handing out the store's row.

## Derive, don't maintain

Whether there are unsaved changes is not a flag that somebody sets and clears. It is a comparison:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
const isDirty = computed(() =>
  roster.value.some(
    (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
  ),
)
```

*Discard* and the notice "unsaved" come for free, and so does the state after saving:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
function save() {
  gradesStore.saveSubject(props.subjectId, draft.value)
  savedAt.value = new Date()
}
```

Afterwards `isDirty` is `false` by itself, because it compares against the store. There is nothing
to reset. That's the pay-off from the rule in [Vue reactivity](04-vue-reactivity.md).

The same holds for *Fill at random*: one new object instead of ten single assignments means
**one** assignment and **one** render.

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
function fillRandom() {
  draft.value = randomGradesFor(roster.value.map((student) => student.id))
}
```

Rows enriched for display, such as the subject list with progress and average, belong in a
`computed` too, not in the template, where they would be recalculated on every render.

<!-- from: reference/src/views/lecturer/SubjectListView.vue -->
```ts
const rows = computed(() =>
  ownSubjects.value.map((subject) => {
    const graded = gradedCountBySubject.value[subject.id] ?? 0

    return {
      subject,
      graded,
      isComplete: graded === studentCount.value,
      average: average(gradesStore.gradesForSubject(subject.id)),
    }
  }),
)
```

## When the component stays and the data changes

<!-- example -->
```ts
watch(() => props.subjectId, loadDraft, { immediate: true })
```

When you go from `/lecturer/subjects/f02` to `/f03`, **the component is reused**: it is the same
route with another parameter. `<script setup>` doesn't run again, so without this watcher the old
draft stays, and you record assessments for the wrong subject. `immediate: true` runs it for the
first render as well.

`<RouterView :key="$route.fullPath" />` would force a new component per URL instead. That's the
blunt instrument: it also throws away scroll position and every other piece of local state.

## Not losing the draft

A local draft can be lost in two ways: by leaving the view, or by staying in it while the URL
changes to another subject. Each needs its own guard, `onBeforeRouteLeave` and
`onBeforeRouteUpdate`. Signing out is a third case: the session must end **after** the view had
its chance to ask, which is why `signOut()` navigates first. [Router](07-router.md) explains the
guards.

## Text on one side, a grade on the other

An `<input>` always yields a string, the model wants `Grade | null`. So `GradeInput` keeps its own
text `ref` and translates in both directions:

<!-- from: reference/src/components/GradeInput.vue -->
```ts
const model = defineModel<Grade | null>({ required: true })
const text = ref(model.value === null ? '' : String(model.value))
const invalid = ref(false)

// From outside in: "Fill at random", switching subjects
watch(model, (value) => {
  const next = value === null ? '' : String(value)
  if (next !== text.value) {
    text.value = next
    invalid.value = false
  }
})

// From inside out: typing
watch(text, (value) => {
  const parsed = parseGrade(value)
  if (parsed === undefined) {
    invalid.value = true     // invalid: show it, but do NOT report it
    return
  }
  invalid.value = false
  model.value = parsed
})
```

**The central promise: invalid input is displayed but not reported upwards.** The model is valid at
every point in time. If someone types a 9, "only 1–5" appears at the field and the previous grade
is untouched. The comparison `if (next !== text.value)` keeps the two watchers from feeding each
other for ever.

Rejected text must not stay behind either, or the field shows a 9 while the old grade is what
counts. Leaving the field puts the model's value back:

<!-- from: reference/src/components/GradeInput.vue -->
```ts
function restore() {
  if (invalid.value) text.value = String(model.value ?? '')
}
```

The error message is connected to the field with `aria-describedby`, and each of the many fields
on the page needs its own ID for that, which is what `useId()` provides.

## Normalising on the way in

`noUncheckedIndexedAccess` (see [TypeScript](03-typescript.md)) means `draft[student.id]` may be
`undefined`, while the field wants `Grade | null`:

<!-- example -->
```vue
<!-- Type error: draft[student.id] is Grade | null | undefined,
     but GradeInput wants Grade | null -->
<GradeInput v-model="draft[student.id]" />
```

So `v-model` is written out in its two halves, with the value normalised on the way in:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```vue
<GradeInput
  :model-value="draft[student.id] ?? null"
  …
  @update:model-value="(value) => (draft[student.id] = value)"
/>
```

The component also gets a `label`, which becomes its `aria-label`. Without it a screen reader
announces ten identical text fields.

## An ID from the URL is a question

`/lecturer/subjects/f99` must not crash, and a Sith subject must not open for a Jedi. Looking the
ID up is not enough, because the collection finds *any* subject:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
const subject = computed(() => {
  const found = subjects.byId(props.subjectId)
  if (found === undefined || academy.value === null) return undefined
  return found.academyId === academy.value.id ? found : undefined
})
```

A foreign subject is treated like one that doesn't exist. Whenever an identifier comes from the
URL, the question belongs with it: *is this person allowed to see that at all?* I forgot exactly
this check at first while building the reference: a Rebel recruit could read the Sith comparison
through the address bar.

**Symptoms and causes:** [Troubleshooting → Forms, drafts and charts](../lookup/troubleshooting.md#forms-drafts-and-charts)

## In the reference

- `reference/src/views/lecturer/GradeEntryView.vue` — draft, `isDirty`, both guards, the access check
- `reference/src/views/lecturer/SubjectListView.vue` — enriched rows
- `reference/src/components/GradeInput.vue`
- `reference/src/components/__tests__/GradeInput.spec.ts` — "invalid input is not reported"
- `reference/src/views/__tests__/GradeEntryView.spec.ts` — unsaved work survives a "no"
