# Kapitel 03 — Bewertungen eintragen, noch roh

> **Zeit:** ca. 0,5–1 h
> **Konzepte:** [Vue-Reaktivität](../concepts/04-vue-reactivity.md),
> [Komponenten](../concepts/05-components.md)

## Wo du stehst

Deine Seite zeigt eine Liste von `GradeBadge`-Komponenten mit drei Kennzahlen darüber. Die Zahlen
stammen noch aus einem Array, das im Quelltext steht.

## Was dazukommt

Jetzt dürfen die Nutzenden die Daten ändern. Du ergänzt ein Eingabefeld und zwei Aktionen: eine Note
hinzufügen und eine entfernen. Die Eingabe wird noch nicht richtig geprüft, und wir sehen uns an, was
dabei durchrutscht.

```mermaid
flowchart TD
  App["App.vue<br/>+ addGrade() / removeGrade()"] --> Badge["GradeBadge.vue"]
  App --> Tile["StatTile.vue"]
  classDef new stroke-width:3px
  class App new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 03` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 03 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Gib jedem Eintrag eine ID.** Bevor du Einträge entfernen kannst, braucht jeder eine Identität, die
   gleich bleibt, wenn sich die Liste ändert. Statt einer Liste schlichter Zahlen führst du nun eine Liste von Objekten. Öffne `src/App.vue` und ändere den Anfang des Scripts. Die letzte Zeile leitet die Liste schlichter Zahlen aus den Einträgen ab, das erklärt Schritt 4:

   **✎ `src/App.vue`** — geändert
   <!-- from: tutorial/steps/03-raw-input/src/App.vue -->
   ```ts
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
   ```

   Verwende im Template `:key="entry.id"`. Das ist mehr als eine Kleinigkeit. Mit `:key="index"` kann beim
   Löschen eines Eintrags passieren, dass Vue den Zustand der falschen Zeile behält, weil alle folgenden
   Einträge um eine Position nach oben rücken. Warum, erklärt die Seite
   [Vue-Reaktivität](../concepts/04-vue-reactivity.md#listen).

2. **Verbinde ein Eingabefeld mit `v-model`.** `v-model` hält eine Variable und ein Formularfeld in
   beide Richtungen synchron: Was die Nutzenden tippen, landet in der Variable, und eine Änderung der
   Variable erscheint im Feld.

   Ergänze am Ende des Scripts in `src/App.vue`, unter `mostCommon`, den Zustand des Feldes und die beiden Funktionen:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/03-raw-input/src/App.vue -->
   ```vue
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
   ```

   Setze dann im Template von `src/App.vue` das Formular über die Liste und verwende die ID als Schlüssel:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/03-raw-input/src/App.vue -->
   ```vue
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
   ```

   Beachte, dass die Funktion das Feld nach dem Hinzufügen leert, sodass man gleich die nächste Note
   tippen kann. Beachte auch, dass `@submit.prevent` an einem echten `<form>` hängt und nicht `@click` am
   Button. Nur ein Formular reagiert auf die Eingabetaste im Feld, und `.prevent` verhindert, dass der
   Browser beim Absenden die Seite neu lädt.

3. **Entferne Einträge mit einem Emit.** Gib `GradeBadge` einen Button und lass die Komponente beim
   Klick ein Ereignis `remove` melden. Das ist die kleinste sinnvolle Übung für Emits:

   Öffne `src/components/GradeBadge.vue` und ändere es so:

   **✎ `src/components/GradeBadge.vue`** — geändert
   <!-- from: tutorial/steps/03-raw-input/src/components/GradeBadge.vue -->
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
   …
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
   ```

   Der Eintrag `remove: []` deklariert ein Ereignis ohne Daten. Im Template ruft der Button
   `emit('remove')` auf, und `App.vue` hört mit
   `<GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />` zu.

   Beachte, dass das Badge selbst nichts entfernt. Es meldet nur, was passiert ist, und die
   Elternkomponente, der die Liste gehört, entscheidet, was zu tun ist. Das ist das Gegenstück dazu, dass
   Props nur in eine Richtung fließen.

4. **Leite die Notenliste wieder ab.** Durchschnitt, Verteilung und häufigste Note aus Kapitel 02
   arbeiten alle mit einer Liste schlichter Zahlen. Statt sie umzuschreiben, leitest du eine solche Liste aus deinen Einträgen ab. Diese Zeile hast du in Schritt 1 geschrieben: das `computed` `grades`.

   Die Verteilung braucht eine kleine Änderung. Ein Wert außerhalb von 1 bis 5 hat in
   `{ 1: 0, …, 5: 0 }` keinen Platz, und `undefined` plus 1 ergibt `NaN`. Mit
   `counts[grade] = (counts[grade] ?? 0) + 1` vermeidest du das:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/03-raw-input/src/App.vue -->
   ```ts
     const sum = grades.value.reduce((a, b) => a + b, 0)
     return sum / grades.value.length
   })

   const distribution = computed(() => {
     const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
     // `?? 0`: a 9 has no slot yet. Without it, 9 would become NaN.
     for (const grade of grades.value) counts[grade] = (counts[grade] ?? 0) + 1
   ```

5. **Finde die Lücke.** Tippe zuerst eine `9` ein und drücke *Add*. Der Browser hält dich auf und zeigt
   eine Meldung, weil das Feld `min="1"` und `max="5"` angibt. Das kann sich wie eine Prüfung anfühlen,
   ist aber nur ein Komfort des Browsers. Lass das Feld nun leer und drücke *Add*. Ein leeres Feld besteht
   die Prüfung des Browsers, `Number('')` macht daraus `0`, und in deiner Liste erscheint die Note 0. Die
   Verteilung bekommt einen Eintrag, den es nicht geben dürfte, und der Durchschnitt stimmt nicht mehr.

   Dein eigener Code hat an keiner Stelle etwas geprüft. Merke dir, wie das aussieht, denn
   [Kapitel 11](11-grade-input.md) behebt es richtig.

   **Probier's aus:** Ersetze in `removeGrade` das `filter` durch `entries.value.splice(id, 1)`. Füge ein
   paar Noten hinzu und entferne das dritte Badge, dann ein weiteres. Welches Badge verschwindet, und
   warum ist eine ID nicht dasselbe wie eine Position? Setze danach das `filter` wieder ein.

### Feinschliff

Das Eingabefeld verwendet `w-20 rounded border border-slate-300 px-2 py-1` und ist damit schmal,
abgerundet und sichtbar. Der Rahmen ist wichtig: Tailwinds Grund-Reset namens *Preflight* entfernt den
größten Teil des Standardstylings von Formularelementen, ein Feld ohne Rahmen wäre daher schwer zu
finden. Am `<form>` stellt `flex items-center gap-2` Feld und Button in eine Zeile und zentriert beide
vertikal. Der Button `×` in `GradeBadge` wird im Scoped CSS gestaltet und ändert bei `:hover` seine
Farbe. Das ist dieselbe Idee wie Tailwinds Variante `hover:`, nur von Hand geschrieben.

## Was noch vereinfacht ist

Diese Fassung ist absichtlich grob. Die Tabelle zeigt, welche Abkürzungen sie nimmt und wo sie behoben
werden.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Der Code akzeptiert jede Zahl, auch 0. | Eine richtige Prüfung braucht den Typ `Grade` und eine Funktion `parseGrade`. | [Kapitel 11](11-grade-input.md) |
| Die Eingabe ist ein nacktes `<input>`. | Eine eigene Komponente lohnt erst, wenn es zehn Felder sind. | [Kapitel 11](11-grade-input.md) |
| Die Noten gehören zu keinem Fach und keiner Person. | Das Datenmodell fehlt noch. | [Kapitel 04](04-seed-and-types.md) |
| Die Oberfläche zum Hinzufügen und Entfernen ist vorläufig. | An ihr übst du `v-model` und Emits. Ab Kapitel 04 gehört jede Note zu einer Person und wird Zeile für Zeile eingetragen. | [Kapitel 04](04-seed-and-types.md), [Kapitel 10](10-grades-store-and-draft.md) |
| Ein Zähler namens `nextId` erzeugt die IDs. | Echte IDs kommen später aus den Seed-Daten. | [Kapitel 04](04-seed-and-types.md) |
| Beim Neuladen geht alles verloren. | Das Speichern bekommt ein eigenes Kapitel. | [Kapitel 12](12-localstorage-composable.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] *Add* hängt die Note an die Liste an, leert das Feld und aktualisiert jede Kennzahl.
- [ ] Beim Entfernen verschwindet genau **die** Zeile, die du angeklickt hast, auch eine aus der Mitte.
- [ ] Die Eingabetaste im Feld wirkt wie der Button *Add*.
- [ ] *Add* bei leerem Feld fügt eine `0` hinzu. Das ist an dieser Stelle zu erwarten und kein Fehler in
      deiner Arbeit.
- [ ] `npm run type-check` und `npm run lint` laufen ohne Fehler durch.

## Commit

Deine App funktioniert und kann nun ihre Daten ändern. Sichere diesen Stand, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: add and remove grades"
```

## Zum Nachlesen

- [Konzepte: Vue-Reaktivität](../concepts/04-vue-reactivity.md) erklärt `v-for`, `:key` und
  Ereignis-Modifikatoren.
- [Konzepte: Komponenten](../concepts/05-components.md) erklärt Emits.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/03-raw-input/`](../../steps/03-raw-input/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 03
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/03-raw-input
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
    GradeBadge.vue ... ✎ geändert
    StatTile.vue
  App.vue ............ ✎ geändert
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

<details open><summary><code>src/components/GradeBadge.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 defineProps<{
   grade: number | null
 }>()
+
+// A component never changes its parent's data. It announces what happened,
+// and the parent decides. `remove: []` means: an event without payload.
+const emit = defineEmits<{
+  remove: []
+}>()
 </script>
 
 <template>
-  <span class="badge">{{ grade === null ? '–' : grade }}</span>
+  <span class="badge">
+    {{ grade === null ? '–' : grade }}
+    <button type="button" class="remove" aria-label="Remove" @click="emit('remove')">×</button>
+  </span>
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
+  align-items: center;
   justify-content: center;
+  gap: 0.25rem;
   border-radius: 0.5rem;
   padding: 0.25rem 0.5rem;
   background: #e2e8f0;
   font-variant-numeric: tabular-nums;
+}
+
+.remove {
+  color: #64748b;
+}
+
+.remove:hover {
+  color: #dc2626;
 }
 </style>
```

</details>

<details open><summary><code>src/App.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed, ref } from 'vue'
 import GradeBadge from './components/GradeBadge.vue'
 import StatTile from './components/StatTile.vue'
 
-// Hardcoded. Where the numbers really come from is chapter 04.
-const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
+// Every entry gets a stable identity - the prerequisite for removing one.
+type Entry = { id: number; grade: number }
 
+// A module-level counter. Real IDs come from the seed in chapter 04.
+let nextId = 1
+const entries = ref<Entry[]>([
+  { id: nextId++, grade: 1 },
+  { id: nextId++, grade: 3 },
+  { id: nextId++, grade: 2 },
+  { id: nextId++, grade: 5 },
+  { id: nextId++, grade: 2 },
+])
+
+const grades = computed(() => entries.value.map((entry) => entry.grade))
+
 const average = computed(() => {
   if (grades.value.length === 0) return null
   const sum = grades.value.reduce((a, b) => a + b, 0)
   return sum / grades.value.length
 })
 
 const distribution = computed(() => {
   const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
-  for (const grade of grades.value) counts[grade] += 1
+  // `?? 0`: a 9 has no slot yet. Without it, 9 would become NaN.
+  for (const grade of grades.value) counts[grade] = (counts[grade] ?? 0) + 1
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
+
+const input = ref('')
+
+function addGrade() {
+  const value = Number(input.value)
+  // Deliberately unvalidated - chapter 11 turns this into something solid.
+  entries.value.push({ id: nextId++, grade: value })
+  input.value = ''
+}
+
+function removeGrade(id: number) {
+  entries.value = entries.value.filter((entry) => entry.id !== id)
+}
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
 
+    <!-- A real <form> with @submit.prevent: only then does Enter in the field work. -->
+    <form class="flex items-center gap-2" @submit.prevent="addGrade">
+      <input
+        v-model="input"
+        type="number"
+        min="1"
+        max="5"
+        aria-label="New grade"
+        class="w-20 rounded border border-slate-300 px-2 py-1"
+      />
+      <button type="submit" class="rounded bg-slate-800 px-4 py-1.5 text-white hover:bg-slate-700">
+        Add
+      </button>
+    </form>
+
     <ul class="flex flex-wrap gap-2">
-      <li v-for="(grade, index) in grades" :key="index">
-        <GradeBadge :grade="grade" />
+      <!-- The key is the ID, not the index: removing from the middle stays correct. -->
+      <li v-for="entry in entries" :key="entry.id">
+        <GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />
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
