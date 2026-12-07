# Chapter 09 — Guarding routes

> **Time:** about 1–1.5 h
> **Concepts:** [Router](../concepts/07-router.md), [Pinia](../concepts/08-pinia.md)

## Where you stand

Sign-in checks against the master data, the `auth` store knows the person and role. Only:
`/lecturer/subjects` is still reachable without signing in.

## What's new

A global guard, roles on the routes, a 404 page, and a nav bar with sign-out.

```mermaid
flowchart TD
  Router["router/index.ts<br/>+ beforeEach<br/>+ meta.public / meta.role"] --> Auth["stores/auth.ts"]
  Router --> NotFound["+ views/NotFoundView.vue"]
  App["App.vue"] --> Nav["+ components/AppNav.vue"]
  Nav --> Auth
  classDef new stroke-width:3px
  class Router,NotFound,Nav new
```

**What the guard decides:**

```mermaid
flowchart TD
  Start["Navigation to 'to'"] --> Auth{"signed in?"}
  Auth -->|no| Public{"to.meta.public?"}
  Public -->|yes| Through["let through"]
  Public -->|no| Redirect["/login?redirect=to.fullPath"]
  Auth -->|yes| Login{"to is login or home?"}
  Login -->|yes| Home["own home route"]
  Login -->|no| Role{"to.meta.role matches?"}
  Role -->|no| Home
  Role -->|yes| Through
```

## The path

1. **Make `meta` type-safe.** TypeScript lets you extend an interface from a foreign module —
   that turns `meta: { rolle: 'x' }` into a compile error instead of a silent bug:

   ```ts
   declare module 'vue-router' {
     interface RouteMeta {
       public?: boolean
       role?: Role
     }
   }
   ```

2. **Set `meta` on the routes:** `/login` gets `public: true`, the instructor routes get
   `role: 'lecturer'`.

3. **One global `beforeEach` instead of `beforeEnter` per route.** The rule applies to
   everything; repeat it per route and the one you forget stays unprotected.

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

   Return value: `true` or nothing lets it through, a route object redirects.

4. **`homeRouteFor(role)`** as an exported function — it answers, in exactly one place, where a
   role lands after signing in. The guard needs it, and so does `LoginView`. There are no
   trainee views yet, so for now a trainee lands on the 404 page. Chapter 13 fixes that.

5. **Honor the `redirect`.** After a successful sign-in, `LoginView` sends the person to their
   original destination. **Important:** `redirect` is a query parameter and therefore freely
   influenced from outside — accept only paths within this app, or you've just built an open
   redirect:

   ```ts
   const redirect = route.query.redirect
   if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
     router.push(redirect)
     return
   }
   router.push(homeRouteFor(auth.role!))
   ```

   Why the second check: `//example.com` starts with `/` too, and browsers read it as
   *protocol-relative* — "same scheme, other host".

6. **Wrong role → own home route**, not an error page. A trainee landing on an instructor URL
   made a mistake; an error message helps nobody there.

7. **404 route** with `path: '/:pathMatch(.*)*'` and `meta: { public: true }`.

8. **`components/AppNav.vue`** with the app name (a `RouterLink` to `home`), the signed-in
   person's first name and the sign-out button — moved here from `App.vue`. `App.vue` becomes
   a frame: `<AppNav />` above, `<main>` with `<RouterView />` below.

### Polish

The nav bar is the first full-width element:

- `<header class="border-b border-slate-200 bg-white">` spans the whole width; *inside* it, a
  `div` with the same `mx-auto max-w-3xl px-8` as `<main>` — that's how the bar's content lines
  up with the page content
- `ml-auto` on the right-hand group pushes it to the far right inside the flex row
- `min-h-dvh bg-slate-50` on the outer `div` in `App.vue`: the light grey reaches the bottom of
  the window even on a short page. `dvh` is the *dynamic* viewport height, which accounts for
  mobile browser toolbars.

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| There are only routes for `role: 'lecturer'`, trainees land on the 404 page | the trainee view doesn't exist yet | [Chapter 13](13-trainee-dashboard.md) |
| A reload signs you out, the guard sends you to sign-in | session persistence comes right up | [Chapter 12](12-localstorage-composable.md) |
| The guard checks the role, not the academy | there's only one | [Chapter 15](15-four-academies.md) |
| `AppNav` is a plain bar | layout and banner later | [Chapter 17](17-tailwind-layout.md) |

## Review

- [ ] `/lecturer/subjects` with no sign-in → `/login?redirect=/lecturer/subjects`
- [ ] After signing in you land **on the original destination**, not the home route
- [ ] `?redirect=https://example.com` and `?redirect=//example.com` do **not** send you there
- [ ] Signed in, visiting `/login` → immediately forwarded to your own home route
- [ ] `/does-not-exist` shows the 404 page, even without signing in
- [ ] Signing out and then hitting back doesn't return you to the protected view

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "feat: protect routes with a global guard"
```

## Further reading

- [Concepts: Router](../concepts/07-router.md) — guards, `meta`, declaration merging
- `reference/src/router/index.ts` — the full guard, including the trainee routes

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/09-router-guards/`](../../../steps/09-router-guards/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/09-router-guards
```

**5 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue  ★ new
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
    index.ts  ✎ changed
  stores/
    auth.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue  ✎ changed
    NotFoundView.vue  ★ new
  App.vue  ✎ changed
  main.ts
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json  (generated)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

<details><summary><code>src/components/AppNav.vue</code> — new</summary>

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

<details><summary><code>src/router/index.ts</code> — changed</summary>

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

<details><summary><code>src/views/LoginView.vue</code> — changed</summary>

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

<details><summary><code>src/views/NotFoundView.vue</code> — new</summary>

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

<details><summary><code>src/App.vue</code> — changed</summary>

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
