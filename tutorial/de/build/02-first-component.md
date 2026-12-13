# Kapitel 02 — Die erste eigene Komponente

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Komponenten](../concepts/05-components.md), [Projektanatomie und npm](../concepts/16-project-anatomy.md)

## Wo du stehst

`App.vue` zeigt eine Notenliste mit Durchschnitt und Verteilung und enthält noch den Button *Add a 3*
und den `watch` aus den Übungen. All das steht in einer einzigen Datei.

## Was dazukommt

Du teilst die Seite in Komponenten auf. `GradeBadge` zeigt eine einzelne Note, `StatTile` zeigt eine
Kennzahl mit Beschriftung. Beide bleiben bis ganz zum Schluss im Projekt. Weil das Projekt nun aus
mehreren Dateien besteht, ist auch ein guter Moment, einen Formatter und zwei Linter hinzuzufügen
(Prettier, oxlint und ESLint), die den Code einheitlich halten und früh auf Fehler hinweisen.

```mermaid
flowchart TD
  App["App.vue"] --> Badge["+ components/GradeBadge.vue"]
  App --> Tile["+ components/StatTile.vue"]
  Tools["+ Prettier · oxlint · ESLint"]
  classDef new stroke-width:3px
  class Badge,Tile,Tools new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 02` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 02 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Räume die Übungen weg.** Entferne den Button *Add a 3* und den `watch` aus `App.vue`. Sie sollten
   dir zeigen, wie sich Reaktivität verhält, und diese Aufgabe haben sie erfüllt.

2. **Lege `src/components/GradeBadge.vue` an.** Eine Komponente ist ein Stück der Seite mit eigenem
   Template, Skript und eigenen Styles. Diese bekommt von ihrer Elternkomponente eine Note und zeigt sie
   an:

   **★ `src/components/GradeBadge.vue`** — neue Datei
   <!-- from: tutorial/steps/02-first-component/src/components/GradeBadge.vue -->
   ```vue
   <script setup lang="ts">
   defineProps<{
     grade: number | null
   }>()
   </script>

   <template>
     <span class="badge">{{ grade === null ? '–' : grade }}</span>
   </template>

   <style scoped>
   .badge {
     display: inline-flex;
     min-width: 2rem;
     justify-content: center;
     border-radius: 0.5rem;
     padding: 0.25rem 0.5rem;
     background: #e2e8f0;
     font-variant-numeric: tabular-nums;
   }
   </style>
   ```

   `defineProps` erklärt, was die Komponente erwartet. Hier ist es ein einziger Wert namens `grade`, der
   entweder eine Zahl oder `null` ist.

   Diese Komponente verwendet absichtlich `<style scoped>` statt Tailwind-Klassen, damit du Scoped CSS
   wenigstens einmal gesehen hast. Vue versieht die Elemente der Komponente und ihre CSS-Selektoren mit
   einem eindeutigen Attribut, sodass `.badge` hier niemals mit einem `.badge` an anderer Stelle
   kollidieren kann. Du kannst das selbst sehen, indem du in den Browser-DevTools im Tab *Elements* nach
   einem Attribut suchst, das mit `data-v-` beginnt.

3. **Lege `src/components/StatTile.vue` an.** Die zweite Komponente bekommt ein `label`, einen `value`
   und einen optionalen `hint`:

   **★ `src/components/StatTile.vue`** — neue Datei
   <!-- from: tutorial/steps/02-first-component/src/components/StatTile.vue -->
   ```vue
   <script setup lang="ts">
   defineProps<{
     label: string
     value: string
     // Optional: the `?` makes the prop `string | undefined`.
     hint?: string
   }>()
   </script>
   ```

   Das Fragezeichen kennzeichnet `hint` als optional, eine Kachel kann also mit oder ohne Hinweis
   verwendet werden. Schreibe unter das Script das Template. Es besteht aus drei `<p>`-Elementen in einer Karte, und das für den Hinweis erscheint dank `v-if="hint"` nur, wenn ein Hinweis übergeben wurde:

   **★ `src/components/StatTile.vue`**
   <!-- from: tutorial/steps/02-first-component/src/components/StatTile.vue -->
   ```vue
   <template>
     <div class="rounded-lg border border-slate-200 bg-white p-4">
       <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">{{ label }}</p>
       <p class="mt-1 text-2xl font-semibold tabular-nums">{{ value }}</p>
       <p v-if="hint" class="mt-1 text-xs text-slate-500">{{ hint }}</p>
     </div>
   </template>
   ```

4. **Verwende beide Komponenten in `App.vue`.** Die Liste rendert nun für jeden Eintrag
   `<GradeBadge :grade="grade" />`, und drei `<StatTile>`-Komponenten über der Liste zeigen die Anzahl
   der Noten, den Durchschnitt und die häufigste Note. Beginne im Script von `src/App.vue`: Importiere die beiden Komponenten und entferne `watch` und `addThree` samt ihren Imports (Schritt 1). Die Imports sehen danach so aus:

   **✎ `src/App.vue`** — geändert
   <!-- from: tutorial/steps/02-first-component/src/App.vue -->
   ```ts
   <script setup lang="ts">
   import { computed, ref } from 'vue'
   import GradeBadge from './components/GradeBadge.vue'
   import StatTile from './components/StatTile.vue'

   // Hardcoded. Where the numbers really come from is chapter 04.
   const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
   ```

   Für die letzte Kennzahl brauchst du ein weiteres `computed`, das auf `distribution` aufbaut. Ergänze es in `src/App.vue` unter `distribution`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/02-first-component/src/App.vue -->
   ```vue
     for (const grade of grades.value) counts[grade] += 1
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
   </script>
   ```

   Entferne im Template von `src/App.vue` den Button *Add a 3*, setze die Kacheln über die Liste und lass die Liste die Badges rendern. Die Verteilung unten bleibt, an ihrer neuen Stelle:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/02-first-component/src/App.vue -->
   ```vue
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

       <ul class="flex flex-wrap gap-2">
         <li v-for="(grade, index) in grades" :key="index">
           <GradeBadge :grade="grade" />
         </li>
       </ul>

       <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
         {{ grade }}: {{ count }}×
       </p>
     </main>
   ```

   Beachte, dass `value` als `string` deklariert ist. Deshalb übergibst du den Durchschnitt als
   `average.toFixed(1)` und die Anzahl als `String(grades.length)`. Übergibst du stattdessen eine Zahl,
   meldet `npm run type-check` einen Fehler. Genau solche Fehler sollen Typen abfangen.

5. **Props fließen nur in eine Richtung.** Die Elternkomponente reicht Daten nach unten, und das Kind
   darf sie lesen, aber nicht ändern. Um das zu sehen, ergänze probeweise `@click="grade = 4"` im
   Template des Badges. Vue verweigert die Zuweisung und warnt dich in der Browserkonsole. Muss ein Kind
   der Elternkomponente etwas mitteilen, sendet es stattdessen ein *Emit*, das
   [Kapitel 03](03-raw-input.md) einführt.

6. **Füge Prettier, oxlint und ESLint hinzu.** Ein Formatter kümmert sich darum, wie der Code aussieht,
   und ein Linter sucht nach wahrscheinlichen Fehlern. Alles lässt sich mit einem Befehl installieren:

   ```bash
   npm install -D prettier eslint eslint-plugin-vue @vue/eslint-config-typescript \
     eslint-config-prettier oxlint eslint-plugin-oxlint jiti npm-run-all2
   ```

   Jedes dieser Pakete hat eine bestimmte Aufgabe:

   | Paket | Aufgabe |
   | --- | --- |
   | `prettier` | Formatiert den Code (Einrückung, Anführungszeichen, Zeilenumbrüche). Nach Fehlern sucht es nicht. |
   | `oxlint` | Ein sehr schneller Linter, der häufige Korrektheitsfehler findet. |
   | `eslint` und `eslint-plugin-vue` | Ein langsamerer Linter, der auch Vue-Templates versteht. |
   | `@vue/eslint-config-typescript` | Liefert ESLint-Regeln für TypeScript in `.vue`-Dateien. |
   | `eslint-config-prettier` | Schaltet die ESLint-Regeln ab, die Prettier schon abdeckt. |
   | `eslint-plugin-oxlint` | Schaltet die ESLint-Regeln ab, die oxlint schon abdeckt. |
   | `jiti` | Ermöglicht ESLint, eine in TypeScript geschriebene Konfiguration zu lesen. |
   | `npm-run-all2` | Stellt `run-s` bereit, das mehrere npm-Skripte nacheinander ausführt. |

   Lege als Nächstes die Konfigurationsdateien im Projektwurzelverzeichnis an. Zuerst Prettier, in `.prettierrc.json`. Diese Einstellungen bedeuten: keine Semikolons, einfache Anführungszeichen und Zeilen von höchstens 100 Zeichen:

   **★ `.prettierrc.json`** — neue Datei
   <!-- from: tutorial/steps/02-first-component/.prettierrc.json -->
   ```json
   {
     "$schema": "https://json.schemastore.org/prettierrc",
     "semi": false,
     "singleQuote": true,
     "printWidth": 100
   }
   ```

   Dann oxlint in `.oxlintrc.json`:

   **★ `.oxlintrc.json`** — neue Datei
   <!-- from: tutorial/steps/02-first-component/.oxlintrc.json -->
   ```json
   {
     "$schema": "./node_modules/oxlint/configuration_schema.json",
     "plugins": ["eslint", "typescript", "unicorn", "oxc", "vue"],
     "env": {
       "browser": true
     },
     "categories": {
       "correctness": "error"
     }
   }
   ```

   Und ESLint in `eslint.config.ts`, das in TypeScript konfiguriert wird (dafür ist `jiti` da):

   **★ `eslint.config.ts`** — neue Datei
   <!-- from: tutorial/steps/02-first-component/eslint.config.ts -->
   ```ts
   import { globalIgnores } from 'eslint/config'
   import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
   import pluginVue from 'eslint-plugin-vue'
   import pluginOxlint from 'eslint-plugin-oxlint'
   import skipFormatting from 'eslint-config-prettier/flat'

   // Two linters, one job each:
   //   oxlint - very fast, catches the common correctness bugs
   //   ESLint - slower, but knows Vue templates (eslint-plugin-vue)
   // eslint-plugin-oxlint switches off every ESLint rule that oxlint already
   // covers, and eslint-config-prettier every rule Prettier takes care of.
   export default defineConfigWithVueTs(
     {
       name: 'app/files-to-lint',
       files: ['**/*.{vue,ts,mts,tsx}'],
     },

     globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

     ...pluginVue.configs['flat/essential'],
     vueTsConfigs.recommended,

     ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

     skipFormatting,
   )
   ```

   `.editorconfig` und `.gitattributes` sagen Editoren und Git, wie eingerückt wird und welche Zeilenenden gelten:

   **★ `.editorconfig`** — neue Datei
   <!-- from: tutorial/steps/02-first-component/.editorconfig -->
   ```ini
   [*.{js,jsx,mjs,cjs,ts,tsx,mts,cts,vue,css,scss,sass,less,styl}]
   charset = utf-8
   indent_size = 2
   indent_style = space
   insert_final_newline = true
   trim_trailing_whitespace = true
   end_of_line = lf
   max_line_length = 100
   ```

   **★ `.gitattributes`** — neue Datei
   <!-- from: tutorial/steps/02-first-component/.gitattributes -->
   ```text
   * text=auto eol=lf
   ```

   Auch drei bestehende Dateien ändern sich. `tsconfig.node.json` nimmt `eslint.config.ts` in seine `include`-Liste auf, damit auch die Konfiguration typgeprüft wird:

   **✎ `tsconfig.node.json`** — geändert
   <!-- from: tutorial/steps/02-first-component/tsconfig.node.json -->
   ```json
       "noUnusedParameters": true,
       "erasableSyntaxOnly": true,
       "noFallthroughCasesInSwitch": true
     },
     "include": ["vite.config.ts", "eslint.config.ts"]
   }
   ```

   `.gitignore` bekommt `.eslintcache`, weil ein Cache nicht in die Historie gehört:

   **✎ `.gitignore`** — geändert
   <!-- from: tutorial/steps/02-first-component/.gitignore -->
   ```gitignore
   *.sln
   *.sw?

   # ESLint
   .eslintcache
   ```

   Und `.vscode/extensions.json` empfiehlt die passenden Editor-Erweiterungen:

   **✎ `.vscode/extensions.json`** — geändert
   <!-- from: tutorial/steps/02-first-component/.vscode/extensions.json -->
   ```json
   {
     "recommendations": [
       "Vue.volar",
       "dbaeumer.vscode-eslint",
       "EditorConfig.EditorConfig",
       "oxc.oxc-vscode",
       "esbenp.prettier-vscode"
     ]
   }
   ```

   Füge zum Schluss vier Skripte zur `package.json` hinzu:

   **✎ `package.json`** — geändert
   <!-- from: tutorial/steps/02-first-component/package.json -->
   ```json
   "lint": "run-s \"lint:*\"",
   "lint:oxlint": "oxlint . --fix",
   "lint:eslint": "eslint . --fix --cache",
   "format": "prettier --write --experimental-cli src/"
   ```

   Das Skript `lint` verwendet `run-s "lint:*"`. Damit läuft jedes Skript, dessen Name mit `lint:`
   beginnt, oxlint zuerst. So melden die schnellen Prüfungen Probleme, bevor die langsameren starten.

7. **Führe die Werkzeuge aus.** Rufe `npm run format` und danach `npm run lint` auf. Der DevContainer
   ist bereits so eingestellt, dass er eine Datei beim Speichern formatiert (`editor.formatOnSave` in
   `devcontainer.json`). Mit `.prettierrc.json` folgt er nun *deinen* Einstellungen: keine Semikolons,
   einfache Anführungszeichen und Zeilen von höchstens 100 Zeichen.

   **Probier's aus:** Rücke eine Zeile in `App.vue` schief ein und speichere: Der Formatierer richtet sie
   wieder aus. Deklariere dann eine Variable, die du nie benutzt, und rufe `npm run lint` auf. Lies, was
   die Linter melden, und entferne die Variable wieder.

### Feinschliff

`StatTile` bekommt sein Aussehen von Tailwind-Klassen. Die Kombination
`rounded-lg border border-slate-200 bg-white p-4` macht daraus eine Karte mit abgerundeten Ecken, einem
feinen Rahmen, weißem Hintergrund und etwas Platz im Inneren. Die Beschriftung verwendet
`text-xs font-medium tracking-wide text-slate-500 uppercase`, denn kleine, weit gesetzte Großbuchstaben
in Grau sind eine vertraute Art, eine Überschrift über einer Zahl zu kennzeichnen. In `App.vue` stehen
die drei Kacheln in `grid gap-4 sm:grid-cols-3`. Auf dem Handy erscheinen sie damit in einer Spalte, auf
breiteren Bildschirmen in drei. Das Präfix `sm:` ist eine Variante wie `hover:`, nur dass sie von der
Bildschirmbreite abhängt.

## Was noch vereinfacht ist

Die Komponenten funktionieren, sind aber noch nicht fertig. Spätere Kapitel kümmern sich um die
folgenden Punkte.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Die Note ist als `number \| null` statt als `Grade \| null` typisiert. | Den Typ `Grade` gibt es noch nicht. | [Kapitel 04](04-seed-and-types.md) |
| Die Noten haben keine eigenen Farben. | Ohne Design-Tokens müssten wir die Arbeit zweimal machen. | [Kapitel 17](17-tailwind-layout.md) |
| `GradeBadge` verwendet `<style scoped>`. | Für eine Komponente ist das in Ordnung, und du hast nun gesehen, wie es funktioniert. | [Kapitel 17](17-tailwind-layout.md) |
| Im Markup stehen rohe Palettenfarben wie `text-slate-500`. | Noch gibt es kein Designsystem. | [Kapitel 17](17-tailwind-layout.md) |
| Das Badge hat weder `title` noch `aria-label`. | Die Notenbezeichnungen, die dort stünden, kommen mit den Akademien. | [Kapitel 15](15-four-academies.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Die Notenliste besteht aus `GradeBadge`-Komponenten.
- [ ] Über der Liste erscheinen drei Kennzahlen als `StatTile`-Komponenten.
- [ ] `<GradeBadge :grade="null" />` zeigt `–`.
- [ ] Ein fehlendes Pflicht-Prop meldet `npm run type-check`, nicht erst der Browser.
- [ ] `npm run lint` meldet nichts, und ein zweiter Lauf von `npm run format` ändert nichts mehr.
- [ ] Du kannst sagen, was `^` und `~` bei einer gegebenen Version zulassen und wann man `npm ci` statt
      `npm install` nimmt.

## Commit

Deine Seite sieht aus wie zuvor, besteht aber nun aus Komponenten. Das ist ein guter Stand zum Sichern.

```bash
git add -A && git commit -m "refactor: GradeBadge and StatTile; Prettier, oxlint, ESLint"
```

## Zum Nachlesen

- [Konzepte: Komponenten](../concepts/05-components.md) erklärt Props, Emits und Slots.
- [Konzepte: Projektanatomie und npm](../concepts/16-project-anatomy.md) erklärt, was `-D` bedeutet und
  was gerade mit `package.json` und `package-lock.json` passiert ist.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/02-first-component/`](../../steps/02-first-component/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 02
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/02-first-component
```

**13 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json .... ✎ geändert
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue ...      ★ neu
    StatTile.vue .....      ★ neu
  App.vue ............ ✎ geändert
  main.ts
.editorconfig ........      ★ neu
.gitattributes .......      ★ neu
.gitignore ........... ✎ geändert
.oxlintrc.json .......      ★ neu
.prettierrc.json .....      ★ neu
eslint.config.ts .....      ★ neu
index.html
package-lock.json .... ✎ geändert  (generiert)
package.json ......... ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json ... ✎ geändert
vite.config.ts
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details open><summary><code>.vscode/extensions.json</code> — geändert</summary>

```diff
 {
-  "recommendations": ["Vue.volar"]
+  "recommendations": [
+    "Vue.volar",
+    "dbaeumer.vscode-eslint",
+    "EditorConfig.EditorConfig",
+    "oxc.oxc-vscode",
+    "esbenp.prettier-vscode"
+  ]
 }
```

</details>

<details><summary><code>src/components/GradeBadge.vue</code> — neu</summary>

```vue
<script setup lang="ts">
defineProps<{
  grade: number | null
}>()
</script>

<template>
  <span class="badge">{{ grade === null ? '–' : grade }}</span>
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
  justify-content: center;
  border-radius: 0.5rem;
  padding: 0.25rem 0.5rem;
  background: #e2e8f0;
  font-variant-numeric: tabular-nums;
}
</style>
```

</details>

<details><summary><code>src/components/StatTile.vue</code> — neu</summary>

```vue
<script setup lang="ts">
defineProps<{
  label: string
  value: string
  // Optional: the `?` makes the prop `string | undefined`.
  hint?: string
}>()
</script>

<template>
  <div class="rounded-lg border border-slate-200 bg-white p-4">
    <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">{{ label }}</p>
    <p class="mt-1 text-2xl font-semibold tabular-nums">{{ value }}</p>
    <p v-if="hint" class="mt-1 text-xs text-slate-500">{{ hint }}</p>
  </div>
</template>
```

</details>

<details open><summary><code>src/App.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
-import { computed, ref, watch } from 'vue'
+import { computed, ref } from 'vue'
+import GradeBadge from './components/GradeBadge.vue'
+import StatTile from './components/StatTile.vue'
 
 // Hardcoded. Where the numbers really come from is chapter 04.
 const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
 
-// Derived values are computed, never stored: they follow `grades` on their own.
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
 
-function addThree() {
-  grades.value.push(3)
-}
-
-// Not needed by the app - it is here so you see once when a watcher fires.
-watch(
-  () => grades.value.length,
-  (count, previous) => {
-    console.log(`grades: ${previous} -> ${count}`)
-  },
-)
+/** The grade that occurs most often - the first one wins a tie. */
+const mostCommon = computed(() => {
+  let best: number | null = null
+  for (const [grade, count] of Object.entries(distribution.value)) {
+    if (count > 0 && (best === null || count > distribution.value[best])) best = Number(grade)
+  }
+  return best
+})
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
     <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
 
-    <p class="text-lg">
-      Average:
-      <strong class="tabular-nums">{{ average === null ? '–' : average.toFixed(1) }}</strong>
-      <span class="text-slate-500">({{ grades.length }} grades)</span>
-    </p>
+    <div class="grid gap-4 sm:grid-cols-3">
+      <StatTile label="Grades" :value="String(grades.length)" />
+      <StatTile label="Average" :value="average === null ? '–' : average.toFixed(1)" />
+      <StatTile
+        label="Most common"
+        :value="mostCommon === null ? '–' : String(mostCommon)"
+        hint="the first one wins a tie"
+      />
+    </div>
 
     <ul class="flex flex-wrap gap-2">
-      <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
+      <li v-for="(grade, index) in grades" :key="index">
+        <GradeBadge :grade="grade" />
+      </li>
     </ul>
 
     <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
       {{ grade }}: {{ count }}×
     </p>
-
-    <button
-      type="button"
-      class="rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
-      @click="addThree"
-    >
-      Add a 3
-    </button>
   </main>
 </template>
```

</details>

<details><summary><code>.editorconfig</code> — neu</summary>

```ini
[*.{js,jsx,mjs,cjs,ts,tsx,mts,cts,vue,css,scss,sass,less,styl}]
charset = utf-8
indent_size = 2
indent_style = space
insert_final_newline = true
trim_trailing_whitespace = true
end_of_line = lf
max_line_length = 100
```

</details>

<details><summary><code>.gitattributes</code> — neu</summary>

```text
* text=auto eol=lf
```

</details>

<details open><summary><code>.gitignore</code> — geändert</summary>

```diff
 # Logs
 logs
 *.log
 npm-debug.log*
 yarn-debug.log*
 yarn-error.log*
 pnpm-debug.log*
 lerna-debug.log*
 
 node_modules
 dist
 dist-ssr
 *.local
 
 # Editor directories and files
 .vscode/*
 !.vscode/extensions.json
 .idea
 .DS_Store
 *.suo
 *.ntvs*
 *.njsproj
 *.sln
 *.sw?
+
+# ESLint
+.eslintcache
```

</details>

<details><summary><code>.oxlintrc.json</code> — neu</summary>

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["eslint", "typescript", "unicorn", "oxc", "vue"],
  "env": {
    "browser": true
  },
  "categories": {
    "correctness": "error"
  }
}
```

</details>

<details><summary><code>.prettierrc.json</code> — neu</summary>

```json
{
  "$schema": "https://json.schemastore.org/prettierrc",
  "semi": false,
  "singleQuote": true,
  "printWidth": 100
}
```

</details>

<details><summary><code>eslint.config.ts</code> — neu</summary>

```ts
import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginOxlint from 'eslint-plugin-oxlint'
import skipFormatting from 'eslint-config-prettier/flat'

// Two linters, one job each:
//   oxlint - very fast, catches the common correctness bugs
//   ESLint - slower, but knows Vue templates (eslint-plugin-vue)
// eslint-plugin-oxlint switches off every ESLint rule that oxlint already
// covers, and eslint-config-prettier every rule Prettier takes care of.
export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  skipFormatting,
)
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
-    "type-check": "vue-tsc --build"
+    "type-check": "vue-tsc --build",
+    "lint": "run-s \"lint:*\"",
+    "lint:oxlint": "oxlint . --fix",
+    "lint:eslint": "eslint . --fix --cache",
+    "format": "prettier --write --experimental-cli src/"
   },
   "dependencies": {
     "vue": "^3.5.46"
   },
   "devDependencies": {
     "@tailwindcss/vite": "^4.3.5",
     "@types/node": "^26.6.6",
     "@vitejs/plugin-vue": "^6.0.11",
+    "@vue/eslint-config-typescript": "^14.9.0",
     "@vue/tsconfig": "^0.9.1",
+    "eslint": "^10.16.0",
+    "eslint-config-prettier": "^10.1.9",
+    "eslint-plugin-oxlint": "^1.97.0",
+    "eslint-plugin-vue": "^10.13.0",
+    "jiti": "^2.7.0",
+    "npm-run-all2": "^9.1.0",
+    "oxlint": "^1.97.0",
+    "prettier": "^3.10.2",
     "tailwindcss": "^4.3.5",
     "typescript": "~6.0.3",
     "vite": "^8.4.0",
     "vite-plugin-vue-devtools": "^8.2.1",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<details open><summary><code>tsconfig.node.json</code> — geändert</summary>

```diff
 {
   "compilerOptions": {
     "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
     "target": "es2023",
     "lib": ["ES2023"],
     "types": ["node"],
     "skipLibCheck": true,
 
     /* Bundler mode */
     "module": "nodenext",
     "allowImportingTsExtensions": true,
     "verbatimModuleSyntax": true,
     "moduleDetection": "force",
     "noEmit": true,
 
     /* Linting */
     "noUnusedLocals": true,
     "noUnusedParameters": true,
     "erasableSyntaxOnly": true,
     "noFallthroughCasesInSwitch": true
   },
-  "include": ["vite.config.ts"]
+  "include": ["vite.config.ts", "eslint.config.ts"]
 }
```

</details>

<!-- listing:end -->
