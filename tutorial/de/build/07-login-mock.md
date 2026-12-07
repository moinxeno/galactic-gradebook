# Kapitel 07 — Der Login, der noch nichts prüft

> **Zeit:** ca. 0,5–1 h
> **Konzepte:** [Vue Router](../konzepte/07-router.md)

## Wo du stehst

Zwei Routen, beide offen. Wer die App aufruft, landet direkt in der Fächerliste.

## Was dazukommt

Ein Login-Bildschirm mit zwei Feldern und einem Button. Der Button prüft **nichts** — er setzt
ein Flag und navigiert weiter. Das ist der ganze Punkt dieses Kapitels: erst der Ablauf, dann
die Logik.

```mermaid
flowchart TD
  Router["router/index.ts<br/>+ /login"] --> Login["+ views/LoginView.vue"]
  Login --> Session["+ session.ts<br/>ref isAuthenticated"]
  Router --> List["views/lecturer/SubjectListView.vue"]
  classDef new stroke-width:3px
  class Login,Session new
```

## Der Weg

1. **`src/session.ts`** — ein einziger `ref`, absichtlich außerhalb jeder Komponente:

   ```ts
   import { ref } from 'vue'

   /**
    * Module state: exists exactly ONCE for the whole app, because the `ref`
    * sits outside a function. A stand-in until chapter 08.
    */
   export const isAuthenticated = ref(false)
   ```

   Dass ein `ref` auf Modulebene anders funktioniert als einer in einer Funktion, ist kein
   Zufallsdetail — dieselbe Unterscheidung brauchst du in
   [Kapitel 18](18-academy-themes.md) wieder.

2. **`src/views/LoginView.vue`** mit einem echten `<form>`, zwei `<input>` und einem
   Submit-Button. Das Script und die nackte Struktur — die ganze Datei mit Klassen steht im
   Listing:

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
     <form @submit.prevent="handleSubmit">
       <label>Username <input v-model="username" autocomplete="username" /></label>
       <label>Password <input v-model="password" type="password" autocomplete="current-password" /></label>
       <button type="submit">Sign in</button>
     </form>
   </template>
   ```

3. **Die Route `/login` ergänzen** und `/` dorthin umleiten statt auf die Fächerliste.

4. **Einen Abmelde-Button** neben die Überschrift in `App.vue` setzen, angezeigt mit
   `v-if="isAuthenticated"`: `isAuthenticated.value = false` und
   `router.push({ name: 'login' })`. Beachte, dass der Import dasselbe `isAuthenticated` ist wie
   in `LoginView` — ein `ref`, zwei Dateien.

5. **Den Ablauf durchklicken**, bis er sich richtig anfühlt: Anmelden → Liste → Fach → zurück →
   Abmelden → Anmelden. Erst wenn das sitzt, kommt in [Kapitel 08](08-auth-store.md) die echte
   Prüfung dazu.

### Feinschliff

Ein Formular, das wie ein Formular aussieht:

- die Karte: `mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6` — `max-w-sm`
  hält sie schmal, `mx-auto` zentriert sie
- `<label class="block text-sm font-medium">` um jedes Eingabefeld, das Feld selbst
  `mt-1 block w-full rounded border border-slate-300 px-3 py-2`. Das Label *umschließt* das
  Feld, also fokussiert ein Klick auf den Text das Feld — ohne `for`/`id`.
- `space-y-4` am `<form>`, `w-full` am Button

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Jede Eingabe wird akzeptiert, auch eine leere | der Ablauf steht vor der Regel | [Kapitel 08](08-auth-store.md) |
| `isAuthenticated` ist ein loser Modul-`ref` | ein Store lohnt erst mit mehr als einem Feld | [Kapitel 08](08-auth-store.md) |
| Es gibt keine Rolle und keine Person | dafür braucht es die Stammdaten | [Kapitel 08](08-auth-store.md) |
| Die geschützten URLs sind weiter direkt erreichbar | Guards sind ein eigenes Kapitel | [Kapitel 09](09-router-guards.md) |
| Beim Reload bist du abgemeldet | Persistenz kommt später | [Kapitel 12](12-localstorage-composable.md) |
| Kein Fehlertext im Formular | es gibt noch keinen Fehlerfall | [Kapitel 08](08-auth-store.md) |

## Review

- [ ] `/` landet auf `/login`
- [ ] Der Button führt in die Fächerliste — mit leeren Feldern genauso
- [ ] Die Eingabetaste im Passwortfeld schickt das Formular ab
- [ ] Abmelden führt zurück auf `/login`
- [ ] `/lecturer/subjects` ist direkt aufrufbar, ohne angemeldet zu sein (erwartet — das ist
      [Kapitel 09](09-router-guards.md))

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: Login-Bildschirm ohne Prüfung"
```

## Zum Nachlesen

- [Konzepte: Vue Router](../konzepte/07-router.md) — programmatische Navigation, benannte Routen
- [Konzepte: Komponenten](../konzepte/05-komponenten.md) — warum ein echtes `<form>` und nicht `@click`

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/07-login-mock/`](../../../steps/07-login-mock/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/07-login-mock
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
    index.ts  ✎ geändert
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue  ★ neu
  App.vue  ✎ geändert
  main.ts
  session.ts  ★ neu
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

<details><summary><code>src/router/index.ts</code> — geändert</summary>

```ts
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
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

<details><summary><code>src/App.vue</code> — geändert</summary>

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
