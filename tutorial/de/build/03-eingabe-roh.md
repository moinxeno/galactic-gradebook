# Kapitel 03 — Bewertungen eintragen, noch roh

> **Zeit:** ca. 0,5–1 h
> **Konzepte:** [Vue-Reaktivität](../konzepte/04-vue-reactivity.md),
> [Komponenten](../konzepte/05-komponenten.md)

## Wo du stehst

Eine Notenliste aus `GradeBadge`-Komponenten, darüber drei Kennzahlen. Die Zahlen kommen aus
einem hartcodierten Array.

## Was dazukommt

Ein Eingabefeld und zwei Buttons: Note hinzufügen, Note entfernen. Noch ohne Prüfung — eine 9
rutscht hier noch durch.

```mermaid
flowchart TD
  App["App.vue<br/>+ addGrade() / removeGrade()"] --> Badge["GradeBadge.vue"]
  App --> Tile["StatTile.vue"]
  classDef new stroke-width:3px
  class App new
```

## Der Weg

1. **IDs statt Indizes.** Bevor du etwas entfernen kannst, brauchen die Einträge eine stabile
   Identität. Aus `ref([1, 3, 2])` wird:

   ```ts
   type Entry = { id: number; grade: number }

   let nextId = 1
   const entries = ref<Entry[]>([
     { id: nextId++, grade: 1 },
     { id: nextId++, grade: 3 },
     { id: nextId++, grade: 2 },
   ])
   ```

   Und im Template `:key="entry.id"`. Warum das keine Fußnote ist, erklärt
   [Vue-Reaktivität](../konzepte/04-vue-reactivity.md#listen): Mit `:key="index"` behält beim
   Löschen die falsche Zeile ihren Zustand.

2. **Eingabe mit `v-model`:**

   ```vue
   <script setup lang="ts">
   const input = ref('')

   function addGrade() {
     const value = Number(input.value)
     // Deliberately unvalidated - chapter 11 turns this into something solid.
     entries.value.push({ id: nextId++, grade: value })
     input.value = ''
   }

   function removeGrade(id: number) {
     entries.value = entries.value.filter((entry) => entry.id !== id)
   }
   </script>

   <template>
     <form @submit.prevent="addGrade">
       <input v-model="input" type="number" min="1" max="5" />
       <button type="submit">Add</button>
     </form>
   </template>
   ```

   `@submit.prevent` an einem echten `<form>` statt `@click` am Button: Nur so funktioniert die
   Eingabetaste im Feld.

3. **Entfernen über einen Emit.** Gib `GradeBadge` einen Button und lass die Komponente
   `remove` melden, statt den Button daneben zu setzen. Das ist die kleinste sinnvolle Übung für
   Emits:

   ```ts
   const emit = defineEmits<{
     remove: []
   }>()
   ```

   `remove: []` heißt: ein Event ohne Nutzdaten. Im Template ruft der Button `emit('remove')`
   auf; in `App.vue` hörst du mit
   `<GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />` zu.

   Die Komponente entfernt selbst nichts. Sie meldet, was passiert ist, und die Elternkomponente
   entscheidet — das Gegenstück dazu, dass Props nur in eine Richtung gehen.

4. **Die Noten werden ein `computed`.** Durchschnitt, Verteilung und „häufigste Note" aus
   Kapitel 02 arbeiten weiter auf einer Liste von Zahlen. Gib ihnen eine:

   ```ts
   const grades = computed(() => entries.value.map((entry) => entry.grade))
   ```

   Die Verteilung braucht eine Änderung: Eine 9 hat in `{ 1: 0, …, 5: 0 }` keinen Platz, und
   `undefined + 1` ist `NaN`. Schreib `counts[grade] = (counts[grade] ?? 0) + 1`.

5. **Die Lücke ausprobieren.** Tipp eine `9` ein und drück Add. Die Verteilung bekommt einen
   Eintrag, den es gar nicht geben dürfte, und der Durchschnitt ist Unsinn. Merk dir, wie das
   aussieht — genau das räumt [Kapitel 11](11-grade-input.md) auf.

### Feinschliff

- Das Eingabefeld: `w-20 rounded border border-slate-300 px-2 py-1` — schmal, abgerundet, ein
  sichtbarer Rahmen. Formularelemente haben nach Tailwinds Reset (*Preflight*) fast kein Styling
  mehr; ohne Rahmen ist das Feld unsichtbar.
- `flex items-center gap-2` am `<form>`: Feld und Button in einer Zeile, vertikal zentriert.
- Das `×` in `GradeBadge` steckt im Scoped CSS, mit einer `:hover`-Farbe — dieselbe Idee wie
  Tailwinds Variante `hover:`, nur von Hand geschrieben.

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Jede Zahl wird akzeptiert | die Prüfung braucht den Typ `Grade` und `parseGrade` | [Kapitel 11](11-grade-input.md) |
| Die Eingabe ist ein nacktes `<input>` | eine eigene Komponente lohnt erst bei zehn Feldern | [Kapitel 11](11-grade-input.md) |
| Noten hängen an nichts — kein Fach, keine Person | das Datenmodell fehlt noch | [Kapitel 04](04-seed-und-typen.md) |
| Die Oberfläche zum Hinzufügen/Entfernen ist Wegwerfcode | sie übt `v-model` und Emits; ab Kapitel 04 gehört jede Note einer Person und wird Zeile für Zeile eingetragen | [Kapitel 04](04-seed-und-typen.md), [Kapitel 10](10-grades-store-und-draft.md) |
| `let nextId` als Zähler auf Modulebene | echte IDs kommen aus dem Seed | [Kapitel 04](04-seed-und-typen.md) |
| Beim Reload ist alles weg | Persistenz bekommt ein eigenes Kapitel | [Kapitel 12](12-localstorage-composable.md) |

## Review

- [ ] Add hängt an die Liste an, leert das Feld und aktualisiert jede Kennzahl
- [ ] Entfernen trifft **die** Zeile, die du geklickt hast — auch die in der Mitte
- [ ] Die Eingabetaste im Feld löst Add aus
- [ ] Eine `9` rutscht durch (das ist hier der erwartete Stand, kein Bug)
- [ ] `npm run type-check` und `npm run lint` sind sauber

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: Noten hinzufügen und entfernen"
```

## Zum Nachlesen

- [Konzepte: Vue-Reaktivität](../konzepte/04-vue-reactivity.md) — `v-for`, `:key`, Event-Modifier
- [Konzepte: Komponenten](../konzepte/05-komponenten.md) — Emits

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/03-raw-input/`](../../../steps/03-raw-input/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/03-raw-input
```

**2 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue  ✎ geändert
    StatTile.vue
  App.vue  ✎ geändert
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

<details><summary><code>src/components/GradeBadge.vue</code> — geändert</summary>

```vue
<script setup lang="ts">
defineProps<{
  grade: number | null
}>()

// A component never changes its parent's data. It announces what happened,
// and the parent decides. `remove: []` means: an event without payload.
const emit = defineEmits<{
  remove: []
}>()
</script>

<template>
  <span class="badge">
    {{ grade === null ? '–' : grade }}
    <button type="button" class="remove" aria-label="Remove" @click="emit('remove')">×</button>
  </span>
</template>

<!--
  `scoped` limits these rules to this component: Vue adds a unique attribute
  to the elements and to the selectors. From chapter 17 on, Tailwind classes
  replace this block - but you should have seen scoped CSS once.
-->
<style scoped>
.badge {
  display: inline-flex;
  min-width: 2rem;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  border-radius: 0.5rem;
  padding: 0.25rem 0.5rem;
  background: #e2e8f0;
  font-variant-numeric: tabular-nums;
}

.remove {
  color: #64748b;
}

.remove:hover {
  color: #dc2626;
}
</style>
```

</details>

<details><summary><code>src/App.vue</code> — geändert</summary>

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import GradeBadge from './components/GradeBadge.vue'
import StatTile from './components/StatTile.vue'

// Every entry gets a stable identity - the prerequisite for removing one.
type Entry = { id: number; grade: number }

// A module-level counter. Real IDs come from the seed in chapter 04.
let nextId = 1
const entries = ref<Entry[]>([
  { id: nextId++, grade: 1 },
  { id: nextId++, grade: 3 },
  { id: nextId++, grade: 2 },
  { id: nextId++, grade: 5 },
  { id: nextId++, grade: 2 },
])

const grades = computed(() => entries.value.map((entry) => entry.grade))

const average = computed(() => {
  if (grades.value.length === 0) return null
  const sum = grades.value.reduce((a, b) => a + b, 0)
  return sum / grades.value.length
})

const distribution = computed(() => {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  // `?? 0`: a 9 has no slot yet. Without it, 9 would become NaN.
  for (const grade of grades.value) counts[grade] = (counts[grade] ?? 0) + 1
  return counts
})

/** The grade that occurs most often - the first one wins a tie. */
const mostCommon = computed(() => {
  let best: number | null = null
  for (const [grade, count] of Object.entries(distribution.value)) {
    if (count > 0 && (best === null || count > distribution.value[best])) best = Number(grade)
  }
  return best
})

const input = ref('')

function addGrade() {
  const value = Number(input.value)
  // Deliberately unvalidated - chapter 11 turns this into something solid.
  entries.value.push({ id: nextId++, grade: value })
  input.value = ''
}

function removeGrade(id: number) {
  entries.value = entries.value.filter((entry) => entry.id !== id)
}
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>

    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile label="Grades" :value="String(grades.length)" />
      <StatTile label="Average" :value="average === null ? '–' : average.toFixed(1)" />
      <StatTile
        label="Most common"
        :value="mostCommon === null ? '–' : String(mostCommon)"
        hint="the first one wins a tie"
      />
    </div>

    <!-- A real <form> with @submit.prevent: only then does Enter in the field work. -->
    <form class="flex items-center gap-2" @submit.prevent="addGrade">
      <input
        v-model="input"
        type="number"
        min="1"
        max="5"
        aria-label="New grade"
        class="w-20 rounded border border-slate-300 px-2 py-1"
      />
      <button type="submit" class="rounded bg-slate-800 px-4 py-1.5 text-white hover:bg-slate-700">
        Add
      </button>
    </form>

    <ul class="flex flex-wrap gap-2">
      <!-- The key is the ID, not the index: removing from the middle stays correct. -->
      <li v-for="entry in entries" :key="entry.id">
        <GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />
      </li>
    </ul>

    <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
      {{ grade }}: {{ count }}×
    </p>
  </main>
</template>
```

</details>

<!-- listing:end -->
