# Kapitel 08 — Die echte Anmeldung

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Pinia](../concepts/08-pinia.md)

## Wo du stehst

Der Anmeldebildschirm funktioniert als Ablauf, prüft aber nichts. Das Einzige, was die App sich merkt,
ist ein loser `ref` in `src/session.ts`.

## Was dazukommt

Du fügst Pinia hinzu, die Vue-Bibliothek für Zustand, den die ganze App teilt, und legst einen
`auth`-Store an, der die Anmeldung gegen die Stammdaten prüft. Nebenbei kommt eine zweite Rolle dazu.
Bisher gab es nur Lehrende, jetzt gibt es auch Lernende.

```mermaid
flowchart TD
  main["main.ts<br/>+ createPinia()"] --> App["App.vue"]
  Login["views/LoginView.vue"] --> Auth["+ stores/auth.ts"]
  Auth --> Seed["data/seed.ts<br/>+ lecturers, users"]
  Auth --> Strings["+ lib/strings.ts"]
  classDef new stroke-width:3px
  class Auth,Strings new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 08` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 08 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Erweitere die Stammdaten.** Um eine Anmeldung zu prüfen, muss die App wissen, wen es gibt. Dafür
   änderst du `src/types/domain.ts`, `src/data/students.ts` und `src/data/seed.ts` und legst
   `src/data/lecturers.ts` neu an, mit **einer** lehrenden Person, Yoda. Die Felder, die jede Person
   hat, `firstName` und `lastName`, wandern in einen gemeinsamen Typ `Person`.

   Öffne zuerst `src/types/domain.ts`. Gleich unter dem Kommentar am Dateianfang, vor `Identifiable`,
   ergänzt du die beiden Rollen:

   **✎ `src/types/domain.ts`** — geändert
   <!-- from: tutorial/steps/08-auth-store/src/types/domain.ts -->
   ```ts
   /**
    * The application's domain model.
    *
    * Deliberately free of Vue: only types here, no reactivity. That keeps the
    * domain testable without a framework - and you could swap in a real backend
    * later without touching the views.
    */

   /** There are exactly two roles. A union, not a string - a typo fails at compile time. */
   export type Role = 'lecturer' | 'student'
   ```

   Weiter unten in derselben Datei, direkt nach `GRADES`, steht bisher
   `interface Student extends Identifiable` mit `firstName`, `lastName` und `matriculationNumber`.
   Ersetze diese Schnittstelle durch die folgende Gruppe: `Person` bekommt die gemeinsamen Felder,
   `Student` erbt von ihr, dazu kommen `Lecturer` und die Union `User`:

   **✎ `src/types/domain.ts`**
   <!-- from: tutorial/steps/08-auth-store/src/types/domain.ts -->
   ```ts
   /** All valid grades as a runtime value - for loops and charts. */
   export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]

   export interface Person extends Identifiable {
     readonly firstName: string
     readonly lastName: string
   }

   export interface Student extends Person {
     readonly role: 'student'
     readonly matriculationNumber: string
   }

   export interface Lecturer extends Person {
     readonly role: 'lecturer'
     readonly academicTitle: string
   }

   /**
    * Discriminated union: the shared field `role` with literal types lets
    * TypeScript narrow to `Student` after `if (user.role === 'student')`.
    */
   export type User = Student | Lecturer
   ```

   Ganz am Ende von `domain.ts`, nach `GradeBook`, kommen die beiden Type Guards dazu:

   **✎ `src/types/domain.ts`**
   <!-- from: tutorial/steps/08-auth-store/src/types/domain.ts -->
   ```ts
   export type StudentId = string

   /**
    * The grade matrix: subject -> trainee -> grade.
    *
    * `null` means "not assessed yet". Deliberately not `undefined` (that would be
    * indistinguishable from "key missing") and deliberately not `0` (that would be
    * a value you can accidentally do arithmetic with).
    */
   export type GradeBook = Record<SubjectId, Record<StudentId, Grade | null>>

   /** Type guard: narrows `User` to `Student`. */
   export function isStudent(user: User): user is Student {
     return user.role === 'student'
   }

   /** Type guard: narrows `User` to `Lecturer`. */
   export function isLecturer(user: User): user is Lecturer {
     return user.role === 'lecturer'
   }
   ```

   Durch die Union `User` kann Code beide Arten von Personen gleich behandeln, während das Feld `role`
   sie weiterhin unterscheidet. Dafür sind die beiden Type Guards `isStudent(user)` und
   `isLecturer(user)` da. Als Nächstes legst du die neue Datei `src/data/lecturers.ts` an:

   **★ `src/data/lecturers.ts`** — neue Datei
   <!-- from: tutorial/steps/08-auth-store/src/data/lecturers.ts -->
   ```ts
   import type { Lecturer } from '@/types/domain'

   /**
    * One instructor for now. The login is the lowercased last name - see
    * `toUsername` in lib/strings.ts.
    */
   export const LECTURERS = [
     {
       id: 'd01',
       firstName: 'Yoda',
       lastName: 'Yoda',
       academicTitle: 'Grand Master of the Order',
       role: 'lecturer',
     },
   ] as const satisfies readonly Lecturer[]
   ```

   Öffne `src/data/students.ts`. Dort erweiterst du den Kommentar über der Liste um den Satz zum Login
   und ergänzt ganz unten, in der `map`, die Zeile `role: 'student'`. Die Liste `ROSTER` dazwischen
   bleibt, wie sie ist:

   **✎ `src/data/students.ts`** — geändert
   <!-- from: tutorial/steps/08-auth-store/src/data/students.ts -->
   ```ts
   import type { Student } from '@/types/domain'

   /**
    * Ten trainees of the Jedi Temple. More academies follow in chapter 15.
    * The login is the lowercased last name (see `toUsername` in lib/strings.ts).
    */
   …
     { id: 's10', firstName: 'Reva', lastName: 'Sevander' },
   ] as const satisfies readonly { id: string; firstName: string; lastName: string }[]

   export const STUDENTS = ROSTER.map<Student>((person, index) => ({
     ...person,
     role: 'student',
   ```

   Öffne `src/data/seed.ts`. Ganz oben ergänzt du die Importe. Nach der Funktion `sortKey` und vor
   `createGradeBook` kommen `lecturers` und `users: readonly User[] = [...LECTURERS, ...STUDENTS]` dazu, damit die
   Anmeldung **eine** Liste zu durchsuchen hat. Dahinter steht `accessEntries()`, das Schritt 6
   erklärt; es braucht `fullName` und `toUsername` aus Schritt 2:

   **✎ `src/data/seed.ts`** — geändert
   <!-- from: tutorial/steps/08-auth-store/src/data/seed.ts -->
   ```ts
   import type { Grade, GradeBook, User } from '@/types/domain'
   import { fullName, toUsername } from '@/lib/strings'
   import { LECTURERS } from './lecturers'
   …
   /**
    * By semester, and within a semester by number. One sort key instead of a
    * two-step comparator: the semester dominates, because its contribution
    * (x 1000) is always larger than anything the number can add.
    */
   export const subjects = [...SUBJECTS].sort((a, b) => sortKey(a) - sortKey(b))

   function sortKey(subject: { semester: number; id: string }): number {
     return subject.semester * 1000 + Number(subject.id.slice(1))
   }

   export const lecturers = [...LECTURERS]

   /** Everyone in one list - sign-in searches here. */
   export const users: readonly User[] = [...LECTURERS, ...STUDENTS]

   /** A selectable account on the sign-in screen. */
   export interface AccessEntry {
     readonly id: string
     /** "Ahsoka Tano" - the name, nothing else. */
     readonly name: string
     /** The username that gets filled in. NOT the same as `name`. */
     readonly login: string
     readonly isLecturer: boolean
   }

   /**
    * Every account: the instructor first, then the trainees alphabetically.
    *
    * Deliberately returns **raw data**, not a finished display string. Something
    * like "Yoda (Grand Master)" depends on the language and belongs in the view.
    * That keeps this function pure and testable without a component or store.
    */
   export function accessEntries(): AccessEntry[] {
     return [...lecturers, ...students].map((person) => ({
       id: person.id,
       name: fullName(person),
       login: toUsername(person.lastName),
       isLecturer: person.role === 'lecturer',
     }))
   }
   ```

2. **Lege `src/lib/strings.ts` an.** Namen lassen sich nicht immer leicht tippen, deshalb macht die
   Funktion `toUsername(lastName)` aus einem Nachnamen einen Anmeldenamen. Sie wandelt in Kleinbuchstaben
   um, ersetzt Zeichen wie `ä` durch `ae` und `ß` durch `ss` und entfernt Akzente mit `normalize('NFD')`.
   Aus dem Namen `Sabé` wird zum Beispiel `sabe`. Dieselbe Datei bekommt `fullName(person)`, das `Yoda`
   statt `Yoda Yoda` zeigt, denn Menschen mit nur einem Namen gibt es auch in der echten Welt:

   **★ `src/lib/strings.ts`** — neue Datei
   <!-- from: tutorial/steps/08-auth-store/src/lib/strings.ts -->
   ```ts
   /** Umlauts must be replaced before the accent normalisation - "ü" would become "u". */
   const GERMAN_REPLACEMENTS: Record<string, string> = {
     ä: 'ae',
     ö: 'oe',
     ü: 'ue',
     ß: 'ss',
   }

   /**
    * Turns a last name into the login name.
    *
    *   toUsername('Müller')  -> 'mueller'
    *   toUsername('Groß')    -> 'gross'
    *   toUsername("O'Brien") -> 'obrien'
    *
    * Why the two steps:
    * 1. Replace the German special cases explicitly (ü -> ue, not u).
    * 2. `normalize('NFD')` splits the remaining accented letters into base letter
    *    plus combining mark (é -> e + ´), then the accent range U+0300..U+036F is
    *    thrown away.
    */
   export function toUsername(lastName: string): string {
     return lastName
       .toLowerCase()
       .replace(/[äöüß]/g, (char) => GERMAN_REPLACEMENTS[char] ?? char)
       .normalize('NFD')
       .replace(/[̀-ͯ]/g, '')
       .replace(/[^a-z0-9]/g, '')
   }

   /**
    * The full name for display: "Ahsoka Tano".
    *
    * Not everyone has two names. Yoda and Maul carry the same first and last
    * name in the master data, because the data model demands both - without
    * this check the UI would read "Yoda Yoda".
    *
    * That's not a Star Wars quirk: mononyms exist in the real world just as well,
    * and assumptions about names are one of the most common sources of bugs.
    */
   export function fullName(person: { firstName: string; lastName: string }): string {
     if (person.firstName === person.lastName) return person.lastName
     return `${person.firstName} ${person.lastName}`
   }
   ```

3. **Installiere Pinia** mit `npm install pinia`. Es gehört zur Anwendung, die im Browser läuft, also
   lässt du `-D` weg. Ergänze dann in `main.ts` `app.use(createPinia())`, und zwar **vor**
   `app.use(router)`. Die Reihenfolge wird in Kapitel 09 wichtig, wenn der Router einen Store fragen muss, wer angemeldet ist.

   Öffne `src/main.ts`. Der Import `createPinia` kommt zu den anderen Importen, und
   `app.use(createPinia())` steht direkt nach `const app = createApp(App)`, vor dem Router:

   **✎ `src/main.ts`** — geändert
   <!-- from: tutorial/steps/08-auth-store/src/main.ts -->
   ```ts
   import './assets/main.css'

   import { createApp } from 'vue'
   import { createPinia } from 'pinia'

   import App from './App.vue'
   import router from './router'

   const app = createApp(App)

   // Pinia before the router: chapter 09's route guard uses a store.
   app.use(createPinia())
   ```

4. **Schreibe `src/stores/auth.ts`.** Wir verwenden einen sogenannten Setup-Store, der sich ähnlich wie
   ein Block `<script setup>` liest: Ein `ref` hält Zustand, ein `computed` leitet daraus einen Wert ab,
   und eine gewöhnliche Funktion ändert ihn.

   **★ `src/stores/auth.ts`** — neue Datei
   <!-- from: tutorial/steps/08-auth-store/src/stores/auth.ts -->
   ```ts
   import { computed, ref } from 'vue'
   import { defineStore } from 'pinia'
   import { users } from '@/data/seed'
   import { toUsername } from '@/lib/strings'
   import type { User } from '@/types/domain'

   /**
    * Setup store: the function is shaped like a `<script setup>`.
    * `ref` -> state, `computed` -> getters, plain functions -> actions.
    * Whatever you return at the end is visible from outside.
    *
    * CAUTION - this is NOT real authentication. Username and password are both
    * the last name, and the check runs in the browser. A learning exercise; real
    * sign-in happens server-side against hashed passwords.
    */
   export const useAuthStore = defineStore('auth', () => {
     /** Only the ID, not the whole user object. */
     const currentUserId = ref<string | null>(null)
     const error = ref<string | null>(null)

     /**
      * The user object is read fresh from the master data on every access.
      * Storing it would create a second source of truth that goes stale after
      * the next data change.
      */
     const currentUser = computed<User | null>(() => {
       if (currentUserId.value === null) return null
       return users.find((user) => user.id === currentUserId.value) ?? null
     })

     const isAuthenticated = computed(() => currentUser.value !== null)
     const role = computed(() => currentUser.value?.role ?? null)
     const isLecturer = computed(() => role.value === 'lecturer')
     const isStudent = computed(() => role.value === 'student')

     /**
      * Sign-in. Returns `true` on success; on failure the message is in `error`.
      * Deliberately no `throw`: a wrong password is a normal outcome, not an
      * exceptional one.
      */
     function login(username: string, password: string): boolean {
       const normalized = toUsername(username)

       const match = users.find((user) => toUsername(user.lastName) === normalized)

       // The same message for an unknown user: don't reveal which part was wrong.
       // (With real sign-in that's a security principle.)
       if (match === undefined || toUsername(password) !== normalized) {
         error.value = 'Username or password is incorrect.'
         return false
       }

       currentUserId.value = match.id
       error.value = null
       return true
     }

     function logout(): void {
       currentUserId.value = null
       error.value = null
     }

     function clearError(): void {
       error.value = null
     }

     return {
       currentUserId,
       currentUser,
       error,
       isAuthenticated,
       role,
       isLecturer,
       isStudent,
       login,
       logout,
       clearError,
     }
   })
   ```

   > **Das ist keine echte Authentifizierung.** Benutzername und Passwort sind beide der Nachname, und die
   > Prüfung läuft im Browser, wo jeder sie lesen kann. Es ist eine Übung. Eine echte Anmeldung wird auf
   > einem Server gegen gehashte Passwörter geprüft. Schreibe diese Warnung als Kommentar in die Datei,
   > damit die Einschränkung später nie für eine Funktion gehalten wird.

   Zwei Entscheidungen in diesem Code verdienen eine Erklärung. Erstens wird nur die ID gespeichert, und
   `currentUser` wird daraus abgeleitet. Würden wir das ganze Benutzerobjekt speichern, hätten wir eine
   zweite Kopie der Personendaten, die veraltet, sobald sich die Stammdaten ändern. Zweitens gibt `login`
   `false` zurück, statt einen Fehler zu werfen, denn ein falsches Passwort ist ein normales Ergebnis und
   kein Ausnahmefall.

   Die Datei enthält außerdem `isLecturer`, `isStudent` und `clearError()`, die die Views verwenden.

5. **Baue `LoginView` um.** Rufe `auth.login(username, password)` auf. Kommt `false` zurück, leerst du
   das Passwortfeld und zeigst die Meldung aus `error`; kommt `true` zurück, navigierst du weiter. Tippt
   jemand in das Feld für den Benutzernamen, sollte `auth.clearError()` aufgerufen werden, damit eine alte
   Meldung nicht stehen bleibt, während die Eingabe korrigiert wird.

   Öffne `src/views/LoginView.vue`. Im `<script setup>`-Block ersetzt du den Import von
   `@/session` durch die Importe aus dem Block unten, legst `auth` und `error` an und baust
   `handleSubmit` um; `pickLogin` kommt dazu. Im Template ergänzt du einen Hinweis unter der
   Überschrift, am Benutzernamen-Feld `placeholder` und `@input`, am Passwort-Feld `:class` und die
   Fehlermeldung, und unter dem Formular die Liste der Zugänge aus Schritt 6. Was nicht im Block steht
   (`…`), bleibt, wie es ist:

   **✎ `src/views/LoginView.vue`** — geändert
   <!-- from: tutorial/steps/08-auth-store/src/views/LoginView.vue -->
   ```vue
   <script setup lang="ts">
   import { ref } from 'vue'
   import { useRouter } from 'vue-router'
   import { storeToRefs } from 'pinia'
   import { accessEntries } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'

   const auth = useAuthStore()
   const router = useRouter()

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
     // The role doesn't change the destination yet - chapter 09 does that.
     router.push({ name: 'lecturer-subjects' })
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
   …
           Username
           <input
             v-model="username"
             autocomplete="username"
             placeholder="e.g. yoda"
             class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
             @input="auth.clearError()"
   …
           <input
             v-model="password"
             type="password"
             autocomplete="current-password"
             class="mt-1 block w-full rounded border px-3 py-2"
             :class="error ? 'border-red-500' : 'border-slate-300'"
           />
         </label>
         <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
   …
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
   ```

   Danach öffnest du `src/App.vue`. Im Skript ersetzt du den Import von `isAuthenticated` aus
   `@/session` durch den Store und rufst in `signOut()` `auth.logout()` auf. Im Template prüft der
   Abmelde-Button jetzt `auth.isAuthenticated`. Zum Schluss kannst du `src/session.ts` löschen:

   **✎ `src/App.vue`** — geändert
   <!-- from: tutorial/steps/08-auth-store/src/App.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterView, useRouter } from 'vue-router'
   import { useAuthStore } from '@/stores/auth'

   const auth = useAuthStore()
   const router = useRouter()

   function signOut() {
     auth.logout()
   …
     <main class="mx-auto max-w-3xl space-y-6 p-8">
       <div class="flex items-center justify-between">
         <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
         <button
           v-if="auth.isAuthenticated"
   ```

6. **Biete eine Liste der Zugänge an.** Zehn Nachnamen errät niemand, baue deshalb eine aufklappbare
   Liste aller Zugänge, in der ein Klick beide Felder ausfüllt. Ein `ref(false)`, das ein Button
   umschaltet, und die Liste hinter `v-if` genügen. Dafür hat `seed.ts` in Schritt 1 die Funktion `accessEntries()` bekommen, die **Rohdaten** liefert (`{ id, name, login, isLecturer }`) statt eines fertigen
   Textes. Wie eine solche Zeile formuliert wird, hängt von der Sprache ab und ist deshalb Sache der View.
   Der `name` wird mit `fullName` gebildet und der `login` mit `toUsername`.

7. **Verwende `storeToRefs`, wenn du Zustand aus dem Store herausholst,** zum Beispiel
   `const { error } = storeToRefs(auth)`. Destrukturierst du den Store direkt, kopierst du den momentanen
   Wert und verlierst die Verbindung zu späteren Änderungen. Funktionen kannst du dagegen wie gewohnt destrukturieren.

   **Probier's aus:** Melde dich mit `yoda` als Benutzername und Passwort an, dann mit `Yoda`, dann mit
   einem falschen Passwort. Ändere danach in `LoginView.vue` `const { error } = storeToRefs(auth)` zu
   `const { error } = auth` und probiere das falsche Passwort erneut. Erscheint die Meldung noch? Setze
   `storeToRefs` danach wieder ein.

### Feinschliff

Das Passwortfeld braucht nun einen Fehlerzustand. Sein Rahmen wechselt mit
`:class="error ? 'border-red-500' : 'border-slate-300'"`, und darunter erscheint eine Meldung in
`text-sm text-red-600`. Farbe allein würde nicht reichen, denn erst die Meldung sagt, *was*
schiefgegangen ist. Die Liste der Zugänge verwendet wieder `divide-y`, und die Anmeldenamen stehen in
`<code class="font-mono text-xs">`, weil eine Schrift mit fester Zeichenbreite nahelegt: „Tippe genau
das."

## Was noch vereinfacht ist

Die Anmeldung prüft jetzt echte Daten, mit den folgenden Einschränkungen.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Ein Passwort im Klartext wird im Browser geprüft. | Dies ist ein Lernprojekt ohne Backend. Das bleibt so, ist aber in einem Kommentar festgehalten. | — |
| Die Rolle ändert noch nicht, was du siehst. | Eine Ansicht für Lernende gibt es nicht. | [Kapitel 13](13-trainee-dashboard.md) |
| Geschützte URLs stehen noch offen. | Guards sind das nächste Kapitel. | [Kapitel 09](09-router-guards.md) |
| Ein Neuladen meldet dich ab. | Das Speichern der Sitzung kommt später. | [Kapitel 12](12-localstorage-composable.md) |
| Alle Personen stehen in einer großen Liste. | Ohne Akademien gibt es nichts zu trennen. | [Kapitel 15](15-four-academies.md) |
| Der Store sucht mit `users.find(...)`. | Eine Sammlungsklasse lohnt erst, wenn wir filtern. | [Kapitel 15](15-four-academies.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Die Anmeldung mit `tano` / `tano` gelingt, `tano` / `wrong` wird abgewiesen.
- [ ] Nach einem Fehlversuch erscheint am Feld eine Meldung, und das Passwort ist geleert.
- [ ] Ein unbekannter Benutzername erzeugt **dieselbe** Meldung wie ein falsches Passwort.
- [ ] Ein Klick auf einen Eintrag der Zugangsliste füllt beide Felder aus.
- [ ] `toUsername('Sabé')` liefert `'sabe'`. Keiner der jetzigen Zugänge hat einen Akzent, in Kapitel 15
      kommt aber einer dazu.
- [ ] Die Vue DevTools zeigen den `auth`-Store mit seiner `currentUserId`.
- [ ] `npm run type-check` läuft ohne Fehler durch. Die Union `User` zwingt dich an ein, zwei Stellen, die
      beiden Rollen zu unterscheiden, und das ist so gewollt.
- [ ] `toUsername('Müller')` liefert `'mueller'`.
- [ ] Enter im Passwortfeld meldet dich an.

## Commit

Die App weiß nun, wer angemeldet ist. Sichere diesen Stand.

```bash
git add -A && git commit -m "feat: sign-in against the master data with Pinia"
```

## Zum Nachlesen

- [Konzepte: Pinia](../concepts/08-pinia.md) erklärt Setup-Stores und `storeToRefs`.
- [Konzepte: Domänenmodell](../concepts/06-domain-model.md#der-login-name) betrachtet `toUsername` im
  Detail.
- `reference/src/stores/auth.ts` und `reference/src/lib/strings.ts` entsprechen deinem jetzigen Stand,
  abgesehen von der Akademie und dem Speichern der Daten, die später kommen.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/08-auth-store/`](../../steps/08-auth-store/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 08
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/08-auth-store
```

**11 neu oder geändert, 1 gelöscht** (★ neu, ✎ geändert):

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
    lecturers.ts ............      ★ neu
    seed.ts ................. ✎ geändert
    students.ts ............. ✎ geändert
    subjects.ts
  lib/
    grades.ts
    strings.ts ..............      ★ neu
  router/
    index.ts
  stores/
    auth.ts .................      ★ neu
  types/
    domain.ts ............... ✎ geändert
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue ........... ✎ geändert
  App.vue ................... ✎ geändert
  main.ts ................... ✎ geändert
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json ........... ✎ geändert  (generiert)
package.json ................ ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

**Gelöscht:** `src/session.ts`

<details><summary><code>src/data/lecturers.ts</code> — neu</summary>

```ts
import type { Lecturer } from '@/types/domain'

/**
 * One instructor for now. The login is the lowercased last name - see
 * `toUsername` in lib/strings.ts.
 */
export const LECTURERS = [
  {
    id: 'd01',
    firstName: 'Yoda',
    lastName: 'Yoda',
    academicTitle: 'Grand Master of the Order',
    role: 'lecturer',
  },
] as const satisfies readonly Lecturer[]
```

</details>

<details open><summary><code>src/data/seed.ts</code> — geändert</summary>

```diff
-import type { Grade, GradeBook } from '@/types/domain'
+import type { Grade, GradeBook, User } from '@/types/domain'
+import { fullName, toUsername } from '@/lib/strings'
+import { LECTURERS } from './lecturers'
 import { STUDENTS } from './students'
 import { SUBJECTS } from './subjects'
 
 /** Alphabetical by last name. The prefilled grades below follow this order. */
 export const students = [...STUDENTS].sort((a, b) => a.lastName.localeCompare(b.lastName, 'en'))
 
 /**
  * By semester, and within a semester by number. One sort key instead of a
  * two-step comparator: the semester dominates, because its contribution
  * (x 1000) is always larger than anything the number can add.
  */
 export const subjects = [...SUBJECTS].sort((a, b) => sortKey(a) - sortKey(b))
 
 function sortKey(subject: { semester: number; id: string }): number {
   return subject.semester * 1000 + Number(subject.id.slice(1))
+}
+
+export const lecturers = [...LECTURERS]
+
+/** Everyone in one list - sign-in searches here. */
+export const users: readonly User[] = [...LECTURERS, ...STUDENTS]
+
+/** A selectable account on the sign-in screen. */
+export interface AccessEntry {
+  readonly id: string
+  /** "Ahsoka Tano" - the name, nothing else. */
+  readonly name: string
+  /** The username that gets filled in. NOT the same as `name`. */
+  readonly login: string
+  readonly isLecturer: boolean
+}
+
+/**
+ * Every account: the instructor first, then the trainees alphabetically.
+ *
+ * Deliberately returns **raw data**, not a finished display string. Something
+ * like "Yoda (Grand Master)" depends on the language and belongs in the view.
+ * That keeps this function pure and testable without a component or store.
+ */
+export function accessEntries(): AccessEntry[] {
+  return [...lecturers, ...students].map((person) => ({
+    id: person.id,
+    name: fullName(person),
+    login: toUsername(person.lastName),
+    isLecturer: person.role === 'lecturer',
+  }))
 }
 
 /** Two subjects are fully graded, four still empty - otherwise there's nothing to see. */
 const PREFILLED: Partial<Record<string, readonly Grade[]>> = {
   f01: [2, 3, 1, 2, 4, 2, 3, 1, 3, 2],
   f04: [3, 2, 2, 4, 3, 1, 2, 3, 5, 3],
 }
 
 /**
  * Builds the grade matrix.
  *
  * A function, not a constant: every call returns a fresh object. Were it an
  * exported constant, a store and the tests would later share the same
  * reference, and one test would influence the next.
  */
 export function createGradeBook(): GradeBook {
   const book: GradeBook = {}
 
   for (const subject of subjects) {
     const prefilled = PREFILLED[subject.id]
     const row: Record<string, Grade | null> = {}
 
     students.forEach((student, index) => {
       row[student.id] = prefilled?.[index] ?? null
     })
 
     book[subject.id] = row
   }
 
   return book
 }
```

</details>

<details open><summary><code>src/data/students.ts</code> — geändert</summary>

```diff
 import type { Student } from '@/types/domain'
 
-/** Ten trainees of the Jedi Temple. More academies follow in chapter 15. */
+/**
+ * Ten trainees of the Jedi Temple. More academies follow in chapter 15.
+ * The login is the lowercased last name (see `toUsername` in lib/strings.ts).
+ */
 const ROSTER = [
   { id: 's01', firstName: 'Ahsoka', lastName: 'Tano' },
   { id: 's02', firstName: 'Kanan', lastName: 'Jarrus' },
   { id: 's03', firstName: 'Barriss', lastName: 'Offee' },
   { id: 's04', firstName: 'Ezra', lastName: 'Bridger' },
   { id: 's05', firstName: 'Cal', lastName: 'Kestis' },
   { id: 's06', firstName: 'Quinlan', lastName: 'Vos' },
   { id: 's07', firstName: 'Depa', lastName: 'Billaba' },
   { id: 's08', firstName: 'Luminara', lastName: 'Unduli' },
   { id: 's09', firstName: 'Bastila', lastName: 'Shan' },
   { id: 's10', firstName: 'Reva', lastName: 'Sevander' },
 ] as const satisfies readonly { id: string; firstName: string; lastName: string }[]
 
 export const STUDENTS = ROSTER.map<Student>((person, index) => ({
   ...person,
+  role: 'student',
   // 2400001, 2400002, ... - padStart pads with zeros on the left.
   matriculationNumber: `24${String(index + 1).padStart(5, '0')}`,
 }))
```

</details>

<details><summary><code>src/lib/strings.ts</code> — neu</summary>

```ts
/** Umlauts must be replaced before the accent normalisation - "ü" would become "u". */
const GERMAN_REPLACEMENTS: Record<string, string> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  ß: 'ss',
}

/**
 * Turns a last name into the login name.
 *
 *   toUsername('Müller')  -> 'mueller'
 *   toUsername('Groß')    -> 'gross'
 *   toUsername("O'Brien") -> 'obrien'
 *
 * Why the two steps:
 * 1. Replace the German special cases explicitly (ü -> ue, not u).
 * 2. `normalize('NFD')` splits the remaining accented letters into base letter
 *    plus combining mark (é -> e + ´), then the accent range U+0300..U+036F is
 *    thrown away.
 */
export function toUsername(lastName: string): string {
  return lastName
    .toLowerCase()
    .replace(/[äöüß]/g, (char) => GERMAN_REPLACEMENTS[char] ?? char)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

/**
 * The full name for display: "Ahsoka Tano".
 *
 * Not everyone has two names. Yoda and Maul carry the same first and last
 * name in the master data, because the data model demands both - without
 * this check the UI would read "Yoda Yoda".
 *
 * That's not a Star Wars quirk: mononyms exist in the real world just as well,
 * and assumptions about names are one of the most common sources of bugs.
 */
export function fullName(person: { firstName: string; lastName: string }): string {
  if (person.firstName === person.lastName) return person.lastName
  return `${person.firstName} ${person.lastName}`
}
```

</details>

<details><summary><code>src/stores/auth.ts</code> — neu</summary>

```ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { users } from '@/data/seed'
import { toUsername } from '@/lib/strings'
import type { User } from '@/types/domain'

/**
 * Setup store: the function is shaped like a `<script setup>`.
 * `ref` -> state, `computed` -> getters, plain functions -> actions.
 * Whatever you return at the end is visible from outside.
 *
 * CAUTION - this is NOT real authentication. Username and password are both
 * the last name, and the check runs in the browser. A learning exercise; real
 * sign-in happens server-side against hashed passwords.
 */
export const useAuthStore = defineStore('auth', () => {
  /** Only the ID, not the whole user object. */
  const currentUserId = ref<string | null>(null)
  const error = ref<string | null>(null)

  /**
   * The user object is read fresh from the master data on every access.
   * Storing it would create a second source of truth that goes stale after
   * the next data change.
   */
  const currentUser = computed<User | null>(() => {
    if (currentUserId.value === null) return null
    return users.find((user) => user.id === currentUserId.value) ?? null
  })

  const isAuthenticated = computed(() => currentUser.value !== null)
  const role = computed(() => currentUser.value?.role ?? null)
  const isLecturer = computed(() => role.value === 'lecturer')
  const isStudent = computed(() => role.value === 'student')

  /**
   * Sign-in. Returns `true` on success; on failure the message is in `error`.
   * Deliberately no `throw`: a wrong password is a normal outcome, not an
   * exceptional one.
   */
  function login(username: string, password: string): boolean {
    const normalized = toUsername(username)

    const match = users.find((user) => toUsername(user.lastName) === normalized)

    // The same message for an unknown user: don't reveal which part was wrong.
    // (With real sign-in that's a security principle.)
    if (match === undefined || toUsername(password) !== normalized) {
      error.value = 'Username or password is incorrect.'
      return false
    }

    currentUserId.value = match.id
    error.value = null
    return true
  }

  function logout(): void {
    currentUserId.value = null
    error.value = null
  }

  function clearError(): void {
    error.value = null
  }

  return {
    currentUserId,
    currentUser,
    error,
    isAuthenticated,
    role,
    isLecturer,
    isStudent,
    login,
    logout,
    clearError,
  }
})
```

</details>

<details open><summary><code>src/types/domain.ts</code> — geändert</summary>

```diff
 /**
  * The application's domain model.
  *
  * Deliberately free of Vue: only types here, no reactivity. That keeps the
  * domain testable without a framework - and you could swap in a real backend
  * later without touching the views.
  */
 
+/** There are exactly two roles. A union, not a string - a typo fails at compile time. */
+export type Role = 'lecturer' | 'student'
+
 /** Anything with a stable ID. */
 export interface Identifiable {
   readonly id: string
 }
 
 /**
  * The complete range of a grade lives in the type system, not in if-cascades.
  * `const g: Grade = 6` is a compile error.
  */
 export type Grade = 1 | 2 | 3 | 4 | 5
 
 /** All valid grades as a runtime value - for loops and charts. */
 export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]
 
-export interface Student extends Identifiable {
+export interface Person extends Identifiable {
   readonly firstName: string
   readonly lastName: string
+}
+
+export interface Student extends Person {
+  readonly role: 'student'
   readonly matriculationNumber: string
 }
 
+export interface Lecturer extends Person {
+  readonly role: 'lecturer'
+  readonly academicTitle: string
+}
+
+/**
+ * Discriminated union: the shared field `role` with literal types lets
+ * TypeScript narrow to `Student` after `if (user.role === 'student')`.
+ */
+export type User = Student | Lecturer
+
 export interface Subject extends Identifiable {
   readonly name: string
   /** An identifier like a module number. */
   readonly shortName: string
   readonly semester: number
   readonly ects: number
 }
 
 export type SubjectId = string
 export type StudentId = string
 
 /**
  * The grade matrix: subject -> trainee -> grade.
  *
  * `null` means "not assessed yet". Deliberately not `undefined` (that would be
  * indistinguishable from "key missing") and deliberately not `0` (that would be
  * a value you can accidentally do arithmetic with).
  */
 export type GradeBook = Record<SubjectId, Record<StudentId, Grade | null>>
+
+/** Type guard: narrows `User` to `Student`. */
+export function isStudent(user: User): user is Student {
+  return user.role === 'student'
+}
+
+/** Type guard: narrows `User` to `Lecturer`. */
+export function isLecturer(user: User): user is Lecturer {
+  return user.role === 'lecturer'
+}
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { ref } from 'vue'
 import { useRouter } from 'vue-router'
-import { isAuthenticated } from '@/session'
+import { storeToRefs } from 'pinia'
+import { accessEntries } from '@/data/seed'
+import { useAuthStore } from '@/stores/auth'
 
+const auth = useAuthStore()
 const router = useRouter()
+
+// storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
+// value once, and the connection to the store is gone.
+const { error } = storeToRefs(auth)
+
 const username = ref('')
 const password = ref('')
+const accountsOpen = ref(false)
 
+const accounts = accessEntries()
+
 function handleSubmit() {
-  // Chapter 08 actually checks something here. For now: door's open.
-  isAuthenticated.value = true
+  if (!auth.login(username.value, password.value)) {
+    password.value = ''
+    return
+  }
+  // The role doesn't change the destination yet - chapter 09 does that.
   router.push({ name: 'lecturer-subjects' })
 }
+
+/** Copies an account from the list into both fields. */
+function pickLogin(login: string) {
+  username.value = login
+  password.value = login
+  auth.clearError()
+  accountsOpen.value = false
+}
 </script>
 
 <template>
   <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
     <h2 class="text-xl font-semibold">Sign in</h2>
+    <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>
 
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
+          placeholder="e.g. yoda"
           class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
+          @input="auth.clearError()"
         />
       </label>
       <label class="block text-sm font-medium">
         Password
         <input
           v-model="password"
           type="password"
           autocomplete="current-password"
-          class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
+          class="mt-1 block w-full rounded border px-3 py-2"
+          :class="error ? 'border-red-500' : 'border-slate-300'"
         />
       </label>
+      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
       <button
         type="submit"
         class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
       >
         Sign in
       </button>
     </form>
+
+    <div class="mt-4 border-t border-slate-200 pt-4">
+      <button
+        type="button"
+        class="text-sm text-sky-700 hover:underline"
+        :aria-expanded="accountsOpen"
+        @click="accountsOpen = !accountsOpen"
+      >
+        {{ accountsOpen ? 'Hide accounts' : 'Show accounts' }}
+      </button>
+
+      <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
+        <li v-for="entry in accounts" :key="entry.id">
+          <button
+            type="button"
+            class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
+            @click="pickLogin(entry.login)"
+          >
+            <span :class="entry.isLecturer && 'font-medium'">
+              {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
+            </span>
+            <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
+          </button>
+        </li>
+      </ul>
+    </div>
   </div>
 </template>
```

</details>

<details open><summary><code>src/App.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { RouterView, useRouter } from 'vue-router'
-import { isAuthenticated } from '@/session'
+import { useAuthStore } from '@/stores/auth'
 
+const auth = useAuthStore()
 const router = useRouter()
 
 function signOut() {
-  isAuthenticated.value = false
+  auth.logout()
   router.push({ name: 'login' })
 }
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
     <div class="flex items-center justify-between">
       <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
       <button
-        v-if="isAuthenticated"
+        v-if="auth.isAuthenticated"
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

<details open><summary><code>src/main.ts</code> — geändert</summary>

```diff
 import './assets/main.css'
 
 import { createApp } from 'vue'
+import { createPinia } from 'pinia'
 
 import App from './App.vue'
 import router from './router'
 
 const app = createApp(App)
 
+// Pinia before the router: chapter 09's route guard uses a store.
+app.use(createPinia())
 app.use(router)
 
 app.mount('#app')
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
     "type-check": "vue-tsc --build",
     "lint": "run-s \"lint:*\"",
     "lint:oxlint": "oxlint . --fix",
     "lint:eslint": "eslint . --fix --cache",
     "format": "prettier --write --experimental-cli src/"
   },
   "dependencies": {
+    "pinia": "^4.1.0",
     "vue": "^3.5.46",
     "vue-router": "^5.6.1"
   },
   "devDependencies": {
     "@tailwindcss/vite": "^4.3.5",
     "@types/node": "^26.6.6",
     "@vitejs/plugin-vue": "^6.0.11",
     "@vue/eslint-config-typescript": "^14.9.0",
     "@vue/tsconfig": "^0.9.1",
     "eslint": "^10.16.0",
     "eslint-config-prettier": "^10.1.9",
     "eslint-plugin-oxlint": "^1.97.0",
     "eslint-plugin-vue": "^10.13.0",
     "jiti": "^2.7.0",
     "npm-run-all2": "^9.1.0",
     "oxlint": "^1.97.0",
     "prettier": "^3.10.2",
     "tailwindcss": "^4.3.5",
     "typescript": "~6.0.3",
     "vite": "^8.4.0",
     "vite-plugin-vue-devtools": "^8.2.1",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<!-- listing:end -->
