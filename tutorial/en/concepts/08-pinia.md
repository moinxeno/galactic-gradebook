# 08 — Pinia: state across components

> **Time:** about 1.5–2 hours

## Goal

Sign-in and the grade book live in stores that any component can reach. At the end signing in
works, the navigation shows the name, and the guard from [Router](07-router.md) works with real
data.

---

## What a store is for

Who is signed in — and **which academy** they belong to — is needed by the navigation, the
router guard, both views and the theming. Passing that down through three levels of props
would be tedious ("prop drilling"), and the router guard isn't a component at all — it can't
reach props in the first place.

A store is state that lives outside the component tree.

**When a store, when a composable?**

| | |
| --- | --- |
| **Store** | There is exactly **one** instance for the whole app. Sign-in, the grade book. |
| **Composable** | Every call creates its **own** instance. Statistics for *this* list, a form state. |

Both are the same technique — a store is a composable that Pinia keeps as a singleton for you.

## Installing it

Pinia arrives in [chapter 08](../build/08-auth-store.md), the first time two components need
the same state:

```bash
npm install pinia
```

<!-- from: reference/src/main.ts -->
```ts
// main.ts
import { createPinia } from 'pinia'
app.use(createPinia())   // before app.use(router): a route guard may use a store
```

## A setup store

<!-- from: steps/08-auth-store/src/stores/auth.ts -->
```ts
// src/stores/auth.ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
…

export const useAuthStore = defineStore('auth', () => {
  const currentUserId = ref<string | null>(null)   // state
  const error = ref<string | null>(null)

  const currentUser = computed<User | null>(() => {   // getter
    if (currentUserId.value === null) return null
    return users.find((user) => user.id === currentUserId.value) ?? null
  })
  …
  const isLecturer = computed(() => role.value === 'lecturer')
  …

  function login(username: string, password: string): boolean {   // action
    …
  }
  …

  return { currentUserId, currentUser, error, isLecturer, login, … }
})
```

The function is shaped like a `<script setup>`: `ref` is state, `computed` are derived values,
plain functions are actions. Whatever you return is visible from outside — the rest stays
private.

The first parameter (`'auth'`) is the store's ID; it has to be unique.

> **Not what you're used to**
> `useAuthStore()` doesn't create a new store every time. The first call creates it, every
> further one returns the same. So you may call it in every component without passing anything
> around.

## `storeToRefs` — the most important trap

<!-- example -->
```ts
const auth = useAuthStore()

// WRONG: reactivity is gone
const { currentUser, isLecturer } = auth

// RIGHT
const { currentUser, isLecturer } = storeToRefs(auth)

// Functions, however, may be taken out directly
const { login, logout } = auth
```

Ordinary destructuring pulls out the **current value**. That severs the link to the store: the
navigation keeps showing "not signed in" long after the sign-in went through. `storeToRefs`
gives you `ref`s that stay connected instead.

Alternatively just write `auth.currentUser` in the template — access through the store object
always stays reactive.

## This app's auth store

<!-- from: reference/src/stores/auth.ts -->
```ts
function login(username: string, password: string): boolean {
  const normalized = toUsername(username)
  // `users` contains ALL people of ALL academies - which is why last names
  // have to be unique across academies (see Domain model).
  const match = users.find((user) => toUsername(user.lastName) === normalized)

  if (match === undefined || toUsername(password) !== normalized) {
    error.value = 'login.failed'
    return false
  }

  currentUserId.value = match.id
  error.value = null
  return true
}
```

Five points:

**`toUsername` on both sides.** That makes `Sabé`, `sabé` and `sabe` all work.

**Returning a `boolean` instead of `throw`.** A wrong password is a normal flow, not an
exceptional situation. Exceptions are for things the caller can't anticipate.

**The same message for "unknown user" and "wrong password".** Otherwise the app reveals which
accounts exist. It doesn't matter here, but in real sign-ins it's a basic principle — and it
costs nothing to make it a habit.

**A message key, not a sentence.** The store stays free of any one language; the view
translates the key with `t(error)` (see [Internationalisation](15-i18n.md)). Until chapter 21 it
holds the English sentence itself.

**Only the ID in state.** The user object *and* the academy — the pivot of the whole app, which
decides what is visible, what things are called and which design applies — are derived fresh from
the master data on every access. Persisting them would give you three sources of truth that drift apart
after every data change.

> This is **not** authentication. Username and password are identical, and it's checked in the
> browser — anyone can change the store in the devtools. For a learning app without a backend
> that's fine; as soon as real data is involved, the check belongs on the server and the
> password in a hash.

## The grades store

<!-- from: reference/src/stores/grades.ts -->
```ts
export const useGradesStore = defineStore('grades', () => {
  const book = useLocalStorage<GradeBook>(GRADES_KEY, createGradeBook(), mergeWithSeed)

  /**
   * The trainees belonging to a subject. Exactly ONE place where
   * "which subject belongs to which academy" lives.
   */
  function rosterFor(subjectId: SubjectId): readonly Student[] {
    const subject = subjects.byId(subjectId)
    return subject === undefined ? [] : studentsOf(subject.academyId)
  }

  function gradesForSubject(subjectId: SubjectId): (Grade | null)[] {
    const row = book.value[subjectId] ?? {}
    return rosterFor(subjectId).map((student) => row[student.id] ?? null)
  }
  …

  function saveSubject(subjectId: SubjectId, draft: Record<StudentId, Grade | null>): void {
    const row: Record<StudentId, Grade | null> = {}
    for (const student of rosterFor(subjectId)) {
      const value = draft[student.id]
      row[student.id] = isGrade(value) ? value : null
    }
    book.value = { ...book.value, [subjectId]: row }
  }
  …
})
```

**`useLocalStorage` is a `ref` that survives a reload** ([Composables](09-composables.md)). Up to
chapter 11 this line is a plain `ref(createGradeBook())`.

**`rosterFor` in exactly one place.** Every function of the store that needs the trainees of a
subject goes through it. If the subject → academy mapping lived in four places, the one you forget would be the security
hole.

**One call for a whole subject**, not ten individual setters. The form works on a local draft
and hands it over in one piece when saving — one write, one render, and later exactly one write
to `localStorage`.

**`isGrade(value) ? value : null`** is the store's boundary check. Whatever the form hands in,
only valid values land in the store.

**`book.value = { ...book.value, [subjectId]: row }`** instead of
`book.value[subjectId] = row`. Both work in Vue; assigning a new object is clearer though, and
plays well with the `watch` that handles persistence in [Composables](09-composables.md).

## A store in a component

The navigation reads from the store and signs out through the router. `signOut` leaves the page
first and ends the session second, so a view with unsaved work can still ask (see
[Router](07-router.md)).

<!-- from: reference/src/components/AppNav.vue -->
```vue
<script setup lang="ts">
import { storeToRefs } from 'pinia'
…
import { signOut } from '@/router'
import { useAuthStore } from '@/stores/auth'
…

const auth = useAuthStore()
const { currentUser, academy, isLecturer } = storeToRefs(auth)
…
</script>

<template>
  …
  {{ t('nav.greeting', { name: currentUser.firstName }) }}
  …
  <BaseButton v-if="currentUser" variant="ghost" @click="signOut">
    {{ t('nav.signOut') }}
  </BaseButton>
  …
</template>
```

---

## Your task

1. `src/stores/auth.ts`: `currentUserId`, `error`, the derived values `currentUser`,
   **`academy`**, `isAuthenticated`, `role`, `isLecturer`, `isStudent`, plus
   `login`, `logout`, `clearError`.
2. `src/stores/grades.ts`: `book`, `rosterFor`, `gradesForSubject`, `gradeMapForSubject`,
   `gradesForStudent`, `gradeOf`, `saveSubject`, `resetAll`, `studentCountOf` and a `computed`
   `gradedCountBySubject` for the progress display.
3. Switch the guard from [Router](07-router.md) to the real store.
4. `LoginView` with `BaseInput`, `BaseButton`, `BaseCard` and a real `<form>` using
   `@submit.prevent`.
5. `AppNav` shows a greeting, a link that depends on the role, and a sign-out button.

The greeting uses only the **first name**: "Hello Ahsoka". A role label like "Padawan" isn't
stored on the person — it follows from role plus academy (`academy.lecturerLabel`).

## Pitfalls

- Destructuring the store without `storeToRefs`.
- Fetching the store at the top level of the router module.
- A `<div>` with a click handler instead of a `<form>`: then Enter in the field doesn't work,
  and password managers don't recognise the form.
- Keeping the whole user object in the store instead of the ID.

## Self-check

- [ ] Signing in with `yoda`/`yoda` leads to the subject list, `tano`/`tano` to the assessments
- [ ] `Sabé`, `sabé` and `sabe` all work
- [ ] `auth.academy?.id` gives `'sith'` for `bane` and `'empire'` for `thrawn`
- [ ] A wrong password shows a message, clears the password field, and grants no access
- [ ] After signing in the navigation shows the name immediately (otherwise `storeToRefs` is missing)
- [ ] Enter in the password field submits the form
- [ ] Signing out returns to `/login`, and `/lecturer/subjects` is locked again

## In the reference

- `reference/src/stores/auth.ts`, `reference/src/stores/grades.ts`
- `reference/src/views/LoginView.vue`, `reference/src/components/AppNav.vue`
- `reference/src/stores/__tests__/auth.spec.ts` — describes the expected behaviour precisely
