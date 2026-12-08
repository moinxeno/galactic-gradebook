# 07 — Vue Router

> **Zeitbedarf:** ca. 1,5–2 Stunden

> **Baust du Schritt für Schritt mit?** Diese Seite gehört zu den Build-Kapiteln
> [06](../build/06-router-zwei-views.md), [07](../build/07-login-mock.md) und
> [09](../build/09-router-guards.md) — dort steht, wann du was davon brauchst.

## Ziel

Deine App bekommt echte Adressen: `/login`, `/lecturer/subjects`, `/student/grades/f03`. Ein
Guard sorgt dafür, dass niemand ohne Anmeldung oder mit der falschen Rolle irgendwo landet,
wo er nichts zu suchen hat.

---

## Was der Router tut

Eine SPA lädt **eine** HTML-Seite. Der Router entscheidet anhand der URL, welche Komponente in
`<RouterView />` gerendert wird — ohne dass der Browser neu lädt.

```
/login                       -> LoginView
/lecturer/subjects           -> SubjectListView
/lecturer/subjects/f03       -> GradeEntryView (subjectId = 'f03')
/student/grades              -> DashboardView
```

## Installieren

Der Router ist nicht Teil des Gerüsts; [Kapitel 06](../build/06-router-zwei-views.md) fügt ihn
hinzu:

```bash
npm install vue-router
```

Er ist eine normale `dependency` — er wird an den Browser ausgeliefert. `src/router/index.ts`
exportiert den Router (unten), `main.ts` registriert ihn mit `app.use(router)` vor `mount`, und
`App.vue` bekommt ein `<RouterView />` dort, wo die aktuelle Seite erscheinen soll.

## Routen definieren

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

Vier Dinge daran:

**`component: () => import(...)`** statt eines normalen Imports. Das ist Lazy Loading: Vite
schnürt jede View in ein eigenes Paket, das erst geladen wird, wenn jemand die Route
aufruft. Beim `npm run build` siehst du das an den vielen kleinen Dateien in `dist/assets/`.

**`name`** — verlinke immer über den Namen, nie über den Pfad:

<!-- example -->
```vue
<RouterLink :to="{ name: 'lecturer-grade-entry', params: { subjectId: fach.id } }">
```

Ändert sich später der Pfad, musst du genau eine Stelle anfassen. Mit
`:to="`/lecturer/subjects/${fach.id}`"` suchst du sie überall.

**`props: true`** reicht die Route-Parameter als Props in die Komponente:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```vue
<script setup lang="ts">
const props = defineProps<{ subjectId: string }>()
</script>
```

Ohne das müsste die View `useRoute()` aufrufen und wäre an den Router gekettet — im Test
müsstest du einen ganzen Router aufbauen, nur um eine Komponente zu mounten. Mit `props: true`
ist sie eine gewöhnliche Komponente mit einer Prop.

**`/:pathMatch(.*)*`** fängt alles ab, was auf keine Route passt. Muss zuletzt stehen.

## `meta` typisieren

`meta` ist standardmäßig ein beliebiges Objekt — Tippfehler fallen nicht auf. Das lässt sich
reparieren:

<!-- from: reference/src/router/index.ts -->
```ts
declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
    role?: Role
  }
}
```

Das ist **Declaration Merging**: TypeScript erlaubt, ein `interface` aus einem fremden Modul zu
erweitern. Ab hier ist `meta: { rolle: 'lecturer' }` ein Compile-Fehler statt eines stillen
Bugs, der erst auffällt, wenn jemand an der falschen Stelle hereinspaziert.

## Navigation Guards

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

Rückgabewerte: `true` (oder nichts) lässt durch, `false` bricht ab, ein Route-Objekt leitet um.

**Ein globaler Guard statt `beforeEnter` je Route.** Die Regel „angemeldet sein und die
passende Rolle haben“ gilt für alles. Wiederholtest du sie pro Route, wäre die Route, die du
zu ergänzen vergisst, ungeschützt — und das merkst du nie beim Testen der Routen, die du
ergänzt hast.

> **Stolperfalle:** `useAuthStore()` muss **innerhalb** des Guards stehen. Beim Import des
> Router-Moduls existiert die Pinia-Instanz noch nicht; ein Aufruf auf oberster Ebene wirft
> „getActivePinia() was called but there was no active Pinia“.

Der `redirect`-Parameter merkt sich das ursprüngliche Ziel:

<!-- from: reference/src/views/LoginView.vue -->
```ts
const redirect = route.query.redirect
if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
  router.push(redirect)
}
```

Die Prüfung gehört dazu, weil ein Query-Parameter aus der URL kommt und von außen
beeinflussbar ist. `router.push` selbst verlässt deine Website nie, `window.location` aber
schon. Ohne Prüfung ließe sich nach einem späteren Wechsel darauf jemand über einen
präparierten Link nach dem Anmelden auf eine fremde Adresse schicken (eine offene
Weiterleitung). `//example.com` muss eigens ausgeschlossen werden, weil es mit `/` beginnt und
trotzdem einen anderen Host nennt.

## Navigieren

<!-- example -->
```vue
<RouterLink :to="{ name: 'student-dashboard' }">Meine Noten</RouterLink>
<RouterLink :to="..." active-class="font-medium">…</RouterLink>
```

<!-- example -->
```ts
const router = useRouter()   // navigieren
const route = useRoute()     // aktuelle Route lesen

router.push({ name: 'login' })    // Eintrag in der Historie
router.replace({ name: 'login' }) // ersetzt den aktuellen Eintrag
router.back()

route.params.subjectId
route.query.redirect
```

`useRouter` und `useRoute` musst du auf oberster Ebene von `<script setup>` aufrufen, nicht in
einem Callback.

## Guards an einer Komponente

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

Das brauchst du in [Ansicht der Lehrenden](10-dozenten-view.md): wer 15 Noten eingetragen und
nicht gespeichert hat, soll nicht mit einem Fehlklick alles verlieren. Der Guard hängt an der
Komponente und verschwindet mit ihr.

Zweierlei übersieht man leicht. Ändert sich nur ein Routen-Parameter, wird die Komponente
wiederverwendet und *nicht verlassen*, du brauchst also zusätzlich `onBeforeRouteUpdate`. Und
ein Leave-Guard läuft vor dem globalen `beforeEach`: Melde erst ab, nachdem er zugestimmt hat
(siehe `signOut` im Router der Referenz), sonst wird er gefragt, wenn niemand mehr angemeldet
ist.

## Der Rahmen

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

Was auf jeder Seite gleich ist (Navigation, Rahmen), steht in `App.vue`. Was sich ändert,
rendert `<RouterView />`.

---

## Deine Aufgabe

1. `src/router/index.ts` mit allen Routen: `login`, `home` (leitet weiter), die beiden
   Dozenten-Routen, die beiden Studierenden-Routen, `not-found`.
2. `meta` per Declaration Merging typisieren.
3. `beforeEach`-Guard schreiben (der Auth-Store kommt in [Pinia](08-pinia.md) — bis dahin
   kannst du mit einem hartcodierten `const role = 'lecturer'` arbeiten).
4. `App.vue` auf `<RouterView />` und `AppNav` umbauen.
5. Platzhalter-Views anlegen, die erst mal nur ihren Namen anzeigen.

## Stolperfallen

| Symptom | Ursache |
| --- | --- |
| „no active Pinia“ | Store außerhalb des Guards geholt |
| Endlosschleife beim Umleiten | Guard leitet auf eine Route um, die er selbst wieder umleitet — die Ausnahme für `public`/`login` fehlt |
| Route-Parameter ist `undefined` | `props: true` vergessen |
| Direkter URL-Aufruf ergibt 404 im Produktivbetrieb | Server-Konfiguration, siehe [Build und Deployment](14-build-deployment.md) |
| Ansicht ändert sich beim Fachwechsel nicht | Komponente wird wiederverwendet — Watcher auf den Parameter nötig, siehe [Ansicht der Lehrenden](10-dozenten-view.md) |

## Selbstcheck

- [ ] Direkter Aufruf von `/lecturer/subjects/f03` zeigt die richtige View
- [ ] Ohne Anmeldung landest du auf `/login?redirect=/lecturer/subjects/f03`
- [ ] `/gibtsnicht` zeigt die 404-View
- [ ] `npm run build` erzeugt mehrere Dateien in `dist/assets/` (Lazy Loading wirkt)

## In der Referenz

- `reference/src/router/index.ts` — Routen, typisiertes `meta`, Guard, `homeRouteFor`, `signOut`
- `reference/src/App.vue`, `reference/src/components/AppNav.vue`
- `reference/src/views/LoginView.vue` — Umgang mit `redirect`
- `reference/src/views/lecturer/GradeEntryView.vue` — `onBeforeRouteLeave`, `onBeforeRouteUpdate`
