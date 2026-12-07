# Kapitel 06 — Zwei Views unter eigenen URLs

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Vue Router](../konzepte/07-router.md)

## Wo du stehst

Fächerliste und Notenformular stecken beide in `App.vue`, umgeschaltet über einen `ref`. Ein
Reload wirft dich zurück auf die Liste, und einen Link auf ein einzelnes Fach gibt es nicht.

## Was dazukommt

vue-router mit zwei Routen. `App.vue` wird zur Hülle, die beiden Views ziehen nach
`src/views/` um. Noch ohne Anmeldung.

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

1. **Installieren und verdrahten.** Der Router ist eine Laufzeitbibliothek — er wird an den
   Browser ausgeliefert —, also diesmal **ohne** `-D`:

   ```bash
   npm install vue-router
   ```

   Er landet in der `package.json` unter `dependencies`, nicht unter `devDependencies`. Dann in
   `main.ts`:

   ```ts
   import router from './router'

   const app = createApp(App)
   app.use(router)
   app.mount('#app')
   ```

   `App.vue` schrumpft auf die Überschrift und `<RouterView />` — die Stelle, an der der Router
   die View rendert, die zur URL passt.

2. **`src/router/index.ts`** mit `createWebHistory`, einer Umleitung von `/` auf die Liste und
   den beiden Routen. Für die zweite:

   ```ts
   {
     path: '/lecturer/subjects/:subjectId',
     name: 'lecturer-grade-entry',
     props: true,
     component: () => import('@/views/lecturer/GradeEntryView.vue'),
   }
   ```

   `props: true` reicht den Routenparameter als Prop herein. Die View ruft dann nie
   `useRoute()` auf und bleibt für sich testbar — das zahlt sich in
   [Kapitel 19](19-tests-vitest.md) aus. `() => import(...)` lädt die View erst beim ersten
   Besuch; in [Kapitel 20](20-build-deployment.md) siehst du in der Build-Ausgabe, dass dabei
   tatsächlich eigene Dateien entstehen.

3. **Die beiden Views anlegen** und den Inhalt aus `App.vue` herüberziehen. Die Liste verlinkt
   mit `<RouterLink :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }">`
   statt mit einem Button — benannte Routen mit Parametern, keine zusammengeklebten Strings.

4. **`GradeEntryView`** nimmt `defineProps<{ subjectId: string }>()` und sucht das Fach selbst
   im Seed. Beide Views rufen `createGradeBook()` für ihre eigene, nur lesende Kopie der Noten
   auf — und beide tragen dieselbe `gradesOf`-Zeile. Diese Verdopplung ist Absicht: Sie ist das
   Jucken, das ein Store in [Kapitel 10](10-grades-store-und-draft.md) kratzt.

5. **Ein unbekanntes Fach abfangen.** Ruf `/lecturer/subjects/f99` auf. Stürzt die View ab, ist
   das der normale erste Versuch: Eine ID aus der URL ist frei gewählt. Zeig stattdessen eine
   freundliche Meldung mit einem Link zurück zur Liste.

6. **Der Watcher, den du bald brauchst.** Wechsle über die Liste von `f02` zu `f03`. Hätte die
   View lokalen State, bliebe er stehen — Vue verwendet die Komponente weiter, weil dieselbe
   Route passt. Noch merkst du nichts; in [Kapitel 10](10-grades-store-und-draft.md) ist genau
   das der Bug, durch den du Noten ins falsche Fach einträgst.

### Feinschliff

Größtenteils aus Kapitel 05 übernommen. Neu: der Zurück-Link
`text-sm text-slate-500 hover:underline` über der Überschrift, und eine Karte für den Fall
„nicht gefunden" — `rounded-lg border border-slate-200 bg-white p-8`. `inline-block` an ihrem
Link sorgt dafür, dass der Abstand `mt-4` greift; vertikale Margins wirken an Inline-Elementen
nicht.

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Jede URL steht allen offen | ohne Anmeldung gibt es nichts zu schützen | [Kapitel 09](09-router-guards.md) |
| Keine 404-Route | eine Route mehr, sobald der Rest steht | [Kapitel 09](09-router-guards.md) |
| Nur die Seite der Lehrenden | die Ansicht der Lernenden braucht erst eine Anmeldung | [Kapitel 13](13-student-dashboard.md) |
| Das Formular zeigt Noten nur an | Eingabe braucht den Draft | [Kapitel 10](10-grades-store-und-draft.md) |
| Jede View baut ihre eigene Notenmatrix | nur lesend, also merkt es noch niemand | [Kapitel 10](10-grades-store-und-draft.md) |

## Review

- [ ] `/lecturer/subjects` zeigt die Liste, ein Klick führt nach `/lecturer/subjects/f01`
- [ ] Ein Reload auf `/lecturer/subjects/f01` zeigt weiterhin dasselbe Fach
- [ ] Der Zurück-Button des Browsers funktioniert
- [ ] `/` leitet auf die Liste um
- [ ] `/lecturer/subjects/f99` zeigt eine Meldung, statt abzustürzen
- [ ] Im Netzwerk-Tab lädt der erste Klick einen eigenen JS-Chunk
- [ ] `vue-router` steht in der `package.json` unter `dependencies`, nicht unter
      `devDependencies`

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: Router mit Fächerliste und Bewertungsformular"
```

## Zum Nachlesen

- [Konzepte: Vue Router](../konzepte/07-router.md) — Routen, Parameter, `props: true`, Lazy Loading
- [Konzepte: Projektanatomie und npm](../konzepte/16-projektanatomie.md) — `dependencies`
  vs. `devDependencies`

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/06-router-two-views/`](../../../steps/06-router-two-views/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/06-router-two-views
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
    index.ts  ★ neu
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue  ★ neu
      SubjectListView.vue  ★ neu
  App.vue  ✎ geändert
  main.ts  ✎ geändert
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json  ✎ geändert  (generiert)
package.json  ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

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

<details><summary><code>src/App.vue</code> — geändert</summary>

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

</details>

<details><summary><code>src/main.ts</code> — geändert</summary>

```ts
import './assets/main.css'

import { createApp } from 'vue'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(router)

app.mount('#app')
```

</details>

<details><summary><code>package.json</code> — geändert</summary>

```json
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
    "vue": "^3.5.46",
    "vue-router": "^5.6.1"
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
