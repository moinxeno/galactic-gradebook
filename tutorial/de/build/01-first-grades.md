# Kapitel 01 — Erste Noten auf dem Bildschirm

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Vue-Reaktivität](../concepts/04-vue-reactivity.md), [Debugging](../concepts/17-debugging.md)

## Wo du stehst

Du hast [Kapitel 00](00-scaffold.md) abgeschlossen: Dein DevContainer läuft, `npm run dev` liefert eine
Seite mit einer Überschrift aus, und Tailwind gestaltet sie. Abgesehen von dieser Überschrift ist
`App.vue` noch leer.

## Was dazukommt

In diesem Kapitel bringst du eine erste Notenliste auf den Bildschirm. Die Noten stehen direkt in
`App.vue`, und Vue berechnet für dich ihren Durchschnitt und ihre Verteilung. Außerdem installierst du
die Vue DevTools, mit denen du in die laufende App hineinschauen und beobachten kannst, wie sich diese
Werte ändern.

```mermaid
flowchart TD
  main["main.ts"] --> App["+ App.vue<br/>ref + 2 computed + watch"]
  vite["vite.config.ts<br/>+ vueDevTools()"]
  classDef new stroke-width:3px
  class App,vite new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 01` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 01 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

> **So liest du die Codeblöcke.** Die fette Zeile über jedem Block nennt seine Datei: ★ neu,
> ✎ geändert. Was schon in deiner Datei steht, zeigt dir die Stelle; `…` steht für Code, den du
> stehen lässt. Mehr dazu in der [Kapitelübersicht](README.md#snapshots-der-code-nach-jedem-kapitel).

1. **Schreibe den Zustand.** Wir beginnen mit den Daten, weil alles Weitere auf der Seite daraus
   berechnet wird. Lege im Block `<script setup>` von `App.vue` einen `ref` an, der acht Noten enthält:

   **✎ `src/App.vue`** — geändert
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```ts
   <script setup lang="ts">
   import { computed, ref, watch } from 'vue'

   // Hardcoded. Where the numbers really come from is chapter 04.
   const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
   ```

   Wir verpacken das Array in `ref`, damit Vue Änderungen daran bemerken kann. Ein gewöhnliches Array
   würde einmal angezeigt, und die Seite erführe nie etwas von späteren Änderungen. Die Verpackung hat
   eine Folge, die in der ersten Woche fast alle verwirrt: Innerhalb von `<script setup>` erreichst du
   das Array über `grades.value`, im Template schreibst du dagegen einfach `grades`, weil Vue Refs dort
   für dich auspackt. Klingt das seltsam, erklärt die Seite
   [Vue-Reaktivität](../concepts/04-vue-reactivity.md) es genauer.

2. **Leite ab, statt zu speichern.** Durchschnitt und Verteilung ergeben sich beide aus der Notenliste.
   Statt sie in eigenen Variablen abzulegen, die wir dann von Hand aktuell halten müssten, beschreiben
   wir, wie sie berechnet werden, und überlassen Vue den Rest. Genau das leistet `computed`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```ts
   const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])

   // Derived values are computed, never stored: they follow `grades` on their own.
   const average = computed(() => {
     if (grades.value.length === 0) return null
     const sum = grades.value.reduce((a, b) => a + b, 0)
     return sum / grades.value.length
   })

   const distribution = computed(() => {
     const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
     for (const grade of grades.value) counts[grade] += 1
     return counts
   })
   ```

   Ein berechneter Wert wird nur dann neu berechnet, wenn sich etwas geändert hat, das er liest. Er kann
   deshalb nie von `grades` abweichen.

   Zwei Einzelheiten in diesem Code sind Absicht. Bei einer leeren Liste gibt `average` den Wert `null`
   zurück. Ohne diese Prüfung würden wir null durch null teilen und den Nutzenden `NaN` zeigen. `null`
   sagt dagegen klar, dass es nichts zu mitteln gibt, und das Template kann stattdessen `–` anzeigen. In
   `distribution` beginnen wir mit allen fünf Noten auf null, damit auch eine Note, die niemand bekommen
   hat, im Ergebnis auftaucht.

3. **Zeige die Werte an.** Jetzt, wo es die Werte gibt, kannst du sie darstellen. Das Template braucht eine Überschrift, den Durchschnitt, die Notenliste und die Verteilung. Schreibe es unter `</script>`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```vue
     (count, previous) => {
       console.log(`grades: ${previous} -> ${count}`)
     },
   )
   </script>

   <template>
     <main class="mx-auto max-w-3xl space-y-6 p-8">
       <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>

       <p class="text-lg">
         Average:
         <strong class="tabular-nums">{{ average === null ? '–' : average.toFixed(1) }}</strong>
         <span class="text-slate-500">({{ grades.length }} grades)</span>
       </p>

       <ul class="flex flex-wrap gap-2">
         <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
       </ul>

       <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
         {{ grade }}: {{ count }}×
       </p>

       <button
         type="button"
         class="rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
         @click="addThree"
       >
         Add a 3
       </button>
     </main>
   </template>
   ```

   Die folgende Zeile verdient einen genaueren Blick:

   <!-- example -->
   ```vue
   <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
   ```

   `v-for` wiederholt das `<li>` einmal für jede Note. Das Attribut `:key` gibt Vue eine Möglichkeit,
   jeden Eintrag wiederzuerkennen, nachdem sich die Liste geändert hat. Die Position in der Liste als
   Schlüssel zu verwenden, ist nur eine Übergangslösung, denn Positionen verschieben sich, sobald
   Einträge entfernt werden. [Kapitel 03](03-raw-input.md) zeigt, was dabei schiefgeht und wie man es
   behebt.

4. **Übe den Umgang mit `.value`.** Eine Seite, die sich nie ändert, kann dir Reaktivität nicht zeigen,
   also gib ihr eine Möglichkeit, sich zu ändern. Das Template oben hat bereits einen Button mit der Beschriftung *Add a 3*. Sein Klick-Handler
   `addThree` ruft `grades.value.push(3)` auf. Schreibe die Funktion im Script, unter `distribution`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```ts
     for (const grade of grades.value) counts[grade] += 1
     return counts
   })

   function addThree() {
     grades.value.push(3)
   }
   ```

   Beim Klicken wächst die Liste, und
   Durchschnitt und Verteilung aktualisieren sich mit. Dafür hast du keinen Code geschrieben: Vue weiß, dass beide berechneten Werte `grades` lesen, und berechnet sie für dich neu.

   **Probier's aus:** Ändere `grades.value.push(3)` zu `grades.push(3)`, speichere und klicke den
   Button. Lies den Fehler in der Browser-Konsole und überlege, warum das Template `grades` sagen
   darf, das Script aber `grades.value` braucht. Setze danach das `.value` wieder ein.

5. **Füge einen `watch` hinzu.** Manchmal willst du keinen Wert berechnen, sondern etwas *tun*, wenn
   sich ein Wert ändert, zum Beispiel Daten speichern oder eine Meldung protokollieren. Dafür ist `watch`
   da. Ergänze einen, der die Anzahl der Noten in die Konsole schreibt:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```ts
     grades.value.push(3)
   }

   // Not needed by the app - it is here so you see once when a watcher fires.
   watch(
     () => grades.value.length,
     (count, previous) => {
       console.log(`grades: ${previous} -> ${count}`)
     },
   )
   ```

   Das erste Argument sagt Vue, was es beobachten soll. Wir übergeben eine Funktion, die die Länge
   zurückgibt, weil uns hier nur die Anzahl der Noten interessiert. Das zweite Argument ist der Code, der
   läuft, nachdem sich diese Zahl geändert hat.

   Die App selbst braucht diesen Watcher nicht. Er ist da, damit du selbst siehst, wann ein Watcher läuft
   und wann nicht. Öffne die Browserkonsole (`Cmd+Option+I`, dann der Tab *Console*) und klicke den
   Button. Beim Laden der Seite wird nichts protokolliert, und mit jedem Klick erscheint eine Zeile.

6. **Füge die Vue DevTools hinzu, dein zweites Paket.** Bisher hast du aus dem, was die Seite zeigt,
   darauf geschlossen, was passiert. Mit den Vue DevTools kannst du dir den Zustand direkt ansehen, was
   dir später viel Rätselraten erspart. Installiere sie so:

   ```bash
   npm install -D vite-plugin-vue-devtools
   ```

   Wir verwenden `-D`, weil dieses Werkzeug nur für die Entwicklung da ist; deine Nutzenden brauchen es
   nie. Um das Plugin zu aktivieren, öffne `vite.config.ts` und ergänze den Import und das Plugin:

   **✎ `vite.config.ts`** — geändert
   <!-- from: tutorial/steps/01-first-grades/vite.config.ts -->
   ```ts
   import tailwindcss from '@tailwindcss/vite'
   import vue from '@vitejs/plugin-vue'
   import { defineConfig } from 'vite'
   import vueDevTools from 'vite-plugin-vue-devtools'

   // https://vite.dev/config/
   export default defineConfig({
     plugins: [vue(), vueDevTools(), tailwindcss()],
   ```

   Starte danach `npm run dev` neu.

   Unten auf der Seite erscheint nun ein kleines Vue-Logo. Klicke es an und wähle im Komponentenbaum
   `App`. Dort siehst du `grades`, `average` und `distribution` mit ihren aktuellen Werten. Klicke deinen
   Button und beobachte, wie sich alle drei ändern. Probiere dann die Gegenrichtung: Ändere eine der
   Zahlen **in den DevTools**, und die Seite folgt sofort. Die Seite
   [Debugging](../concepts/17-debugging.md) zeigt, was diese Werkzeuge noch können, darunter auch, wie man
   Breakpoints in `.vue`-Dateien setzt.

### Feinschliff

Das Template oben gestaltet die Seite mit einer Handvoll Tailwind-Klassen. Wir empfehlen, sie selbst zu tippen, statt sie einzufügen, denn so bleibt dieses Vokabular hängen.

- An `<main>` sorgt `space-y-6` für vertikalen Abstand zwischen allen Kindelementen, sodass du nicht
  jedem einzeln einen Außenabstand geben musst.
- An den Zahlen gibt `tabular-nums` jeder Ziffer dieselbe Breite, damit sie beim Ändern nicht seitlich
  springen.
- An der Liste stellt `flex flex-wrap gap-2` die Noten nebeneinander, lässt sie in eine neue Zeile
  umbrechen, wenn der Platz nicht reicht, und hält einen Abstand zwischen ihnen.
- Für den Button verwendest du `rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700`. Das Präfix
  `hover:` heißt *Variante*: Es wendet die Klasse nur an, solange sich die Maus über dem Button befindet,
  und zeigt so, dass man das Element anklicken kann.

Mehr dazu, wie diese Klassen funktionieren, steht unter
[Styling mit Tailwind](../concepts/12-styling-tailwind.md#tailwind-grundlagen).

## Was noch vereinfacht ist

Diese erste Fassung nimmt absichtlich einige Abkürzungen. Jede davon wird in einem späteren Kapitel
aufgeräumt.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Die Noten stehen im Quelltext. | Wir haben noch kein Datenmodell. | [Kapitel 04](04-seed-and-types.md) |
| Die Noten sind schlichte `number` und nicht `Grade`. | Nichts erzeugt hier einen ungültigen Wert, obwohl eine 7 akzeptiert würde. | [Kapitel 04](04-seed-and-types.md) |
| Das Template formatiert den Durchschnitt selbst. | Die Funktion `formatAverage` gibt es noch nicht. | [Kapitel 04](04-seed-and-types.md) |
| Die Liste verwendet `:key="index"`. | Die Noten haben noch keine IDs, und wir entfernen nie eine. | [Kapitel 03](03-raw-input.md) |
| Alles steht in einer Datei. | Es gibt noch nicht genug Code zum Aufteilen. | [Kapitel 02](02-first-component.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Nach dem Start von `npm run dev` zeigt die Seite die Überschrift, den Durchschnitt, die Notenliste
      und die Verteilung.
- [ ] Ein Klick auf den Button aktualisiert Liste, Durchschnitt und Verteilung gleichzeitig.
- [ ] Beim ersten Klick protokolliert die Konsole `grades: 8 -> 9`.
- [ ] Leerst du das Array im Quelltext, wird der Durchschnitt als `–` angezeigt und **nicht** als `NaN`.
- [ ] Die Vue DevTools zeigen `grades` in der Komponente `App`.
- [ ] `npm run type-check` läuft ohne Fehler durch.
- [ ] Du kannst erklären, wann `computed` richtig ist und wann `watch`.
- [ ] Du hast in einer `.vue`-Datei einen Breakpoint gesetzt und eine Funktion Schritt für Schritt
      durchlaufen.
- [ ] Du hast in den Vue DevTools ein `ref` geändert und gesehen, wie die Seite folgt, und du findest die
      Komponente, die ein bestimmtes Element rendert.

## Commit

Deine App funktioniert, also ist das ein guter Moment, sie zu sichern. Ein Commit gibt dir einen Stand,
zu dem du zurückkehren kannst, falls im nächsten Kapitel etwas kaputtgeht.

```bash
git add -A && git commit -m "feat: grade list with average and distribution"
```

## Zum Nachlesen

- [Konzepte: Vue-Reaktivität](../concepts/04-vue-reactivity.md) erklärt `ref`, `computed`, `watch` und
  die Template-Syntax ausführlich.
- [Konzepte: Debugging](../concepts/17-debugging.md) führt in die Browser-DevTools, die Vue DevTools und
  Breakpoints ein.

Wenn du dir aus diesem Kapitel nur eines merkst, dann diese Regel: *Was sich ableiten lässt, wird
abgeleitet.*
- [How-to: Einen Fehler finden](../how-to/track-down-a-bug.md), wenn etwas nicht funktioniert.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/01-first-grades/`](../../steps/01-first-grades/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 01
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/01-first-grades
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
  App.vue ............ ✎ geändert
  main.ts
.gitignore
index.html
package-lock.json .... ✎ geändert  (generiert)
package.json ......... ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts ....... ✎ geändert
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details open><summary><code>src/App.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
-// Empty for now. Chapter 01 fills it with the first grades.
+import { computed, ref, watch } from 'vue'
+
+// Hardcoded. Where the numbers really come from is chapter 04.
+const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
+
+// Derived values are computed, never stored: they follow `grades` on their own.
+const average = computed(() => {
+  if (grades.value.length === 0) return null
+  const sum = grades.value.reduce((a, b) => a + b, 0)
+  return sum / grades.value.length
+})
+
+const distribution = computed(() => {
+  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
+  for (const grade of grades.value) counts[grade] += 1
+  return counts
+})
+
+function addThree() {
+  grades.value.push(3)
+}
+
+// Not needed by the app - it is here so you see once when a watcher fires.
+watch(
+  () => grades.value.length,
+  (count, previous) => {
+    console.log(`grades: ${previous} -> ${count}`)
+  },
+)
 </script>
 
 <template>
-  <main class="mx-auto max-w-3xl p-8">
+  <main class="mx-auto max-w-3xl space-y-6 p-8">
     <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
-    <p class="mt-2 text-slate-500">The project runs. Tailwind works.</p>
+
+    <p class="text-lg">
+      Average:
+      <strong class="tabular-nums">{{ average === null ? '–' : average.toFixed(1) }}</strong>
+      <span class="text-slate-500">({{ grades.length }} grades)</span>
+    </p>
+
+    <ul class="flex flex-wrap gap-2">
+      <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
+    </ul>
+
+    <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
+      {{ grade }}: {{ count }}×
+    </p>
+
+    <button
+      type="button"
+      class="rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
+      @click="addThree"
+    >
+      Add a 3
+    </button>
   </main>
 </template>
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
     "type-check": "vue-tsc --build"
   },
   "dependencies": {
     "vue": "^3.5.46"
   },
   "devDependencies": {
     "@tailwindcss/vite": "^4.3.5",
     "@types/node": "^26.6.6",
     "@vitejs/plugin-vue": "^6.0.11",
     "@vue/tsconfig": "^0.9.1",
     "tailwindcss": "^4.3.5",
     "typescript": "~6.0.3",
     "vite": "^8.4.0",
+    "vite-plugin-vue-devtools": "^8.2.1",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<details open><summary><code>vite.config.ts</code> — geändert</summary>

```diff
 import tailwindcss from '@tailwindcss/vite'
 import vue from '@vitejs/plugin-vue'
 import { defineConfig } from 'vite'
+import vueDevTools from 'vite-plugin-vue-devtools'
 
 // https://vite.dev/config/
 export default defineConfig({
-  plugins: [vue(), tailwindcss()],
+  plugins: [vue(), vueDevTools(), tailwindcss()],
   server: {
     // Inside the container Vite has to listen on every interface. The default
     // 'localhost' binds to the loopback interface *of the container* only - the
     // dev server would be unreachable from your machine, port forwarding or not.
     host: '0.0.0.0',
     port: 5173,
     // Without strictPort Vite silently falls back to 5174 when 5173 is taken.
     // The dev container's port forwarding then points at nothing.
     strictPort: true,
     watch: {
       // No inotify events arrive through a bind mount from the host into the
       // container (Podman/Docker on macOS and Windows). Without polling Vite
       // NEVER notices a change: no hot reload, and even a hard reload keeps
       // serving the old version from its module graph.
       // Costs a little CPU - in return, save-and-see works.
       usePolling: true,
       interval: 300,
     },
   },
   preview: {
     host: '0.0.0.0',
     port: 4173,
     strictPort: true,
   },
 })
```

</details>

<!-- listing:end -->
