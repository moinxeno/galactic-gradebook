# Kapitel 09 — Routen schützen

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Vue Router](../konzepte/07-router.md), [Pinia](../konzepte/08-pinia.md)

## Wo du stehst

Die Anmeldung prüft gegen die Stammdaten, der `auth`-Store kennt Person und Rolle. Nur:
`/lecturer/subjects` ist weiterhin ohne Anmeldung erreichbar.

## Was dazukommt

Ein globaler Guard, Rollen an den Routen, eine 404-Seite und eine Navigationsleiste mit
Abmelden.

```mermaid
flowchart TD
  Router["router/index.ts<br/>+ beforeEach<br/>+ meta.public / meta.role"] --> Auth["stores/auth.ts"]
  Router --> NotFound["+ views/NotFoundView.vue"]
  App["App.vue"] --> Nav["+ components/AppNav.vue"]
  Nav --> Auth
  classDef new stroke-width:3px
  class Router,NotFound,Nav new
```

**Was der Guard entscheidet:**

```mermaid
flowchart TD
  Start["Navigation nach 'to'"] --> Auth{"angemeldet?"}
  Auth -->|nein| Public{"to.meta.public?"}
  Public -->|ja| Through["durchlassen"]
  Public -->|nein| Redirect["/login?redirect=to.fullPath"]
  Auth -->|ja| Login{"to ist login oder home?"}
  Login -->|ja| Home["eigene Startroute"]
  Login -->|nein| Role{"passt to.meta.role?"}
  Role -->|nein| Home
  Role -->|ja| Through
```

## Der Weg

1. **`meta` typsicher machen.** TypeScript lässt dich ein Interface aus einem fremden Modul
   erweitern — so wird `meta: { rolle: 'x' }` zum Compilerfehler statt zum stillen Bug:

   ```ts
   declare module 'vue-router' {
     interface RouteMeta {
       public?: boolean
       role?: Role
     }
   }
   ```

2. **`meta` an die Routen setzen:** `/login` bekommt `public: true`, die Routen der Lehrenden
   `role: 'lecturer'`.

3. **Ein globales `beforeEach` statt `beforeEnter` pro Route.** Die Regel gilt für alles;
   wiederholst du sie pro Route, bleibt die vergessene ungeschützt.

   ```ts
   router.beforeEach((to) => {
     // The store may only be fetched *inside* the guard - when this module
     // is imported, the Pinia instance doesn't exist yet.
     const auth = useAuthStore()

     if (!auth.isAuthenticated) {
       if (to.meta.public) return true
       return { name: 'login', query: { redirect: to.fullPath } }
     }
     …
   })
   ```

   Rückgabewert: `true` oder nichts lässt durch, ein Routenobjekt leitet um.

4. **`homeRouteFor(role)`** als exportierte Funktion — sie beantwortet an genau einer Stelle,
   wo eine Rolle nach der Anmeldung landet. Der Guard braucht sie, und `LoginView` auch. Views
   für Lernende gibt es noch nicht, also landen Lernende vorerst auf der 404-Seite. Kapitel 13
   behebt das.

5. **Das `redirect` beachten.** Nach erfolgreicher Anmeldung schickt `LoginView` die Person zu
   ihrem ursprünglichen Ziel. **Wichtig:** `redirect` ist ein Query-Parameter und damit von
   außen frei beeinflussbar — nimm nur Pfade innerhalb dieser App an, sonst hast du gerade einen
   Open Redirect gebaut:

   ```ts
   const redirect = route.query.redirect
   if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
     router.push(redirect)
     return
   }
   router.push(homeRouteFor(auth.role!))
   ```

   Warum die zweite Prüfung: Auch `//example.com` beginnt mit `/`, und Browser lesen das als
   *protokollrelativ* — „gleiches Schema, anderer Host".

6. **Falsche Rolle → eigene Startroute**, keine Fehlerseite. Wer als Lernende Person auf einer
   URL der Lehrenden landet, hat sich vertan; eine Fehlermeldung hilft da niemandem.

7. **404-Route** mit `path: '/:pathMatch(.*)*'` und `meta: { public: true }`.

8. **`components/AppNav.vue`** mit dem App-Namen (ein `RouterLink` auf `home`), dem Vornamen der
   angemeldeten Person und dem Abmelde-Button — aus `App.vue` hierher umgezogen. `App.vue` wird
   zum Rahmen: oben `<AppNav />`, darunter `<main>` mit `<RouterView />`.

### Feinschliff

Die Navigationsleiste ist das erste Element über die volle Breite:

- `<header class="border-b border-slate-200 bg-white">` spannt die ganze Breite; *darin* ein
  `div` mit demselben `mx-auto max-w-3xl px-8` wie `<main>` — so fluchtet der Inhalt der Leiste
  mit dem Seiteninhalt
- `ml-auto` an der rechten Gruppe schiebt sie in der Flex-Zeile ganz nach rechts
- `min-h-dvh bg-slate-50` am äußeren `div` in `App.vue`: Das helle Grau reicht auch bei einer
  kurzen Seite bis zum unteren Fensterrand. `dvh` ist die *dynamische* Viewport-Höhe, die die
  Werkzeugleisten mobiler Browser berücksichtigt.

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Es gibt nur Routen für `role: 'lecturer'`, Lernende landen auf der 404-Seite | die Ansicht der Lernenden gibt es noch nicht | [Kapitel 13](13-student-dashboard.md) |
| Ein Reload meldet ab, der Guard schickt zur Anmeldung | die Persistenz der Sitzung kommt gleich | [Kapitel 12](12-localstorage-composable.md) |
| Der Guard prüft die Rolle, nicht die Akademie | es gibt nur eine | [Kapitel 15](15-vier-akademien.md) |
| `AppNav` ist eine schlichte Leiste | Layout und Banner später | [Kapitel 17](17-tailwind-layout.md) |

## Review

- [ ] `/lecturer/subjects` ohne Anmeldung → `/login?redirect=/lecturer/subjects`
- [ ] Nach der Anmeldung landest du **am ursprünglichen Ziel**, nicht auf der Startroute
- [ ] `?redirect=https://example.com` und `?redirect=//example.com` schicken dich **nicht**
      dorthin
- [ ] Angemeldet `/login` aufrufen → sofort zur eigenen Startroute weitergeleitet
- [ ] `/does-not-exist` zeigt die 404-Seite, auch ohne Anmeldung
- [ ] Abmelden und dann Zurück führt nicht zurück in die geschützte View

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: Routen mit globalem Guard schützen"
```

## Zum Nachlesen

- [Konzepte: Vue Router](../konzepte/07-router.md) — Guards, `meta`, Declaration Merging
- `reference/src/router/index.ts` — der vollständige Guard, samt Routen für Lernende

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/09-router-guards/`](../../../steps/09-router-guards/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/09-router-guards
```

**5 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue  ★ neu
    GradeBadge.vue
    StatTile.vue
  data/
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts
    strings.ts
  router/
    index.ts  ✎ geändert
  stores/
    auth.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue  ✎ geändert
    NotFoundView.vue  ★ neu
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

<details><summary><code>src/components/AppNav.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

// storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
// the value once, and the navigation would never update.
const { currentUser } = storeToRefs(auth)

function handleLogout() {
  auth.logout()
  router.push({ name: 'login' })
}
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
          @click="handleLogout"
        >
          Sign out
        </button>
      </div>
    </div>
  </header>
</template>
```

</details>

<details><summary><code>src/router/index.ts</code> — geändert</summary>

```ts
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

export default router
export { homeRouteFor }
```

</details>

<details><summary><code>src/views/LoginView.vue</code> — geändert</summary>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { accessEntries } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { homeRouteFor } from '@/router'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

// storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
// value once, and the connection to the store is gone.
const { error } = storeToRefs(auth)

const username = ref('')
const password = ref('')
const accountsOpen = ref(false)

const accounts = accessEntries()

function handleSubmit() {
  if (!auth.login(username.value, password.value)) {
    password.value = ''
    return
  }

  // `redirect` comes from the guard when someone opened a protected URL
  // directly. It's a query parameter and therefore controlled from outside -
  // accept only a path within this app, or you've built an open redirect.
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
    router.push(redirect)
    return
  }

  router.push(homeRouteFor(auth.role!))
}

/** Copies an account from the list into both fields. */
function pickLogin(login: string) {
  username.value = login
  password.value = login
  auth.clearError()
  accountsOpen.value = false
}
</script>

<template>
  <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
    <h2 class="text-xl font-semibold">Sign in</h2>
    <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>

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
          placeholder="e.g. yoda"
          class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
          @input="auth.clearError()"
        />
      </label>
      <label class="block text-sm font-medium">
        Password
        <input
          v-model="password"
          type="password"
          autocomplete="current-password"
          class="mt-1 block w-full rounded border px-3 py-2"
          :class="error ? 'border-red-500' : 'border-slate-300'"
        />
      </label>
      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
      <button
        type="submit"
        class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
      >
        Sign in
      </button>
    </form>

    <div class="mt-4 border-t border-slate-200 pt-4">
      <button
        type="button"
        class="text-sm text-sky-700 hover:underline"
        :aria-expanded="accountsOpen"
        @click="accountsOpen = !accountsOpen"
      >
        {{ accountsOpen ? 'Hide accounts' : 'Show accounts' }}
      </button>

      <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
        <li v-for="entry in accounts" :key="entry.id">
          <button
            type="button"
            class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
            @click="pickLogin(entry.login)"
          >
            <span :class="entry.isLecturer && 'font-medium'">
              {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
            </span>
            <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>
```

</details>

<details><summary><code>src/views/NotFoundView.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="rounded-lg border border-slate-200 bg-white p-8 text-center">
    <p class="font-medium">Page not found</p>
    <p class="mt-1 text-sm text-slate-500">There is nothing at this address.</p>
    <RouterLink
      :to="{ name: 'home' }"
      class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
    >
      Go to start
    </RouterLink>
  </div>
</template>
```

</details>

<details><summary><code>src/App.vue</code> — geändert</summary>

```vue
<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppNav from '@/components/AppNav.vue'
</script>

<template>
  <div class="min-h-dvh bg-slate-50">
    <AppNav />
    <main class="mx-auto max-w-3xl p-8">
      <!-- The router renders the view that matches the URL here. -->
      <RouterView />
    </main>
  </div>
</template>
```

</details>

<!-- listing:end -->
