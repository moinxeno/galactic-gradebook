# Kapitel 01 — Erste Noten auf dem Bildschirm

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Vue-Reaktivität](../konzepte/04-vue-reactivity.md), [Debugging](../konzepte/17-debugging.md)

## Wo du stehst

[Kapitel 00](00-projekt-anlegen.md) ist fertig: Der DevContainer läuft, `npm run dev` zeigt eine
Überschrift, und Tailwind funktioniert. Sonst steht nichts in `App.vue`.

## Was dazukommt

Eine Liste hartcodierter Bewertungen in `App.vue`, dazu Durchschnitt und Verteilung als
`computed` — und die Vue DevTools, damit du Reaktivität beim Arbeiten zusiehst, statt sie zu
glauben.

```mermaid
flowchart TD
  main["main.ts"] --> App["+ App.vue<br/>ref + 2 computed + watch"]
  vite["vite.config.ts<br/>+ vueDevTools()"]
  classDef new stroke-width:3px
  class App,vite new
```

## Der Weg

1. **Den State schreiben.** In `App.vue` ein `ref` mit acht Zahlen:

   ```ts
   import { computed, ref, watch } from 'vue'

   // Hardcoded. Where the numbers really come from is chapter 04.
   const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
   ```

   Im `<script setup>` schreibst du `grades.value`, im Template nur `grades`. Vue packt Refs im
   Template für dich aus — die häufigste Quelle von Verwirrung in der ersten Woche. Klingt das
   seltsam, lies [Vue-Reaktivität](../konzepte/04-vue-reactivity.md).

2. **Ableiten, nicht speichern.** Durchschnitt und Verteilung sind `computed`:

   ```ts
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

   Dass eine leere Liste `null` liefert und nicht `NaN`, ist Absicht: `null` sagt „da ist
   nichts", und das Template kann `–` anzeigen.

3. **Anzeigen.** Überschrift, Durchschnitt, die Liste mit `v-for`, die Verteilung. Das ganze
   Template steht im Listing am Ende dieses Kapitels; die interessante Zeile ist

   ```vue
   <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
   ```

   `:key="index"` ist eine Notlösung — Kapitel 03 zeigt, warum.

4. **`.value` üben.** Ein Button, der `grades.value.push(3)` aufruft. Klick ihn und sieh zu, wie
   Durchschnitt und Verteilung mitziehen, ohne dass du etwas dafür tust. Genau dafür ist
   `computed` da.

5. **Einen `watch` ergänzen**, der bei jeder Änderung die Anzahl in die Konsole schreibt:

   ```ts
   watch(
     () => grades.value.length,
     (count, previous) => {
       console.log(`grades: ${previous} -> ${count}`)
     },
   )
   ```

   Die App braucht ihn nicht. Er ist da, damit du einmal siehst, wann ein Watcher feuert und
   wann nicht: Browserkonsole öffnen (`Cmd+Option+I` → *Console*), Button klicken.

6. **Die Vue DevTools hinzufügen — dein zweites Paket.**

   ```bash
   npm install -D vite-plugin-vue-devtools
   ```

   In `vite.config.ts`: `import vueDevTools from 'vite-plugin-vue-devtools'` und
   `plugins: [vue(), vueDevTools(), tailwindcss()]`. `npm run dev` neu starten. Unten auf der
   Seite erscheint ein kleines Vue-Logo; klick es an, wähle im Komponentenbaum `App`, und du
   siehst `grades`, `average` und `distribution` live. Klick den Button und sieh zu, wie sie sich
   ändern. Ändere eine Zahl **in den DevTools** und sieh zu, wie die Seite folgt. Mehr zum
   Debugging, auch zu Breakpoints in `.vue`-Dateien: [Debugging](../konzepte/17-debugging.md).

### Feinschliff

Das Listing benutzt eine Handvoll Tailwind-Klassen. Tipp sie selbst ein, statt sie
einzufügen — so bleibt das Vokabular hängen:

- `space-y-6` an `<main>`: vertikaler Abstand zwischen allen Kindern, ohne Margin an jedem
- `tabular-nums` an Zahlen: alle Ziffern gleich breit, damit Spalten nicht zappeln
- `flex flex-wrap gap-2` an der Liste: nebeneinander, mit Umbruch, mit Lücke
- am Button: `rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700` — achte auf das
  Präfix `hover:`, eine *Variante*. Es wendet die Klasse nur an, solange die Maus darüber ist.

Hintergrund in [Styling mit Tailwind](../konzepte/12-styling-tailwind.md#tailwind-grundlagen).

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Die Zahlen stehen im Quelltext | es gibt noch kein Datenmodell | [Kapitel 04](04-seed-und-typen.md) |
| `number` statt `Grade` | eine 7 wäre hier erlaubt | [Kapitel 04](04-seed-und-typen.md) |
| Der Durchschnitt wird im Template formatiert | die Funktion `formatAverage` gibt es noch nicht | [Kapitel 04](04-seed-und-typen.md) |
| `:key="index"` | die Liste hat noch keine IDs, und das rächt sich bald | [Kapitel 03](03-eingabe-roh.md) |
| Alles in einer Datei | es gibt noch nichts auszulagern | [Kapitel 02](02-erste-komponente.md) |

## Review

- [ ] `npm run dev` zeigt Überschrift, Durchschnitt, Notenliste und Verteilung
- [ ] Der Button ändert alle drei Werte auf einmal
- [ ] Beim ersten Klick steht `grades: 8 -> 9` in der Konsole
- [ ] Leerst du das Array im Quelltext, erscheint `–`, **nicht** `NaN`
- [ ] Die Vue DevTools zeigen `grades` in der Komponente `App`
- [ ] `npm run type-check` ist sauber

## Commit

```bash
git add -A && git commit -m "feat: Notenliste mit Durchschnitt und Verteilung"
```

## Zum Nachlesen

- [Konzepte: Vue-Reaktivität](../konzepte/04-vue-reactivity.md) — `ref`, `computed`, `watch`, Template-Syntax
- [Konzepte: Debugging](../konzepte/17-debugging.md) — Browser-DevTools, Vue DevTools, Breakpoints
- Die Regel, an der hier alles hängt: *Was sich ableiten lässt, wird abgeleitet.*

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/01-first-grades/`](../../../steps/01-first-grades/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/01-first-grades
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
  App.vue  ✎ geändert
  main.ts
.gitignore
index.html
package-lock.json  ✎ geändert  (generiert)
package.json  ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts  ✎ geändert
```

<details><summary><code>src/App.vue</code> — geändert</summary>

```vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

// Hardcoded. Where the numbers really come from is chapter 04.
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

function addThree() {
  grades.value.push(3)
}

// Not needed by the app - it is here so you see once when a watcher fires.
watch(
  () => grades.value.length,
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
    "vite-plugin-vue-devtools": "^8.2.1",
    "vue-tsc": "^3.3.14"
  }
}
```

</details>

<details><summary><code>vite.config.ts</code> — geändert</summary>

```ts
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools(), tailwindcss()],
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
