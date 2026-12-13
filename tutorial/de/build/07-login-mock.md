# Kapitel 07 — Der Login, der noch nichts prüft

> **Zeit:** ca. 0,5–1 h
> **Konzepte:** [Vue Router](../concepts/07-router.md)

## Wo du stehst

Deine App hat zwei Routen, und beide stehen allen offen. Wer sie besucht, landet direkt in der
Fächerliste.

## Was dazukommt

Du ergänzt einen Anmeldebildschirm mit zwei Feldern und einem Button. Der Button prüft noch **nichts**;
er merkt sich nur, dass sich jemand angemeldet hat, und führt weiter zur Liste. Das ist Absicht. Wenn du
zuerst den Ablauf baust und die Logik später, kannst du dich darauf konzentrieren, wie die Bildschirme
zusammenhängen, bevor du über Passwörter nachdenken musst.

```mermaid
flowchart TD
  Router["router/index.ts<br/>+ /login"] --> Login["+ views/LoginView.vue"]
  Login --> Session["+ session.ts<br/>ref isAuthenticated"]
  Router --> List["views/lecturer/SubjectListView.vue"]
  classDef new stroke-width:3px
  class Login,Session new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 07` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 07 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Lege `src/session.ts` an.** Die App muss sich merken, ob jemand angemeldet ist, und mehr als eine
   Komponente muss das wissen. Vorerst erledigt das ein einzelner `ref` außerhalb jeder Komponente:

   **★ `src/session.ts`** — neue Datei
   <!-- from: tutorial/steps/07-login-mock/src/session.ts -->
   ```ts
   import { ref } from 'vue'

   /**
    * Module state: exists exactly ONCE for the whole app, because the `ref`
    * sits outside a function. A stand-in until chapter 08.
    */
   export const isAuthenticated = ref(false)
   ```

   Weil der `ref` auf der obersten Ebene eines Moduls steht und nicht in einer Funktion, gibt es ihn
   genau einmal, und jede Datei, die ihn importiert, sieht denselben Wert. Dieser Unterschied zwischen
   einem `ref` auf Modulebene und einem in einer Funktion ist kein nebensächliches Detail. In
   [Kapitel 18](18-academy-themes.md) begegnet er dir wieder.

2. **Lege `src/views/LoginView.vue` an** mit einem echten `<form>`, zwei `<input>`-Feldern und einem
   Submit-Button. Schreibe zuerst das Script, dann das Template:

   **★ `src/views/LoginView.vue`** — neue Datei
   <!-- from: tutorial/steps/07-login-mock/src/views/LoginView.vue -->
   ```vue
   <script setup lang="ts">
   import { ref } from 'vue'
   import { useRouter } from 'vue-router'
   import { isAuthenticated } from '@/session'

   const router = useRouter()
   const username = ref('')
   const password = ref('')

   function handleSubmit() {
     // Chapter 08 actually checks something here. For now: door's open.
     isAuthenticated.value = true
     router.push({ name: 'lecturer-subjects' })
   }
   </script>

   <template>
     <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
       <h2 class="text-xl font-semibold">Sign in</h2>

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
             class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
           />
         </label>
         <label class="block text-sm font-medium">
           Password
           <input
             v-model="password"
             type="password"
             autocomplete="current-password"
             class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
           />
         </label>
         <button
           type="submit"
           class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
         >
           Sign in
         </button>
       </form>
     </div>
   </template>
   ```

   Ein echtes `<form>` zu verwenden, ist wichtig. Der Browser sendet es dann ab, wenn man in einem Feld
   die Eingabetaste drückt, und Passwortmanager erkennen es als Anmeldeformular. Die Attribute
   `autocomplete` sagen ihnen, welches Feld welches ist.

3. **Ergänze die Route `/login`** und ändere die Weiterleitung für `/`, sodass sie dorthin zeigt statt
   auf die Fächerliste. Besuchende beginnen nun auf dem Anmeldebildschirm. In `src/router/index.ts`:

   **✎ `src/router/index.ts`** — geändert
   <!-- from: tutorial/steps/07-login-mock/src/router/index.ts -->
   ```ts
     // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
     history: createWebHistory(import.meta.env.BASE_URL),
     routes: [
       {
         path: '/login',
         name: 'login',
         component: () => import('@/views/LoginView.vue'),
       },
       {
         path: '/',
         redirect: { name: 'login' },
       },
   ```

4. **Füge einen Abmelde-Button** neben der Überschrift in `App.vue` hinzu und zeige ihn nur, solange
   jemand angemeldet ist, mit `v-if="isAuthenticated"`. Beim Klick setzt du
   `isAuthenticated.value = false` und rufst `router.push({ name: 'login' })` auf. Beachte, dass dies
   dasselbe `isAuthenticated` ist, das auch `LoginView` importiert. Die beiden Dateien teilen sich einen
   Wert, und genau dafür steht er in einem eigenen Modul. `App.vue` sieht nun so aus:

   **✎ `src/App.vue`** — geändert
   <!-- from: tutorial/steps/07-login-mock/src/App.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterView, useRouter } from 'vue-router'
   import { isAuthenticated } from '@/session'

   const router = useRouter()

   function signOut() {
     isAuthenticated.value = false
     router.push({ name: 'login' })
   }
   </script>

   <template>
     <main class="mx-auto max-w-3xl space-y-6 p-8">
       <div class="flex items-center justify-between">
         <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
         <button
           v-if="isAuthenticated"
           type="button"
           class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
           @click="signOut"
         >
           Sign out
         </button>
       </div>
   ```

5. **Klicke den ganzen Ablauf durch,** bis er sich richtig anfühlt: anmelden, die Liste ansehen, ein
   Fach öffnen, zurückgehen, abmelden und wieder anmelden. Erst wenn das reibungslos läuft, ergänzt
   [Kapitel 08](08-auth-store.md) die eigentliche Prüfung. Stört dich etwas am Ablauf, lässt es sich jetzt
   viel leichter ändern als später, wenn Logik daran hängt.

   **Probier's aus:** Melde dich an und lade die Seite neu. Du bist wieder abgemeldet, weil der `ref` nur im
   Speicher der laufenden Seite lebt. Merk dir das: [Kapitel 12](12-localstorage-composable.md) kümmert
   sich darum.

### Feinschliff

Kleinigkeiten lassen den Bildschirm wie ein richtiges Anmeldeformular aussehen. Die Karte verwendet
`mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6`, wobei `max-w-sm` sie schmal hält und
`mx-auto` sie zentriert. Jedes Eingabefeld steckt in `<label class="block text-sm font-medium">`, und das
Feld selbst bekommt `mt-1 block w-full rounded border border-slate-300 px-3 py-2`. Weil das Label das
Feld *umschließt*, setzt ein Klick auf den Text den Cursor ins Feld, und du brauchst keine Attribute
`for` und `id`. Zum Schluss verteilt `space-y-4` die Teile des `<form>` mit Abstand, und `w-full` lässt
den Button die ganze Karte ausfüllen.

## Was noch vereinfacht ist

An dieser Stelle ist die Anmeldung nur eine Kulisse. Die Tabelle führt auf, was fehlt.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Jede Eingabe wird akzeptiert, auch eine leere. | Wir bauen den Ablauf vor den Regeln. | [Kapitel 08](08-auth-store.md) |
| `isAuthenticated` ist ein loser `ref` in einem Modul. | Ein Store lohnt erst, wenn es mehr als einen Wert gibt. | [Kapitel 08](08-auth-store.md) |
| Die App kennt weder Rolle noch Person. | Dafür braucht es die Stammdaten. | [Kapitel 08](08-auth-store.md) |
| Geschützte URLs lassen sich weiterhin direkt öffnen. | Route Guards bekommen ein eigenes Kapitel. | [Kapitel 09](09-router-guards.md) |
| Ein Neuladen meldet dich ab. | Das Speichern kommt später. | [Kapitel 12](12-localstorage-composable.md) |
| Das Formular zeigt keine Fehlermeldung. | Noch kann nichts fehlschlagen. | [Kapitel 08](08-auth-store.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Ein Aufruf von `/` führt zu `/login`.
- [ ] Der Button führt zur Fächerliste, auch wenn beide Felder leer sind.
- [ ] Die Eingabetaste im Passwortfeld sendet das Formular ab.
- [ ] Das Abmelden bringt dich zurück zu `/login`.
- [ ] Du kannst `/lecturer/subjects` weiterhin ohne Anmeldung direkt öffnen. Das ist zu erwarten, und
      [Kapitel 09](09-router-guards.md) ändert es.

## Commit

Der Ablauf funktioniert von Anfang bis Ende. Sichere diesen Stand, bevor du echte Logik ergänzt.

```bash
git add -A && git commit -m "feat: sign-in screen with no validation"
```

## Zum Nachlesen

- [Konzepte: Vue Router](../concepts/07-router.md) erklärt, wie man aus dem Code heraus navigiert und
  warum wir benannte Routen verwenden.
- [Konzepte: Komponenten](../concepts/05-components.md) enthält mehr zu Formularen und Ereignissen.
- [How-to: Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md), falls sich dein Projekt anders verhält.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/07-login-mock/`](../../steps/07-login-mock/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 07
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/07-login-mock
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
    GradeBadge.vue
    StatTile.vue
  data/
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts
  router/
    index.ts ................ ✎ geändert
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue ...........      ★ neu
  App.vue ................... ✎ geändert
  main.ts
  session.ts ................      ★ neu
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

<details open><summary><code>src/router/index.ts</code> — geändert</summary>

```diff
 import { createRouter, createWebHistory } from 'vue-router'
 
 const router = createRouter({
   // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
   history: createWebHistory(import.meta.env.BASE_URL),
   routes: [
     {
+      path: '/login',
+      name: 'login',
+      component: () => import('@/views/LoginView.vue'),
+    },
+    {
       path: '/',
-      redirect: { name: 'lecturer-subjects' },
+      redirect: { name: 'login' },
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

<details><summary><code>src/views/LoginView.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { isAuthenticated } from '@/session'

const router = useRouter()
const username = ref('')
const password = ref('')

function handleSubmit() {
  // Chapter 08 actually checks something here. For now: door's open.
  isAuthenticated.value = true
  router.push({ name: 'lecturer-subjects' })
}
</script>

<template>
  <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
    <h2 class="text-xl font-semibold">Sign in</h2>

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
          class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
        />
      </label>
      <label class="block text-sm font-medium">
        Password
        <input
          v-model="password"
          type="password"
          autocomplete="current-password"
          class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
        />
      </label>
      <button
        type="submit"
        class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
      >
        Sign in
      </button>
    </form>
  </div>
</template>
```

</details>

<details open><summary><code>src/App.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
-import { RouterView } from 'vue-router'
+import { RouterView, useRouter } from 'vue-router'
+import { isAuthenticated } from '@/session'
+
+const router = useRouter()
+
+function signOut() {
+  isAuthenticated.value = false
+  router.push({ name: 'login' })
+}
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
-    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
+    <div class="flex items-center justify-between">
+      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
+      <button
+        v-if="isAuthenticated"
+        type="button"
+        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
+        @click="signOut"
+      >
+        Sign out
+      </button>
+    </div>
     <!-- The router renders the view that matches the URL here. -->
     <RouterView />
   </main>
 </template>
```

</details>

<details><summary><code>src/session.ts</code> — neu</summary>

```ts
import { ref } from 'vue'

/**
 * Module state: exists exactly ONCE for the whole app, because the `ref`
 * sits outside a function. Every file that imports it sees the same value.
 * A stand-in until chapter 08.
 */
export const isAuthenticated = ref(false)
```

</details>

<!-- listing:end -->
