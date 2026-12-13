# Chapter 15 — From one academy to four

> **Time:** about 2–3 h
> **Concepts:** [Domain model](../concepts/06-domain-model.md)

## Where you stand

The application is functionally complete. It has a sign-in, two roles, grade entry and a cohort
comparison, and everything survives a reload. All of it, however, knows exactly **one** academy. The
academy does not even appear in the code, because there was nothing to tell apart.

## What's new

You make the academy a **dimension of the data model**. This is the most demanding chapter, not because
of the amount of code but because a dimension that is added afterwards shows up in surprisingly many
places. Experiencing that is one of the goals.

```mermaid
flowchart TD
  Types["types/domain.ts<br/>+ AcademyId, Academy"] --> Seed["data/seed.ts<br/>+ studentsOf() / subjectsOf()"]
  Seed --> Coll["+ lib/collection.ts<br/>Collection&lt;T&gt;"]
  Auth["stores/auth.ts<br/>+ academy computed"] --> Seed
  Grades["stores/grades.ts<br/>+ rosterFor()"] --> Seed
  Views["every view<br/>+ access check"] --> Auth
  Views --> Grades
  classDef new stroke-width:3px
  class Types,Coll,Auth,Grades,Views new
```

**What changes in the model:**

```mermaid
flowchart LR
  subgraph Before
    S1["Student"] --- B1["GradeBook"] --- F1["Subject"]
  end
  subgraph After
    A2["Academy"] --> S2["Student<br/>academyId"]
    A2 --> F2["Subject<br/>academyId"]
    S2 --- B2["GradeBook<br/>unchanged!"] --- F2
  end
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 15` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 15 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Define `AcademyId` as a union type, not as a `string`:**

   In `src/types/domain.ts`, the new types are `AcademyId` and `Academy`. The `academyId` fields of `Person` and `Subject` (step 2) are in the same changes:

   **✎ `src/types/domain.ts`** — changed
   <!-- from: tutorial/steps/15-four-academies/src/types/domain.ts -->
   ```ts
   /**
    * The application's domain model.
    *
    * Deliberately free of Vue: only types here, no reactivity. That keeps the
    * domain testable without a framework - and you could swap in a real backend
    * later without touching the views.
    */

   /** There are exactly two roles. A union, not a string - a typo fails at compile time. */
   export type Role = 'lecturer' | 'student'

   /**
    * Four training paths. A union instead of `string` here too: that forces every
    * mapping (color palette, crest, labels) to be complete, or the compiler
    * complains.
    */
   export type AcademyId = 'jedi' | 'sith' | 'empire' | 'rebels'

   /** Anything with a stable ID can go into a `Collection<T>` (see lib/collection.ts). */
   …
   export type Grade = 1 | 2 | 3 | 4 | 5

   /** All valid grades as a runtime value - for loops and charts. */
   export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]

   /**
    * An academy is more than a label: it decides who sees whom.
    *
    * Everything worded is a data field here, not an `if` in a view. Adding an
    * academy means adding an entry - not touching a component.
    */
   export interface Academy extends Identifiable {
     readonly id: AcademyId
     /** Full name, e.g. "Sith Academy, Korriban". */
     readonly name: string
     /** Short form for the navigation. */
     readonly shortName: string
     readonly motto: string
     /** What instructors are called here: "Grand Master", "Dark Lord", ... */
     readonly lecturerLabel: string
     /** Singular for trainees: "Padawan", "Acolyte", "Cadet", "Recruit". */
     readonly studentLabel: string
     readonly studentPlural: string
     /** What a subject is called here: "Path", "Teaching", "Course", "Class". */
     readonly subjectLabel: string
     /** Grade labels in the academy's tone. Complete, or it's a compile error. */
     readonly gradeLabels: Record<Grade, string>
   }

   export interface Person extends Identifiable {
     readonly firstName: string
     readonly lastName: string
     /** Ties the person to exactly one training path. */
     readonly academyId: AcademyId
   }
   …
     /** An identifier like a module number. */
     readonly shortName: string
     readonly semester: number
     readonly ects: number
     /** A subject belongs to exactly one academy - everything else follows from that. */
     readonly academyId: AcademyId
   }

   export type SubjectId = string
   export type StudentId = string

   /**
    * The grade matrix: subject -> trainee -> grade.
    *
    * Deliberately WITHOUT an academy level. The subject already determines the
    * academy, and a person belongs to exactly one - a third level of nesting
    * would be redundant and would have to be kept consistent on every change.
    *
    * `null` means "not assessed yet". Deliberately not `undefined` (that would be
    * indistinguishable from "key missing") and deliberately not `0` (that would be
    * a value you can accidentally do arithmetic with).
    */
   ```

   This forces every mapping, whether it is a colour palette, a crest or a set of labels, to cover all
   four academies, or the compiler complains. A typo then shows up when you build, not while someone
   uses the app.

   The `Academy` type holds everything that is wording, as **data**: `name`, `shortName`, `motto`,
   `lecturerLabel` (for example "Grand Master"), `studentLabel` and `studentPlural` ("Padawan" and
   "Padawans"), `subjectLabel` ("Path") and `gradeLabels: Record<Grade, string>`. A view can then read
   `academy.studentPlural` instead of asking with `if` which academy it is dealing with.

2. **Add `academyId` to `Person` and `Subject`.** From this point on, `npm run type-check` shows you
   every place where something is still missing. Work through that list; it is the core of this chapter.

3. **Leave the grade book unchanged.** It keeps its two levels, without a level for the academy. A
   subject already determines the academy, and a person belongs to exactly one. A third level would
   repeat information and would have to be kept consistent with every change. If that surprises you,
   read [Domain model](../concepts/06-domain-model.md#why-the-grade-book-stays-as-it-is).

4. **Draw the dividing line in one place** with two functions in `seed.ts` that everything else goes
   through:

   In `src/data/seed.ts`, the collections and these two functions are at the top of the file. The same changes contain `accessEntriesFor`, which step 11 uses:

   **✎ `src/data/seed.ts`** — changed
   <!-- from: tutorial/steps/15-four-academies/src/data/seed.ts -->
   ```ts
   import { Collection } from '@/lib/collection'
   import type {
     Academy,
     AcademyId,
     Grade,
     GradeBook,
     Lecturer,
     Student,
     Subject,
     User,
   } from '@/types/domain'
   import { fullName, toUsername } from '@/lib/strings'
   import { ACADEMIES } from './academies'
   import { LECTURERS } from './lecturers'
   import { STUDENTS } from './students'
   import { SUBJECTS } from './subjects'

   export const academies = new Collection<Academy>(ACADEMIES)
   export const students = new Collection<Student>(STUDENTS)
   export const lecturers = new Collection<Lecturer>(LECTURERS)
   export const subjects = new Collection<Subject>(SUBJECTS)

   /** Everyone in one collection - sign-in searches here, across academies. */
   export const users = new Collection<User>([...LECTURERS, ...STUDENTS])

   /**
    * The trainees of ONE academy, alphabetically.
    *
    * This is the app's central dividing line: whenever "every trainee" is needed
    * anywhere, it almost always means this function. `Collection.filter` returns
    * a new collection, the source data stays untouched.
    */
   export function studentsOf(academyId: AcademyId): readonly Student[] {
     return students
       .filter((student) => student.academyId === academyId)
       .sortBy((student) => student.lastName)
       .all()
   }

   /**
    * The subjects of ONE academy, by semester and number. One sort key: the
    * semester dominates, because its contribution (x 1000) is always larger than
    * anything the number can add.
    */
   export function subjectsOf(academyId: AcademyId): readonly Subject[] {
     return subjects
       .filter((subject) => subject.academyId === academyId)
       .sortBy((subject) => subject.semester * 1000 + Number(subject.id.slice(1)))
       .all()
   }
   …
     readonly login: string
     readonly isLecturer: boolean
   }

   /**
    * Every account of one academy: the instructor first, then the trainees
    * alphabetically (`studentsOf` already sorts them).
    *
    * Deliberately returns **raw data**, not a finished display string. Something
    * like "Yoda (Grand Master)" depends on the language and belongs in the view.
    * That keeps this function pure and testable without a component or store.
    */
   …
   /**
    * Every account of one academy: the instructor first, then the trainees
    * alphabetically (`studentsOf` already sorts them).
    *
    * Deliberately returns **raw data**, not a finished display string. Something
    * like "Yoda (Grand Master)" depends on the language and belongs in the view.
    * That keeps this function pure and testable without a component or store.
    */
   export function accessEntriesFor(academyId: AcademyId): AccessEntry[] {
     const lecturer = lecturers.find((person) => person.academyId === academyId)
     const people = [...(lecturer === undefined ? [] : [lecturer]), ...studentsOf(academyId)]

     return people.map((person) => ({
   …
       login: toUsername(person.lastName),
       isLecturer: person.role === 'lecturer',
     }))
   }

   /**
    * Per academy two subjects are fully graded, four still empty. Every
    * instructor sees open work right away, every trainee a filled comparison.
    *
    * The order matches `studentsOf(...)`, i.e. alphabetical by last name.
    */
   const PREFILLED: Partial<Record<string, readonly Grade[]>> = {
     // Jedi
     f01: [2, 3, 1, 2, 4, 2, 3, 1, 3, 2],
     f04: [3, 2, 2, 4, 3, 1, 2, 3, 5, 3],
     // Sith
     f07: [1, 4, 2, 3, 1, 5, 2, 3, 4, 2],
     f10: [3, 3, 5, 2, 4, 3, 1, 4, 3, 2],
     // Empire
     f13: [2, 1, 3, 2, 3, 4, 2, 1, 3, 2],
     f16: [3, 4, 2, 3, 5, 3, 4, 2, 3, 3],
     // Rebels
     f19: [1, 2, 3, 2, 1, 3, 2, 4, 2, 1],
     f22: [4, 3, 2, 3, 4, 2, 5, 3, 3, 4],
   }
   ```

   From now on, whenever some code needs "all trainees", it almost always means `studentsOf`.

5. **Adjust `createGradeBook`.** It now loops over `studentsOf(subject.academyId)`, and `PREFILLED` gets two subjects for each academy:

   **✎ `src/data/seed.ts`**
   <!-- from: tutorial/steps/15-four-academies/src/data/seed.ts -->
   ```ts
     f19: [1, 2, 3, 2, 1, 3, 2, 4, 2, 1],
     f22: [4, 3, 2, 3, 4, 2, 5, 3, 3, 4],
   }

   /**
    * Builds the grade matrix.
    *
    * The decisive point compared to the version without academies: a subject
    * gets **only the trainees of its own academy**. A Padawan never even shows up
    * in an Imperial subject - the separation is a property of the data structure,
    * not a matter of diligence in the views.
    *
    * A function, not a constant: every call returns a fresh object. Were it an
    * exported constant, a store and the tests would later share the same
    * reference, and one test would influence the next.
    */
   …
     for (const subject of subjects) {
       const prefilled = PREFILLED[subject.id]
       const row: Record<string, Grade | null> = {}

       studentsOf(subject.academyId).forEach((student, index) => {
   ```

    A subject only ever contains **trainees from its own academy**, so
   a Padawan cannot even appear in an Imperial subject. The separation is now a property of the data
   structure rather than something each view has to remember.

6. **Write `lib/collection.ts`, now that a generic collection pays off.** So far you have written
   `.filter().sort()` by hand wherever you needed it. With four academies this becomes a recurring
   pattern:

   <!-- example -->
   ```ts
   students.filter((s) => s.academyId === id).sortBy((s) => s.lastName).all()
   ```

   Build a generic class with the methods `byId`, `find`, `filter`, `sortBy` and `map`, and with
   `[Symbol.iterator]` so that it can be used in loops. The [TypeScript](../concepts/03-typescript.md)
   and [Domain model](../concepts/06-domain-model.md#the-generic-collection) pages show how. Add it
   **after** the first five steps and not before, because by then you know exactly which methods you need. Write the class like this:

   **★ `src/lib/collection.ts`** — new file
   <!-- from: tutorial/steps/15-four-academies/src/lib/collection.ts -->
   ```ts
   import type { Identifiable } from '@/types/domain'

   /**
    * A generic, immutable collection of objects with an ID.
    *
    * `<T extends Identifiable>` is a *constraint*: T may be anything as long as
    * it has an `id: string`. That's exactly why `byId()` below may access
    * `item.id` - without the constraint the compiler wouldn't know the field
    * exists.
    *
    * The class is deliberately immutable: every filter/sort operation returns a
    * *new* collection. That rules out a whole class of bugs where shared arrays
    * get changed under each other's feet.
    */
   export class Collection<T extends Identifiable> implements Iterable<T> {
     readonly #items: readonly T[]
     readonly #byId: ReadonlyMap<string, T>

     constructor(items: readonly T[]) {
       this.#items = items
       this.#byId = new Map(items.map((item) => [item.id, item]))
     }

     get size(): number {
       return this.#items.length
     }

     /** All elements as an array - e.g. for `v-for`. */
     all(): readonly T[] {
       return this.#items
     }

     /** Lookup in O(1) through the internal map. `undefined` if the ID doesn't exist. */
     byId(id: string): T | undefined {
       return this.#byId.get(id)
     }

     /**
      * Like `byId`, but throws instead of returning `undefined`.
      * Use it where a missing ID would be a programming error - then the calling
      * code doesn't have to check for `undefined`.
      */
     require(id: string): T {
       const item = this.#byId.get(id)
       if (item === undefined) {
         throw new Error(`No entry with the ID "${id}".`)
       }
       return item
     }

     has(id: string): boolean {
       return this.#byId.has(id)
     }

     find(predicate: (item: T) => boolean): T | undefined {
       return this.#items.find(predicate)
     }

     filter(predicate: (item: T) => boolean): Collection<T> {
       return new Collection(this.#items.filter(predicate))
     }

     /**
      * `map` deliberately returns an array, NOT a collection: the result (e.g.
      * an array of strings) generally has no `id` field any more and would break
      * the constraint. `<R>` is a second, independent type parameter - this time
      * on the method only, not on the class.
      */
     map<R>(fn: (item: T, index: number) => R): R[] {
       return this.#items.map(fn)
     }

     /** Stable sort by a derived key. */
     sortBy(select: (item: T) => string | number): Collection<T> {
       const sorted = [...this.#items].sort((a, b) => {
         const left = select(a)
         const right = select(b)
         if (typeof left === 'string' && typeof right === 'string') {
           return left.localeCompare(right, 'en')
         }
         return Number(left) - Number(right)
       })
       return new Collection(sorted)
     }

     /** Makes `for (const x of collection)` and `[...collection]` possible. */
     [Symbol.iterator](): Iterator<T> {
       return this.#items[Symbol.iterator]()
     }
   }
   ```

7. **Add `academy` to the `auth` store,** derived and never stored:

   In `src/stores/auth.ts`:

   **✎ `src/stores/auth.ts`** — changed
   <!-- from: tutorial/steps/15-four-academies/src/stores/auth.ts -->
   ```ts
   import { computed, ref } from 'vue'
   import { defineStore } from 'pinia'
   import { academies, users } from '@/data/seed'
   import { toUsername } from '@/lib/strings'
   import { useLocalStorage } from '@/composables/useLocalStorage'
   import type { Academy, User } from '@/types/domain'
   …
     const error = ref<string | null>(null)

     /**
      * The user object is read fresh from the master data on every access.
      * Storing it would create a second source of truth that goes stale after
      * the next data change.
      */
     const currentUser = computed<User | null>(() => {
       if (currentUserId.value === null) return null
       return users.byId(currentUserId.value) ?? null
     })

     /**
      * The signed-in user's academy - the app's pivot point.
      *
      * Everything else follows from it: which subjects are visible, who shows up
      * in the comparison, how grades are labelled, and (chapter 18) which design
      * applies. Hence derived and not stored: one source of truth.
      */
     const academy = computed<Academy | null>(() => {
       const user = currentUser.value
       return user === null ? null : (academies.byId(user.academyId) ?? null)
     })

   …
       error.value = null
     }

     return {
       currentUserId,
       currentUser,
       academy,
   ```

   This value is the pivot of the application. Which subjects are visible, who appears in the comparison
   and, later, how the page looks all follow from it.

8. **Add `rosterFor(subjectId)` to the `grades` store.** It is the one place that says which trainees
   belong to a subject, and `gradesForSubject`, `gradeMapForSubject` and `saveSubject` all use it. For
   an unknown subject it returns an empty list instead of crashing. Two further changes belong to the
   store: `gradesForStudent(studentId, academyId)` only lists the subjects of that academy, and
   `studentCountOf(academyId)` gives the subject list its denominator. In `src/stores/grades.ts`:

   **✎ `src/stores/grades.ts`** — changed
   <!-- from: tutorial/steps/15-four-academies/src/stores/grades.ts -->
   ```ts
   import { computed } from 'vue'
   import { defineStore } from 'pinia'
   import { createGradeBook, studentsOf, subjects, subjectsOf } from '@/data/seed'
   import { isGrade } from '@/lib/grades'
   import { useLocalStorage } from '@/composables/useLocalStorage'
   import type {
     AcademyId,
     Grade,
     GradeBook,
     Student,
     StudentId,
     Subject,
     SubjectId,
   } from '@/types/domain'
   …
   export const useGradesStore = defineStore('grades', () => {
     /**
      * The grade book, mirrored into localStorage. The third parameter merges
      * stored data with the current seed: add a subject later and it's missing
      * from old stored states - without the merge `book.value['f07']` would be
      * `undefined` and the view would run into an error.
      */
     const book = useLocalStorage<GradeBook>(GRADES_KEY, createGradeBook(), mergeWithSeed)

     /**
      * The trainees who belong to a subject.
      *
      * Exactly one place that says "which subject belongs to which academy" -
      * every access function below goes through here. An unknown subject (e.g. a
      * made-up ID in the URL) yields an empty list instead of a crash.
      */
     function rosterFor(subjectId: SubjectId): readonly Student[] {
       const subject = subjects.byId(subjectId)
       return subject === undefined ? [] : studentsOf(subject.academyId)
     }

     /**
      * All grades of a subject, in the roster order of THIS academy. `rosterFor`
      * returns only the own academy - so the comparison never contains grades
      * from a foreign training path.
      */
     function gradesForSubject(subjectId: SubjectId): (Grade | null)[] {
       const row = book.value[subjectId] ?? {}
       return rosterFor(subjectId).map((student) => row[student.id] ?? null)
     }
   …
       const row = book.value[subjectId] ?? {}
       // A shallow copy: the caller must not mutate the store by accident.
       // Without it, every keystroke in the form would land in the store
       // directly - and "discard" would be impossible.
       return Object.fromEntries(
         rosterFor(subjectId).map((student) => [student.id, row[student.id] ?? null]),
       )
     }

     /** Every subject of the trainee's own academy, with their grade. */
     function gradesForStudent(studentId: StudentId, academyId: AcademyId): StudentGradeRow[] {
       return subjectsOf(academyId).map((subject) => ({
   …
     /**
      * Takes over a complete draft for one subject.
      *
      * Deliberately *one* call instead of many single setters: the form works on
      * a local draft and commits only on save. Exactly one write - and from
      * chapter 12 on, exactly one localStorage write.
      */
     function saveSubject(subjectId: SubjectId, draft: Record<StudentId, Grade | null>): void {
       const row: Record<StudentId, Grade | null> = {}

       for (const student of rosterFor(subjectId)) {
   …
           subject.id,
           gradesForSubject(subject.id).filter((grade) => grade !== null).length,
         ]),
       ),
     )

     /** How many trainees an academy has - the denominator of the progress column. */
     function studentCountOf(academyId: AcademyId): number {
       return studentsOf(academyId).length
     }

     return {
       book,
       rosterFor,
       studentCountOf,
   ```

9. **Check access. This is the most important point of the chapter.** Both detail views need it:

   In `src/views/lecturer/GradeEntryView.vue`:

   **✎ `src/views/lecturer/GradeEntryView.vue`** — changed
   <!-- from: tutorial/steps/15-four-academies/src/views/lecturer/GradeEntryView.vue -->
   ```vue
   <script setup lang="ts">
   import { computed, ref, watch } from 'vue'
   import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
   import { storeToRefs } from 'pinia'
   import { studentsOf, subjects } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'
   …
   import StatTile from '@/components/StatTile.vue'

   // Comes from the route (`props: true` in the router).
   const props = defineProps<{ subjectId: string }>()

   const auth = useAuthStore()
   const { academy } = storeToRefs(auth)
   const gradesStore = useGradesStore()
   const { randomGradesFor } = useRandomGrades()

   /**
    * The subject - but only if it belongs to your own academy.
    *
    * `subjects.byId` finds ANY subject, a foreign academy's too. The subjectId
    * comes from the URL and is freely chosen; without this check a recruit could
    * open the Sith comparison through the address bar. A foreign subject is
    * therefore treated like one that doesn't exist.
    */
   const subject = computed(() => {
     const found = subjects.byId(props.subjectId)
     if (found === undefined || academy.value === null) return undefined
     return found.academyId === academy.value.id ? found : undefined
   })

   /**
    * The trainees of THIS subject - those of the academy it belongs to. A
    * `computed`, not a constant array as before: the list depends on the subject.
    */
   const roster = computed(() =>
     subject.value === undefined ? [] : studentsOf(subject.value.academyId),
   )

   /**
    * The draft is a LOCAL copy, not store state. Typing changes only the draft;
    * "Save" writes it into the store in one go.
    */
   …
   // keep the old draft: the route changes, but Vue reuses the component.
   watch(() => props.subjectId, loadDraft, { immediate: true })

   /** Grades in roster order - the input for the metrics. */
   const draftGrades = computed(() => roster.value.map((student) => draft.value[student.id] ?? null))

   // The metrics follow the DRAFT, not the store: they update as you type.
   const stats = useGradeStats(draftGrades)

   /** Does the draft differ from the saved state? Derived, never maintained. */
   const isDirty = computed(() =>
     roster.value.some(
   …
       (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
     ),
   )

   function fillRandom() {
     // One new object instead of ten single assignments: one assignment, one
     // render. And it fills the draft, not the store - you see the result first.
     draft.value = randomGradesFor(roster.value.map((student) => student.id))
   }

   function clearAll() {
     draft.value = Object.fromEntries(roster.value.map((student) => [student.id, null]))
   }
   …
       <p v-else-if="savedAt" class="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
         Saved at {{ savedAt.toLocaleTimeString() }}.
       </p>

       <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
         <li
           v-for="student in roster"
   ```

   In `GradeEntryView`, the list of trainees also becomes a `computed` called `roster`, which follows the
   subject instead of being a fixed array.

   > **This is not a hypothetical problem.** While the reference app was being built, exactly this check
   > was missing at first. `byId` finds *any* subject, and the ID comes from the URL, so a recruit could
   > view the comparison of a Sith class by typing its address. Whenever an identifier comes from the
   > URL, ask: *is this person allowed to see it at all?*

   **Try it:** sign in as `yoda` and open `/lecturer/subjects/f07`, a subject of the Sith academy. You see
   "Subject not found". Then take the line `return found.academyId === academy.value.id ? found : undefined`
   and change it to `return found`: now the foreign subject opens. Put the check back.

10. **Fill in the master data:** four academies with one instructor, ten trainees and six subjects each.
    Last names have to be **unique across all academies**, because the sign-in searches a single list.
    Typing forty names teaches you nothing, so copy `academies.ts`, `lecturers.ts`, `students.ts` and
    `subjects.ts` from [`tutorial/steps/15-four-academies/src/data/`](../../steps/15-four-academies/src/data/).

    <!-- copy: tutorial/steps/15-four-academies/src/data/academies.ts -->
    <!-- copy: tutorial/steps/15-four-academies/src/data/lecturers.ts -->
    <!-- copy: tutorial/steps/15-four-academies/src/data/students.ts -->
    <!-- copy: tutorial/steps/15-four-academies/src/data/subjects.ts -->

11. **Let visitors choose an academy on the sign-in screen.** Use four real radio buttons
    (`<input type="radio">` inside a `<fieldset>` with a `<legend>`) rather than four `<button>`
    elements. The browser then provides the grouping, the navigation with arrow keys and the focus
    behaviour for free. A `selectedAcademyId` ref holds the choice, the list of accounts becomes
    `computed(() => accessEntriesFor(selectedAcademyId.value))`, and the instructor's entry shows
    `selectedAcademy.lecturerLabel` instead of "(instructor)". In [chapter 18](18-academy-themes.md) the same choice will also switch the design. Change `src/views/LoginView.vue`:

    **✎ `src/views/LoginView.vue`** — changed
    <!-- from: tutorial/steps/15-four-academies/src/views/LoginView.vue -->
    ```vue
    <script setup lang="ts">
    import { computed, ref } from 'vue'
    import { useRoute, useRouter } from 'vue-router'
    import { storeToRefs } from 'pinia'
    import { academies, accessEntriesFor } from '@/data/seed'
    import { useAuthStore } from '@/stores/auth'
    import { useGradesStore } from '@/stores/grades'
    import { homeRouteFor } from '@/router'
    import type { AcademyId } from '@/types/domain'
    …
    const username = ref('')
    const password = ref('')
    const accountsOpen = ref(false)

    /** Which academy the accounts list shows. Chapter 18 also switches the design with it. */
    const selectedAcademyId = ref<AcademyId>('jedi')
    const selectedAcademy = computed(() => academies.require(selectedAcademyId.value))

    // A computed, not a constant: picking another academy recomputes the list.
    const accounts = computed(() => accessEntriesFor(selectedAcademyId.value))

    …
        'All recorded assessments will be restored to their shipped state. Continue?',
      )
      if (confirmed) gradesStore.resetAll()
    }
    </script>

    <template>
      <div class="mx-auto max-w-3xl space-y-8">
        <!--
          Real radio buttons instead of four <button>s: grouping, arrow-key
          navigation and focus behaviour come from the browser this way. Only the
          <label> is visible; the input sits next to it as sr-only.
        -->
        <fieldset>
          <legend class="mb-3 w-full text-center text-sm font-medium text-slate-500">
            Choose an academy
          </legend>

          <div class="grid gap-3 sm:grid-cols-2">
            <label
              v-for="academy in academies.all()"
              :key="academy.id"
              class="flex cursor-pointer flex-col rounded-lg border bg-white p-4"
              :class="
                selectedAcademyId === academy.id
                  ? 'border-sky-600 ring-1 ring-sky-600'
                  : 'border-slate-200 hover:bg-slate-50'
              "
            >
              <input
                v-model="selectedAcademyId"
                type="radio"
                name="academy"
                :value="academy.id"
                class="sr-only"
              />
              <span class="font-medium">{{ academy.name }}</span>
              <span class="mt-0.5 text-xs text-slate-500 italic">“{{ academy.motto }}”</span>
            </label>
          </div>
        </fieldset>

        <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
          <h2 class="text-xl font-semibold">Sign in</h2>
          <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>

          <!--
          A real <form> with @submit.prevent instead of a button with @click: only
          then does Enter in a field work, and password managers recognise it.
        -->
          <form class="mt-4 space-y-4" @submit.prevent="handleSubmit">
            <label class="block text-sm font-medium">
              Username
              <input
                v-model="username"
                autocomplete="username"
                placeholder="e.g. yoda"
                class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
                @input="auth.clearError()"
              />
            </label>
            <label class="block text-sm font-medium">
              Password
              <input
                v-model="password"
                type="password"
                autocomplete="current-password"
                class="mt-1 block w-full rounded border px-3 py-2"
                :class="error ? 'border-red-500' : 'border-slate-300'"
              />
            </label>
            <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
            <button
              type="submit"
              class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
            >
              Sign in
            </button>
          </form>

          <div class="mt-4 border-t border-slate-200 pt-4">
            <button
              type="button"
              class="text-sm text-sky-700 hover:underline"
              :aria-expanded="accountsOpen"
              @click="accountsOpen = !accountsOpen"
            >
              {{ accountsOpen ? 'Hide accounts' : `Show accounts of ${selectedAcademy.shortName}` }}
            </button>

            <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
              <li v-for="entry in accounts" :key="entry.id">
                <button
                  type="button"
                  class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
                  @click="pickLogin(entry.login)"
                >
                  <span :class="entry.isLecturer && 'font-medium'">
                    {{
                      entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
                    }}
                  </span>
                  <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
                </button>
              </li>
            </ul>
          </div>

          <p class="mt-6 text-center text-xs text-slate-500">
            All assessments live in this browser only.
            <button type="button" class="underline hover:text-slate-800" @click="resetData">
              Reset demo data
            </button>
          </p>
        </div>
      </div>
    ```

12. **Let the views use the academy's own words.** Table headers and tiles read `academy.subjectLabel`,
    the comparison talks about `academy.studentPlural`, the empty dashboard mentions
    `academy.lecturerLabel`, and `gradeLabel(grade, academy?.gradeLabels)` passes the academy's table
    along. The subject list and the dashboard get a heading with the academy's name and motto, and the navigation shows its `shortName`. The changes, file by file. First the navigation:

    **✎ `src/components/AppNav.vue`** — changed
    <!-- from: tutorial/steps/15-four-academies/src/components/AppNav.vue -->
    ```vue
    import { useAuthStore } from '@/stores/auth'

    const auth = useAuthStore()

    // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
    // the value once, and the navigation would never update.
    const { currentUser, academy, isLecturer } = storeToRefs(auth)
    </script>
    …
              :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
              class="rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100"
              active-class="bg-slate-100 font-medium text-slate-900"
            >
              {{ isLecturer ? `${academy?.subjectLabel ?? 'Subject'}s` : 'My assessments' }}
            </RouterLink>
          </nav>

          <div v-if="currentUser" class="ml-auto flex items-center gap-3">
            <span class="text-sm text-slate-500">
              Hello {{ currentUser.firstName }}
              <span v-if="academy" class="text-slate-400">· {{ academy.shortName }}</span>
            </span>
    ```

    The subject list:

    **✎ `src/views/lecturer/SubjectListView.vue`** — changed
    <!-- from: tutorial/steps/15-four-academies/src/views/lecturer/SubjectListView.vue -->
    ```vue
    <script setup lang="ts">
    import { computed } from 'vue'
    import { RouterLink } from 'vue-router'
    import { storeToRefs } from 'pinia'
    import { subjectsOf } from '@/data/seed'
    import { useAuthStore } from '@/stores/auth'
    import { useGradesStore } from '@/stores/grades'
    import { average, formatAverage } from '@/lib/grades'
    import StatTile from '@/components/StatTile.vue'

    const auth = useAuthStore()
    const gradesStore = useGradesStore()
    const { academy } = storeToRefs(auth)
    const { gradedCountBySubject } = storeToRefs(gradesStore)

    /** Only your own academy's subjects - the separation happens here. */
    const ownSubjects = computed(() => (academy.value === null ? [] : subjectsOf(academy.value.id)))

    const studentCount = computed(() =>
      academy.value === null ? 0 : gradesStore.studentCountOf(academy.value.id),
    )

    …
    /**
     * A row is more than a subject: it carries progress and average along with
     * it. That enrichment belongs in a `computed`, not in the template - there it
     * would run again on every render.
     */
    const rows = computed(() =>
      ownSubjects.value.map((subject) => {
        const graded = gradedCountBySubject.value[subject.id] ?? 0

        return {
          subject,
          graded,
          isComplete: graded === studentCount.value,
    …
          average: average(gradesStore.gradesForSubject(subject.id)),
        }
      }),
    )

    const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
    const totalAverage = computed(() =>
      average(ownSubjects.value.flatMap((subject) => gradesStore.gradesForSubject(subject.id))),
    )
    </script>

    <template>
      <div v-if="academy" class="space-y-6">
        <div>
          <h2 class="text-2xl font-semibold">{{ academy.name }}</h2>
          <p class="text-sm text-slate-500 italic">“{{ academy.motto }}”</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
          <!-- `+ 's'` is a naive plural. Watch what it does to "Class" - chapter 21 fixes it. -->
          <StatTile :label="`${academy.subjectLabel}s`" :value="String(ownSubjects.length)" />
    …
          <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
        </div>

        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-300 text-slate-500">
            <tr>
              <th class="py-2 pr-4 font-medium">{{ academy.subjectLabel }}</th>
    …
              <td
                class="py-3 pr-4 tabular-nums"
                :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
              >
                {{ row.graded }} / {{ studentCount }}
              </td>
    ```

    The dashboard:

    **✎ `src/views/student/DashboardView.vue`** — changed
    <!-- from: tutorial/steps/15-four-academies/src/views/student/DashboardView.vue -->
    ```vue
    import GradeBadge from '@/components/GradeBadge.vue'
    import StatTile from '@/components/StatTile.vue'

    const auth = useAuthStore()
    const gradesStore = useGradesStore()
    const { currentUser, academy } = storeToRefs(auth)
    …
    /**
     * Every subject with your own grade. The person comes from the store, NOT
     * from the URL: with /student/grades/:studentId a foreign ID in the address
     * bar could read someone else's grades.
     *
     * `currentUser` can be `null` in theory - the route guard rules that out in
     * practice, but the compiler doesn't know that, so the case is handled.
     */
    const rows = computed(() => {
      const user = currentUser.value
      if (user === null) return []
      // The academy comes from the user themselves - so a Padawan never sees an
      // Imperial subject, whatever is in the URL.
      return gradesStore.gradesForStudent(user.id, user.academyId)
    })
    …
    const ownGrades = computed(() => rows.value.map((row) => row.grade))
    const stats = useGradeStats(ownGrades)
    </script>

    <template>
      <div class="space-y-6">
        <div v-if="currentUser && academy">
          <h2 class="text-2xl font-semibold">Hello {{ currentUser.firstName }}</h2>
          <p class="text-sm text-slate-500">{{ academy.studentLabel }} · {{ academy.name }}</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
          <StatTile
            label="Average"
            :value="formatAverage(stats.average.value)"
            :hint="`across all assessed ${academy?.subjectLabel ?? 'subject'}s`"
          />
          <StatTile
            :label="`Assessed ${academy?.subjectLabel ?? 'subject'}s`"
            :value="`${stats.count.value} / ${stats.total.value}`"
          />
          <StatTile
    …
          <!-- An empty table looks like a bug. Say what's going on instead. -->
          <EmptyState
            v-if="stats.isEmpty.value"
            title="No assessments yet"
            :description="`Once your ${academy?.lecturerLabel ?? 'instructor'} records something, it shows up here.`"
          />

          <table v-else class="w-full text-left text-sm">
            <thead class="border-b border-slate-300 text-slate-500">
              <tr>
                <th class="px-4 py-2 font-medium">{{ academy?.subjectLabel }}</th>
    …
                    {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
                  </div>
                </td>
                <td class="px-4 py-3 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
                <td class="px-4 py-3"><GradeBadge :grade="row.grade" /></td>
                <td class="px-4 py-3 text-slate-500">
                  {{
                    row.grade === null
                      ? 'not assessed yet'
                      : gradeLabel(row.grade, academy?.gradeLabels)
                  }}
                </td>
    ```

    And the comparison:

    **✎ `src/views/student/SubjectMirrorView.vue`** — changed
    <!-- from: tutorial/steps/15-four-academies/src/views/student/SubjectMirrorView.vue -->
    ```vue
    import StatTile from '@/components/StatTile.vue'

    const props = defineProps<{ subjectId: string }>()

    const auth = useAuthStore()
    const gradesStore = useGradesStore()
    const { currentUser, academy } = storeToRefs(auth)

    /**
     * The subject - but only if it belongs to your own academy.
     *
     * `subjects.byId` finds ANY subject, a foreign academy's too. The subjectId
     * comes from the URL and is freely chosen; without this check a recruit could
     * open the Sith comparison through the address bar. A foreign subject is
     * therefore treated like one that doesn't exist.
     */
    const subject = computed(() => {
      const found = subjects.byId(props.subjectId)
      if (found === undefined || academy.value === null) return undefined
      return found.academyId === academy.value.id ? found : undefined
    })
    …
            <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">My assessment</p>
            <div class="mt-2 flex items-center gap-3">
              <GradeBadge :grade="ownGrade" highlight />
              <span class="text-sm text-slate-500">
                {{
                  ownGrade === null ? 'not assessed yet' : gradeLabel(ownGrade, academy?.gradeLabels)
                }}
              </span>
    …
            :value="rank === null ? '–' : `${rank.position} of ${rank.of}`"
            hint="shared on equal grades"
          />
        </div>

        <section class="rounded-lg border border-slate-200 bg-white p-6">
          <h3 class="font-semibold">Comparison</h3>
          <p class="mb-6 text-sm text-slate-500">
            Distribution of all assessments among the {{ academy?.studentPlural ?? 'trainees' }} –
            anonymous.
          </p>
    ```

    For plurals, the views simply append an `s`, as in `` `${academy.subjectLabel}s` ``. Sign in as
    `organa` and look at the tile, which reads **"Classs"**. This is deliberate: a naive plural is a
    classic mistake, and [chapter 21](21-i18n.md) fixes it properly.

### Polish

The cards for choosing an academy are arranged with `grid gap-3 sm:grid-cols-2`, so there is one column
on a phone and two on wider screens. The selected card gets `border-sky-600 ring-1 ring-sky-600`, and
the others react with `hover:bg-slate-50`. The radio button itself is hidden with `sr-only`, which makes
it invisible while keyboard users and screen readers can still reach it. The mottos are set in
`text-xs italic text-slate-500`.

## What's still simplified

The separation works. Appearance and wording come next.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| All four academies look the same. | Theming gets its own chapter. | [Chapter 18](18-academy-themes.md) |
| Names, mottos and labels are written in `academies.ts`. | There is only one language. Later they move into the language files. | [Chapter 21](21-i18n.md) |
| Plurals are formed by appending `s` ("Classs"). | A correct plural needs rules for each language. | [Chapter 21](21-i18n.md) |
| Each view repeats its own `<table>` and buttons. | Base components come next. | [Chapter 16](16-base-components.md) |
| No test guards the separation. | Tests get their own chapter. | [Chapter 19](19-tests-vitest.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] The sign-in screen offers four academies, and the list of accounts shows only the matching ones.
- [ ] A Jedi instructor sees **six** subjects, not 24.
- [ ] *Fill at random* fills **ten** fields, not 40.
- [ ] The comparison covers ten grades, which is the trainee's own year.
- [ ] As a Jedi, opening `/lecturer/subjects/f07`, which is a Sith subject, shows the same message as
      `f99`.
- [ ] The same is true for `/student/grades/f07` when you are signed in as a Jedi trainee.
- [ ] `npm run type-check` finishes without errors, and you have not used `as` anywhere to force it.
- [ ] `studentsOf('jedi')` returns 10 people and `subjectsOf('sith')` 6 subjects, and all last names
      are unique.
- [ ] `createGradeBook()['f13']`, an Imperial subject, contains **no** Jedi key.
- [ ] `Sabé`, `sabé` and `sabe` all sign in.
- [ ] `auth.academy?.id` is `'sith'` for `bane` and `'empire'` for `thrawn`.
- [ ] A Jedi trainee sees only the six Jedi subjects.

## Commit

The academy is now part of the data model, which is a milestone worth saving.

```bash
git add -A && git commit -m "feat: four academies as a dimension in the data model"
```

## Further reading

- [Concepts: Domain model](../concepts/06-domain-model.md) discusses the academy as a dimension and the
  `Collection<T>` class.
- [Concepts: TypeScript](../concepts/03-typescript.md) explains generics and constraints, which you need
  for `Collection<T>`.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/15-four-academies/`](../../steps/15-four-academies/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 15
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/15-four-academies
```

**15 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue ................... ✎ changed
    EmptyState.vue
    GradeBadge.vue
    GradeDistributionChart.vue
    GradeInput.vue
    StatTile.vue
  composables/
    useGradeStats.ts
    useLocalStorage.ts
    useRandomGrades.ts
  data/
    academies.ts .................     ★ new
    lecturers.ts ................. ✎ changed
    seed.ts ...................... ✎ changed
    students.ts .................. ✎ changed
    subjects.ts .................. ✎ changed
  lib/
    collection.ts ................     ★ new
    grades.ts
    strings.ts
  router/
    index.ts
  stores/
    auth.ts ...................... ✎ changed
    grades.ts .................... ✎ changed
  types/
    domain.ts .................... ✎ changed
  views/
    lecturer/
      GradeEntryView.vue ......... ✎ changed
      SubjectListView.vue ........ ✎ changed
    student/
      DashboardView.vue .......... ✎ changed
      SubjectMirrorView.vue ...... ✎ changed
    LoginView.vue ................ ✎ changed
    NotFoundView.vue
  App.vue
  main.ts
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json  (generated)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details open><summary><code>src/components/AppNav.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { storeToRefs } from 'pinia'
 import { RouterLink } from 'vue-router'
 import { signOut } from '@/router'
 import { useAuthStore } from '@/stores/auth'
 
 const auth = useAuthStore()
 
 // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
 // the value once, and the navigation would never update.
-const { currentUser, isLecturer } = storeToRefs(auth)
+const { currentUser, academy, isLecturer } = storeToRefs(auth)
 </script>
 
 <template>
   <header class="border-b border-slate-200 bg-white">
     <div class="mx-auto flex max-w-3xl items-center gap-6 px-8 py-3">
       <RouterLink :to="{ name: 'home' }" class="font-semibold text-slate-800">
         Galactic Gradebook
       </RouterLink>
 
       <!-- One link per role. `active-class` applies while the route matches. -->
       <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
         <RouterLink
           :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
           class="rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100"
           active-class="bg-slate-100 font-medium text-slate-900"
         >
-          {{ isLecturer ? 'Subjects' : 'My assessments' }}
+          {{ isLecturer ? `${academy?.subjectLabel ?? 'Subject'}s` : 'My assessments' }}
         </RouterLink>
       </nav>
 
       <div v-if="currentUser" class="ml-auto flex items-center gap-3">
-        <span class="text-sm text-slate-500">Hello {{ currentUser.firstName }}</span>
+        <span class="text-sm text-slate-500">
+          Hello {{ currentUser.firstName }}
+          <span v-if="academy" class="text-slate-400">· {{ academy.shortName }}</span>
+        </span>
         <button
           type="button"
           class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
           @click="signOut"
         >
           Sign out
         </button>
       </div>
     </div>
   </header>
 </template>
```

</details>

<details><summary><code>src/data/academies.ts</code> — new</summary>

```ts
import type { Academy } from '@/types/domain'

/**
 * The four training paths.
 *
 * Everything worded lives here - labels, motto, grade labels. The views read
 * from this object instead of branching on the academy. A fifth academy would
 * be one entry here (and, from chapter 18 on, one color palette).
 *
 * A fan project for learning purposes. The names are trademarks of their
 * owners; only names are used, as test data.
 */
export const ACADEMIES = [
  {
    id: 'jedi',
    name: 'Jedi Temple, Coruscant',
    shortName: 'Jedi Temple',
    motto: 'Do. Or do not. There is no try.',
    lecturerLabel: 'Grand Master',
    studentLabel: 'Padawan',
    studentPlural: 'Padawans',
    subjectLabel: 'Path',
    gradeLabels: {
      1: 'One with the Force',
      2: 'Enlightened',
      3: 'In balance',
      4: 'Unsteady',
      5: 'Tempted by the dark side',
    },
  },
  {
    id: 'sith',
    name: 'Sith Academy, Korriban',
    shortName: 'Korriban',
    motto: 'Through passion, I gain strength.',
    lecturerLabel: 'Dark Lord',
    studentLabel: 'Acolyte',
    studentPlural: 'Acolytes',
    subjectLabel: 'Teaching',
    gradeLabels: {
      1: 'Fearsome',
      2: 'Merciless',
      3: 'Serviceable',
      4: 'Disappointing',
      5: 'Replaceable',
    },
  },
  {
    id: 'empire',
    name: 'Imperial Academy, Carida',
    shortName: 'Carida',
    motto: 'Order through strength.',
    lecturerLabel: 'Grand Admiral',
    studentLabel: 'Cadet',
    studentPlural: 'Cadets',
    subjectLabel: 'Course',
    gradeLabels: {
      1: 'Exemplary',
      2: 'Satisfactory',
      3: 'Adequate',
      4: 'Deficient',
      5: 'Retraining ordered',
    },
  },
  {
    id: 'rebels',
    name: 'Alliance Base, Yavin IV',
    shortName: 'Yavin IV',
    motto: 'Rebellions are built on hope.',
    lecturerLabel: 'General',
    studentLabel: 'Recruit',
    studentPlural: 'Recruits',
    subjectLabel: 'Class',
    gradeLabels: {
      1: 'Heroic',
      2: 'Strong',
      3: 'Solid',
      4: 'Shaky',
      5: 'Back to training',
    },
  },
] as const satisfies readonly Academy[]
```

</details>

<details open><summary><code>src/data/lecturers.ts</code> — changed</summary>

```diff
 import type { Lecturer } from '@/types/domain'
 
 /**
- * One instructor for now. The login is the lowercased last name - see
+ * One instructor per academy. The login is the lowercased last name - see
  * `toUsername` in lib/strings.ts.
  */
 export const LECTURERS = [
   {
     id: 'd01',
     firstName: 'Yoda',
     lastName: 'Yoda',
     academicTitle: 'Grand Master of the Order',
     role: 'lecturer',
+    academyId: 'jedi',
+  },
+  {
+    id: 'd02',
+    firstName: 'Darth',
+    lastName: 'Bane',
+    academicTitle: 'Dark Lord of the Sith',
+    role: 'lecturer',
+    academyId: 'sith',
+  },
+  {
+    id: 'd03',
+    firstName: 'Mitth’raw’nuruodo',
+    lastName: 'Thrawn',
+    academicTitle: 'Grand Admiral',
+    role: 'lecturer',
+    academyId: 'empire',
+  },
+  {
+    id: 'd04',
+    firstName: 'Leia',
+    lastName: 'Organa',
+    academicTitle: 'General of the Alliance',
+    role: 'lecturer',
+    academyId: 'rebels',
   },
 ] as const satisfies readonly Lecturer[]
```

</details>

<details open><summary><code>src/data/seed.ts</code> — changed</summary>

```diff
-import type { Grade, GradeBook, User } from '@/types/domain'
+import { Collection } from '@/lib/collection'
+import type {
+  Academy,
+  AcademyId,
+  Grade,
+  GradeBook,
+  Lecturer,
+  Student,
+  Subject,
+  User,
+} from '@/types/domain'
 import { fullName, toUsername } from '@/lib/strings'
+import { ACADEMIES } from './academies'
 import { LECTURERS } from './lecturers'
 import { STUDENTS } from './students'
 import { SUBJECTS } from './subjects'
 
-/** Alphabetical by last name. The prefilled grades below follow this order. */
-export const students = [...STUDENTS].sort((a, b) => a.lastName.localeCompare(b.lastName, 'en'))
+export const academies = new Collection<Academy>(ACADEMIES)
+export const students = new Collection<Student>(STUDENTS)
+export const lecturers = new Collection<Lecturer>(LECTURERS)
+export const subjects = new Collection<Subject>(SUBJECTS)
 
+/** Everyone in one collection - sign-in searches here, across academies. */
+export const users = new Collection<User>([...LECTURERS, ...STUDENTS])
+
 /**
- * By semester, and within a semester by number. One sort key instead of a
- * two-step comparator: the semester dominates, because its contribution
- * (x 1000) is always larger than anything the number can add.
+ * The trainees of ONE academy, alphabetically.
+ *
+ * This is the app's central dividing line: whenever "every trainee" is needed
+ * anywhere, it almost always means this function. `Collection.filter` returns
+ * a new collection, the source data stays untouched.
  */
-export const subjects = [...SUBJECTS].sort((a, b) => sortKey(a) - sortKey(b))
-
-function sortKey(subject: { semester: number; id: string }): number {
-  return subject.semester * 1000 + Number(subject.id.slice(1))
+export function studentsOf(academyId: AcademyId): readonly Student[] {
+  return students
+    .filter((student) => student.academyId === academyId)
+    .sortBy((student) => student.lastName)
+    .all()
 }
 
-export const lecturers = [...LECTURERS]
-
-/** Everyone in one list - sign-in searches here. */
-export const users: readonly User[] = [...LECTURERS, ...STUDENTS]
+/**
+ * The subjects of ONE academy, by semester and number. One sort key: the
+ * semester dominates, because its contribution (x 1000) is always larger than
+ * anything the number can add.
+ */
+export function subjectsOf(academyId: AcademyId): readonly Subject[] {
+  return subjects
+    .filter((subject) => subject.academyId === academyId)
+    .sortBy((subject) => subject.semester * 1000 + Number(subject.id.slice(1)))
+    .all()
+}
 
 /** A selectable account on the sign-in screen. */
 export interface AccessEntry {
   readonly id: string
   /** "Ahsoka Tano" - the name, nothing else. */
   readonly name: string
   /** The username that gets filled in. NOT the same as `name`. */
   readonly login: string
   readonly isLecturer: boolean
 }
 
 /**
- * Every account: the instructor first, then the trainees alphabetically.
+ * Every account of one academy: the instructor first, then the trainees
+ * alphabetically (`studentsOf` already sorts them).
  *
  * Deliberately returns **raw data**, not a finished display string. Something
  * like "Yoda (Grand Master)" depends on the language and belongs in the view.
  * That keeps this function pure and testable without a component or store.
  */
-export function accessEntries(): AccessEntry[] {
-  return [...lecturers, ...students].map((person) => ({
+export function accessEntriesFor(academyId: AcademyId): AccessEntry[] {
+  const lecturer = lecturers.find((person) => person.academyId === academyId)
+  const people = [...(lecturer === undefined ? [] : [lecturer]), ...studentsOf(academyId)]
+
+  return people.map((person) => ({
     id: person.id,
     name: fullName(person),
     login: toUsername(person.lastName),
     isLecturer: person.role === 'lecturer',
   }))
 }
 
-/** Two subjects are fully graded, four still empty - otherwise there's nothing to see. */
+/**
+ * Per academy two subjects are fully graded, four still empty. Every
+ * instructor sees open work right away, every trainee a filled comparison.
+ *
+ * The order matches `studentsOf(...)`, i.e. alphabetical by last name.
+ */
 const PREFILLED: Partial<Record<string, readonly Grade[]>> = {
+  // Jedi
   f01: [2, 3, 1, 2, 4, 2, 3, 1, 3, 2],
   f04: [3, 2, 2, 4, 3, 1, 2, 3, 5, 3],
+  // Sith
+  f07: [1, 4, 2, 3, 1, 5, 2, 3, 4, 2],
+  f10: [3, 3, 5, 2, 4, 3, 1, 4, 3, 2],
+  // Empire
+  f13: [2, 1, 3, 2, 3, 4, 2, 1, 3, 2],
+  f16: [3, 4, 2, 3, 5, 3, 4, 2, 3, 3],
+  // Rebels
+  f19: [1, 2, 3, 2, 1, 3, 2, 4, 2, 1],
+  f22: [4, 3, 2, 3, 4, 2, 5, 3, 3, 4],
 }
 
 /**
  * Builds the grade matrix.
  *
+ * The decisive point compared to the version without academies: a subject
+ * gets **only the trainees of its own academy**. A Padawan never even shows up
+ * in an Imperial subject - the separation is a property of the data structure,
+ * not a matter of diligence in the views.
+ *
  * A function, not a constant: every call returns a fresh object. Were it an
  * exported constant, a store and the tests would later share the same
  * reference, and one test would influence the next.
  */
 export function createGradeBook(): GradeBook {
   const book: GradeBook = {}
 
   for (const subject of subjects) {
     const prefilled = PREFILLED[subject.id]
     const row: Record<string, Grade | null> = {}
 
-    students.forEach((student, index) => {
+    studentsOf(subject.academyId).forEach((student, index) => {
       row[student.id] = prefilled?.[index] ?? null
     })
 
     book[subject.id] = row
   }
 
   return book
 }
```

</details>

<details open><summary><code>src/data/students.ts</code> — changed</summary>

```diff
-import type { Student } from '@/types/domain'
+import type { AcademyId, Student } from '@/types/domain'
 
 /**
- * Ten trainees of the Jedi Temple. More academies follow in chapter 15.
- * The login is the lowercased last name (see `toUsername` in lib/strings.ts).
+ * Ten trainees per academy. The login is the lowercased last name (see
+ * `toUsername` in lib/strings.ts) - `Sabé` becomes `sabe`.
+ *
+ * Last names are **unique across academies**: sign-in searches a single
+ * collection, and two identical last names could not be told apart.
  */
 const ROSTER = [
-  { id: 's01', firstName: 'Ahsoka', lastName: 'Tano' },
-  { id: 's02', firstName: 'Kanan', lastName: 'Jarrus' },
-  { id: 's03', firstName: 'Barriss', lastName: 'Offee' },
-  { id: 's04', firstName: 'Ezra', lastName: 'Bridger' },
-  { id: 's05', firstName: 'Cal', lastName: 'Kestis' },
-  { id: 's06', firstName: 'Quinlan', lastName: 'Vos' },
-  { id: 's07', firstName: 'Depa', lastName: 'Billaba' },
-  { id: 's08', firstName: 'Luminara', lastName: 'Unduli' },
-  { id: 's09', firstName: 'Bastila', lastName: 'Shan' },
-  { id: 's10', firstName: 'Reva', lastName: 'Sevander' },
-] as const satisfies readonly { id: string; firstName: string; lastName: string }[]
+  // --- Jedi Temple, Coruscant ---
+  { id: 's01', firstName: 'Ahsoka', lastName: 'Tano', academyId: 'jedi' },
+  { id: 's02', firstName: 'Kanan', lastName: 'Jarrus', academyId: 'jedi' },
+  { id: 's03', firstName: 'Barriss', lastName: 'Offee', academyId: 'jedi' },
+  { id: 's04', firstName: 'Ezra', lastName: 'Bridger', academyId: 'jedi' },
+  { id: 's05', firstName: 'Cal', lastName: 'Kestis', academyId: 'jedi' },
+  { id: 's06', firstName: 'Quinlan', lastName: 'Vos', academyId: 'jedi' },
+  { id: 's07', firstName: 'Depa', lastName: 'Billaba', academyId: 'jedi' },
+  { id: 's08', firstName: 'Luminara', lastName: 'Unduli', academyId: 'jedi' },
+  { id: 's09', firstName: 'Bastila', lastName: 'Shan', academyId: 'jedi' },
+  { id: 's10', firstName: 'Reva', lastName: 'Sevander', academyId: 'jedi' },
+
+  // --- Sith Academy, Korriban ---
+  { id: 's11', firstName: 'Maul', lastName: 'Maul', academyId: 'sith' },
+  { id: 's12', firstName: 'Asajj', lastName: 'Ventress', academyId: 'sith' },
+  { id: 's13', firstName: 'Savage', lastName: 'Opress', academyId: 'sith' },
+  { id: 's14', firstName: 'Darth', lastName: 'Zannah', academyId: 'sith' },
+  { id: 's15', firstName: 'Darth', lastName: 'Talon', academyId: 'sith' },
+  { id: 's16', firstName: 'Darth', lastName: 'Nihilus', academyId: 'sith' },
+  { id: 's17', firstName: 'Darth', lastName: 'Malgus', academyId: 'sith' },
+  { id: 's18', firstName: 'Naga', lastName: 'Sadow', academyId: 'sith' },
+  { id: 's19', firstName: 'Exar', lastName: 'Kun', academyId: 'sith' },
+  { id: 's20', firstName: 'Trilla', lastName: 'Suduri', academyId: 'sith' },
+
+  // --- Imperial Academy, Carida ---
+  { id: 's21', firstName: 'Ciena', lastName: 'Ree', academyId: 'empire' },
+  { id: 's22', firstName: 'Thane', lastName: 'Kyrell', academyId: 'empire' },
+  { id: 's23', firstName: 'Iden', lastName: 'Versio', academyId: 'empire' },
+  { id: 's24', firstName: 'Gideon', lastName: 'Hask', academyId: 'empire' },
+  { id: 's25', firstName: 'Del', lastName: 'Meeko', academyId: 'empire' },
+  { id: 's26', firstName: 'Alexsandr', lastName: 'Kallus', academyId: 'empire' },
+  { id: 's27', firstName: 'Firmus', lastName: 'Piett', academyId: 'empire' },
+  { id: 's28', firstName: 'Maximilian', lastName: 'Veers', academyId: 'empire' },
+  { id: 's29', firstName: 'Juno', lastName: 'Eclipse', academyId: 'empire' },
+  { id: 's30', firstName: 'Rae', lastName: 'Sloane', academyId: 'empire' },
+
+  // --- Alliance Base, Yavin IV ---
+  { id: 's31', firstName: 'Wedge', lastName: 'Antilles', academyId: 'rebels' },
+  { id: 's32', firstName: 'Hera', lastName: 'Syndulla', academyId: 'rebels' },
+  { id: 's33', firstName: 'Sabine', lastName: 'Wren', academyId: 'rebels' },
+  { id: 's34', firstName: 'Jyn', lastName: 'Erso', academyId: 'rebels' },
+  { id: 's35', firstName: 'Cassian', lastName: 'Andor', academyId: 'rebels' },
+  { id: 's36', firstName: 'Bodhi', lastName: 'Rook', academyId: 'rebels' },
+  { id: 's37', firstName: 'Biggs', lastName: 'Darklighter', academyId: 'rebels' },
+  { id: 's38', firstName: 'Garazeb', lastName: 'Orrelios', academyId: 'rebels' },
+  { id: 's39', firstName: 'Kes', lastName: 'Dameron', academyId: 'rebels' },
+  // An accent in the last name: `toUsername` turns it into `sabe`.
+  { id: 's40', firstName: 'Elana', lastName: 'Sabé', academyId: 'rebels' },
+] as const satisfies readonly {
+  id: string
+  firstName: string
+  lastName: string
+  academyId: AcademyId
+}[]
 
 export const STUDENTS = ROSTER.map<Student>((person, index) => ({
   ...person,
   role: 'student',
   // 2400001, 2400002, ... - padStart pads with zeros on the left.
   matriculationNumber: `24${String(index + 1).padStart(5, '0')}`,
 }))
```

</details>

<details open><summary><code>src/data/subjects.ts</code> — changed</summary>

```diff
 import type { Subject } from '@/types/domain'
 
 /**
- * Six subjects across four semesters.
+ * Six subjects per academy, spread across four semesters.
  *
  * `satisfies` instead of `: readonly Subject[]`: the compiler checks the
  * structure against `Subject`, but keeps the narrow literal types.
  */
 export const SUBJECTS = [
-  { id: 'f01', name: 'Force Control', shortName: 'MK', semester: 1, ects: 6 },
-  { id: 'f02', name: 'Lightsaber Forms I', shortName: 'LSF1', semester: 1, ects: 6 },
-  { id: 'f03', name: 'Meditation and Mindfulness', shortName: 'MED', semester: 2, ects: 4 },
-  { id: 'f04', name: 'History of the Order', shortName: 'GDO', semester: 2, ects: 4 },
-  { id: 'f05', name: 'Galactic Diplomacy', shortName: 'DIP', semester: 3, ects: 5 },
-  { id: 'f06', name: 'Mind Influence', shortName: 'GED', semester: 4, ects: 5 },
+  // --- Jedi Temple, Coruscant ---
+  { id: 'f01', name: 'Force Control', shortName: 'MK', semester: 1, ects: 6, academyId: 'jedi' },
+  {
+    id: 'f02',
+    name: 'Lightsaber Forms I',
+    shortName: 'LSF1',
+    semester: 1,
+    ects: 6,
+    academyId: 'jedi',
+  },
+  {
+    id: 'f03',
+    name: 'Meditation and Mindfulness',
+    shortName: 'MED',
+    semester: 2,
+    ects: 4,
+    academyId: 'jedi',
+  },
+  {
+    id: 'f04',
+    name: 'History of the Order',
+    shortName: 'GDO',
+    semester: 2,
+    ects: 4,
+    academyId: 'jedi',
+  },
+  {
+    id: 'f05',
+    name: 'Galactic Diplomacy',
+    shortName: 'DIP',
+    semester: 3,
+    ects: 5,
+    academyId: 'jedi',
+  },
+  { id: 'f06', name: 'Mind Influence', shortName: 'GED', semester: 4, ects: 5, academyId: 'jedi' },
+
+  // --- Sith Academy, Korriban ---
+  {
+    id: 'f07',
+    name: 'Mastery of Anger',
+    shortName: 'BDZ',
+    semester: 1,
+    ects: 6,
+    academyId: 'sith',
+  },
+  {
+    id: 'f08',
+    name: 'Ancient Sith Language',
+    shortName: 'SPR',
+    semester: 1,
+    ects: 4,
+    academyId: 'sith',
+  },
+  {
+    id: 'f09',
+    name: 'Combat Form Juyo',
+    shortName: 'JUY',
+    semester: 2,
+    ects: 6,
+    academyId: 'sith',
+  },
+  { id: 'f10', name: 'The Rule of Two', shortName: 'RDZ', semester: 2, ects: 4, academyId: 'sith' },
+  { id: 'f11', name: 'Sith Alchemy', shortName: 'ALC', semester: 3, ects: 6, academyId: 'sith' },
+  {
+    id: 'f12',
+    name: 'Influence and Persuasion',
+    shortName: 'EIN',
+    semester: 4,
+    ects: 5,
+    academyId: 'sith',
+  },
+
+  // --- Imperial Academy, Carida ---
+  { id: 'f13', name: 'Drill Duty', shortName: 'EXD', semester: 1, ects: 4, academyId: 'empire' },
+  {
+    id: 'f14',
+    name: 'Imperial Doctrine',
+    shortName: 'DOK',
+    semester: 1,
+    ects: 4,
+    academyId: 'empire',
+  },
+  {
+    id: 'f15',
+    name: 'TIE Basic Training',
+    shortName: 'TIE',
+    semester: 2,
+    ects: 6,
+    academyId: 'empire',
+  },
+  {
+    id: 'f16',
+    name: 'Signals and Intelligence',
+    shortName: 'NAW',
+    semester: 2,
+    ects: 5,
+    academyId: 'empire',
+  },
+  { id: 'f17', name: 'Fleet Tactics', shortName: 'FLT', semester: 3, ects: 6, academyId: 'empire' },
+  {
+    id: 'f18',
+    name: 'Star Destroyer Systems',
+    shortName: 'SZS',
+    semester: 4,
+    ects: 6,
+    academyId: 'empire',
+  },
+
+  // --- Alliance Base, Yavin IV ---
+  {
+    id: 'f19',
+    name: 'Astromech Maintenance',
+    shortName: 'AMW',
+    semester: 1,
+    ects: 5,
+    academyId: 'rebels',
+  },
+  { id: 'f20', name: 'Base Defence', shortName: 'BVT', semester: 1, ects: 4, academyId: 'rebels' },
+  {
+    id: 'f21',
+    name: 'X-wing Flight Training',
+    shortName: 'XFK',
+    semester: 2,
+    ects: 6,
+    academyId: 'rebels',
+  },
+  {
+    id: 'f22',
+    name: 'Field Comms and Encryption',
+    shortName: 'FFV',
+    semester: 2,
+    ects: 5,
+    academyId: 'rebels',
+  },
+  {
+    id: 'f23',
+    name: 'Navigation off the Lanes',
+    shortName: 'NAV',
+    semester: 3,
+    ects: 5,
+    academyId: 'rebels',
+  },
+  {
+    id: 'f24',
+    name: 'Field First Aid',
+    shortName: 'EHF',
+    semester: 4,
+    ects: 4,
+    academyId: 'rebels',
+  },
 ] as const satisfies readonly Subject[]
```

</details>

<details><summary><code>src/lib/collection.ts</code> — new</summary>

```ts
import type { Identifiable } from '@/types/domain'

/**
 * A generic, immutable collection of objects with an ID.
 *
 * `<T extends Identifiable>` is a *constraint*: T may be anything as long as
 * it has an `id: string`. That's exactly why `byId()` below may access
 * `item.id` - without the constraint the compiler wouldn't know the field
 * exists.
 *
 * The class is deliberately immutable: every filter/sort operation returns a
 * *new* collection. That rules out a whole class of bugs where shared arrays
 * get changed under each other's feet.
 */
export class Collection<T extends Identifiable> implements Iterable<T> {
  readonly #items: readonly T[]
  readonly #byId: ReadonlyMap<string, T>

  constructor(items: readonly T[]) {
    this.#items = items
    this.#byId = new Map(items.map((item) => [item.id, item]))
  }

  get size(): number {
    return this.#items.length
  }

  /** All elements as an array - e.g. for `v-for`. */
  all(): readonly T[] {
    return this.#items
  }

  /** Lookup in O(1) through the internal map. `undefined` if the ID doesn't exist. */
  byId(id: string): T | undefined {
    return this.#byId.get(id)
  }

  /**
   * Like `byId`, but throws instead of returning `undefined`.
   * Use it where a missing ID would be a programming error - then the calling
   * code doesn't have to check for `undefined`.
   */
  require(id: string): T {
    const item = this.#byId.get(id)
    if (item === undefined) {
      throw new Error(`No entry with the ID "${id}".`)
    }
    return item
  }

  has(id: string): boolean {
    return this.#byId.has(id)
  }

  find(predicate: (item: T) => boolean): T | undefined {
    return this.#items.find(predicate)
  }

  filter(predicate: (item: T) => boolean): Collection<T> {
    return new Collection(this.#items.filter(predicate))
  }

  /**
   * `map` deliberately returns an array, NOT a collection: the result (e.g.
   * an array of strings) generally has no `id` field any more and would break
   * the constraint. `<R>` is a second, independent type parameter - this time
   * on the method only, not on the class.
   */
  map<R>(fn: (item: T, index: number) => R): R[] {
    return this.#items.map(fn)
  }

  /** Stable sort by a derived key. */
  sortBy(select: (item: T) => string | number): Collection<T> {
    const sorted = [...this.#items].sort((a, b) => {
      const left = select(a)
      const right = select(b)
      if (typeof left === 'string' && typeof right === 'string') {
        return left.localeCompare(right, 'en')
      }
      return Number(left) - Number(right)
    })
    return new Collection(sorted)
  }

  /** Makes `for (const x of collection)` and `[...collection]` possible. */
  [Symbol.iterator](): Iterator<T> {
    return this.#items[Symbol.iterator]()
  }
}
```

</details>

<details open><summary><code>src/stores/auth.ts</code> — changed</summary>

```diff
 import { computed, ref } from 'vue'
 import { defineStore } from 'pinia'
-import { users } from '@/data/seed'
+import { academies, users } from '@/data/seed'
 import { toUsername } from '@/lib/strings'
 import { useLocalStorage } from '@/composables/useLocalStorage'
-import type { User } from '@/types/domain'
+import type { Academy, User } from '@/types/domain'
 
 const SESSION_KEY = 'gradebook.session'
 
 /**
  * Setup store: the function is shaped like a `<script setup>`.
  * `ref` -> state, `computed` -> getters, plain functions -> actions.
  * Whatever you return at the end is visible from outside.
  *
  * CAUTION - this is NOT real authentication. Username and password are both
  * the last name, and the check runs in the browser. A learning exercise; real
  * sign-in happens server-side against hashed passwords.
  */
 export const useAuthStore = defineStore('auth', () => {
   /** Only the ID gets persisted, not the whole user object. */
   const currentUserId = useLocalStorage<string | null>(SESSION_KEY, null)
   const error = ref<string | null>(null)
 
   /**
    * The user object is read fresh from the master data on every access.
    * Storing it would create a second source of truth that goes stale after
    * the next data change.
    */
   const currentUser = computed<User | null>(() => {
     if (currentUserId.value === null) return null
-    return users.find((user) => user.id === currentUserId.value) ?? null
+    return users.byId(currentUserId.value) ?? null
   })
 
+  /**
+   * The signed-in user's academy - the app's pivot point.
+   *
+   * Everything else follows from it: which subjects are visible, who shows up
+   * in the comparison, how grades are labelled, and (chapter 18) which design
+   * applies. Hence derived and not stored: one source of truth.
+   */
+  const academy = computed<Academy | null>(() => {
+    const user = currentUser.value
+    return user === null ? null : (academies.byId(user.academyId) ?? null)
+  })
+
   const isAuthenticated = computed(() => currentUser.value !== null)
   const role = computed(() => currentUser.value?.role ?? null)
   const isLecturer = computed(() => role.value === 'lecturer')
   const isStudent = computed(() => role.value === 'student')
 
   /**
    * Sign-in. Returns `true` on success; on failure the message is in `error`.
    * Deliberately no `throw`: a wrong password is a normal outcome, not an
    * exceptional one.
    */
   function login(username: string, password: string): boolean {
     const normalized = toUsername(username)
 
     const match = users.find((user) => toUsername(user.lastName) === normalized)
 
     // The same message for an unknown user: don't reveal which part was wrong.
     // (With real sign-in that's a security principle.)
     if (match === undefined || toUsername(password) !== normalized) {
       error.value = 'Username or password is incorrect.'
       return false
     }
 
     currentUserId.value = match.id
     error.value = null
     return true
   }
 
   function logout(): void {
     currentUserId.value = null
     error.value = null
   }
 
   function clearError(): void {
     error.value = null
   }
 
   return {
     currentUserId,
     currentUser,
+    academy,
     error,
     isAuthenticated,
     role,
     isLecturer,
     isStudent,
     login,
     logout,
     clearError,
   }
 })
```

</details>

<details open><summary><code>src/stores/grades.ts</code> — changed</summary>

```diff
 import { computed } from 'vue'
 import { defineStore } from 'pinia'
-import { createGradeBook, students, subjects } from '@/data/seed'
+import { createGradeBook, studentsOf, subjects, subjectsOf } from '@/data/seed'
 import { isGrade } from '@/lib/grades'
 import { useLocalStorage } from '@/composables/useLocalStorage'
-import type { Grade, GradeBook, StudentId, Subject, SubjectId } from '@/types/domain'
+import type {
+  AcademyId,
+  Grade,
+  GradeBook,
+  Student,
+  StudentId,
+  Subject,
+  SubjectId,
+} from '@/types/domain'
 
 const GRADES_KEY = 'gradebook.grades'
 
 /** One grade per subject - the view a trainee has of themselves. */
 export interface StudentGradeRow {
   subject: Subject
   grade: Grade | null
 }
 
 /**
  * The grade book as shared state: list and form read from the same place,
  * so a save in the form shows up in the list without any syncing by hand.
  */
 export const useGradesStore = defineStore('grades', () => {
   /**
    * The grade book, mirrored into localStorage. The third parameter merges
    * stored data with the current seed: add a subject later and it's missing
    * from old stored states - without the merge `book.value['f07']` would be
    * `undefined` and the view would run into an error.
    */
   const book = useLocalStorage<GradeBook>(GRADES_KEY, createGradeBook(), mergeWithSeed)
 
-  /** All grades of a subject, in roster order. */
+  /**
+   * The trainees who belong to a subject.
+   *
+   * Exactly one place that says "which subject belongs to which academy" -
+   * every access function below goes through here. An unknown subject (e.g. a
+   * made-up ID in the URL) yields an empty list instead of a crash.
+   */
+  function rosterFor(subjectId: SubjectId): readonly Student[] {
+    const subject = subjects.byId(subjectId)
+    return subject === undefined ? [] : studentsOf(subject.academyId)
+  }
+
+  /**
+   * All grades of a subject, in the roster order of THIS academy. `rosterFor`
+   * returns only the own academy - so the comparison never contains grades
+   * from a foreign training path.
+   */
   function gradesForSubject(subjectId: SubjectId): (Grade | null)[] {
     const row = book.value[subjectId] ?? {}
-    return students.map((student) => row[student.id] ?? null)
+    return rosterFor(subjectId).map((student) => row[student.id] ?? null)
   }
 
   /** The same data as an object - for the draft in the form. */
   function gradeMapForSubject(subjectId: SubjectId): Record<StudentId, Grade | null> {
     const row = book.value[subjectId] ?? {}
     // A shallow copy: the caller must not mutate the store by accident.
     // Without it, every keystroke in the form would land in the store
     // directly - and "discard" would be impossible.
-    return Object.fromEntries(students.map((student) => [student.id, row[student.id] ?? null]))
+    return Object.fromEntries(
+      rosterFor(subjectId).map((student) => [student.id, row[student.id] ?? null]),
+    )
   }
 
-  /** Every subject with this trainee's grade. */
-  function gradesForStudent(studentId: StudentId): StudentGradeRow[] {
-    return subjects.map((subject) => ({
+  /** Every subject of the trainee's own academy, with their grade. */
+  function gradesForStudent(studentId: StudentId, academyId: AcademyId): StudentGradeRow[] {
+    return subjectsOf(academyId).map((subject) => ({
       subject,
       grade: book.value[subject.id]?.[studentId] ?? null,
     }))
   }
 
   function gradeOf(subjectId: SubjectId, studentId: StudentId): Grade | null {
     return book.value[subjectId]?.[studentId] ?? null
   }
 
   /**
    * Takes over a complete draft for one subject.
    *
    * Deliberately *one* call instead of many single setters: the form works on
    * a local draft and commits only on save. Exactly one write - and from
    * chapter 12 on, exactly one localStorage write.
    */
   function saveSubject(subjectId: SubjectId, draft: Record<StudentId, Grade | null>): void {
     const row: Record<StudentId, Grade | null> = {}
 
-    for (const student of students) {
+    for (const student of rosterFor(subjectId)) {
       const value = draft[student.id]
       // Whatever the form put in there: only a valid grade gets in.
       row[student.id] = isGrade(value) ? value : null
     }
 
     book.value = { ...book.value, [subjectId]: row }
   }
 
   /** Back to the shipped state. */
   function resetAll(): void {
     book.value = createGradeBook()
   }
 
   /** Subject ID -> number of grades already assigned. For the progress column. */
   const gradedCountBySubject = computed<Record<SubjectId, number>>(() =>
     Object.fromEntries(
       subjects.map((subject) => [
         subject.id,
         gradesForSubject(subject.id).filter((grade) => grade !== null).length,
       ]),
     ),
   )
 
+  /** How many trainees an academy has - the denominator of the progress column. */
+  function studentCountOf(academyId: AcademyId): number {
+    return studentsOf(academyId).length
+  }
+
   return {
     book,
+    rosterFor,
+    studentCountOf,
     gradedCountBySubject,
     gradesForSubject,
     gradeMapForSubject,
     gradesForStudent,
     gradeOf,
     saveSubject,
     resetAll,
   }
 })
 
 /**
  * Merges stored data with the current seed.
  * The seed provides the structure (which subjects, which students), the
  * stored state provides the values - and only if they are valid.
  */
 function mergeWithSeed(raw: unknown, fallback: GradeBook): GradeBook {
   if (typeof raw !== 'object' || raw === null) return fallback
 
   const stored = raw as Record<string, unknown>
   const merged: GradeBook = {}
 
   for (const [subjectId, seedRow] of Object.entries(fallback)) {
     const storedRow = stored[subjectId]
     if (typeof storedRow !== 'object' || storedRow === null) {
       merged[subjectId] = { ...seedRow }
       continue
     }
 
     const row: Record<StudentId, Grade | null> = {}
     for (const studentId of Object.keys(seedRow)) {
       // "Key missing" and "value is null" are two different things: a missing
       // key means the person is new -> seed value. A stored null means the
       // grade was cleared on purpose -> null stays null.
       if (!Object.hasOwn(storedRow, studentId)) {
         row[studentId] = seedRow[studentId] ?? null
         continue
       }
       const value = (storedRow as Record<string, unknown>)[studentId]
       row[studentId] = isGrade(value) ? value : null
     }
     merged[subjectId] = row
   }
 
   return merged
 }
```

</details>

<details open><summary><code>src/types/domain.ts</code> — changed</summary>

```diff
 /**
  * The application's domain model.
  *
  * Deliberately free of Vue: only types here, no reactivity. That keeps the
  * domain testable without a framework - and you could swap in a real backend
  * later without touching the views.
  */
 
 /** There are exactly two roles. A union, not a string - a typo fails at compile time. */
 export type Role = 'lecturer' | 'student'
 
-/** Anything with a stable ID. */
+/**
+ * Four training paths. A union instead of `string` here too: that forces every
+ * mapping (color palette, crest, labels) to be complete, or the compiler
+ * complains.
+ */
+export type AcademyId = 'jedi' | 'sith' | 'empire' | 'rebels'
+
+/** Anything with a stable ID can go into a `Collection<T>` (see lib/collection.ts). */
 export interface Identifiable {
   readonly id: string
 }
 
 /**
  * The complete range of a grade lives in the type system, not in if-cascades.
  * `const g: Grade = 6` is a compile error.
  */
 export type Grade = 1 | 2 | 3 | 4 | 5
 
 /** All valid grades as a runtime value - for loops and charts. */
 export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]
 
+/**
+ * An academy is more than a label: it decides who sees whom.
+ *
+ * Everything worded is a data field here, not an `if` in a view. Adding an
+ * academy means adding an entry - not touching a component.
+ */
+export interface Academy extends Identifiable {
+  readonly id: AcademyId
+  /** Full name, e.g. "Sith Academy, Korriban". */
+  readonly name: string
+  /** Short form for the navigation. */
+  readonly shortName: string
+  readonly motto: string
+  /** What instructors are called here: "Grand Master", "Dark Lord", ... */
+  readonly lecturerLabel: string
+  /** Singular for trainees: "Padawan", "Acolyte", "Cadet", "Recruit". */
+  readonly studentLabel: string
+  readonly studentPlural: string
+  /** What a subject is called here: "Path", "Teaching", "Course", "Class". */
+  readonly subjectLabel: string
+  /** Grade labels in the academy's tone. Complete, or it's a compile error. */
+  readonly gradeLabels: Record<Grade, string>
+}
+
 export interface Person extends Identifiable {
   readonly firstName: string
   readonly lastName: string
+  /** Ties the person to exactly one training path. */
+  readonly academyId: AcademyId
 }
 
 export interface Student extends Person {
   readonly role: 'student'
   readonly matriculationNumber: string
 }
 
 export interface Lecturer extends Person {
   readonly role: 'lecturer'
   readonly academicTitle: string
 }
 
 /**
  * Discriminated union: the shared field `role` with literal types lets
  * TypeScript narrow to `Student` after `if (user.role === 'student')`.
  */
 export type User = Student | Lecturer
 
 export interface Subject extends Identifiable {
   readonly name: string
   /** An identifier like a module number. */
   readonly shortName: string
   readonly semester: number
   readonly ects: number
+  /** A subject belongs to exactly one academy - everything else follows from that. */
+  readonly academyId: AcademyId
 }
 
 export type SubjectId = string
 export type StudentId = string
 
 /**
  * The grade matrix: subject -> trainee -> grade.
+ *
+ * Deliberately WITHOUT an academy level. The subject already determines the
+ * academy, and a person belongs to exactly one - a third level of nesting
+ * would be redundant and would have to be kept consistent on every change.
  *
  * `null` means "not assessed yet". Deliberately not `undefined` (that would be
  * indistinguishable from "key missing") and deliberately not `0` (that would be
  * a value you can accidentally do arithmetic with).
  */
 export type GradeBook = Record<SubjectId, Record<StudentId, Grade | null>>
 
 /** Type guard: narrows `User` to `Student`. */
 export function isStudent(user: User): user is Student {
   return user.role === 'student'
 }
 
 /** Type guard: narrows `User` to `Lecturer`. */
 export function isLecturer(user: User): user is Lecturer {
   return user.role === 'lecturer'
 }
```

</details>

<details open><summary><code>src/views/lecturer/GradeEntryView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed, ref, watch } from 'vue'
 import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
-import { students, subjects } from '@/data/seed'
+import { storeToRefs } from 'pinia'
+import { studentsOf, subjects } from '@/data/seed'
+import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { formatAverage } from '@/lib/grades'
 import { GRADES, type Grade, type StudentId } from '@/types/domain'
 import { useGradeStats } from '@/composables/useGradeStats'
 import { useRandomGrades } from '@/composables/useRandomGrades'
 import GradeInput from '@/components/GradeInput.vue'
 import StatTile from '@/components/StatTile.vue'
 
 // Comes from the route (`props: true` in the router).
 const props = defineProps<{ subjectId: string }>()
 
+const auth = useAuthStore()
+const { academy } = storeToRefs(auth)
 const gradesStore = useGradesStore()
 const { randomGradesFor } = useRandomGrades()
 
 /**
- * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
- * must not crash the view. `undefined` means: no such subject.
+ * The subject - but only if it belongs to your own academy.
+ *
+ * `subjects.byId` finds ANY subject, a foreign academy's too. The subjectId
+ * comes from the URL and is freely chosen; without this check a recruit could
+ * open the Sith comparison through the address bar. A foreign subject is
+ * therefore treated like one that doesn't exist.
  */
-const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))
+const subject = computed(() => {
+  const found = subjects.byId(props.subjectId)
+  if (found === undefined || academy.value === null) return undefined
+  return found.academyId === academy.value.id ? found : undefined
+})
 
 /**
+ * The trainees of THIS subject - those of the academy it belongs to. A
+ * `computed`, not a constant array as before: the list depends on the subject.
+ */
+const roster = computed(() =>
+  subject.value === undefined ? [] : studentsOf(subject.value.academyId),
+)
+
+/**
  * The draft is a LOCAL copy, not store state. Typing changes only the draft;
  * "Save" writes it into the store in one go.
  */
 const draft = ref<Record<StudentId, Grade | null>>({})
 const savedAt = ref<Date | null>(null)
 
 function loadDraft() {
   draft.value = gradesStore.gradeMapForSubject(props.subjectId)
   savedAt.value = null
 }
 
 // `immediate: true` runs the watcher once right away - so the draft is filled
 // on the first render. Without the watcher, switching from f02 to f03 would
 // keep the old draft: the route changes, but Vue reuses the component.
 watch(() => props.subjectId, loadDraft, { immediate: true })
 
 /** Grades in roster order - the input for the metrics. */
-const draftGrades = computed(() => students.map((student) => draft.value[student.id] ?? null))
+const draftGrades = computed(() => roster.value.map((student) => draft.value[student.id] ?? null))
 
 // The metrics follow the DRAFT, not the store: they update as you type.
 const stats = useGradeStats(draftGrades)
 
 /** Does the draft differ from the saved state? Derived, never maintained. */
 const isDirty = computed(() =>
-  students.some(
+  roster.value.some(
     (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
   ),
 )
 
 function fillRandom() {
   // One new object instead of ten single assignments: one assignment, one
   // render. And it fills the draft, not the store - you see the result first.
-  draft.value = randomGradesFor(students.map((student) => student.id))
+  draft.value = randomGradesFor(roster.value.map((student) => student.id))
 }
 
 function clearAll() {
-  draft.value = Object.fromEntries(students.map((student) => [student.id, null]))
+  draft.value = Object.fromEntries(roster.value.map((student) => [student.id, null]))
 }
 
 function save() {
   gradesStore.saveSubject(props.subjectId, draft.value)
   savedAt.value = new Date()
 }
 
 /**
  * Protection against losing data by accident. These guards are attached to
  * *this component* - they disappear along with it. Two of them, because the
  * draft can get lost in two ways: leaving the view, or staying in it while the
  * URL switches to another subject (the browser history can do that).
  */
 function confirmDiscard() {
   if (!isDirty.value) return true
   return window.confirm('There are unsaved assessments. Leave the page anyway?')
 }
 
 onBeforeRouteLeave(confirmDiscard)
 onBeforeRouteUpdate(confirmDiscard)
 </script>
 
 <template>
   <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white p-8">
     <p class="font-medium">Subject not found</p>
     <p class="mt-1 text-sm text-slate-500">There is nothing here with the ID «{{ subjectId }}».</p>
     <RouterLink
       :to="{ name: 'lecturer-subjects' }"
       class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
     >
       Back to the overview
     </RouterLink>
   </div>
 
   <div v-else class="space-y-6">
     <div>
       <RouterLink
         :to="{ name: 'lecturer-subjects' }"
         class="text-sm text-slate-500 hover:underline"
       >
         ← All subjects
       </RouterLink>
       <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
       <p class="text-sm text-slate-500">
         {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
       </p>
     </div>
 
     <div class="grid gap-4 sm:grid-cols-3">
       <StatTile label="Assessed" :value="`${stats.count.value} / ${stats.total.value}`" />
       <StatTile label="Average" :value="formatAverage(stats.average.value)" />
       <StatTile
         label="Passed"
         :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
       />
     </div>
 
     <div class="flex flex-wrap items-center gap-2">
       <button
         type="button"
         class="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
         @click="fillRandom"
       >
         Fill at random
       </button>
       <button
         type="button"
         class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
         @click="clearAll"
       >
         Clear
       </button>
       <button
         type="button"
         class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200 disabled:opacity-50"
         :disabled="!isDirty"
         @click="loadDraft"
       >
         Discard
       </button>
       <button
         type="button"
         class="rounded bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
         :disabled="!isDirty"
         @click="save"
       >
         Save
       </button>
     </div>
 
     <p v-if="isDirty" class="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
       Unsaved changes.
     </p>
     <p v-else-if="savedAt" class="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
       Saved at {{ savedAt.toLocaleTimeString() }}.
     </p>
 
     <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
       <li
-        v-for="student in students"
+        v-for="student in roster"
         :key="student.id"
         class="flex items-center justify-between px-4 py-2"
       >
         <span>
           {{ student.lastName }}, {{ student.firstName }}
           <span class="ml-2 text-xs text-slate-400 tabular-nums">
             {{ student.matriculationNumber }}
           </span>
         </span>
         <!--
           `v-model` written out in its two halves. The reason is the type:
           draft[id] may be `undefined` according to TypeScript
           (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`. With
           the two halves the value can be normalised on the way in. v-model is
           exactly this shorthand.
         -->
         <GradeInput
           :model-value="draft[student.id] ?? null"
           :label="`Assessment for ${student.firstName} ${student.lastName}`"
           @update:model-value="(value) => (draft[student.id] = value)"
         />
       </li>
     </ul>
 
     <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
       <span v-for="grade in GRADES" :key="grade">
         {{ grade }}: {{ stats.distribution.value[grade] }}×
       </span>
     </p>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/lecturer/SubjectListView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { RouterLink } from 'vue-router'
 import { storeToRefs } from 'pinia'
-import { students, subjects } from '@/data/seed'
+import { subjectsOf } from '@/data/seed'
+import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { average, formatAverage } from '@/lib/grades'
 import StatTile from '@/components/StatTile.vue'
 
+const auth = useAuthStore()
 const gradesStore = useGradesStore()
+const { academy } = storeToRefs(auth)
 const { gradedCountBySubject } = storeToRefs(gradesStore)
 
+/** Only your own academy's subjects - the separation happens here. */
+const ownSubjects = computed(() => (academy.value === null ? [] : subjectsOf(academy.value.id)))
+
+const studentCount = computed(() =>
+  academy.value === null ? 0 : gradesStore.studentCountOf(academy.value.id),
+)
+
 /**
  * A row is more than a subject: it carries progress and average along with
  * it. That enrichment belongs in a `computed`, not in the template - there it
  * would run again on every render.
  */
 const rows = computed(() =>
-  subjects.map((subject) => {
+  ownSubjects.value.map((subject) => {
     const graded = gradedCountBySubject.value[subject.id] ?? 0
 
     return {
       subject,
       graded,
-      isComplete: graded === students.length,
+      isComplete: graded === studentCount.value,
       average: average(gradesStore.gradesForSubject(subject.id)),
     }
   }),
 )
 
 const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
 const totalAverage = computed(() =>
-  average(subjects.flatMap((subject) => gradesStore.gradesForSubject(subject.id))),
+  average(ownSubjects.value.flatMap((subject) => gradesStore.gradesForSubject(subject.id))),
 )
 </script>
 
 <template>
-  <div class="space-y-6">
+  <div v-if="academy" class="space-y-6">
+    <div>
+      <h2 class="text-2xl font-semibold">{{ academy.name }}</h2>
+      <p class="text-sm text-slate-500 italic">“{{ academy.motto }}”</p>
+    </div>
+
     <div class="grid gap-4 sm:grid-cols-3">
-      <StatTile label="Subjects" :value="String(subjects.length)" />
+      <!-- `+ 's'` is a naive plural. Watch what it does to "Class" - chapter 21 fixes it. -->
+      <StatTile :label="`${academy.subjectLabel}s`" :value="String(ownSubjects.length)" />
       <StatTile
         label="Open"
         :value="String(openCount)"
         :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
       />
       <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
     </div>
 
     <table class="w-full text-left text-sm">
       <thead class="border-b border-slate-300 text-slate-500">
         <tr>
-          <th class="py-2 pr-4 font-medium">Subject</th>
+          <th class="py-2 pr-4 font-medium">{{ academy.subjectLabel }}</th>
           <th class="py-2 pr-4 font-medium">Semester</th>
           <th class="py-2 pr-4 font-medium">Progress</th>
           <th class="py-2 pr-4 text-right font-medium">Ø</th>
           <th class="py-2"></th>
         </tr>
       </thead>
       <tbody class="divide-y divide-slate-200">
         <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-100">
           <td class="py-3 pr-4">
             <div class="font-medium">{{ row.subject.name }}</div>
             <div class="text-xs text-slate-500">
               {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
             </div>
           </td>
           <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
           <td
             class="py-3 pr-4 tabular-nums"
             :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
           >
-            {{ row.graded }} / {{ students.length }}
+            {{ row.graded }} / {{ studentCount }}
           </td>
           <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
           <td class="py-3 text-right">
             <!-- A named route with params - no URL strings glued together by hand. -->
             <RouterLink
               :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }"
               class="font-medium text-sky-700 hover:underline"
             >
               {{ row.isComplete ? 'Edit' : 'Assess' }}
             </RouterLink>
           </td>
         </tr>
       </tbody>
     </table>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/student/DashboardView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { RouterLink } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { useGradeStats } from '@/composables/useGradeStats'
 import { formatAverage, gradeLabel } from '@/lib/grades'
 import EmptyState from '@/components/EmptyState.vue'
 import GradeBadge from '@/components/GradeBadge.vue'
 import StatTile from '@/components/StatTile.vue'
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
-const { currentUser } = storeToRefs(auth)
+const { currentUser, academy } = storeToRefs(auth)
 
 /**
  * Every subject with your own grade. The person comes from the store, NOT
  * from the URL: with /student/grades/:studentId a foreign ID in the address
  * bar could read someone else's grades.
  *
  * `currentUser` can be `null` in theory - the route guard rules that out in
  * practice, but the compiler doesn't know that, so the case is handled.
  */
 const rows = computed(() => {
   const user = currentUser.value
   if (user === null) return []
-  return gradesStore.gradesForStudent(user.id)
+  // The academy comes from the user themselves - so a Padawan never sees an
+  // Imperial subject, whatever is in the URL.
+  return gradesStore.gradesForStudent(user.id, user.academyId)
 })
 
 const ownGrades = computed(() => rows.value.map((row) => row.grade))
 const stats = useGradeStats(ownGrades)
 </script>
 
 <template>
   <div class="space-y-6">
-    <h2 v-if="currentUser" class="text-2xl font-semibold">Hello {{ currentUser.firstName }}</h2>
+    <div v-if="currentUser && academy">
+      <h2 class="text-2xl font-semibold">Hello {{ currentUser.firstName }}</h2>
+      <p class="text-sm text-slate-500">{{ academy.studentLabel }} · {{ academy.name }}</p>
+    </div>
 
     <div class="grid gap-4 sm:grid-cols-3">
       <StatTile
         label="Average"
         :value="formatAverage(stats.average.value)"
-        hint="across all assessed subjects"
+        :hint="`across all assessed ${academy?.subjectLabel ?? 'subject'}s`"
       />
-      <StatTile label="Assessed subjects" :value="`${stats.count.value} / ${stats.total.value}`" />
       <StatTile
+        :label="`Assessed ${academy?.subjectLabel ?? 'subject'}s`"
+        :value="`${stats.count.value} / ${stats.total.value}`"
+      />
+      <StatTile
         label="Passed"
         :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
       />
     </div>
 
     <div class="rounded-lg border border-slate-200 bg-white">
       <!-- An empty table looks like a bug. Say what's going on instead. -->
       <EmptyState
         v-if="stats.isEmpty.value"
         title="No assessments yet"
-        description="Once your instructor records something, it shows up here."
+        :description="`Once your ${academy?.lecturerLabel ?? 'instructor'} records something, it shows up here.`"
       />
 
       <table v-else class="w-full text-left text-sm">
         <thead class="border-b border-slate-300 text-slate-500">
           <tr>
-            <th class="px-4 py-2 font-medium">Subject</th>
+            <th class="px-4 py-2 font-medium">{{ academy?.subjectLabel }}</th>
             <th class="px-4 py-2 font-medium">Semester</th>
             <th class="px-4 py-2 font-medium">Grade</th>
             <th class="px-4 py-2 font-medium">Rating</th>
             <th class="px-4 py-2"><span class="sr-only">Action</span></th>
           </tr>
         </thead>
         <tbody class="divide-y divide-slate-200">
           <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
             <td class="px-4 py-3">
               <div class="font-medium">{{ row.subject.name }}</div>
               <div class="text-xs text-slate-500">
                 {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
               </div>
             </td>
             <td class="px-4 py-3 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
             <td class="px-4 py-3"><GradeBadge :grade="row.grade" /></td>
             <td class="px-4 py-3 text-slate-500">
-              {{ row.grade === null ? 'not assessed yet' : gradeLabel(row.grade) }}
+              {{
+                row.grade === null
+                  ? 'not assessed yet'
+                  : gradeLabel(row.grade, academy?.gradeLabels)
+              }}
             </td>
             <td class="px-4 py-3 text-right">
               <RouterLink
                 :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
                 class="font-medium text-sky-700 hover:underline"
               >
                 Compare
               </RouterLink>
             </td>
           </tr>
         </tbody>
       </table>
     </div>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/student/SubjectMirrorView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { RouterLink } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { subjects } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { useGradeStats } from '@/composables/useGradeStats'
 import { formatAverage, gradeLabel } from '@/lib/grades'
 import EmptyState from '@/components/EmptyState.vue'
 import GradeBadge from '@/components/GradeBadge.vue'
 import GradeDistributionChart from '@/components/GradeDistributionChart.vue'
 import StatTile from '@/components/StatTile.vue'
 
 const props = defineProps<{ subjectId: string }>()
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
-const { currentUser } = storeToRefs(auth)
+const { currentUser, academy } = storeToRefs(auth)
 
-/** The ID comes from the URL - `undefined` means: no such subject. */
-const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))
+/**
+ * The subject - but only if it belongs to your own academy.
+ *
+ * `subjects.byId` finds ANY subject, a foreign academy's too. The subjectId
+ * comes from the URL and is freely chosen; without this check a recruit could
+ * open the Sith comparison through the address bar. A foreign subject is
+ * therefore treated like one that doesn't exist.
+ */
+const subject = computed(() => {
+  const found = subjects.byId(props.subjectId)
+  if (found === undefined || academy.value === null) return undefined
+  return found.academyId === academy.value.id ? found : undefined
+})
 
 /**
  * The comparison contains ONLY the grades - no names, no attribution.
  * What the view never receives, it can't display by accident.
  */
 const classGrades = computed(() => gradesStore.gradesForSubject(props.subjectId))
 const stats = useGradeStats(classGrades)
 
 const ownGrade = computed(() => {
   const user = currentUser.value
   if (user === null) return null
   return gradesStore.gradeOf(props.subjectId, user.id)
 })
 
 /** How many cohort grades are better than your own? That gives the rank. */
 const rank = computed(() => {
   const own = ownGrade.value
   if (own === null) return null
 
   const better = classGrades.value.filter((grade) => grade !== null && grade < own).length
   return { position: better + 1, of: stats.count.value }
 })
 </script>
 
 <template>
   <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white">
     <EmptyState
       title="Subject not found"
       :description="`There is no subject with the ID «${subjectId}».`"
     >
       <RouterLink
         :to="{ name: 'student-dashboard' }"
         class="text-sm font-medium text-sky-700 hover:underline"
       >
         To my assessments
       </RouterLink>
     </EmptyState>
   </div>
 
   <div v-else class="space-y-6">
     <div>
       <RouterLink
         :to="{ name: 'student-dashboard' }"
         class="text-sm text-slate-500 hover:underline"
       >
         ← My assessments
       </RouterLink>
       <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
       <p class="text-sm text-slate-500">
         {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
       </p>
     </div>
 
     <div class="grid gap-4 sm:grid-cols-4">
       <div class="rounded-lg border border-slate-200 bg-white p-4">
         <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">My assessment</p>
         <div class="mt-2 flex items-center gap-3">
           <GradeBadge :grade="ownGrade" highlight />
           <span class="text-sm text-slate-500">
-            {{ ownGrade === null ? 'not assessed yet' : gradeLabel(ownGrade) }}
+            {{
+              ownGrade === null ? 'not assessed yet' : gradeLabel(ownGrade, academy?.gradeLabels)
+            }}
           </span>
         </div>
       </div>
       <StatTile label="Average" :value="formatAverage(stats.average.value)" />
       <StatTile label="Assessed" :value="`${stats.count.value} / ${stats.total.value}`" />
       <StatTile
         label="Rank"
         :value="rank === null ? '–' : `${rank.position} of ${rank.of}`"
         hint="shared on equal grades"
       />
     </div>
 
     <section class="rounded-lg border border-slate-200 bg-white p-6">
       <h3 class="font-semibold">Comparison</h3>
-      <p class="mb-6 text-sm text-slate-500">Distribution of all assessments – anonymous.</p>
+      <p class="mb-6 text-sm text-slate-500">
+        Distribution of all assessments among the {{ academy?.studentPlural ?? 'trainees' }} –
+        anonymous.
+      </p>
 
       <EmptyState
         v-if="stats.isEmpty.value"
         title="Nothing assessed here yet"
         description="The comparison appears once there are assessments."
       />
       <GradeDistributionChart
         v-else
         :distribution="stats.distribution.value"
         :own-grade="ownGrade"
       />
     </section>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-import { ref } from 'vue'
+import { computed, ref } from 'vue'
 import { useRoute, useRouter } from 'vue-router'
 import { storeToRefs } from 'pinia'
-import { accessEntries } from '@/data/seed'
+import { academies, accessEntriesFor } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { homeRouteFor } from '@/router'
+import type { AcademyId } from '@/types/domain'
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
 const router = useRouter()
 const route = useRoute()
 
 // storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
 // value once, and the connection to the store is gone.
 const { error } = storeToRefs(auth)
 
 const username = ref('')
 const password = ref('')
 const accountsOpen = ref(false)
 
-const accounts = accessEntries()
+/** Which academy the accounts list shows. Chapter 18 also switches the design with it. */
+const selectedAcademyId = ref<AcademyId>('jedi')
+const selectedAcademy = computed(() => academies.require(selectedAcademyId.value))
 
+// A computed, not a constant: picking another academy recomputes the list.
+const accounts = computed(() => accessEntriesFor(selectedAcademyId.value))
+
 function handleSubmit() {
   if (!auth.login(username.value, password.value)) {
     password.value = ''
     return
   }
 
   // `redirect` comes from the guard when someone opened a protected URL
   // directly. It's a query parameter and therefore controlled from outside, so
   // accept only a path within this app. `router.push` never leaves the site,
   // but `window.location` would - and `//example.com` also starts with "/".
   const redirect = route.query.redirect
   if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
     router.push(redirect)
     return
   }
 
   router.push(homeRouteFor(auth.role!))
 }
 
 /** Copies an account from the list into both fields. */
 function pickLogin(login: string) {
   username.value = login
   password.value = login
   auth.clearError()
   accountsOpen.value = false
 }
 
 function resetData() {
   const confirmed = window.confirm(
     'All recorded assessments will be restored to their shipped state. Continue?',
   )
   if (confirmed) gradesStore.resetAll()
 }
 </script>
 
 <template>
-  <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
-    <h2 class="text-xl font-semibold">Sign in</h2>
-    <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>
-
+  <div class="mx-auto max-w-3xl space-y-8">
     <!--
+      Real radio buttons instead of four <button>s: grouping, arrow-key
+      navigation and focus behaviour come from the browser this way. Only the
+      <label> is visible; the input sits next to it as sr-only.
+    -->
+    <fieldset>
+      <legend class="mb-3 w-full text-center text-sm font-medium text-slate-500">
+        Choose an academy
+      </legend>
+
+      <div class="grid gap-3 sm:grid-cols-2">
+        <label
+          v-for="academy in academies.all()"
+          :key="academy.id"
+          class="flex cursor-pointer flex-col rounded-lg border bg-white p-4"
+          :class="
+            selectedAcademyId === academy.id
+              ? 'border-sky-600 ring-1 ring-sky-600'
+              : 'border-slate-200 hover:bg-slate-50'
+          "
+        >
+          <input
+            v-model="selectedAcademyId"
+            type="radio"
+            name="academy"
+            :value="academy.id"
+            class="sr-only"
+          />
+          <span class="font-medium">{{ academy.name }}</span>
+          <span class="mt-0.5 text-xs text-slate-500 italic">“{{ academy.motto }}”</span>
+        </label>
+      </div>
+    </fieldset>
+
+    <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
+      <h2 class="text-xl font-semibold">Sign in</h2>
+      <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>
+
+      <!--
       A real <form> with @submit.prevent instead of a button with @click: only
       then does Enter in a field work, and password managers recognise it.
     -->
-    <form class="mt-4 space-y-4" @submit.prevent="handleSubmit">
-      <label class="block text-sm font-medium">
-        Username
-        <input
-          v-model="username"
-          autocomplete="username"
-          placeholder="e.g. yoda"
-          class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
-          @input="auth.clearError()"
-        />
-      </label>
-      <label class="block text-sm font-medium">
-        Password
-        <input
-          v-model="password"
-          type="password"
-          autocomplete="current-password"
-          class="mt-1 block w-full rounded border px-3 py-2"
-          :class="error ? 'border-red-500' : 'border-slate-300'"
-        />
-      </label>
-      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
-      <button
-        type="submit"
-        class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
-      >
-        Sign in
-      </button>
-    </form>
+      <form class="mt-4 space-y-4" @submit.prevent="handleSubmit">
+        <label class="block text-sm font-medium">
+          Username
+          <input
+            v-model="username"
+            autocomplete="username"
+            placeholder="e.g. yoda"
+            class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
+            @input="auth.clearError()"
+          />
+        </label>
+        <label class="block text-sm font-medium">
+          Password
+          <input
+            v-model="password"
+            type="password"
+            autocomplete="current-password"
+            class="mt-1 block w-full rounded border px-3 py-2"
+            :class="error ? 'border-red-500' : 'border-slate-300'"
+          />
+        </label>
+        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
+        <button
+          type="submit"
+          class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
+        >
+          Sign in
+        </button>
+      </form>
 
-    <div class="mt-4 border-t border-slate-200 pt-4">
-      <button
-        type="button"
-        class="text-sm text-sky-700 hover:underline"
-        :aria-expanded="accountsOpen"
-        @click="accountsOpen = !accountsOpen"
-      >
-        {{ accountsOpen ? 'Hide accounts' : 'Show accounts' }}
-      </button>
+      <div class="mt-4 border-t border-slate-200 pt-4">
+        <button
+          type="button"
+          class="text-sm text-sky-700 hover:underline"
+          :aria-expanded="accountsOpen"
+          @click="accountsOpen = !accountsOpen"
+        >
+          {{ accountsOpen ? 'Hide accounts' : `Show accounts of ${selectedAcademy.shortName}` }}
+        </button>
 
-      <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
-        <li v-for="entry in accounts" :key="entry.id">
-          <button
-            type="button"
-            class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
-            @click="pickLogin(entry.login)"
-          >
-            <span :class="entry.isLecturer && 'font-medium'">
-              {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
-            </span>
-            <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
-          </button>
-        </li>
-      </ul>
-    </div>
+        <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
+          <li v-for="entry in accounts" :key="entry.id">
+            <button
+              type="button"
+              class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
+              @click="pickLogin(entry.login)"
+            >
+              <span :class="entry.isLecturer && 'font-medium'">
+                {{
+                  entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
+                }}
+              </span>
+              <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
+            </button>
+          </li>
+        </ul>
+      </div>
 
-    <p class="mt-6 text-center text-xs text-slate-500">
-      All assessments live in this browser only.
-      <button type="button" class="underline hover:text-slate-800" @click="resetData">
-        Reset demo data
-      </button>
-    </p>
+      <p class="mt-6 text-center text-xs text-slate-500">
+        All assessments live in this browser only.
+        <button type="button" class="underline hover:text-slate-800" @click="resetData">
+          Reset demo data
+        </button>
+      </p>
+    </div>
   </div>
 </template>
```

</details>

<!-- listing:end -->
