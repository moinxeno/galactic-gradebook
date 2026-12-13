# Kapitel 06 — Zwei Views unter eigenen URLs

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Vue Router](../concepts/07-router.md)

## Wo du stehst

Fächerliste und Notenansicht stecken beide in `App.vue`, und ein `ref` entscheidet, welche von beiden du
siehst. Das funktioniert, aber der Browser weiß nichts davon. Lädst du die Seite neu, landest du wieder
auf der Liste, der Zurück-Button hilft nicht, und du kannst niemandem einen Link auf ein einzelnes Fach
schicken.

## Was dazukommt

Diese Probleme löst du mit einem Router, der URLs mit Views verbindet. In diesem Kapitel fügst du
vue-router mit zwei Routen hinzu, verschiebst die beiden Bildschirme in eigene Dateien unter
`src/views/` und machst aus `App.vue` eine Hülle, die sie umgibt. Eine Anmeldung gibt es noch nicht.

```mermaid
flowchart TD
  main["main.ts<br/>+ app.use(router)"] --> App["App.vue<br/>RouterView"]
  App --> Router["+ router/index.ts"]
  Router --> List["+ views/lecturer/SubjectListView.vue"]
  Router --> Entry["+ views/lecturer/GradeEntryView.vue"]
  List --> Seed["data/seed.ts"]
  Entry --> Seed
  classDef new stroke-width:3px
  class Router,List,Entry new
```

**Die Routenkarte dieses Kapitels:**

```mermaid
flowchart LR
  Root["/"] -->|redirect| List["/lecturer/subjects<br/>SubjectListView"]
  List -->|RouterLink| Entry["/lecturer/subjects/:subjectId<br/>GradeEntryView"]
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 06` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 06 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Installiere den Router und binde ihn ein.** Anders als die Werkzeuge, die du bisher installiert
   hast, ist der Router Teil der Anwendung selbst: Sein Code wird an den Browser geschickt und läuft
   dort. Deshalb installierst du ihn **ohne** `-D`:

   ```bash
   npm install vue-router
   ```

   Du findest ihn in der `package.json` unter `dependencies`, nicht unter `devDependencies`. Das Paket zu
   installieren genügt aber nicht, denn deine App muss den Router auch kennen. Registriere ihn in
   `main.ts`, bevor die App eingehängt wird:

   **✎ `src/main.ts`** — geändert
   <!-- from: tutorial/steps/06-router-two-views/src/main.ts -->
   ```ts
   import './assets/main.css'

   import { createApp } from 'vue'

   import App from './App.vue'
   import router from './router'

   const app = createApp(App)

   app.use(router)

   app.mount('#app')
   ```

   `app.use` stellt den Router jeder Komponente zur Verfügung. `App.vue` kann nun auf die Überschrift und ein einziges `<RouterView />` zusammenschrumpfen:

   **✎ `src/App.vue`** — geändert
   <!-- from: tutorial/steps/06-router-two-views/src/App.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterView } from 'vue-router'
   </script>

   <template>
     <main class="mx-auto max-w-3xl space-y-6 p-8">
       <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
       <!-- The router renders the view that matches the URL here. -->
       <RouterView />
     </main>
   </template>
   ```

   Dieses Element ist ein Platzhalter: An dieser Stelle
   rendert der Router die View, die zur aktuellen URL passt, während alles darum herum auf dem Bildschirm
   bleibt.

2. **Definiere die Routen.** Lege `src/router/index.ts` an. Diese Datei ist die eine Stelle, die sagt,
   welche URL welche View zeigt. Sie verwendet `createWebHistory`, wodurch du normal aussehende Pfade wie
   `/lecturer/subjects` bekommst statt Pfade mit einem `#` darin. Außerdem enthält sie eine Weiterleitung
   von `/` auf die Fächerliste, damit Besuchende der Startseite nicht vor einem leeren Bildschirm stehen,
   und die beiden Routen:

   **★ `src/router/index.ts`** — neue Datei
   <!-- from: tutorial/steps/06-router-two-views/src/router/index.ts -->
   ```ts
   import { createRouter, createWebHistory } from 'vue-router'

   const router = createRouter({
     // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
     history: createWebHistory(import.meta.env.BASE_URL),
     routes: [
       {
         path: '/',
         redirect: { name: 'lecturer-subjects' },
       },
       {
         path: '/lecturer/subjects',
         name: 'lecturer-subjects',
         // `() => import(...)` loads the view on its first visit only - the build
         // turns it into a separate file (chapter 20 shows it).
         component: () => import('@/views/lecturer/SubjectListView.vue'),
       },
       {
         path: '/lecturer/subjects/:subjectId',
         name: 'lecturer-grade-entry',
         // `props: true` passes the route params in as props. The view never
         // calls useRoute() itself and stays testable in isolation.
         props: true,
         component: () => import('@/views/lecturer/GradeEntryView.vue'),
       },
     ],
   })

   export default router
   ```

   Die zweite Route verdient einen genaueren Blick. Der Doppelpunkt in `:subjectId` markiert einen Parameter, also einen Teil des Pfads, der sich von Fach
   zu Fach ändert. Mit `props: true` reicht der Router diesen Wert als gewöhnliches Prop an die View
   weiter. Die View muss deshalb den Router nicht fragen, wo sie ist. Das hält sie unabhängig und leicht
   testbar, weil ein Test einfach ein Prop übergeben kann.

   Die letzte Zeile, `() => import(...)`, heißt *Lazy Loading*. Der Code der View wird erst geladen, wenn
   jemand die Route zum ersten Mal besucht, sodass das erste Laden der Seite klein bleibt. In
   [Kapitel 20](20-build-deployment.md) siehst du in der Build-Ausgabe, dass jede so geladene View
   tatsächlich eine eigene Datei wird.

3. **Lege die beiden Views an.** Verschiebe den Inhalt aus `App.vue` in `SubjectListView.vue` und
   `GradeEntryView.vue` unter `src/views/lecturer/`. Ersetze in der Liste den Button durch einen Link: `<RouterLink :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }">`. Lege zuerst `src/views/lecturer/SubjectListView.vue` an:

   **★ `src/views/lecturer/SubjectListView.vue`** — neue Datei
   <!-- from: tutorial/steps/06-router-two-views/src/views/lecturer/SubjectListView.vue -->
   ```vue
   <script setup lang="ts">
   import { computed } from 'vue'
   import { RouterLink } from 'vue-router'
   import { createGradeBook, students, subjects } from '@/data/seed'
   import { average, formatAverage, gradedCount } from '@/lib/grades'
   import type { SubjectId } from '@/types/domain'
   import StatTile from '@/components/StatTile.vue'

   // Read-only for now - both views build their own copy. Chapter 10 moves the
   // grade book into a store that both share.
   const book = createGradeBook()

   function gradesOf(subjectId: SubjectId) {
     return students.map((student) => book[subjectId]?.[student.id] ?? null)
   }

   const rows = computed(() =>
     subjects.map((subject) => {
       const grades = gradesOf(subject.id)
       const graded = gradedCount(grades)

       return {
         subject,
         graded,
         isComplete: graded === students.length,
         average: average(grades),
       }
     }),
   )

   const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
   const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
   </script>

   <template>
     <div class="space-y-6">
       <div class="grid gap-4 sm:grid-cols-3">
         <StatTile label="Subjects" :value="String(subjects.length)" />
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
             <th class="py-2 pr-4 font-medium">Subject</th>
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
               {{ row.graded }} / {{ students.length }}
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

   Ein `RouterLink` rendert einen echten Link, man kann ihn also in einem neuen Tab öffnen oder seine
   Adresse kopieren, und der Router wechselt die View, ohne die Seite neu zu laden. Beachte, dass wir die
   Route über ihren Namen ansprechen und den Parameter getrennt übergeben. Ändert sich der Pfad einmal,
   musst du nur die Router-Datei anpassen, weil keine Komponente die URL aus Zeichenketten
   zusammengeklebt hat.

   **Probier's aus:** Öffne ein Fach und lade die Seite neu. In Kapitel 05 landetest du wieder auf der
   Liste, jetzt bleibst du beim Fach, und du kannst die Adresse in einen neuen Tab kopieren.

4. **Lass `GradeEntryView` ihr Fach finden.** Die View deklariert
   `defineProps<{ subjectId: string }>()` und sucht mit der ID das Fach in den Seed-Daten. Lege `src/views/lecturer/GradeEntryView.vue` an und beginne mit dem Script:

   **★ `src/views/lecturer/GradeEntryView.vue`** — neue Datei
   <!-- from: tutorial/steps/06-router-two-views/src/views/lecturer/GradeEntryView.vue -->
   ```vue
   <script setup lang="ts">
   import { computed } from 'vue'
   import { RouterLink } from 'vue-router'
   import { createGradeBook, students, subjects } from '@/data/seed'
   import { distribution } from '@/lib/grades'
   import { GRADES } from '@/types/domain'
   import GradeBadge from '@/components/GradeBadge.vue'

   // Comes from the route (`props: true` in the router).
   const props = defineProps<{ subjectId: string }>()

   const book = createGradeBook()

   /**
    * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
    * must not crash the view. `undefined` means: no such subject.
    */
   const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))

   const grades = computed(() =>
     students.map((student) => book[props.subjectId]?.[student.id] ?? null),
   )
   </script>
   ```

   Beide Views rufen nun `createGradeBook()` auf, jede hat also ihre eigene Kopie der Noten, und beide
   enthalten eine sehr ähnliche Zeile, die die Noten eines Fachs einsammelt. Diese Verdopplung ist
   Absicht. Sie macht keine Schwierigkeiten, solange die Noten nur angezeigt werden, und wird zu einem
   echten Problem, sobald eine View sie ändert. Das ist der Moment für einen gemeinsamen Store, in
   [Kapitel 10](10-grades-store-and-draft.md).

5. **Fange ein unbekanntes Fach ab.** Jetzt, wo die ID aus der URL kommt, kann dort jeder eintippen, was
   er will. Probiere `/lecturer/subjects/f99`. Stürzt deine View ab, ist das ein sehr typisches Ergebnis
   eines ersten Versuchs: Die Suche hat nichts gefunden, und das Template hat trotzdem versucht, den Namen
   des fehlenden Fachs zu lesen. Prüfe diesen Fall und zeige stattdessen eine freundliche Meldung mit einem Link zurück zur Liste. Das Template unter dem Script beginnt mit diesem Fall und zeigt sonst das Fach wie vorher die Liste:

   **★ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/06-router-two-views/src/views/lecturer/GradeEntryView.vue -->
   ```vue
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

       <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
         <li
           v-for="(student, index) in students"
           :key="student.id"
           class="flex items-center justify-between px-4 py-2"
         >
           <span>
             {{ student.lastName }}, {{ student.firstName }}
             <span class="ml-2 text-xs text-slate-400 tabular-nums">
               {{ student.matriculationNumber }}
             </span>
           </span>
           <GradeBadge :grade="grades[index] ?? null" />
         </li>
       </ul>

       <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
         <span v-for="grade in GRADES" :key="grade">
           {{ grade }}: {{ distribution(grades)[grade] }}×
         </span>
       </p>
     </div>
   </template>
   ```

6. **Merke dir, wie Vue Views wiederverwendet.** Ein Verhalten des Routers macht heute noch keine
   Probleme, wird aber bald wichtig. Navigierst du *direkt* von einer Fach-URL zu einer anderen, etwa von
   `f02` zu `f03`, passt beide Male dieselbe Route. Vue behält dann die vorhandene `GradeEntryView` und
   ändert nur ihr Prop `subjectId`, statt eine neue zu erzeugen.

   Alles, was aus dem Prop berechnet wird, folgt automatisch. Lokaler Zustand, der nur einmal beim
   Erzeugen der View kopiert wurde, würde dagegen weiter das alte Fach zeigen. Noch merkst du davon
   nichts, denn die View hat keinen lokalen Zustand, und jeder Link in deiner App führt über die Liste,
   wodurch eine frische View entsteht. In [Kapitel 10](10-grades-store-and-draft.md) bekommt das Formular
   lokalen Zustand, und dort schützt du ihn mit einem Watcher.

### Feinschliff

Das meiste Styling stammt aus [Kapitel 05](05-subject-list.md). Zwei Dinge sind neu. Der Zurück-Link über
der Überschrift verwendet `text-sm text-slate-500 hover:underline`, damit man ihn leicht findet, ohne dass
er mit der Überschrift konkurriert. Die Meldung „nicht gefunden" steht in einer Karte mit
`rounded-lg border border-slate-200 bg-white p-8`. Ihr Link braucht außerdem `inline-block`, weil ein
Link standardmäßig ein Inline-Element ist und vertikale Außenabstände wie `mt-4` bei Inline-Elementen
keine Wirkung haben.

## Was noch vereinfacht ist

Der Router kennt nun deine beiden Bildschirme, aber einiges fehlt noch. Alles davon folgt in einem
späteren Kapitel.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Jede URL steht allen offen. | Ohne Anmeldung gibt es noch nichts zu schützen. | [Kapitel 09](09-router-guards.md) |
| Es gibt keine 404-Route für unbekannte Pfade. | Das ist eine einzige zusätzliche Route, die wir ergänzen, sobald der Rest steht. | [Kapitel 09](09-router-guards.md) |
| Es gibt nur die Seite der Lehrenden. | Die Ansicht der Lernenden braucht zuerst eine Anmeldung. | [Kapitel 13](13-trainee-dashboard.md) |
| Das Formular zeigt Noten nur an. | Zum Bearbeiten braucht es einen Draft, den wir noch nicht gebaut haben. | [Kapitel 10](10-grades-store-and-draft.md) |
| Jede View baut ihre eigene Notenmatrix. | Nichts ändert die Noten, also können sich die Kopien nicht widersprechen. | [Kapitel 10](10-grades-store-and-draft.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] `/lecturer/subjects` zeigt die Liste, und ein Klick auf den Link eines Fachs führt zu dessen eigener
      URL, zum Beispiel `/lecturer/subjects/f01`.
- [ ] Ein Neuladen auf `/lecturer/subjects/f01` zeigt wieder dasselbe Fach.
- [ ] Der Zurück-Button des Browsers bringt dich zur Liste.
- [ ] Ein Aufruf von `/` leitet auf die Liste weiter.
- [ ] Ein Aufruf von `/lecturer/subjects/f99` zeigt eine Meldung, statt abzustürzen.
- [ ] Nach einem Neuladen auf der Liste zeigt der Netzwerk-Tab, dass `GradeEntryView.vue` erst
      angefordert wird, wenn du zum ersten Mal ein Fach öffnest.
- [ ] `vue-router` steht in der `package.json` unter `dependencies`, nicht unter `devDependencies`.
- [ ] Nach der Installation eines Pakets siehst du dir den Diff von `package.json` an und weißt, was jede
      neue Zeile bedeutet.

## Commit

Deine App hat nun echte URLs und funktioniert weiterhin. Sichere diesen Stand, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: router with subject list and assessment form"
```

## Zum Nachlesen

- [Konzepte: Vue Router](../concepts/07-router.md) behandelt Routen, Parameter, `props: true` und Lazy
  Loading ausführlicher.
- [Konzepte: Projektanatomie und npm](../concepts/16-project-anatomy.md) erklärt den Unterschied
  zwischen `dependencies` und `devDependencies`.
- [How-to: Paket hinzufügen](../how-to/add-a-package.md), samt dem Vorgehen bei `ERESOLVE`.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/06-router-two-views/`](../../steps/06-router-two-views/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 06
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/06-router-two-views
```

**7 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue
    StatTile.vue
  data/
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts
  router/
    index.ts ................      ★ neu
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue ....      ★ neu
      SubjectListView.vue ...      ★ neu
  App.vue ................... ✎ geändert
  main.ts ................... ✎ geändert
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json ........... ✎ geändert  (generiert)
package.json ................ ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details><summary><code>src/router/index.ts</code> — neu</summary>

```ts
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: { name: 'lecturer-subjects' },
    },
    {
      path: '/lecturer/subjects',
      name: 'lecturer-subjects',
      // `() => import(...)` loads the view on its first visit only - the build
      // turns it into a separate file (chapter 20 shows it).
      component: () => import('@/views/lecturer/SubjectListView.vue'),
    },
    {
      path: '/lecturer/subjects/:subjectId',
      name: 'lecturer-grade-entry',
      // `props: true` passes the route params in as props. The view never
      // calls useRoute() itself and stays testable in isolation.
      props: true,
      component: () => import('@/views/lecturer/GradeEntryView.vue'),
    },
  ],
})

export default router
```

</details>

<details><summary><code>src/views/lecturer/GradeEntryView.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { createGradeBook, students, subjects } from '@/data/seed'
import { distribution } from '@/lib/grades'
import { GRADES } from '@/types/domain'
import GradeBadge from '@/components/GradeBadge.vue'

// Comes from the route (`props: true` in the router).
const props = defineProps<{ subjectId: string }>()

const book = createGradeBook()

/**
 * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
 * must not crash the view. `undefined` means: no such subject.
 */
const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))

const grades = computed(() =>
  students.map((student) => book[props.subjectId]?.[student.id] ?? null),
)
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

    <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      <li
        v-for="(student, index) in students"
        :key="student.id"
        class="flex items-center justify-between px-4 py-2"
      >
        <span>
          {{ student.lastName }}, {{ student.firstName }}
          <span class="ml-2 text-xs text-slate-400 tabular-nums">
            {{ student.matriculationNumber }}
          </span>
        </span>
        <GradeBadge :grade="grades[index] ?? null" />
      </li>
    </ul>

    <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
      <span v-for="grade in GRADES" :key="grade">
        {{ grade }}: {{ distribution(grades)[grade] }}×
      </span>
    </p>
  </div>
</template>
```

</details>

<details><summary><code>src/views/lecturer/SubjectListView.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { createGradeBook, students, subjects } from '@/data/seed'
import { average, formatAverage, gradedCount } from '@/lib/grades'
import type { SubjectId } from '@/types/domain'
import StatTile from '@/components/StatTile.vue'

// Read-only for now - both views build their own copy. Chapter 10 moves the
// grade book into a store that both share.
const book = createGradeBook()

function gradesOf(subjectId: SubjectId) {
  return students.map((student) => book[subjectId]?.[student.id] ?? null)
}

const rows = computed(() =>
  subjects.map((subject) => {
    const grades = gradesOf(subject.id)
    const graded = gradedCount(grades)

    return {
      subject,
      graded,
      isComplete: graded === students.length,
      average: average(grades),
    }
  }),
)

const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
</script>

<template>
  <div class="space-y-6">
    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile label="Subjects" :value="String(subjects.length)" />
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
          <th class="py-2 pr-4 font-medium">Subject</th>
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
            {{ row.graded }} / {{ students.length }}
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

<details open><summary><code>src/App.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
-import { computed, ref } from 'vue'
-import { createGradeBook, students, subjects } from '@/data/seed'
-import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
-import { GRADES, type SubjectId } from '@/types/domain'
-import GradeBadge from '@/components/GradeBadge.vue'
-import StatTile from '@/components/StatTile.vue'
-
-const book = ref(createGradeBook())
-
-/** All grades of one subject, in roster order. */
-function gradesOf(subjectId: SubjectId) {
-  return students.map((student) => book.value[subjectId]?.[student.id] ?? null)
-}
-
-/**
- * A row is more than a subject: it carries progress and average along with
- * it. That enrichment belongs in a `computed`, not in the template - there it
- * would run again on every render.
- */
-const rows = computed(() =>
-  subjects.map((subject) => {
-    const grades = gradesOf(subject.id)
-    const graded = gradedCount(grades)
-
-    return {
-      subject,
-      graded,
-      isComplete: graded === students.length,
-      average: average(grades),
-    }
-  }),
-)
-
-const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
-
-// flatMap: one list of every grade across every subject, then one average.
-const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
-
-// The selection lives in a ref. A reload forgets it - chapter 06 fixes that.
-const selectedId = ref<SubjectId | null>(null)
-
-const selected = computed(() => subjects.find((subject) => subject.id === selectedId.value))
-const selectedGrades = computed(() => (selectedId.value === null ? [] : gradesOf(selectedId.value)))
+import { RouterView } from 'vue-router'
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
     <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
-
-    <!-- The list -->
-    <template v-if="selected === undefined">
-      <div class="grid gap-4 sm:grid-cols-3">
-        <StatTile label="Subjects" :value="String(subjects.length)" />
-        <StatTile
-          label="Open"
-          :value="String(openCount)"
-          :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
-        />
-        <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
-      </div>
-
-      <table class="w-full text-left text-sm">
-        <thead class="border-b border-slate-300 text-slate-500">
-          <tr>
-            <th class="py-2 pr-4 font-medium">Subject</th>
-            <th class="py-2 pr-4 font-medium">Semester</th>
-            <th class="py-2 pr-4 font-medium">Progress</th>
-            <th class="py-2 pr-4 text-right font-medium">Ø</th>
-            <th class="py-2"></th>
-          </tr>
-        </thead>
-        <tbody class="divide-y divide-slate-200">
-          <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-100">
-            <td class="py-3 pr-4">
-              <div class="font-medium">{{ row.subject.name }}</div>
-              <div class="text-xs text-slate-500">
-                {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
-              </div>
-            </td>
-            <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
-            <td
-              class="py-3 pr-4 tabular-nums"
-              :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
-            >
-              {{ row.graded }} / {{ students.length }}
-            </td>
-            <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
-            <td class="py-3 text-right">
-              <button
-                type="button"
-                class="font-medium text-sky-700 hover:underline"
-                @click="selectedId = row.subject.id"
-              >
-                {{ row.isComplete ? 'Edit' : 'Assess' }}
-              </button>
-            </td>
-          </tr>
-        </tbody>
-      </table>
-    </template>
-
-    <!-- One subject -->
-    <template v-else>
-      <div>
-        <button
-          type="button"
-          class="text-sm text-slate-500 hover:underline"
-          @click="selectedId = null"
-        >
-          ← All subjects
-        </button>
-        <h2 class="mt-1 text-2xl font-semibold">{{ selected.name }}</h2>
-        <p class="text-sm text-slate-500">
-          {{ selected.shortName }} · semester {{ selected.semester }} · {{ selected.ects }} ECTS
-        </p>
-      </div>
-
-      <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
-        <li
-          v-for="(student, index) in students"
-          :key="student.id"
-          class="flex items-center justify-between px-4 py-2"
-        >
-          <span>
-            {{ student.lastName }}, {{ student.firstName }}
-            <span class="ml-2 text-xs text-slate-400 tabular-nums">
-              {{ student.matriculationNumber }}
-            </span>
-          </span>
-          <GradeBadge :grade="selectedGrades[index] ?? null" />
-        </li>
-      </ul>
-
-      <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
-        <span v-for="grade in GRADES" :key="grade">
-          {{ grade }}: {{ distribution(selectedGrades)[grade] }}×
-        </span>
-      </p>
-    </template>
+    <!-- The router renders the view that matches the URL here. -->
+    <RouterView />
   </main>
 </template>
```

</details>

<details open><summary><code>src/main.ts</code> — geändert</summary>

```diff
 import './assets/main.css'
 
 import { createApp } from 'vue'
 
 import App from './App.vue'
+import router from './router'
 
-createApp(App).mount('#app')
+const app = createApp(App)
+
+app.use(router)
+
+app.mount('#app')
```

</details>

<details open><summary><code>package.json</code> — geändert</summary>

```diff
 {
   "name": "my-gradebook",
   "private": true,
   "version": "0.0.0",
   "type": "module",
   "scripts": {
     "dev": "vite",
     "build": "vue-tsc -b && vite build",
     "preview": "vite preview",
     "type-check": "vue-tsc --build",
     "lint": "run-s \"lint:*\"",
     "lint:oxlint": "oxlint . --fix",
     "lint:eslint": "eslint . --fix --cache",
     "format": "prettier --write --experimental-cli src/"
   },
   "dependencies": {
-    "vue": "^3.5.46"
+    "vue": "^3.5.46",
+    "vue-router": "^5.6.1"
   },
   "devDependencies": {
     "@tailwindcss/vite": "^4.3.5",
     "@types/node": "^26.6.6",
     "@vitejs/plugin-vue": "^6.0.11",
     "@vue/eslint-config-typescript": "^14.9.0",
     "@vue/tsconfig": "^0.9.1",
     "eslint": "^10.16.0",
     "eslint-config-prettier": "^10.1.9",
     "eslint-plugin-oxlint": "^1.97.0",
     "eslint-plugin-vue": "^10.13.0",
     "jiti": "^2.7.0",
     "npm-run-all2": "^9.1.0",
     "oxlint": "^1.97.0",
     "prettier": "^3.10.2",
     "tailwindcss": "^4.3.5",
     "typescript": "~6.0.3",
     "vite": "^8.4.0",
     "vite-plugin-vue-devtools": "^8.2.1",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<!-- listing:end -->
