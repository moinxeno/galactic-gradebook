# 07 — Vue Router

This page explains how the app gets real addresses such as `/login` or
`/lecturer/subjects`, and how a guard keeps people without a sign-in, or with the wrong role, out
of places they have no business being.

## What the router does

An SPA loads **one** HTML page. Based on the URL, the router decides which component is
rendered inside `<RouterView />` — without the browser reloading.

```
/login                       -> LoginView
/lecturer/subjects           -> SubjectListView
/lecturer/subjects/f03       -> GradeEntryView (subjectId = 'f03')
/student/grades              -> DashboardView
```

## Installing it

The router isn't part of the scaffold; [chapter 06](../build/06-router-two-views.md) adds it as a
regular `dependency`, because it ships to the browser. `src/router/index.ts` exports the router
(below), `main.ts` registers it with `app.use(router)` before `mount`, and `App.vue` gets a
`<RouterView />` where the current page should appear.

## Defining routes

<!-- from: reference/src/router/index.ts -->
```ts
// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/lecturer/subjects/:subjectId',
      name: 'lecturer-grade-entry',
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

export default router
```

Four things about that:

**`component: () => import(...)`** instead of a normal import. That's lazy loading: Vite bundles
every view into its own chunk, loaded only when someone visits the route. You'll see it in
`npm run build` as the many small files in `dist/assets/`.

**`name`** — always link by name, never by path:

<!-- example -->
```vue
<RouterLink :to="{ name: 'lecturer-grade-entry', params: { subjectId: subject.id } }">
```

If the path changes later, you touch exactly one place. With
`:to="`/lecturer/subjects/${subject.id}`"` you'd be hunting everywhere.

**`props: true`** passes the route params into the component as props:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```vue
<script setup lang="ts">
const props = defineProps<{ subjectId: string }>()
</script>
```

Without it the view would have to call `useRoute()` and be chained to the router — in a test
you'd have to build a whole router just to mount a component. With `props: true` it's an
ordinary component with a prop.

**`/:pathMatch(.*)*`** catches everything that matches no route. Must come last.

## Typing `meta`

By default `meta` is an arbitrary object — typos go unnoticed. That can be fixed:

<!-- from: reference/src/router/index.ts -->
```ts
declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
    role?: Role
  }
}
```

This is **declaration merging**: TypeScript lets you extend an `interface` from a foreign
module. From here on `meta: { rolle: 'lecturer' }` is a compile error instead of a silent bug
that only shows up when somebody walks in where they shouldn't.

## Navigation guards

<!-- from: reference/src/router/index.ts -->
```ts
router.beforeEach((to) => {
  const auth = useAuthStore()

  if (!auth.isAuthenticated) {
    if (to.meta.public) return true
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  const role = auth.role!

  if (to.name === 'login' || to.name === 'home') {
    return homeRouteFor(role)
  }

  if (to.meta.role !== undefined && to.meta.role !== role) {
    return homeRouteFor(role)
  }

  return true
})
```

Return values: `true` (or nothing) lets it through, `false` aborts, a route object redirects.

**One global guard instead of `beforeEnter` per route.** The rule "be signed in and have the
matching role" applies to everything. If you repeated it per route, the route you forget to add
it to would be unprotected — and you'd never notice while testing the routes you did add it to.

> **Pitfall:** `useAuthStore()` must be **inside** the guard. When the router module is
> imported, the Pinia instance doesn't exist yet; a top-level call throws "getActivePinia() was
> called but there was no active Pinia".

The `redirect` parameter remembers the original destination:

<!-- from: reference/src/views/LoginView.vue -->
```ts
const redirect = route.query.redirect
if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
  router.push(redirect)
}
```

The check is part of it, because a query parameter comes from the URL and can be influenced from
outside. `router.push` itself never leaves your site, but `window.location` does. Without the
check, a later switch to it would let a crafted link send someone to a foreign address after
signing in (an open redirect). `//example.com` has to be excluded separately, because it starts
with `/` and still names another host.

## Navigating

<!-- example -->
```vue
<RouterLink :to="{ name: 'student-dashboard' }">My assessments</RouterLink>
<RouterLink :to="..." active-class="font-medium">…</RouterLink>
```

<!-- example -->
```ts
const router = useRouter()   // to navigate
const route = useRoute()     // to read the current route

router.push({ name: 'login' })    // adds a history entry
router.replace({ name: 'login' }) // replaces the current entry
router.back()

route.params.subjectId
route.query.redirect
```

`useRouter` and `useRoute` must be called at the top level of `<script setup>`, not inside a
callback.

## Guards on a component

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
import { onBeforeRouteLeave, onBeforeRouteUpdate, … } from 'vue-router'

function confirmDiscard() {
  if (!isDirty.value) return true
  return window.confirm(t('lecturer.leaveConfirm'))
}

onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate(confirmDiscard)
```

You'll need this in [Drafts and derived state](10-drafts-and-derived-state.md): someone who entered ten
assessments and didn't save shouldn't lose everything to a stray click. The guard hangs off the
component and disappears with it.

Two things are easy to miss. When only a route parameter changes, the component is reused and
*not left*, so you need `onBeforeRouteUpdate` as well. And a leave guard runs before the global
`beforeEach`: sign out only after it has agreed (see `signOut` in the reference router), or it is
asked when the user is already gone.

## The shell

<!-- from: reference/src/App.vue -->
```vue
<!-- App.vue -->
<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppNav from '@/components/AppNav.vue'
</script>

<template>
  <div class="min-h-dvh">
    <AppNav />
    <main class="mx-auto max-w-5xl px-4 py-8">
      <RouterView />
    </main>
  </div>
</template>
```

Whatever is the same on every page (navigation, frame) lives in `App.vue`. Whatever changes is
rendered by `<RouterView />`.

**Symptoms and causes:** [Troubleshooting → Router](../lookup/troubleshooting.md#router)

## In the reference

- `reference/src/router/index.ts` — routes, typed `meta`, guard, `homeRouteFor`, `signOut`
- `reference/src/App.vue`, `reference/src/components/AppNav.vue`
- `reference/src/views/LoginView.vue` — handling `redirect`
- `reference/src/views/lecturer/GradeEntryView.vue` — `onBeforeRouteLeave`, `onBeforeRouteUpdate`
