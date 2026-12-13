# Kapitel 11 — Eine Eingabe, die man nicht kaputt kriegt

> **Zeit:** ca. 1,5–2 h
> **Konzepte:** [Entwürfe und abgeleiteter Zustand](../concepts/10-drafts-and-derived-state.md)

## Wo du stehst

Der Draft funktioniert, Speichern und Verwerfen ebenfalls. Allerdings wandert eine in ein Feld getippte
`9` direkt in den Draft, und verlässt du die Seite mit ungespeicherten Änderungen, sind sie ohne ein Wort
verloren.

## Was dazukommt

Du machst aus der Eingabe eine eigene Komponente, `GradeInput`, die ein klares Versprechen gibt:
**Ungültige Eingaben werden angezeigt, aber nie weitergegeben.** Außerdem ergänzt du einen Button, der die
Felder mit zufälligen Noten füllt, und eine Rückfrage, die ungespeicherte Arbeit schützt.

```mermaid
flowchart TD
  Entry["GradeEntryView.vue<br/>+ fillRandom()<br/>+ Route-Guards"] --> Input["+ components/GradeInput.vue"]
  Entry --> Random["+ composables/useRandomGrades.ts"]
  Input --> Lib["lib/grades.ts<br/>+ parseGrade()"]
  Nav["AppNav.vue"] --> Router["router/index.ts<br/>+ signOut()"]
  classDef new stroke-width:3px
  class Input,Random,Entry,Router new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 11` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 11 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Schreibe `parseGrade` in `lib/grades.ts`.** Der Text aus einem Feld kann drei verschiedene Dinge
   bedeuten, und sie auseinanderzuhalten ist der Schlüssel zur ganzen Komponente:

   **✎ `src/lib/grades.ts`** — geändert
   <!-- from: tutorial/steps/11-grade-input/src/lib/grades.ts -->
   ```ts
   export function isGrade(value: unknown): value is Grade {
     return typeof value === 'number' && GRADES.includes(value as Grade)
   }

   /**
    * Parses form input into a grade.
    * Empty input -> `null` (= not assessed). Invalid input -> `undefined`.
    *
    * The distinction matters: "field cleared" is a valid action, "field contains
    * 7" is an error the UI has to report.
    */
   export function parseGrade(input: string): Grade | null | undefined {
     const trimmed = input.trim()
     if (trimmed === '') return null

     // Number('') would be 0 - that's why the empty check comes first.
     const value = Number(trimmed.replace(',', '.'))
     return isGrade(value) ? value : undefined
   }
   ```

   Ein Feld zu leeren ist eine völlig gültige Aktion, ein Feld mit einer 9 dagegen ein Fehler, den die
   Oberfläche melden muss. Achte auf eine Falle in JavaScript: `Number('')` ist `0`, du musst also zuerst
   auf eine leere Zeichenkette prüfen.

2. **Lege `components/GradeInput.vue` an.** Ein `<input>` liefert immer Text, der Rest der App will aber
   ein `Grade | null`. Die Komponente führt deshalb einen eigenen `ref` für den Text und übersetzt in
   beide Richtungen:

   **★ `src/components/GradeInput.vue`** — neue Datei
   <!-- from: tutorial/steps/11-grade-input/src/components/GradeInput.vue -->
   ```vue
   <script setup lang="ts">
   import { computed, ref, useId, watch } from 'vue'
   import { parseGrade } from '@/lib/grades'
   import type { Grade } from '@/types/domain'

   /**
    * An input field for exactly one grade.
    *
    * The crux: an <input> always produces a string, but the model wants
    * `Grade | null`. So the component keeps its own text `ref` and translates in
    * both directions. Invalid input is displayed, but NOT reported upward - the
    * model stays valid at every point in time.
    */
   const model = defineModel<Grade | null>({ required: true })

   defineProps<{
     label: string
   }>()

   const text = ref(model.value === null ? '' : String(model.value))
   const invalid = ref(false)

   // Changes from outside ("fill at random", switching subjects) have to reach
   // the text field. Without this watch the old text would stay put.
   watch(model, (value) => {
     const next = value === null ? '' : String(value)
     // Without this check: an endless back and forth between the two watchers.
     if (next !== text.value) {
       text.value = next
       invalid.value = false
     }
   })

   watch(text, (value) => {
     const parsed = parseGrade(value)

     // parseGrade distinguishes three cases:
     //   null      -> field cleared, that's allowed
     //   undefined -> nonsense typed, don't touch the model
     //   1..5      -> a valid grade
     if (parsed === undefined) {
       invalid.value = true
       return
     }

     invalid.value = false
     model.value = parsed
   })

   // An invalid entry never reaches the model, so it must not outlive the visit to
   // the field. Otherwise a "9" stays on screen while the old grade is what counts,
   // and nothing can reset it, because the model doesn't change.
   function restore() {
     if (invalid.value) text.value = String(model.value ?? '')
   }

   // Unique per instance - the component sits on the page ten times, and
   // duplicate IDs break the link for screen readers.
   const hintId = useId()
   const describedBy = computed(() => (invalid.value ? hintId : undefined))
   </script>

   <template>
     <div class="inline-flex flex-col items-end">
       <input
         v-model="text"
         type="text"
         inputmode="numeric"
         maxlength="1"
         :aria-label="label"
         :aria-invalid="invalid"
         :aria-describedby="describedBy"
         placeholder="–"
         class="h-9 w-14 rounded border text-center text-sm font-semibold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
         :class="invalid ? 'border-red-500' : 'border-slate-300'"
         @blur="restore"
       />
       <span v-if="invalid" :id="hintId" class="mt-1 text-xs text-red-600">only 1–5</span>
     </div>
   </template>
   ```

   `defineModel` deklariert den Wert, den die Elternkomponente mit `v-model` bindet. Der erste Watcher
   behandelt Änderungen von außen, etwa das zufällige Ausfüllen, der zweite das Tippen. Weil ungültiger
   Text nie in `model` geschrieben wird, ist der Wert, den die Elternkomponente sieht, in **jedem** Moment
   gültig. Tippst du eine 9 über eine vorhandene Note, erscheint am Feld die Meldung „only 1–5", und die
   vorherige Note bleibt unangetastet.

   Ein Fall bleibt übrig. Die abgelehnte 9 steht noch im Feld, obwohl sie nicht zählt, und von außen kann
   sie nichts überschreiben, weil sich `model` nicht geändert hat. *Discard* wäre nicht einmal aktiv. Die Komponente nimmt den Text deshalb zurück, sobald das Feld verlassen wird. Das ist die Funktion `restore`, die das `<input>` im Template oben mit `@blur="restore"` aufruft.

   **Probier's aus:** Tippe eine `9` in ein Feld und klicke woanders hin: Die alte Note kommt zurück.
   Entferne dann `@blur="restore"` vom `<input>` und versuche es erneut. Die `9` bleibt im Feld stehen,
   obwohl sie nicht zählt. Setze das Attribut danach wieder ein.

   

3. **Ergänze Barrierefreiheit, die fast nichts kostet.** Zehn Felder ohne sichtbare Beschriftung brauchen
   je ein `aria-label` wie `Assessment for Ahsoka Tano`, sonst würde ein Screenreader zehnmal
   hintereinander „Textfeld" ansagen. Die Fehlermeldung braucht eine eigene ID, die `useId()` erzeugt.
   Teilten sich alle zehn Felder eine feste ID, würden alle auf dieselbe Meldung zeigen.

4. **Verwende die Komponente in `GradeEntryView`** anstelle des schlichten Eingabefelds. Hier triffst du
   auf die Option `noUncheckedIndexedAccess` aus [TypeScript](../concepts/03-typescript.md):
   `draft[student.id]` hat den Typ `Grade | null | undefined`, `GradeInput` erwartet aber `Grade | null`.
   Deshalb schreibst du `v-model` in seinen beiden Hälften aus:

   Öffne `src/views/lecturer/GradeEntryView.vue`. Importiere oben im Script die Komponente und was du aus `vue-router` brauchst:

   **✎ `src/views/lecturer/GradeEntryView.vue`** — geändert
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```ts
   <script setup lang="ts">
   import { computed, ref, watch } from 'vue'
   import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
   import { students, subjects } from '@/data/seed'
   import { useGradesStore } from '@/stores/grades'
   import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
   import { GRADES, type Grade, type StudentId } from '@/types/domain'
   import { useRandomGrades } from '@/composables/useRandomGrades'
   import GradeInput from '@/components/GradeInput.vue'
   import StatTile from '@/components/StatTile.vue'
   ```

   Im Template von `GradeEntryView.vue` wird das schlichte Eingabefeld in der Zeile jeder lernenden Person zur Komponente:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```vue
           <GradeInput
             :model-value="draft[student.id] ?? null"
             :label="`Assessment for ${student.firstName} ${student.lastName}`"
             @update:model-value="(value) => (draft[student.id] = value)"
           />
   ```

   Daran sieht man, was `v-model` an einer Komponente wirklich ist: ein Prop namens `modelValue` und ein
   Ereignis namens `update:modelValue`. Schreibst du die beiden Hälften selbst, kannst du den Wert beim
   Hineingeben vereinheitlichen.

5. **Lege `composables/useRandomGrades.ts` an.** Statt jede Note gleich wahrscheinlich zu ziehen, nutzt es
   eine gewichtete Verteilung, weil eine echte Prüfung selten so viele Fünfen wie Dreien hervorbringt. Das
   Verfahren funktioniert wie ein Glücksrad: Nimm eine Zufallszahl zwischen 0 und 1 und ziehe die Gewichte
   Note für Note davon ab, bis sie null erreicht. So wird jede Note genau mit der Wahrscheinlichkeit ihres
   Gewichts gewählt. Schreibe die Datei so:

   **★ `src/composables/useRandomGrades.ts`** — neue Datei
   <!-- from: tutorial/steps/11-grade-input/src/composables/useRandomGrades.ts -->
   ```ts
   import { GRADES, type Grade, type StudentId } from '@/types/domain'

   /**
    * A weighted distribution instead of a uniform one: a real exam rarely
    * produces as many ones as fives. With `Math.random() * 5` the comparison
    * chart would look like a bar chart that says nothing.
    */
   const WEIGHTS: Record<Grade, number> = {
     1: 0.15,
     2: 0.3,
     3: 0.3,
     4: 0.17,
     5: 0.08,
   }

   /**
    * Draws a grade according to WEIGHTS.
    *
    * The method ("roulette wheel"): take a random number in [0,1) and subtract
    * the weights from it until it drops to zero or below - so each grade's
    * chance of being hit is exactly its weight.
    */
   export function randomGrade(): Grade {
     let threshold = Math.random()

     for (const grade of GRADES) {
       threshold -= WEIGHTS[grade]
       if (threshold <= 0) return grade
     }
     // Only reachable if the weights add up to less than 1 (rounding).
     return 3
   }

   export function useRandomGrades() {
     /** Creates a random grade for every student ID passed in. */
     function randomGradesFor(studentIds: readonly StudentId[]): Record<StudentId, Grade> {
       return Object.fromEntries(studentIds.map((id) => [id, randomGrade()]))
     }

     return { randomGrade, randomGradesFor }
   }
   ```

   Hole die Funktion im Script von `GradeEntryView.vue` unter `gradesStore`:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```ts
   // Comes from the route (`props: true` in the router).
   const props = defineProps<{ subjectId: string }>()

   const gradesStore = useGradesStore()
   const { randomGradesFor } = useRandomGrades()
   ```

   und verwende sie so:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```ts
     students.some(
       (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
     ),
   )

   function fillRandom() {
     // One new object instead of ten single assignments: one assignment, one
     // render. And it fills the draft, not the store - you see the result first.
     draft.value = randomGradesFor(students.map((student) => student.id))
   }
   ```

   Beachte, dass die Funktion **ein neues Objekt** zuweist statt zehn einzelner Werte, sodass Vue die
   Seite nur einmal aktualisieren muss. Außerdem schreibt sie in den *Draft* und nicht in den Store: Der
   Generator füllt die Felder, und du siehst dir das Ergebnis an, bevor du es bestätigst.

   Ergänze im Template von `GradeEntryView.vue` neben den anderen drei einen Button mit der Beschriftung *Fill at random*:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```vue
         <StatTile label="Assessed" :value="`${gradedCount(draftGrades)} / ${students.length}`" />
         <StatTile label="Average" :value="formatAverage(average(draftGrades))" />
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
   ```

6. **Frage nach, bevor ungespeicherte Änderungen verloren gehen.** Ein Guard, den du innerhalb einer
   Komponente registrierst, gehört zu ihr und verschwindet mit ihr. Du brauchst zwei davon, weil der Draft
   auf zwei Wegen verloren gehen kann:

   Schreibe beide Guards ans Ende des Scripts von `GradeEntryView.vue`:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```ts
   function clearAll() {
     draft.value = Object.fromEntries(students.map((student) => [student.id, null]))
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
   ```

   `onBeforeRouteLeave` läuft, wenn du zu einer anderen View navigierst. Ändert sich nur das Fach in der
   Adresse, etwa über den Browserverlauf, behält Vue dieselbe Komponente, es wird also nichts
   „verlassen". Für diesen Fall ist `onBeforeRouteUpdate` da.

7. **Lass auch das Abmelden nachfragen.** Bisher meldet `AppNav` dich zuerst ab und navigiert danach.
   Dein Guard läuft dann, wenn niemand mehr angemeldet ist: Antwortest du mit „Nein", bleibst du auf einer
   Seite, die du gar nicht mehr sehen darfst. Sobald die View von der angemeldeten Person abhängt, in
   [Kapitel 15](15-four-academies.md), würde sie die ungespeicherten Änderungen nicht einmal bemerken. Die
   Reihenfolge muss umgekehrt sein: erst die Seite verlassen, dann abmelden. Ergänze in
   `router/index.ts`:

   **✎ `src/router/index.ts`** — geändert
   <!-- from: tutorial/steps/11-grade-input/src/router/index.ts -->
   ```ts
     // There are no trainee views yet - chapter 13 adds them.
     return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'not-found' }
   }

   /** True while `signOut()` is navigating; the guard below reads it. */
   let signingOut = false

   …
     // The store may only be fetched *inside* the guard - when this module is
     // imported, the Pinia instance doesn't exist yet.
     const auth = useAuthStore()

     // Signing out. A view's own leave guard has run before this one, with the
     // user still signed in, and has agreed. Only now does the session end.
     if (signingOut && to.name === 'login') {
       auth.logout()
       return true
     }

   …
       return homeRouteFor(role)
     }

     return true
   })

   /**
    * Leaves the page first and signs out second. The other way round, a view with
    * unsaved work would be asked about it when its user is already gone.
    */
   async function signOut() {
     signingOut = true
     try {
       await router.push({ name: 'login' })
     } finally {
       signingOut = false
     }
   }

   export default router
   export { homeRouteFor, signOut }
   ```

   Das funktioniert, weil der Leave-Guard einer Komponente *vor* dem globalen `beforeEach` läuft. Zum
   Zeitpunkt der Frage bist du noch angemeldet, und „Nein" bricht die gesamte Navigation ab. Erst wenn die
   Navigation daran vorbeikommt, beendet der globale Guard die Sitzung. Ohne diesen Sonderfall schickte
   der Guard eine angemeldete Person von `login` sofort zurück auf ihre Startseite. In `AppNav` ruft der
   Button nun `signOut` auf, `handleLogout` und `useRouter` werden nicht mehr gebraucht:

   **✎ `src/components/AppNav.vue`** — geändert
   <!-- from: tutorial/steps/11-grade-input/src/components/AppNav.vue -->
   ```vue
   <script setup lang="ts">
   import { storeToRefs } from 'pinia'
   import { RouterLink } from 'vue-router'
   import { signOut } from '@/router'
   import { useAuthStore } from '@/stores/auth'

   const auth = useAuthStore()

   // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
   // the value once, and the navigation would never update.
   const { currentUser } = storeToRefs(auth)
   </script>
   …
           <span class="text-sm text-slate-500">Hello {{ currentUser.firstName }}</span>
           <button
             type="button"
             class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
             @click="signOut"
   ```

### Feinschliff

Der Fokusrahmen des Eingabefelds verwendet `focus:ring-2 focus:ring-sky-500 focus:outline-none`, was einen
deutlich sichtbaren Ring anstelle des Browserstandards ergibt. Entferne den Outline nie, ohne etwas
Sichtbares an seine Stelle zu setzen, denn wer die Tastatur benutzt, orientiert sich daran. Der
Fehlerzustand ändert den Rahmen über `:class`, genau wie beim Passwortfeld in Kapitel 08. *Fill at random*
ist ein *sekundärer* Button, gestaltet mit `border border-slate-300 bg-white` statt der dunklen Füllung.
Jeder Bereich sollte eine Hauptaktion haben, hier *Save*, und alles andere sollte leiser auftreten.

## Was noch vereinfacht ist

Die Eingabe ist jetzt verlässlich. Ein paar Punkte bleiben.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Die Komponente bringt eigenes Markup und Styling mit. | Eine Basis-Eingabekomponente gibt es noch nicht. | [Kapitel 16](16-base-components.md) |
| Die Rückfrage ist ein schlichtes `window.confirm`. | Das bleibt so, auch in der fertigen App. | — |
| Kein Test sichert das Versprechen der Komponente. | Tests bekommen ein eigenes Kapitel. | [Kapitel 19](19-tests-vitest.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] *Fill at random* füllt in einem leeren Fach alle **zehn** Felder, und der Hinweis auf ungespeicherte
      Änderungen erscheint.
- [ ] Der Store ist zu diesem Zeitpunkt noch unverändert.
- [ ] Markiere eine vorhandene Note und tippe eine `9` darüber. Am Feld erscheint eine Meldung, und der
      **vorherige Wert bleibt erhalten**.
- [ ] Ein geleertes Feld wird als „nicht bewertet" gespeichert, ohne Fehlermeldung.
- [ ] Beim Wechsel in ein anderes Fach werden alle Felder ersetzt, keines behält einen alten Wert.
- [ ] Tippe eine `9` in ein Feld und klicke woandershin. Das Feld zeigt wieder seinen vorherigen Inhalt.
- [ ] Verlässt du die Seite mit ungespeicherten Änderungen, wirst du um Bestätigung gebeten.
- [ ] Auch *Sign out* fragt bei ungespeicherten Änderungen nach. Antwortest du mit „Nein", bist du weiter
      angemeldet, und deine Eingaben sind noch da.
- [ ] Öffne ein Fach, dann über die Übersicht ein anderes, und ändere dort eine Note. Führe in der
      Browserkonsole `history.go(-2)` aus. Du wirst gefragt, bevor das erste Fach erscheint.
- [ ] Ein Screenreader oder die Barrierefreiheitsansicht der DevTools liest den Namen jedes Felds vor.
- [ ] `parseGrade('')`, `parseGrade('7')` und `parseGrade('3')` liefern drei verschiedene Dinge.

## Commit

Eingaben können die Daten nicht mehr verfälschen. Sichere diesen Stand.

```bash
git add -A && git commit -m "feat: GradeInput with validation and random fill"
```

## Zum Nachlesen

- [Konzepte: Entwürfe und abgeleiteter Zustand](../concepts/10-drafts-and-derived-state.md) erklärt, wie `GradeInput`
  zwischen Text und Note übersetzt.
- `reference/src/components/GradeInput.vue` zeigt die fertige Komponente.
- `reference/src/composables/useRandomGrades.ts` zeigt die gewichtete Ziehung.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/11-grade-input/`](../../steps/11-grade-input/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 11
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/11-grade-input
```

**6 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue .............. ✎ geändert
    GradeBadge.vue
    GradeInput.vue ..........      ★ neu
    StatTile.vue
  composables/
    useRandomGrades.ts ......      ★ neu
  data/
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts ............... ✎ geändert
    strings.ts
  router/
    index.ts ................ ✎ geändert
  stores/
    auth.ts
    grades.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue .... ✎ geändert
      SubjectListView.vue
    LoginView.vue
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

<details open><summary><code>src/components/AppNav.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { storeToRefs } from 'pinia'
-import { RouterLink, useRouter } from 'vue-router'
+import { RouterLink } from 'vue-router'
+import { signOut } from '@/router'
 import { useAuthStore } from '@/stores/auth'
 
 const auth = useAuthStore()
-const router = useRouter()
 
 // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
 // the value once, and the navigation would never update.
 const { currentUser } = storeToRefs(auth)
-
-function handleLogout() {
-  auth.logout()
-  router.push({ name: 'login' })
-}
 </script>
 
 <template>
   <header class="border-b border-slate-200 bg-white">
     <div class="mx-auto flex max-w-3xl items-center gap-6 px-8 py-3">
       <RouterLink :to="{ name: 'home' }" class="font-semibold text-slate-800">
         Galactic Gradebook
       </RouterLink>
 
       <div v-if="currentUser" class="ml-auto flex items-center gap-3">
         <span class="text-sm text-slate-500">Hello {{ currentUser.firstName }}</span>
         <button
           type="button"
           class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
-          @click="handleLogout"
+          @click="signOut"
         >
           Sign out
         </button>
       </div>
     </div>
   </header>
 </template>
```

</details>

<details><summary><code>src/components/GradeInput.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { parseGrade } from '@/lib/grades'
import type { Grade } from '@/types/domain'

/**
 * An input field for exactly one grade.
 *
 * The crux: an <input> always produces a string, but the model wants
 * `Grade | null`. So the component keeps its own text `ref` and translates in
 * both directions. Invalid input is displayed, but NOT reported upward - the
 * model stays valid at every point in time.
 */
const model = defineModel<Grade | null>({ required: true })

defineProps<{
  label: string
}>()

const text = ref(model.value === null ? '' : String(model.value))
const invalid = ref(false)

// Changes from outside ("fill at random", switching subjects) have to reach
// the text field. Without this watch the old text would stay put.
watch(model, (value) => {
  const next = value === null ? '' : String(value)
  // Without this check: an endless back and forth between the two watchers.
  if (next !== text.value) {
    text.value = next
    invalid.value = false
  }
})

watch(text, (value) => {
  const parsed = parseGrade(value)

  // parseGrade distinguishes three cases:
  //   null      -> field cleared, that's allowed
  //   undefined -> nonsense typed, don't touch the model
  //   1..5      -> a valid grade
  if (parsed === undefined) {
    invalid.value = true
    return
  }

  invalid.value = false
  model.value = parsed
})

// An invalid entry never reaches the model, so it must not outlive the visit to
// the field. Otherwise a "9" stays on screen while the old grade is what counts,
// and nothing can reset it, because the model doesn't change.
function restore() {
  if (invalid.value) text.value = String(model.value ?? '')
}

// Unique per instance - the component sits on the page ten times, and
// duplicate IDs break the link for screen readers.
const hintId = useId()
const describedBy = computed(() => (invalid.value ? hintId : undefined))
</script>

<template>
  <div class="inline-flex flex-col items-end">
    <input
      v-model="text"
      type="text"
      inputmode="numeric"
      maxlength="1"
      :aria-label="label"
      :aria-invalid="invalid"
      :aria-describedby="describedBy"
      placeholder="–"
      class="h-9 w-14 rounded border text-center text-sm font-semibold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
      :class="invalid ? 'border-red-500' : 'border-slate-300'"
      @blur="restore"
    />
    <span v-if="invalid" :id="hintId" class="mt-1 text-xs text-red-600">only 1–5</span>
  </div>
</template>
```

</details>

<details><summary><code>src/composables/useRandomGrades.ts</code> — neu</summary>

```ts
import { GRADES, type Grade, type StudentId } from '@/types/domain'

/**
 * A weighted distribution instead of a uniform one: a real exam rarely
 * produces as many ones as fives. With `Math.random() * 5` the comparison
 * chart would look like a bar chart that says nothing.
 */
const WEIGHTS: Record<Grade, number> = {
  1: 0.15,
  2: 0.3,
  3: 0.3,
  4: 0.17,
  5: 0.08,
}

/**
 * Draws a grade according to WEIGHTS.
 *
 * The method ("roulette wheel"): take a random number in [0,1) and subtract
 * the weights from it until it drops to zero or below - so each grade's
 * chance of being hit is exactly its weight.
 */
export function randomGrade(): Grade {
  let threshold = Math.random()

  for (const grade of GRADES) {
    threshold -= WEIGHTS[grade]
    if (threshold <= 0) return grade
  }
  // Only reachable if the weights add up to less than 1 (rounding).
  return 3
}

export function useRandomGrades() {
  /** Creates a random grade for every student ID passed in. */
  function randomGradesFor(studentIds: readonly StudentId[]): Record<StudentId, Grade> {
    return Object.fromEntries(studentIds.map((id) => [id, randomGrade()]))
  }

  return { randomGrade, randomGradesFor }
}
```

</details>

<details open><summary><code>src/lib/grades.ts</code> — geändert</summary>

```diff
 import { GRADES, type Grade } from '@/types/domain'
 
 /** Distribution: how often each grade occurs. */
 export type GradeDistribution = Record<Grade, number>
 
 /**
  * Type guard from `unknown` to `Grade`.
  *
  * After `if (isGrade(x))`, TypeScript treats `x` as a `Grade` - the only clean
  * way to get from runtime data (form input, localStorage, an HTTP response)
  * into a narrow type.
  */
 export function isGrade(value: unknown): value is Grade {
   return typeof value === 'number' && GRADES.includes(value as Grade)
 }
 
+/**
+ * Parses form input into a grade.
+ * Empty input -> `null` (= not assessed). Invalid input -> `undefined`.
+ *
+ * The distinction matters: "field cleared" is a valid action, "field contains
+ * 7" is an error the UI has to report.
+ */
+export function parseGrade(input: string): Grade | null | undefined {
+  const trimmed = input.trim()
+  if (trimmed === '') return null
+
+  // Number('') would be 0 - that's why the empty check comes first.
+  const value = Number(trimmed.replace(',', '.'))
+  return isGrade(value) ? value : undefined
+}
+
 /** Display of a possibly missing grade. */
 export function formatGrade(grade: Grade | null): string {
   return grade === null ? '–' : String(grade)
 }
 
 /** German grade notation with one decimal place: 2.3333 -> "2,3". */
 export function formatAverage(value: number | null): string {
   return value === null ? '–' : value.toFixed(1).replace('.', ',')
 }
 
 /**
  * Average across all *assigned* grades. `null` entries don't count (they are
  * not 0, they simply don't exist).
  * Returns `null` when there is nothing to average - never NaN to the outside.
  */
 export function average(grades: readonly (Grade | null)[]): number | null {
   const given = grades.filter((grade): grade is Grade => grade !== null)
   if (given.length === 0) return null
 
   const sum = given.reduce((total, grade) => total + grade, 0)
   return sum / given.length
 }
 
 /** Counts per grade. Grades with no occurrence are in there with 0, not missing. */
 export function distribution(grades: readonly (Grade | null)[]): GradeDistribution {
   const result = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } satisfies GradeDistribution
 
   for (const grade of grades) {
     if (grade !== null) result[grade] += 1
   }
   return result
 }
 
 /** Number of grades actually assigned. */
 export function gradedCount(grades: readonly (Grade | null)[]): number {
   return grades.reduce<number>((count, grade) => (grade === null ? count : count + 1), 0)
 }
```

</details>

<details open><summary><code>src/router/index.ts</code> — geändert</summary>

```diff
 import { createRouter, createWebHistory } from 'vue-router'
 import { useAuthStore } from '@/stores/auth'
 import type { Role } from '@/types/domain'
 
 /**
  * Declaration merging: TypeScript lets you extend an interface from a foreign
  * module. That makes `meta` type-safe - `meta: { rolle: 'x' }` is now a compile
  * error instead of a silent bug.
  */
 declare module 'vue-router' {
   interface RouteMeta {
     /** Reachable without signing in. */
     public?: boolean
     /** Only reachable for this role. */
     role?: Role
   }
 }
 
 const router = createRouter({
   // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
   history: createWebHistory(import.meta.env.BASE_URL),
   routes: [
     {
       path: '/login',
       name: 'login',
       component: () => import('@/views/LoginView.vue'),
       meta: { public: true },
     },
     {
       // Catch-all entry: the guard below forwards depending on the role.
       path: '/',
       name: 'home',
       redirect: { name: 'login' },
     },
     {
       path: '/lecturer/subjects',
       name: 'lecturer-subjects',
       // `() => import(...)` loads the view on its first visit only - the build
       // turns it into a separate file (chapter 20 shows it).
       component: () => import('@/views/lecturer/SubjectListView.vue'),
       meta: { role: 'lecturer' },
     },
     {
       path: '/lecturer/subjects/:subjectId',
       name: 'lecturer-grade-entry',
       // `props: true` passes the route params in as props. The view never
       // calls useRoute() itself and stays testable in isolation.
       props: true,
       component: () => import('@/views/lecturer/GradeEntryView.vue'),
       meta: { role: 'lecturer' },
     },
     {
       path: '/:pathMatch(.*)*',
       name: 'not-found',
       component: () => import('@/views/NotFoundView.vue'),
       meta: { public: true },
     },
   ],
 })
 
 /** Where a role lands after signing in. */
 function homeRouteFor(role: Role) {
   // There are no trainee views yet - chapter 13 adds them.
   return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'not-found' }
 }
 
+/** True while `signOut()` is navigating; the guard below reads it. */
+let signingOut = false
+
 /**
  * One global guard instead of `beforeEnter` per route: the rule ("signed in,
  * with the right role") applies to everything. Repeat it per route, and the
  * new route you forget stays unprotected.
  *
  * Return value: `true`/nothing = let through, a route object = redirect.
  */
 router.beforeEach((to) => {
   // The store may only be fetched *inside* the guard - when this module is
   // imported, the Pinia instance doesn't exist yet.
   const auth = useAuthStore()
 
+  // Signing out. A view's own leave guard has run before this one, with the
+  // user still signed in, and has agreed. Only now does the session end.
+  if (signingOut && to.name === 'login') {
+    auth.logout()
+    return true
+  }
+
   if (!auth.isAuthenticated) {
     if (to.meta.public) return true
     // Remember the destination, so sign-in can continue straight there.
     return { name: 'login', query: { redirect: to.fullPath } }
   }
 
   const role = auth.role!
 
   // Signed in, but on login or the catch-all entry -> to your own home route.
   if (to.name === 'login' || to.name === 'home') {
     return homeRouteFor(role)
   }
 
   // Wrong role -> back to your own home route instead of an error page.
   if (to.meta.role !== undefined && to.meta.role !== role) {
     return homeRouteFor(role)
   }
 
   return true
 })
 
+/**
+ * Leaves the page first and signs out second. The other way round, a view with
+ * unsaved work would be asked about it when its user is already gone.
+ */
+async function signOut() {
+  signingOut = true
+  try {
+    await router.push({ name: 'login' })
+  } finally {
+    signingOut = false
+  }
+}
+
 export default router
-export { homeRouteFor }
+export { homeRouteFor, signOut }
```

</details>

<details open><summary><code>src/views/lecturer/GradeEntryView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed, ref, watch } from 'vue'
-import { RouterLink } from 'vue-router'
+import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
 import { students, subjects } from '@/data/seed'
 import { useGradesStore } from '@/stores/grades'
 import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
 import { GRADES, type Grade, type StudentId } from '@/types/domain'
+import { useRandomGrades } from '@/composables/useRandomGrades'
+import GradeInput from '@/components/GradeInput.vue'
 import StatTile from '@/components/StatTile.vue'
 
 // Comes from the route (`props: true` in the router).
 const props = defineProps<{ subjectId: string }>()
 
 const gradesStore = useGradesStore()
+const { randomGradesFor } = useRandomGrades()
 
 /**
  * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
  * must not crash the view. `undefined` means: no such subject.
  */
 const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))
 
 /**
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
 const draftGrades = computed(() => students.map((student) => draft.value[student.id] ?? null))
 
 /** Does the draft differ from the saved state? Derived, never maintained. */
 const isDirty = computed(() =>
   students.some(
     (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
   ),
 )
 
+function fillRandom() {
+  // One new object instead of ten single assignments: one assignment, one
+  // render. And it fills the draft, not the store - you see the result first.
+  draft.value = randomGradesFor(students.map((student) => student.id))
+}
+
 function clearAll() {
   draft.value = Object.fromEntries(students.map((student) => [student.id, null]))
 }
 
 function save() {
   gradesStore.saveSubject(props.subjectId, draft.value)
   savedAt.value = new Date()
 }
+
+/**
+ * Protection against losing data by accident. These guards are attached to
+ * *this component* - they disappear along with it. Two of them, because the
+ * draft can get lost in two ways: leaving the view, or staying in it while the
+ * URL switches to another subject (the browser history can do that).
+ */
+function confirmDiscard() {
+  if (!isDirty.value) return true
+  return window.confirm('There are unsaved assessments. Leave the page anyway?')
+}
+
+onBeforeRouteLeave(confirmDiscard)
+onBeforeRouteUpdate(confirmDiscard)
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
 
     <div class="grid gap-4 sm:grid-cols-2">
       <StatTile label="Assessed" :value="`${gradedCount(draftGrades)} / ${students.length}`" />
       <StatTile label="Average" :value="formatAverage(average(draftGrades))" />
     </div>
 
     <div class="flex flex-wrap items-center gap-2">
       <button
         type="button"
+        class="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
+        @click="fillRandom"
+      >
+        Fill at random
+      </button>
+      <button
+        type="button"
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
         v-for="student in students"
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
-          Bare for now: a 9 gets straight into the draft (saveSubject filters
-          it out again). Chapter 11 replaces this with GradeInput.
+          `v-model` written out in its two halves. The reason is the type:
+          draft[id] may be `undefined` according to TypeScript
+          (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`. With
+          the two halves the value can be normalised on the way in. v-model is
+          exactly this shorthand.
         -->
-        <input
-          v-model.number="draft[student.id]"
-          type="number"
-          min="1"
-          max="5"
-          :aria-label="`Assessment for ${student.firstName} ${student.lastName}`"
-          class="w-16 rounded border border-slate-300 px-2 py-1 text-center tabular-nums"
+        <GradeInput
+          :model-value="draft[student.id] ?? null"
+          :label="`Assessment for ${student.firstName} ${student.lastName}`"
+          @update:model-value="(value) => (draft[student.id] = value)"
         />
       </li>
     </ul>
 
     <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
       <span v-for="grade in GRADES" :key="grade">
         {{ grade }}: {{ distribution(draftGrades)[grade] }}×
       </span>
     </p>
   </div>
 </template>
```

</details>

<!-- listing:end -->
