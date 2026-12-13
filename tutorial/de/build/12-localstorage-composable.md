# Kapitel 12 — Alles überlebt den Reload

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Composables](../concepts/09-composables.md)

## Wo du stehst

Du kannst Noten eintragen und speichern. Sobald du aber die Seite neu lädst, ist alles weg: Du bist
abgemeldet, und die Noten stehen wieder auf den Beispieldaten.

## Was dazukommt

Du schreibst ein *Composable*, eine wiederverwendbare Funktion, die reaktive Logik bündelt, namens
`useLocalStorage<T>`. Es hält einen Wert im Speicher des Browsers, und diese **eine** Funktion bedient
beide Stores.

```mermaid
flowchart TD
  Auth["stores/auth.ts<br/>currentUserId"] --> LS["+ composables/useLocalStorage.ts"]
  Grades["stores/grades.ts<br/>book + mergeWithSeed"] --> LS
  LS --> Storage[("window.localStorage")]
  classDef new stroke-width:3px
  class LS new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 12` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 12 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Beginne mit der Signatur.** Durch den Typparameter `T` funktioniert das Composable mit jeder Art von
   Wert, und der Typ des Ergebnisses folgt aus dem Fallback-Wert, den du übergibst:

   **★ `src/composables/useLocalStorage.ts`** — neue Datei
   <!-- from: tutorial/steps/12-localstorage-composable/src/composables/useLocalStorage.ts -->
   ```ts
   export function useLocalStorage<T>(
     key: string,
     fallback: T,
     parse: (raw: unknown, fallback: T) => T = (raw) => raw as T,
   ): Ref<T> { … }
   ```

   Im Einsatz sieht das so aus:

   <!-- example -->
   ```ts
   const id   = useLocalStorage<string | null>('gradebook.session', null)  // Ref<string | null>
   const book = useLocalStorage('gradebook.grades', createGradeBook())      // Ref<GradeBook>
   ```

2. **Lies innerhalb eines `try`/`catch`.** Das ist nicht optional. Wurde der gespeicherte Text nur halb
   geschrieben oder hat ihn jemand von Hand bearbeitet, wirft `JSON.parse` einen Fehler, der die App schon
   vor dem Start anhalten würde. In diesem Fall soll sich das Composable so verhalten, als wäre nichts
   Brauchbares gespeichert.

3. **Schreibe mit einem `watch`, der `deep: true` verwendet.** Ohne `deep` würde der Watcher nur bemerken,
   wenn die ganze Notenmatrix ersetzt wird, nicht wenn sich darin eine einzelne Note ändert. Auch das
   Schreiben braucht ein `catch`, denn der Speicher kann nicht verfügbar oder voll sein. Das Speichern ist
   hier ein Komfort, ein Fehlschlag darf die App also nie anhalten.

   Zusammengesetzt sieht die Datei `src/composables/useLocalStorage.ts` so aus:

   **★ `src/composables/useLocalStorage.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/composables/useLocalStorage.ts -->
   ```ts
   import { ref, watch, type Ref } from 'vue'

   /**
    * A `ref` that mirrors itself into localStorage.
    *
    * The type parameter `<T>` makes the composable universal: the return type
    * follows from whatever you pass in as the fallback.
    *
    *   const token = useLocalStorage<string | null>('session', null)  // Ref<string | null>
    *   const book  = useLocalStorage('grades', createGradeBook())     // Ref<GradeBook>
    *
    * `parse` is optional and checks stored data or merges it with new fields -
    * localStorage is persistent, but your data model changes over time.
    */
   export function useLocalStorage<T>(
     key: string,
     fallback: T,
     parse: (raw: unknown, fallback: T) => T = (raw) => raw as T,
   ): Ref<T> {
     const initial = readFromStorage(key)
     const state = ref(initial === undefined ? fallback : parse(initial, fallback)) as Ref<T>

     // `deep: true`, because with nested objects (the grade book) only a swap of
     // the whole reference would be reported otherwise, not a change to a single
     // entry.
     watch(
       state,
       (value) => {
         try {
           window.localStorage.setItem(key, JSON.stringify(value))
         } catch {
           // Private mode or a full quota: persistence is a convenience here,
           // not a requirement - the app keeps running without it.
         }
       },
       { deep: true },
     )

     return state
   }

   /**
    * `undefined` means "nothing usable stored".
    * The try/catch is not optional: a half-written or hand-edited entry makes
    * `JSON.parse` throw and would otherwise take down the app on startup.
    */
   function readFromStorage(key: string): unknown {
     try {
       const raw = window.localStorage.getItem(key)
       return raw === null ? undefined : JSON.parse(raw)
     } catch {
       return undefined
     }
   }
   ```

4. **Setze es im `auth`-Store ein.** `currentUserId` wird zu einem `useLocalStorage`-Wert. Beachte, dass
   wir weiterhin **nur die ID** speichern und `currentUser` weiterhin daraus abgeleitet wird. Sonst könnten veraltete Personendaten im Speicher liegen bleiben. In `src/stores/auth.ts`:

   **✎ `src/stores/auth.ts`** — geändert
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/auth.ts -->
   ```ts
   import { computed, ref } from 'vue'
   import { defineStore } from 'pinia'
   import { users } from '@/data/seed'
   import { toUsername } from '@/lib/strings'
   import { useLocalStorage } from '@/composables/useLocalStorage'
   import type { User } from '@/types/domain'

   const SESSION_KEY = 'gradebook.session'
   ```

   **✎ `src/stores/auth.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/auth.ts -->
   ```ts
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
   ```

   **Probier's aus:** Melde dich an und lade die Seite neu. Diesmal bleibst du angemeldet, anders als in
   [Kapitel 07](07-login-mock.md). Melde dich dann ab und sieh dir den Schlüssel `gradebook.session` in
   den Browser-DevTools an (*Application*, *Local Storage*).

5. **Jetzt zahlt sich der Parameter `parse` aus.** Dein Datenmodell wird sich mit der Zeit ändern, während
   der `localStorage` alte Stände behält. Ergänzt du in `subjects.ts` ein Fach, fehlt es in den früher
   gespeicherten Daten, und ohne besondere Behandlung würde die View `undefined` lesen und abstürzen.

   In `src/stores/grades.ts` kommt die Notenmatrix nun aus dem Composable. Zuerst die Imports oben, dann der Anfang des Stores:

   **✎ `src/stores/grades.ts`** — geändert
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
   import { computed } from 'vue'
   import { defineStore } from 'pinia'
   import { createGradeBook, students, subjects } from '@/data/seed'
   import { isGrade } from '@/lib/grades'
   import { useLocalStorage } from '@/composables/useLocalStorage'
   import type { Grade, GradeBook, StudentId, SubjectId } from '@/types/domain'

   const GRADES_KEY = 'gradebook.grades'
   ```

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
   const GRADES_KEY = 'gradebook.grades'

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
   ```

   Die Funktion `mergeWithSeed` lässt die Beispieldaten die **Struktur** liefern und die gespeicherten
   Daten die **Werte** und nimmt nur Werte an, die `isGrade` bestehen. Ein Detail macht man leicht falsch:
   „Der Schlüssel fehlt" und „der Wert ist `null`" bedeuten Verschiedenes. Ein fehlender Schlüssel heißt,
   dass die Person neu ist, also gilt der Wert aus den Beispieldaten. Ein gespeichertes `null` heißt, dass
   jemand die Note absichtlich geleert hat, also muss es `null` bleiben. Schreibe `mergeWithSeed` unter den Store, ans Ende der Datei:

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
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

6. **Biete ein Zurücksetzen an.** Ergänze `resetAll()` im Store (es weist
   `book.value = createGradeBook()` zu) und einen unauffälligen Link auf dem Anmeldebildschirm, der mit
   `window.confirm` nachfragt. Ohne ihn kämst du während der Entwicklung nie mehr zu einem sauberen
   Ausgangsstand:

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
         row[student.id] = isGrade(value) ? value : null
       }

       book.value = { ...book.value, [subjectId]: row }
     }

     /** Back to the shipped state. */
     function resetAll(): void {
       book.value = createGradeBook()
     }
   ```

   Nimm `resetAll` in das `return` des Stores auf:

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
     return {
       book,
       gradedCountBySubject,
       gradesForSubject,
       gradeMapForSubject,
       gradeOf,
       saveSubject,
       resetAll,
     }
   ```

   Ändere dann `src/views/LoginView.vue`:

   **✎ `src/views/LoginView.vue`** — geändert
   <!-- from: tutorial/steps/12-localstorage-composable/src/views/LoginView.vue -->
   ```vue
   <script setup lang="ts">
   import { ref } from 'vue'
   import { useRoute, useRouter } from 'vue-router'
   import { storeToRefs } from 'pinia'
   import { accessEntries } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { homeRouteFor } from '@/router'

   const auth = useAuthStore()
   const gradesStore = useGradesStore()
   …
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
   …
                 {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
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
   ```

7. **Sieh dir die gespeicherten Daten an.** Öffne in den Browser-DevTools *Application*, dann
   *Local Storage*, dann `localhost:5173`. Du findest zwei Schlüssel, `gradebook.session` und
   `gradebook.grades`. Ändere einen Wert von Hand in etwas Kaputtes, zum Beispiel `{"f01": 42}`, lade die
   Seite neu und beobachte, wie `mergeWithSeed` ihn repariert.

### Feinschliff

Es kommt nur eine Kleinigkeit dazu. Der Link zum Zurücksetzen steht unter der Karte in
`text-center text-xs text-slate-500`, und der Button darin verwendet
`underline hover:text-slate-800`. Aktionen, die Daten zerstören, aber selten gebraucht werden, gehören ins
Kleingedruckte und nicht neben *Sign in*.

## Was noch vereinfacht ist

Das Speichern funktioniert für dieses Projekt gut genug. Diese Grenzen bleiben.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Der `localStorage`-Schlüssel ist eine schlichte Zeichenkette im Modul. | Eine Konstante je Store genügt. | — |
| Eine Sitzung läuft nie ab. | Dies ist ein Lernprojekt ohne Backend. | — |
| Bei zwei offenen Tabs gewinnt, wer zuletzt schreibt. | Auf `storage`-Ereignisse zu reagieren wäre eine eigene Übung. | — |
| Die Merge-Logik kennt nur die Notenmatrix. | Es gibt sonst nichts zu migrieren. | — |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Nach Anmelden und Neuladen bist du noch angemeldet und auf derselben Seite.
- [ ] Gespeicherte Noten sind nach einem Neuladen noch da.
- [ ] In den DevTools zeigt *Application* und dann *Local Storage* zwei Einträge.
- [ ] Machst du einen gespeicherten Wert von Hand kaputt (zum Beispiel `{{{`) und lädst neu, startet die
      App trotzdem.
- [ ] Ergänzt du ein Fach in `subjects.ts` und lädst neu, erscheint es ohne Noten, und alles andere bleibt
      unverändert.
- [ ] Setzt du eine Note von Hand auf `9` und lädst neu, wird sie zu `null`, und nichts stürzt ab.
- [ ] Der Link zum Zurücksetzen bringt dich zum ausgelieferten Stand zurück.
- [ ] Im Local Storage steht nur die **ID** der Person, nicht Name oder Rolle.

## Commit

Deine Daten überleben nun ein Neuladen. Sichere diesen Stand.

```bash
git add -A && git commit -m "feat: persist session and grades in localStorage"
```

## Zum Nachlesen

- [Konzepte: Composables](../concepts/09-composables.md) erklärt Composables und das generische
  `useLocalStorage<T>`.
- `reference/src/composables/useLocalStorage.ts` zeigt das fertige Composable.
- `reference/src/stores/grades.ts` enthält `mergeWithSeed` weiter unten.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/12-localstorage-composable/`](../../steps/12-localstorage-composable/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 12
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/12-localstorage-composable
```

**4 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue
    GradeBadge.vue
    GradeInput.vue
    StatTile.vue
  composables/
    useLocalStorage.ts ......      ★ neu
    useRandomGrades.ts
  data/
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts
    strings.ts
  router/
    index.ts
  stores/
    auth.ts ................. ✎ geändert
    grades.ts ............... ✎ geändert
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue ........... ✎ geändert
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
package-lock.json  (generiert)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details><summary><code>src/composables/useLocalStorage.ts</code> — neu</summary>

```ts
import { ref, watch, type Ref } from 'vue'

/**
 * A `ref` that mirrors itself into localStorage.
 *
 * The type parameter `<T>` makes the composable universal: the return type
 * follows from whatever you pass in as the fallback.
 *
 *   const token = useLocalStorage<string | null>('session', null)  // Ref<string | null>
 *   const book  = useLocalStorage('grades', createGradeBook())     // Ref<GradeBook>
 *
 * `parse` is optional and checks stored data or merges it with new fields -
 * localStorage is persistent, but your data model changes over time.
 */
export function useLocalStorage<T>(
  key: string,
  fallback: T,
  parse: (raw: unknown, fallback: T) => T = (raw) => raw as T,
): Ref<T> {
  const initial = readFromStorage(key)
  const state = ref(initial === undefined ? fallback : parse(initial, fallback)) as Ref<T>

  // `deep: true`, because with nested objects (the grade book) only a swap of
  // the whole reference would be reported otherwise, not a change to a single
  // entry.
  watch(
    state,
    (value) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(value))
      } catch {
        // Private mode or a full quota: persistence is a convenience here,
        // not a requirement - the app keeps running without it.
      }
    },
    { deep: true },
  )

  return state
}

/**
 * `undefined` means "nothing usable stored".
 * The try/catch is not optional: a half-written or hand-edited entry makes
 * `JSON.parse` throw and would otherwise take down the app on startup.
 */
function readFromStorage(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}
```

</details>

<details open><summary><code>src/stores/auth.ts</code> — geändert</summary>

```diff
 import { computed, ref } from 'vue'
 import { defineStore } from 'pinia'
 import { users } from '@/data/seed'
 import { toUsername } from '@/lib/strings'
+import { useLocalStorage } from '@/composables/useLocalStorage'
 import type { User } from '@/types/domain'
 
+const SESSION_KEY = 'gradebook.session'
+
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
-  /** Only the ID, not the whole user object. */
-  const currentUserId = ref<string | null>(null)
+  /** Only the ID gets persisted, not the whole user object. */
+  const currentUserId = useLocalStorage<string | null>(SESSION_KEY, null)
   const error = ref<string | null>(null)
 
   /**
    * The user object is read fresh from the master data on every access.
    * Storing it would create a second source of truth that goes stale after
    * the next data change.
    */
   const currentUser = computed<User | null>(() => {
     if (currentUserId.value === null) return null
     return users.find((user) => user.id === currentUserId.value) ?? null
   })
 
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

<details open><summary><code>src/stores/grades.ts</code> — geändert</summary>

```diff
-import { computed, ref } from 'vue'
+import { computed } from 'vue'
 import { defineStore } from 'pinia'
 import { createGradeBook, students, subjects } from '@/data/seed'
 import { isGrade } from '@/lib/grades'
-import type { Grade, StudentId, SubjectId } from '@/types/domain'
+import { useLocalStorage } from '@/composables/useLocalStorage'
+import type { Grade, GradeBook, StudentId, SubjectId } from '@/types/domain'
 
+const GRADES_KEY = 'gradebook.grades'
+
 /**
  * The grade book as shared state: list and form read from the same place,
  * so a save in the form shows up in the list without any syncing by hand.
  */
 export const useGradesStore = defineStore('grades', () => {
-  const book = ref(createGradeBook())
+  /**
+   * The grade book, mirrored into localStorage. The third parameter merges
+   * stored data with the current seed: add a subject later and it's missing
+   * from old stored states - without the merge `book.value['f07']` would be
+   * `undefined` and the view would run into an error.
+   */
+  const book = useLocalStorage<GradeBook>(GRADES_KEY, createGradeBook(), mergeWithSeed)
 
   /** All grades of a subject, in roster order. */
   function gradesForSubject(subjectId: SubjectId): (Grade | null)[] {
     const row = book.value[subjectId] ?? {}
     return students.map((student) => row[student.id] ?? null)
   }
 
   /** The same data as an object - for the draft in the form. */
   function gradeMapForSubject(subjectId: SubjectId): Record<StudentId, Grade | null> {
     const row = book.value[subjectId] ?? {}
     // A shallow copy: the caller must not mutate the store by accident.
     // Without it, every keystroke in the form would land in the store
     // directly - and "discard" would be impossible.
     return Object.fromEntries(students.map((student) => [student.id, row[student.id] ?? null]))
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
 
     for (const student of students) {
       const value = draft[student.id]
       // Whatever the form put in there: only a valid grade gets in.
       row[student.id] = isGrade(value) ? value : null
     }
 
     book.value = { ...book.value, [subjectId]: row }
   }
 
+  /** Back to the shipped state. */
+  function resetAll(): void {
+    book.value = createGradeBook()
+  }
+
   /** Subject ID -> number of grades already assigned. For the progress column. */
   const gradedCountBySubject = computed<Record<SubjectId, number>>(() =>
     Object.fromEntries(
       subjects.map((subject) => [
         subject.id,
         gradesForSubject(subject.id).filter((grade) => grade !== null).length,
       ]),
     ),
   )
 
   return {
     book,
     gradedCountBySubject,
     gradesForSubject,
     gradeMapForSubject,
     gradeOf,
     saveSubject,
+    resetAll,
   }
 })
+
+/**
+ * Merges stored data with the current seed.
+ * The seed provides the structure (which subjects, which students), the
+ * stored state provides the values - and only if they are valid.
+ */
+function mergeWithSeed(raw: unknown, fallback: GradeBook): GradeBook {
+  if (typeof raw !== 'object' || raw === null) return fallback
+
+  const stored = raw as Record<string, unknown>
+  const merged: GradeBook = {}
+
+  for (const [subjectId, seedRow] of Object.entries(fallback)) {
+    const storedRow = stored[subjectId]
+    if (typeof storedRow !== 'object' || storedRow === null) {
+      merged[subjectId] = { ...seedRow }
+      continue
+    }
+
+    const row: Record<StudentId, Grade | null> = {}
+    for (const studentId of Object.keys(seedRow)) {
+      // "Key missing" and "value is null" are two different things: a missing
+      // key means the person is new -> seed value. A stored null means the
+      // grade was cleared on purpose -> null stays null.
+      if (!Object.hasOwn(storedRow, studentId)) {
+        row[studentId] = seedRow[studentId] ?? null
+        continue
+      }
+      const value = (storedRow as Record<string, unknown>)[studentId]
+      row[studentId] = isGrade(value) ? value : null
+    }
+    merged[subjectId] = row
+  }
+
+  return merged
+}
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { ref } from 'vue'
 import { useRoute, useRouter } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { accessEntries } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
+import { useGradesStore } from '@/stores/grades'
 import { homeRouteFor } from '@/router'
 
 const auth = useAuthStore()
+const gradesStore = useGradesStore()
 const router = useRouter()
 const route = useRoute()
 
 // storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
 // value once, and the connection to the store is gone.
 const { error } = storeToRefs(auth)
 
 const username = ref('')
 const password = ref('')
 const accountsOpen = ref(false)
 
 const accounts = accessEntries()
 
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
+
+function resetData() {
+  const confirmed = window.confirm(
+    'All recorded assessments will be restored to their shipped state. Continue?',
+  )
+  if (confirmed) gradesStore.resetAll()
+}
 </script>
 
 <template>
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
         {{ accountsOpen ? 'Hide accounts' : 'Show accounts' }}
       </button>
 
       <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
         <li v-for="entry in accounts" :key="entry.id">
           <button
             type="button"
             class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
             @click="pickLogin(entry.login)"
           >
             <span :class="entry.isLecturer && 'font-medium'">
               {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
             </span>
             <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
           </button>
         </li>
       </ul>
     </div>
+
+    <p class="mt-6 text-center text-xs text-slate-500">
+      All assessments live in this browser only.
+      <button type="button" class="underline hover:text-slate-800" @click="resetData">
+        Reset demo data
+      </button>
+    </p>
   </div>
 </template>
```

</details>

<!-- listing:end -->
