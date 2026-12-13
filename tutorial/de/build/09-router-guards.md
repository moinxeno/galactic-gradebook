# Kapitel 09 — Routen schützen

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Vue Router](../concepts/07-router.md), [Pinia](../concepts/08-pinia.md)

## Wo du stehst

Die Anmeldung prüft gegen die Stammdaten, und der `auth`-Store kennt die Person und ihre Rolle. Trotzdem
kann noch jeder `/lecturer/subjects` ohne Anmeldung öffnen, indem er die Adresse eintippt.

## Was dazukommt

Du schützt die Routen mit einem *Guard*, einer Funktion, die vor jeder Navigation läuft und entscheidet,
ob sie stattfinden darf. Außerdem gibst du Routen eine geforderte Rolle, ergänzt eine Seite für
unbekannte Adressen und verschiebst den Abmelde-Button in eine Navigationsleiste.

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

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 09` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 09 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Mache `meta` typsicher.** Routen können in einem Feld `meta` zusätzliche Angaben tragen, und wir
   beschreiben damit, wer sie besuchen darf. Standardmäßig akzeptiert TypeScript dort alles. Du kannst
   das Interface der Bibliothek erweitern, sodass aus einem Tippfehler wie `meta: { rolle: 'x' }` ein
   Compilerfehler wird statt ein stiller Bug:

   Öffne `src/router/index.ts` und ändere den Anfang der Datei:

   **✎ `src/router/index.ts`** — geändert
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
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
   ```

2. **Setze `meta` an den Routen.** `/login` bekommt `public: true`, und die Routen der Lehrenden bekommen `role: 'lecturer'`. Die Route `/` leitet jetzt auf `login` um. Die vollständige Liste der Routen sieht so aus; die letzte Route gehört zu Schritt 7:

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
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
   ```

3. **Schreibe einen globalen Guard mit `beforeEach`,** statt an jede Route eine eigene Prüfung zu hängen.
   Die Regel gilt für alles, und würdest du sie für jede Route wiederholen, bliebe die vergessene
   ungeschützt.

   Schreibe unter den Router den Guard:

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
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
   ```

   Der Guard antwortet mit seinem Rückgabewert. `true` oder nichts lässt die Navigation weiterlaufen, ein
   Routenobjekt leitet die Nutzenden woandershin um.

4. **Ergänze eine Funktion `homeRouteFor(role)`** und exportiere sie. Sie beantwortet an genau einer
   Stelle, wo eine Person mit einer bestimmten Rolle nach der Anmeldung landen soll. Sowohl der Guard als
   auch `LoginView` brauchen diese Antwort. Für Lernende gibt es noch keine Views, sie landen deshalb
   vorerst auf der Seite für unbekannte Adressen. [Kapitel 13](13-trainee-dashboard.md) behebt das. Setze die Funktion über den Guard und die Exporte ganz ans Ende der Datei:

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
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
   ```

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
       return homeRouteFor(role)
     }

     return true
   })

   export default router
   export { homeRouteFor }
   ```

5. **Beachte den Parameter `redirect`.** Nach erfolgreicher Anmeldung soll `LoginView` die Person zu der
   Seite bringen, die sie ursprünglich wollte. Hier ist Vorsicht geboten: `redirect` steht in der URL,
   also kann ihn jeder beliebig setzen, zum Beispiel in einem Link, den er jemand anderem schickt.
   Akzeptiere nur Pfade innerhalb deiner eigenen App:

   Ändere `src/views/LoginView.vue`:

   **✎ `src/views/LoginView.vue`** — geändert
   <!-- from: tutorial/steps/09-router-guards/src/views/LoginView.vue -->
   ```ts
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
   …
     if (!auth.login(username.value, password.value)) {
       password.value = ''
       return
     }

     // `redirect` comes from the guard when someone opened a protected URL
     // directly. It's a query parameter and therefore controlled from outside, so
     // accept only a path within this app. `router.push` never leaves the site,
     // but `window.location` would - and `//example.com` also starts with "/".
     const redirect = route.query.redirect
     if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
       router.push(redirect)
       return
     }

     router.push(homeRouteFor(auth.role!))
   }
   ```

   `router.push` behandelt, was es bekommt, als Pfad innerhalb deiner App und verlässt deine Website
   deshalb nie. Ohne die Prüfung landete eine fremde Adresse bloß auf deiner 404-Seite. Die zwei Zeilen
   lohnen sich trotzdem. Sie schicken die Person auf eine sinnvolle Seite, und sie schützen dich an dem
   Tag, an dem jemand `router.push` durch `window.location.assign` ersetzt. Das folgt einer fremden
   Adresse *sehr wohl*, und deine Anmeldeseite ließe sich dann benutzen, um Menschen auf eine andere
   Website zu schicken (ein sogenannter *Open Redirect*). Die zweite Bedingung ist da, weil auch
   `//example.com` mit `/` beginnt und ein Browser das als *protokollrelativ* liest, also als „dasselbe
   Protokoll, aber ein anderer Host".

   **Probier's aus:** Melde dich ab und tippe `/lecturer/subjects/f01` in die Adressleiste. Sieh dir die
   URL an, auf der du landest, und melde dich als `yoda` an. Du kommst beim Fach `f01` an, nicht auf der
   Liste.

6. **Schicke jemanden mit der falschen Rolle auf die eigene Startseite,** nicht auf eine Fehlerseite. Wer
   als lernende Person auf einer Adresse der Lehrenden landet, hat sich schlicht vertan, und eine
   Fehlermeldung würde nicht helfen.

7. **Ergänze eine Route für unbekannte Adressen** mit `path: '/:pathMatch(.*)*'` und
   `meta: { public: true }`, damit eine vertippte Adresse eine hilfreiche Seite zeigt statt einer leeren. Die Route selbst steht in der Liste aus Schritt 2. Lege die View `src/views/NotFoundView.vue` an:

   **★ `src/views/NotFoundView.vue`** — neue Datei
   <!-- from: tutorial/steps/09-router-guards/src/views/NotFoundView.vue -->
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

8. **Lege `components/AppNav.vue` an.** Die Navigationsleiste enthält den Namen der App als Link zur
   Startseite, den Vornamen der angemeldeten Person und den Abmelde-Button, der aus `App.vue` hierher
   umzieht. `App.vue` wird damit zu einem Rahmen mit `<AppNav />` oben und einem `<main>` mit
   `<RouterView />` darunter:

   **★ `src/components/AppNav.vue`** — neue Datei
   <!-- from: tutorial/steps/09-router-guards/src/components/AppNav.vue -->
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

   Und `src/App.vue`:

   **✎ `src/App.vue`** — geändert
   <!-- from: tutorial/steps/09-router-guards/src/App.vue -->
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

### Feinschliff

Die Navigationsleiste ist das erste Element, das über die volle Breite der Seite reicht. Das
`<header class="border-b border-slate-200 bg-white">` deckt die ganze Breite ab, und *darin* verwendet
ein `div` dieselben Klassen `mx-auto max-w-3xl px-8` wie `<main>`. So fluchtet der Inhalt der Leiste mit
dem Inhalt der Seite. `ml-auto` an der rechten Gruppe schiebt sie ans andere Ende der Zeile. Am äußeren
`div` in `App.vue` sorgt `min-h-dvh bg-slate-50` dafür, dass das helle Grau auch bei einer kurzen Seite
bis zum unteren Fensterrand reicht. Die Einheit `dvh` ist die *dynamische* Viewport-Höhe, die die
Werkzeugleisten mobiler Browser berücksichtigt.

## Was noch vereinfacht ist

Die Routen sind nun geschützt, ein paar Dinge bleiben aber offen.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Nur `role: 'lecturer'` hat Routen, Lernende landen auf der 404-Seite. | Die Ansicht der Lernenden gibt es noch nicht. | [Kapitel 13](13-trainee-dashboard.md) |
| Ein Neuladen meldet dich ab, und der Guard schickt dich zur Anmeldung. | Das Speichern der Sitzung kommt bald. | [Kapitel 12](12-localstorage-composable.md) |
| Der Guard prüft die Rolle, aber nicht die Akademie. | Es gibt nur eine Akademie. | [Kapitel 15](15-four-academies.md) |
| `AppNav` ist eine schlichte Leiste. | Layout und Banner kommen später. | [Kapitel 17](17-tailwind-layout.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Öffnest du `/lecturer/subjects` ohne Anmeldung, landest du auf
      `/login?redirect=/lecturer/subjects`.
- [ ] Nach der Anmeldung kommst du auf die Seite, die du **ursprünglich** wolltest, nicht auf deine
      Startseite.
- [ ] Melde dich auf `/login?redirect=//example.com` mit einem Konto der Lehrenden an. Du landest auf
      deiner eigenen Startseite, nicht auf der 404-Seite.
- [ ] Rufst du angemeldet `/login` auf, wirst du direkt auf deine eigene Startseite weitergeleitet.
- [ ] `/does-not-exist` zeigt die 404-Seite, auch wenn du nicht angemeldet bist.
- [ ] Nach dem Abmelden bringt dich der Zurück-Button nicht wieder in die geschützte View.
- [ ] Nach der Anmeldung zeigt die Navigation sofort deinen Namen. Erscheint er erst nach einem Neuladen,
      fehlt `storeToRefs`.
- [ ] Nach dem Abmelden ist `/lecturer/subjects` wieder gesperrt.

## Commit

Deine App bewacht jetzt ihre eigenen Seiten. Sichere diesen Stand.

```bash
git add -A && git commit -m "feat: protect routes with a global guard"
```

## Zum Nachlesen

- [Konzepte: Vue Router](../concepts/07-router.md) erklärt Guards, `meta` und wie man die Typen einer
  Bibliothek erweitert.
- `reference/src/router/index.ts` zeigt den fertigen Guard, einschließlich der Routen für Lernende.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/09-router-guards/`](../../steps/09-router-guards/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 09
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/09-router-guards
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
    AppNav.vue ..............      ★ neu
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
    index.ts ................ ✎ geändert
  stores/
    auth.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue ........... ✎ geändert
    NotFoundView.vue ........      ★ neu
  App.vue ................... ✎ geändert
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

<details open><summary><code>src/router/index.ts</code> — geändert</summary>

```diff
 import { createRouter, createWebHistory } from 'vue-router'
+import { useAuthStore } from '@/stores/auth'
+import type { Role } from '@/types/domain'
 
+/**
+ * Declaration merging: TypeScript lets you extend an interface from a foreign
+ * module. That makes `meta` type-safe - `meta: { rolle: 'x' }` is now a compile
+ * error instead of a silent bug.
+ */
+declare module 'vue-router' {
+  interface RouteMeta {
+    /** Reachable without signing in. */
+    public?: boolean
+    /** Only reachable for this role. */
+    role?: Role
+  }
+}
+
 const router = createRouter({
   // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
   history: createWebHistory(import.meta.env.BASE_URL),
   routes: [
     {
       path: '/login',
       name: 'login',
       component: () => import('@/views/LoginView.vue'),
+      meta: { public: true },
     },
     {
+      // Catch-all entry: the guard below forwards depending on the role.
       path: '/',
+      name: 'home',
       redirect: { name: 'login' },
     },
     {
       path: '/lecturer/subjects',
       name: 'lecturer-subjects',
       // `() => import(...)` loads the view on its first visit only - the build
       // turns it into a separate file (chapter 20 shows it).
       component: () => import('@/views/lecturer/SubjectListView.vue'),
+      meta: { role: 'lecturer' },
     },
     {
       path: '/lecturer/subjects/:subjectId',
       name: 'lecturer-grade-entry',
       // `props: true` passes the route params in as props. The view never
       // calls useRoute() itself and stays testable in isolation.
       props: true,
       component: () => import('@/views/lecturer/GradeEntryView.vue'),
+      meta: { role: 'lecturer' },
     },
+    {
+      path: '/:pathMatch(.*)*',
+      name: 'not-found',
+      component: () => import('@/views/NotFoundView.vue'),
+      meta: { public: true },
+    },
   ],
 })
 
+/** Where a role lands after signing in. */
+function homeRouteFor(role: Role) {
+  // There are no trainee views yet - chapter 13 adds them.
+  return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'not-found' }
+}
+
+/**
+ * One global guard instead of `beforeEnter` per route: the rule ("signed in,
+ * with the right role") applies to everything. Repeat it per route, and the
+ * new route you forget stays unprotected.
+ *
+ * Return value: `true`/nothing = let through, a route object = redirect.
+ */
+router.beforeEach((to) => {
+  // The store may only be fetched *inside* the guard - when this module is
+  // imported, the Pinia instance doesn't exist yet.
+  const auth = useAuthStore()
+
+  if (!auth.isAuthenticated) {
+    if (to.meta.public) return true
+    // Remember the destination, so sign-in can continue straight there.
+    return { name: 'login', query: { redirect: to.fullPath } }
+  }
+
+  const role = auth.role!
+
+  // Signed in, but on login or the catch-all entry -> to your own home route.
+  if (to.name === 'login' || to.name === 'home') {
+    return homeRouteFor(role)
+  }
+
+  // Wrong role -> back to your own home route instead of an error page.
+  if (to.meta.role !== undefined && to.meta.role !== role) {
+    return homeRouteFor(role)
+  }
+
+  return true
+})
+
 export default router
+export { homeRouteFor }
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { ref } from 'vue'
-import { useRouter } from 'vue-router'
+import { useRoute, useRouter } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { accessEntries } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
+import { homeRouteFor } from '@/router'
 
 const auth = useAuthStore()
 const router = useRouter()
+const route = useRoute()
 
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
-  // The role doesn't change the destination yet - chapter 09 does that.
-  router.push({ name: 'lecturer-subjects' })
+
+  // `redirect` comes from the guard when someone opened a protected URL
+  // directly. It's a query parameter and therefore controlled from outside, so
+  // accept only a path within this app. `router.push` never leaves the site,
+  // but `window.location` would - and `//example.com` also starts with "/".
+  const redirect = route.query.redirect
+  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
+    router.push(redirect)
+    return
+  }
+
+  router.push(homeRouteFor(auth.role!))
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

<details open><summary><code>src/App.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
-import { RouterView, useRouter } from 'vue-router'
-import { useAuthStore } from '@/stores/auth'
-
-const auth = useAuthStore()
-const router = useRouter()
-
-function signOut() {
-  auth.logout()
-  router.push({ name: 'login' })
-}
+import { RouterView } from 'vue-router'
+import AppNav from '@/components/AppNav.vue'
 </script>
 
 <template>
-  <main class="mx-auto max-w-3xl space-y-6 p-8">
-    <div class="flex items-center justify-between">
-      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
-      <button
-        v-if="auth.isAuthenticated"
-        type="button"
-        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
-        @click="signOut"
-      >
-        Sign out
-      </button>
-    </div>
-    <!-- The router renders the view that matches the URL here. -->
-    <RouterView />
-  </main>
+  <div class="min-h-dvh bg-slate-50">
+    <AppNav />
+    <main class="mx-auto max-w-3xl p-8">
+      <!-- The router renders the view that matches the URL here. -->
+      <RouterView />
+    </main>
+  </div>
 </template>
```

</details>

<!-- listing:end -->
