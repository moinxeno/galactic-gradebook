# Kapitel 19 — Tests

> **Zeit:** ca. 2–3 h
> **Konzepte:** [Tests mit Vitest](../concepts/13-tests-vitest.md)

## Wo du stehst

Die App ist vollständig und sieht gut aus. Abgesichert ist sie jedoch nicht: Nach jeder Änderung an
`seed.ts` oder einem Store musst du durch Herumklicken prüfen, ob noch alles funktioniert.

## Was dazukommt

Du fügst Vitest hinzu und schreibst Tests in der Reihenfolge, die am meisten bringt: zuerst reine
Funktionen, dann Stores und zuletzt Komponenten.

```mermaid
flowchart TD
  T1["+ lib/__tests__/<br/>grades · strings · collection"] --> Lib["lib/"]
  T2["+ stores/__tests__/auth.spec.ts"] --> Stores["stores/"]
  T3["+ data/__tests__/academies.spec.ts"] --> Data["data/"]
  T4["+ components/__tests__/<br/>GradeInput · BaseDialog"] --> Comp["components/"]
  T5["+ views/__tests__/<br/>GradeEntryView"] --> Views["views/"]
  classDef new stroke-width:3px
  class T1,T2,T3,T4,T5 new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 19` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 19 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Richte die Werkzeuge ein.** Das ist die letzte Gruppe von Paketen, die du zum Bauen der App
   installierst:

   ```bash
   npm install -D vitest @vue/test-utils jsdom @types/jsdom @vitest/eslint-plugin
   ```

   Binde sie dann Datei für Datei ein.

   - `vitest.config.ts` verbindet deine Vite-Konfiguration mit den Testeinstellungen, mit
     `mergeConfig(viteConfig, defineConfig({ test: { environment: 'jsdom', setupFiles: ['./vitest.setup.ts'] } }))`.
     Durch das Zusammenführen sind Plugins und Alias `@/` nur an einer Stelle definiert. Importiere die
     Vite-Konfiguration als `'./vite.config.ts'`, mit Dateiendung, was `"module": "nodenext"` in
     `tsconfig.node.json` verlangt, und nimm `vitest.config.ts` in die `include`-Liste dieser Datei auf.

     `vitest.config.ts`:

     **★ `vitest.config.ts`** — neue Datei
     <!-- from: tutorial/steps/19-tests-vitest/vitest.config.ts -->
     ```ts
     import { fileURLToPath } from 'node:url'
     import { configDefaults, defineConfig, mergeConfig } from 'vitest/config'
     // With "module": "nodenext" (tsconfig.node.json) the file extension is required.
     import viteConfig from './vite.config.ts'

     // mergeConfig: the tests use the same plugins and the same @/ alias as the
     // app. A second, hand-maintained config would drift apart sooner or later.
     export default mergeConfig(
       viteConfig,
       defineConfig({
         test: {
           environment: 'jsdom',
           // Runs before every test file - see vitest.setup.ts.
           setupFiles: ['./vitest.setup.ts'],
           exclude: [...configDefaults.exclude, 'e2e/**'],
           root: fileURLToPath(new URL('./', import.meta.url)),
         },
       }),
     )
     ```

     `tsconfig.node.json`:

     **✎ `tsconfig.node.json`** — geändert
     <!-- from: tutorial/steps/19-tests-vitest/tsconfig.node.json -->
     ```json
         "noUnusedParameters": true,
         "erasableSyntaxOnly": true,
         "noFallthroughCasesInSwitch": true
       },
       "include": ["vite.config.ts", "vitest.config.ts", "eslint.config.ts"]
     }
     ```
   - `tsconfig.vitest.json` erweitert `tsconfig.app.json`, nimmt nur `src/**/__tests__/*` und
     `vitest.setup.ts` auf und setzt `"types": ["node", "jsdom", "vite/client"]`. Trage sie in die
     `references` in `tsconfig.json` ein und schließe die Tests in `tsconfig.app.json` aus, damit jede Datei genau einmal geprüft wird und reine Testtypen nicht in die App gelangen.

     `tsconfig.vitest.json`:

     **★ `tsconfig.vitest.json`** — neue Datei
     <!-- from: tutorial/steps/19-tests-vitest/tsconfig.vitest.json -->
     ```json
     {
       "extends": "./tsconfig.app.json",

       // Only the test files. Application code they import is included through
       // module resolution anyway.
       "include": ["src/**/__tests__/*", "vitest.setup.ts"],
       "exclude": [],

       "compilerOptions": {
         "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.vitest.tsbuildinfo",
         // Tests run in Node with a simulated DOM (jsdom), not in a browser.
         "lib": ["ESNext"],
         "types": ["node", "jsdom", "vite/client"]
       }
     }
     ```

     `tsconfig.json`:

     **✎ `tsconfig.json`** — geändert
     <!-- from: tutorial/steps/19-tests-vitest/tsconfig.json -->
     ```json
     {
       "files": [],
       "references": [
         { "path": "./tsconfig.app.json" },
         { "path": "./tsconfig.node.json" },
         { "path": "./tsconfig.vitest.json" }
       ]
     ```

     `tsconfig.app.json`:

     **✎ `tsconfig.app.json`** — geändert
     <!-- from: tutorial/steps/19-tests-vitest/tsconfig.app.json -->
     ```json
         /* The @/ alias - the same mapping as resolve.alias in vite.config.ts */
         "paths": {
           "@/*": ["./src/*"]
         }
       },
       "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"],
       // Tests are checked by tsconfig.vitest.json - with test globals and jsdom types.
       "exclude": ["src/**/__tests__/*"]
     }
     ```
   - `vitest.setup.ts` wird in Schritt 5 erklärt.
   - Ergänze in `package.json` die Skripte `"test:unit": "vitest run"` und `"test:watch": "vitest"`.
   - Für Lint-Regeln in Tests ergänzt du `pluginVitest.configs.recommended` für `src/**/__tests__/*` in
     `eslint.config.ts` und `"vitest"` unter `plugins` in `.oxlintrc.json`.

     `eslint.config.ts`:

     **✎ `eslint.config.ts`** — geändert
     <!-- from: tutorial/steps/19-tests-vitest/eslint.config.ts -->
     ```ts
     import { globalIgnores } from 'eslint/config'
     import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
     import pluginVue from 'eslint-plugin-vue'
     import pluginVitest from '@vitest/eslint-plugin'
     …
         files: ['**/*.{vue,ts,mts,tsx}'],
       },

       globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

       ...pluginVue.configs['flat/essential'],
       vueTsConfigs.recommended,

       // Test rules only where tests live.
       {
         ...pluginVitest.configs.recommended,
         files: ['src/**/__tests__/*'],
       },
     ```

     `.oxlintrc.json`:

     **✎ `.oxlintrc.json`** — geändert
     <!-- from: tutorial/steps/19-tests-vitest/.oxlintrc.json -->
     ```json
     {
       "$schema": "./node_modules/oxlint/configuration_schema.json",
       "plugins": ["eslint", "typescript", "unicorn", "oxc", "vue", "vitest"],
     ```
   - Nimm `coverage` in `.gitignore` auf.

     `.gitignore`:

     **✎ `.gitignore`** — geändert
     <!-- from: tutorial/steps/19-tests-vitest/.gitignore -->
     ```gitignore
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

     # ESLint
     .eslintcache

     # Vitest
     coverage
     ```

   Die Tests liegen neben dem Code, den sie prüfen, in Ordnern namens `__tests__/`, zum Beispiel
   `src/lib/__tests__/grades.spec.ts`.

2. **Beginne mit `lib/`.** Reine Funktionen brauchen keine Vorbereitung, diese Tests laufen also schnell
   durch und geben dir Sicherheit. Interessant sind die Randfälle:

   - `average([])` liefert `null` und nicht `NaN`.
   - `average([1, null, 3])` liefert `2`, weil `null` nicht zählt.
   - `parseGrade('')` liefert `null`, `parseGrade('9')` liefert `undefined` und `parseGrade('2,0')`
     liefert `2`.
   - `toUsername('Sabé')` liefert `sabe`, und `toUsername('Groß')` liefert `gross`.
   - `fullName({ firstName: 'Yoda', lastName: 'Yoda' })` liefert `Yoda`.

   Schreibe die Tests neben den Code. Zuerst `src/lib/__tests__/grades.spec.ts`:

   **★ `src/lib/__tests__/grades.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/lib/__tests__/grades.spec.ts -->
   ```ts
   import { describe, expect, it } from 'vitest'
   import {
     average,
     distribution,
     formatAverage,
     formatGrade,
     gradedCount,
     gradeLabel,
     isGrade,
     isPassing,
     parseGrade,
     passRate,
   } from '@/lib/grades'

   describe('isGrade', () => {
     it('accepts exactly 1 to 5', () => {
       expect([1, 2, 3, 4, 5].every(isGrade)).toBe(true)
     })

     it('rejects everything else', () => {
       // '3' as a string is the case that comes out of forms in practice.
       for (const value of [0, 6, -1, 2.5, '3', null, undefined, NaN]) {
         expect(isGrade(value)).toBe(false)
       }
     })
   })

   describe('parseGrade', () => {
     it('reads digits', () => {
       expect(parseGrade('3')).toBe(3)
       expect(parseGrade(' 1 ')).toBe(1)
     })

     it('accepts a decimal comma, but no values in between', () => {
       expect(parseGrade('2,0')).toBe(2)
       expect(parseGrade('2,5')).toBeUndefined()
     })

     it('tells empty apart from invalid', () => {
       // This is the core: a cleared field is allowed, nonsense isn't.
       expect(parseGrade('')).toBeNull()
       expect(parseGrade('   ')).toBeNull()
       expect(parseGrade('9')).toBeUndefined()
       expect(parseGrade('abc')).toBeUndefined()
     })
   })

   describe('average', () => {
     it('averages assigned grades only', () => {
       // null must not count as 0 - otherwise the result would be 1.5.
       expect(average([1, 2, null, 3])).toBe(2)
     })

     it('returns null instead of NaN when nothing is assessed', () => {
       expect(average([])).toBeNull()
       expect(average([null, null])).toBeNull()
     })
   })

   describe('distribution', () => {
     it('counts per grade and leaves no gaps', () => {
       expect(distribution([1, 1, 3, null, 5])).toEqual({ 1: 2, 2: 0, 3: 1, 4: 0, 5: 1 })
     })
   })

   describe('passRate', () => {
     it('counts a 5 as failed', () => {
       expect(isPassing(4)).toBe(true)
       expect(isPassing(5)).toBe(false)
       expect(passRate([1, 2, 5, 5])).toBe(50)
     })

     it('ignores places that are not assessed', () => {
       expect(passRate([1, null, null])).toBe(100)
       expect(passRate([null])).toBeNull()
     })
   })

   describe('gradeLabel', () => {
     it('uses the neutral labels by default', () => {
       expect(gradeLabel(1)).toBe('very good')
     })

     it('takes a table of its own', () => {
       const labels = { 1: 'a', 2: 'b', 3: 'c', 4: 'd', 5: 'e' } as const
       expect(gradeLabel(5, labels)).toBe('e')
     })
   })

   describe('formatting', () => {
     it('shows missing values as a dash', () => {
       expect(formatGrade(null)).toBe('–')
       expect(formatAverage(null)).toBe('–')
     })

     it('uses the German decimal comma', () => {
       expect(formatAverage(2.3456)).toBe('2,3')
     })

     it('counts assigned grades', () => {
       expect(gradedCount([1, null, 3])).toBe(2)
     })
   })
   ```

   dann `src/lib/__tests__/strings.spec.ts`:

   **★ `src/lib/__tests__/strings.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/lib/__tests__/strings.spec.ts -->
   ```ts
   import { describe, expect, it } from 'vitest'
   import { fullName, toUsername } from '@/lib/strings'

   describe('toUsername', () => {
     it('lowercases', () => {
       expect(toUsername('Tano')).toBe('tano')
     })

     it('spells out German umlauts', () => {
       // The most common mistake would be 'muller' - ue, not u.
       expect(toUsername('Müller')).toBe('mueller')
       expect(toUsername('Dörner')).toBe('doerner')
       expect(toUsername('Groß')).toBe('gross')
     })

     it('strips accents and special characters', () => {
       expect(toUsername('Sabé')).toBe('sabe')
       expect(toUsername('Ferreira-Gómez')).toBe('ferreiragomez')
       expect(toUsername("O'Brien")).toBe('obrien')
     })
   })

   describe('fullName', () => {
     it('joins first and last name', () => {
       expect(fullName({ firstName: 'Ahsoka', lastName: 'Tano' })).toBe('Ahsoka Tano')
     })

     it('does not double mononyms', () => {
       // Yoda and Maul carry the same first and last name in the master data,
       // because the model demands both. "Yoda Yoda" must still never appear.
       expect(fullName({ firstName: 'Yoda', lastName: 'Yoda' })).toBe('Yoda')
       expect(fullName({ firstName: 'Maul', lastName: 'Maul' })).toBe('Maul')
     })
   })
   ```

   und `src/lib/__tests__/collection.spec.ts`:

   **★ `src/lib/__tests__/collection.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/lib/__tests__/collection.spec.ts -->
   ```ts
   import { describe, expect, it } from 'vitest'
   import { Collection } from '@/lib/collection'

   interface Animal {
     id: string
     name: string
     legs: number
   }

   const animals = new Collection<Animal>([
     { id: 'a', name: 'Zebra', legs: 4 },
     { id: 'b', name: 'Ant', legs: 6 },
     { id: 'c', name: 'Human', legs: 2 },
   ])

   describe('Collection', () => {
     it('finds by ID', () => {
       expect(animals.byId('b')?.name).toBe('Ant')
       expect(animals.byId('missing')).toBeUndefined()
     })

     it('throws on require with an unknown ID', () => {
       expect(() => animals.require('missing')).toThrow(/missing/)
     })

     it('stays unchanged when filtering', () => {
       const few = animals.filter((animal) => animal.legs <= 4)

       expect(few.size).toBe(2)
       // The original collection must not have changed.
       expect(animals.size).toBe(3)
     })

     it('sorts strings alphabetically', () => {
       expect(animals.sortBy((animal) => animal.name).map((animal) => animal.name)).toEqual([
         'Ant',
         'Human',
         'Zebra',
       ])
     })

     it('sorts numbers numerically', () => {
       expect(animals.sortBy((animal) => animal.legs).map((animal) => animal.legs)).toEqual([2, 4, 6])
     })

     it('is iterable', () => {
       expect([...animals]).toHaveLength(3)
     })
   })
   ```

   Composables, die nur `computed` verwenden, verhalten sich wie reine Funktionen, deshalb ist `src/composables/__tests__/useGradeStats.spec.ts` genauso kurz:

   **★ `src/composables/__tests__/useGradeStats.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/composables/__tests__/useGradeStats.spec.ts -->
   ```ts
   import { describe, expect, it } from 'vitest'
   import { ref } from 'vue'
   import { useGradeStats } from '@/composables/useGradeStats'
   import type { Grade } from '@/types/domain'

   describe('useGradeStats', () => {
     it('computes over a plain list', () => {
       const stats = useGradeStats([1, 2, 3, null])

       expect(stats.count.value).toBe(3)
       expect(stats.total.value).toBe(4)
       expect(stats.average.value).toBe(2)
       expect(stats.isComplete.value).toBe(false)
     })

     it('follows changes to a ref', () => {
       const grades = ref<(Grade | null)[]>([5, 5])
       const stats = useGradeStats(grades)

       expect(stats.average.value).toBe(5)

       // This is the actual point: the metrics are computed and update when the
       // source changes. Had the composable taken a plain array, the value would
       // stay at 5.
       grades.value = [1, 1]

       expect(stats.average.value).toBe(1)
       expect(stats.passRate.value).toBe(100)
     })

     it('follows a getter too', () => {
       const grades = ref<(Grade | null)[]>([4])
       const stats = useGradeStats(() => grades.value)

       grades.value = [4, 5]

       expect(stats.distribution.value).toEqual({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 })
     })

     it('copes with an empty list', () => {
       const stats = useGradeStats([])

       expect(stats.isEmpty.value).toBe(true)
       expect(stats.average.value).toBeNull()
       // peak is at least 1, so the chart never divides by 0.
       expect(stats.peak.value).toBe(1)
     })
   })
   ```

   **Probier's aus:** Führe `npm run test:unit` aus. Ändere dann in `src/lib/grades.ts` die Prüfung auf eine leere Liste in `average` so, dass sie `0` statt `null` liefert. Führe die Tests erneut aus und lies, welcher fehlschlägt und wie die Meldung den erwarteten Wert nennt. Setze den Code zurück.

3. **Teste dann die Stores.** Pinia braucht vor jedem Test eine frische Instanz:

   <!-- example -->
   ```ts
   beforeEach(() => setActivePinia(createPinia()))
   ```

   Auch der `localStorage` muss zwischen den Tests geleert werden, sonst erbt ein Test den Zustand des
   vorigen. Deshalb war es wichtig, dass `createGradeBook()` eine **Funktion** ist und keine exportierte
   Konstante, wie in [Kapitel 04](04-seed-and-types.md) entschieden. Gute Testfälle sind eine erfolgreiche
   Anmeldung, ein falsches Passwort (ein Fehler wird gesetzt, und niemand ist angemeldet), ein unbekannter Benutzername (**dieselbe** Meldung) und das Abmelden. In `src/stores/__tests__/auth.spec.ts`:

   **★ `src/stores/__tests__/auth.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/stores/__tests__/auth.spec.ts -->
   ```ts
   import { beforeEach, describe, expect, it } from 'vitest'
   import { createPinia, setActivePinia } from 'pinia'
   import { nextTick } from 'vue'
   import { useAuthStore } from '@/stores/auth'

   describe('useAuthStore', () => {
     beforeEach(() => {
       // Without this, every test shares the same store and the same
       // localStorage - and the second test would depend on the first one's state.
       window.localStorage.clear()
       setActivePinia(createPinia())
     })

     it('starts signed out', () => {
       const auth = useAuthStore()

       expect(auth.isAuthenticated).toBe(false)
       expect(auth.currentUser).toBeNull()
       expect(auth.role).toBeNull()
       expect(auth.academy).toBeNull()
     })

     it('signs in an instructor', () => {
       const auth = useAuthStore()

       expect(auth.login('yoda', 'yoda')).toBe(true)
       expect(auth.isLecturer).toBe(true)
       expect(auth.academy?.id).toBe('jedi')
     })

     it('signs in a trainee and brings the academy along', () => {
       const auth = useAuthStore()

       expect(auth.login('maul', 'maul')).toBe(true)
       expect(auth.isStudent).toBe(true)
       expect(auth.academy?.id).toBe('sith')
     })

     it.each([
       ['yoda', 'jedi'],
       ['bane', 'sith'],
       ['thrawn', 'empire'],
       ['organa', 'rebels'],
     ])('assigns %s to the academy %s', (login, academyId) => {
       const auth = useAuthStore()

       expect(auth.login(login, login)).toBe(true)
       expect(auth.academy?.id).toBe(academyId)
     })

     it('normalises accents in the last name', () => {
       const auth = useAuthStore()

       // Elana Sabé -> sabe. Case and accent don't matter.
       expect(auth.login('Sabé', 'sabe')).toBe(true)
       expect(auth.currentUser?.id).toBe('s40')
       expect(auth.academy?.id).toBe('rebels')
     })

     it('rejects a wrong password', () => {
       const auth = useAuthStore()

       expect(auth.login('yoda', 'secret')).toBe(false)
       expect(auth.isAuthenticated).toBe(false)
       expect(auth.error).toMatch(/incorrect/i)
     })

     it('does not reveal whether the user exists', () => {
       const auth = useAuthStore()

       auth.login('yoda', 'wrong')
       const knownUserError = auth.error
       auth.login('nobody', 'nobody')

       expect(auth.error).toBe(knownUserError)
     })

     it('signs out', () => {
       const auth = useAuthStore()
       auth.login('yoda', 'yoda')

       auth.logout()

       expect(auth.isAuthenticated).toBe(false)
       expect(auth.currentUser).toBeNull()
       expect(auth.academy).toBeNull()
     })

     it('persists only the ID', async () => {
       const auth = useAuthStore()
       auth.login('yoda', 'yoda')

       // `watch` doesn't fire right away, but batched in the next tick. Without
       // this await localStorage would still return null - a trap that turns up
       // in tests all the time but never shows in the browser.
       await nextTick()

       expect(window.localStorage.getItem('gradebook.session')).toBe('"d01"')
       // Neither name nor academy end up in storage - both are derived.
       expect(window.localStorage.getItem('gradebook.session')).not.toContain('jedi')
     })
   })
   ```

4. **Schreibe einen Test, der die zentrale Regel schützt.** Der wertvollste Test des Projekts ist nicht der
   für `average`. Es ist der Test der Trennung zwischen den Akademien: `studentsOf('jedi')` enthält niemanden
   aus einer anderen Akademie, und `createGradeBook()` trägt nie Sith-Lernende in ein Jedi-Fach ein. Diese
   Regel bricht beim Umbauen am ehesten aus Versehen. In `src/data/__tests__/academies.spec.ts`:

   **★ `src/data/__tests__/academies.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/data/__tests__/academies.spec.ts -->
   ```ts
   import { describe, expect, it } from 'vitest'
   import {
     academies,
     accessEntriesFor,
     createGradeBook,
     lecturers,
     students,
     studentsOf,
     subjects,
     subjectsOf,
     users,
   } from '@/data/seed'
   import { toUsername } from '@/lib/strings'
   import { GRADES, type AcademyId } from '@/types/domain'

   const ACADEMY_IDS: AcademyId[] = ['jedi', 'sith', 'empire', 'rebels']

   describe('master data', () => {
     it('has four academies with one instructor each', () => {
       expect(academies.size).toBe(4)

       for (const id of ACADEMY_IDS) {
         expect(lecturers.filter((person) => person.academyId === id).size).toBe(1)
       }
     })

     it('spreads trainees and subjects evenly', () => {
       expect(students.size).toBe(40)
       expect(subjects.size).toBe(24)

       for (const id of ACADEMY_IDS) {
         expect(studentsOf(id)).toHaveLength(10)
         expect(subjectsOf(id)).toHaveLength(6)
       }
     })

     it('hands out login names that are unique across academies', () => {
       // Sign-in searches ONE collection - two identical last names couldn't be
       // told apart. This test fails the moment someone adds a person with a
       // last name that already exists.
       const logins = users.map((user) => toUsername(user.lastName))

       expect(new Set(logins).size).toBe(logins.length)
     })

     it('gives every academy complete grade labels', () => {
       for (const academy of academies) {
         for (const grade of GRADES) {
           expect(academy.gradeLabels[grade]).toBeTruthy()
         }
       }
     })
   })

   describe('studentsOf', () => {
     it('contains nobody from another academy', () => {
       // The domain promise: the separation between academies. The rule most
       // likely to break by accident during a refactor.
       for (const id of ACADEMY_IDS) {
         expect(studentsOf(id).every((student) => student.academyId === id)).toBe(true)
       }
     })
   })

   describe('createGradeBook', () => {
     it('enters only the own academy per subject', () => {
       const book = createGradeBook()

       for (const subject of subjects) {
         const ownIds = studentsOf(subject.academyId).map((student) => student.id)
         const rowIds = Object.keys(book[subject.id] ?? {})

         // Exactly the own ones - none from outside, none missing.
         expect(rowIds.sort()).toEqual([...ownIds].sort())
       }
     })

     it('has two pre-assessed subjects per academy', () => {
       const book = createGradeBook()

       for (const id of ACADEMY_IDS) {
         const graded = subjectsOf(id).filter((subject) =>
           Object.values(book[subject.id] ?? {}).some((grade) => grade !== null),
         )
         expect(graded).toHaveLength(2)
       }
     })

     it('returns a fresh object every time', () => {
       // Were it a constant, one test would influence the next.
       const first = createGradeBook()
       const second = createGradeBook()

       expect(first).not.toBe(second)
       expect(first).toEqual(second)
     })
   })

   describe('accessEntriesFor', () => {
     it('lists the instructor first, then ten trainees', () => {
       const entries = accessEntriesFor('jedi')

       expect(entries).toHaveLength(11)
       expect(entries[0]?.isLecturer).toBe(true)
       expect(entries.slice(1).every((entry) => !entry.isLecturer)).toBe(true)
     })

     it('keeps name and login apart', () => {
       const [lecturer] = accessEntriesFor('jedi')

       expect(lecturer?.name).toBe('Yoda')
       expect(lecturer?.login).toBe('yoda')
     })

     it('normalises accents in the login', () => {
       const sabe = accessEntriesFor('rebels').find((entry) => entry.name.includes('Sabé'))

       expect(sabe?.login).toBe('sabe')
     })

     it('does not mix academies', () => {
       const sithLogins = accessEntriesFor('sith').map((entry) => entry.login)

       expect(sithLogins).toContain('bane')
       expect(sithLogins).not.toContain('yoda')
     })
   })
   ```

   Das Theme-Composable aus [Kapitel 18](18-academy-themes.md) bekommt einen Test in `src/composables/__tests__/useAcademyTheme.spec.ts`:

   **★ `src/composables/__tests__/useAcademyTheme.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/composables/__tests__/useAcademyTheme.spec.ts -->
   ```ts
   import { beforeEach, describe, expect, it } from 'vitest'
   import { createPinia, setActivePinia } from 'pinia'
   import { effectScope, nextTick } from 'vue'
   import { useAcademyPreview, useAcademyTheme } from '@/composables/useAcademyTheme'
   import { useAuthStore } from '@/stores/auth'

   /**
    * `useAcademyTheme` registers watchers. Outside a component they need a scope,
    * otherwise Vue warns and the watchers are never cleaned up.
    */
   function runTheme() {
     const scope = effectScope()
     scope.run(() => useAcademyTheme())
     return scope
   }

   describe('useAcademyTheme', () => {
     beforeEach(() => {
       window.localStorage.clear()
       setActivePinia(createPinia())
       delete document.documentElement.dataset.academy
       useAcademyPreview().previewAcademyId.value = 'jedi'
     })

     it('starts signed out with the preview', async () => {
       runTheme()
       await nextTick()

       expect(document.documentElement.dataset.academy).toBe('jedi')
     })

     it('follows the choice on the sign-in screen', async () => {
       runTheme()
       const { previewAcademyId } = useAcademyPreview()

       previewAcademyId.value = 'empire'
       await nextTick()

       expect(document.documentElement.dataset.academy).toBe('empire')
     })

     it('lets the real academy beat the preview', async () => {
       runTheme()
       const auth = useAuthStore()

       // Jedi previewed, but signed in as a Sith acolyte.
       auth.login('maul', 'maul')
       await nextTick()

       expect(document.documentElement.dataset.academy).toBe('sith')
     })

     it('stays with the last real academy after signing out', async () => {
       runTheme()
       const auth = useAuthStore()
       auth.login('thrawn', 'thrawn')
       await nextTick()

       auth.logout()
       await nextTick()

       // Without remembering it, signing out would jump back to Jedi visually.
       expect(document.documentElement.dataset.academy).toBe('empire')
       expect(useAcademyPreview().previewAcademyId.value).toBe('empire')
     })

     it('keeps the academy of a restored session after signing out', async () => {
       // After a reload the user is signed in BEFORE the theme starts watching.
       const auth = useAuthStore()
       auth.login('bane', 'bane')
       runTheme()

       auth.logout()
       await nextTick()

       expect(document.documentElement.dataset.academy).toBe('sith')
     })

     it('shares the preview state between all callers', () => {
       // The ref sits outside the function - that's why it's the same one.
       const a = useAcademyPreview()
       const b = useAcademyPreview()

       a.previewAcademyId.value = 'rebels'

       expect(b.previewAcademyId.value).toBe('rebels')
     })
   })
   ```

5. **Teste Komponenten zuletzt,** und nur solche mit echtem Verhalten.

   - `GradeInput` wird auf sein zentrales Versprechen geprüft: Eine getippte `9` erzeugt **kein**
     `update:modelValue`, und ein leeres Feld erzeugt eines mit `null`. Ungültiger Text verschwindet außerdem,
     sobald das Feld verlassen wird.
   - `BaseDialog` wird darauf geprüft, dass er sich öffnet und schließt und zurückmeldet, wenn der Browser
     ihn schließt, was die Escape-Taste tut.
   - `GradeEntryView` ist die eine View mit Verhalten, das leicht kaputtgeht: Bei ungespeicherten Änderungen
     müssen sowohl das Abmelden als auch der Fachwechsel erst nachfragen. Diese Guards laufen nur zusammen
     mit einem Router, deshalb verwendet dieser Test den echten.

   `BaseDialog` stößt zuerst auf eine Lücke in jsdom, dem simulierten Browser der Tests, der weder
   `showModal()` noch `close()` kennt. Schließe diese Lücke mit ein paar Zeilen in `vitest.setup.ts`, also
   in der Testumgebung und nicht in der Komponente. Produktivcode sollte keinen Ballast für ein Problem
   tragen, das nur Tests haben:

   **★ `vitest.setup.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/vitest.setup.ts -->
   ```ts
   /**
    * Closing gaps in the test environment.
    *
    * jsdom is not a browser. It reproduces the DOM very closely, but not
    * completely - `<dialog>` is one of the gaps: `showModal()` and `close()`
    * simply don't exist.
    *
    * What matters is WHERE you fix something like this: here, in the test
    * environment. The component itself gets no special treatment - otherwise the
    * production code would carry ballast for a problem that only exists in tests.
    */
   if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
     HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
       this.open = true
     }

     HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement, returnValue?: string) {
       this.open = false
       if (returnValue !== undefined) this.returnValue = returnValue
       // The real <dialog> fires `close`. Without this event there would be no way
       // to test that the component reports the state back.
       this.dispatchEvent(new Event('close'))
     }
   }
   ```

   Die drei Tests, zuerst `src/components/__tests__/GradeInput.spec.ts`:

   **★ `src/components/__tests__/GradeInput.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/components/__tests__/GradeInput.spec.ts -->
   ```ts
   import { describe, expect, it } from 'vitest'
   import { mount } from '@vue/test-utils'
   import GradeInput from '@/components/GradeInput.vue'
   import type { Grade } from '@/types/domain'

   function mountInput(modelValue: Grade | null = null) {
     return mount(GradeInput, {
       props: { modelValue, label: 'Grade for a test person' },
     })
   }

   describe('GradeInput', () => {
     it('shows the value passed in', () => {
       expect(mountInput(3).get('input').element.value).toBe('3')
     })

     it('shows a missing grade as an empty field', () => {
       expect(mountInput(null).get('input').element.value).toBe('')
     })

     it('reports a valid input upward', async () => {
       const wrapper = mountInput(null)

       await wrapper.get('input').setValue('2')

       expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2])
     })

     it('reports a cleared field as null', async () => {
       const wrapper = mountInput(4)

       await wrapper.get('input').setValue('')

       expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
     })

     it('does NOT pass invalid input upward', async () => {
       const wrapper = mountInput(2)

       await wrapper.get('input').setValue('9')

       // The error is shown, but the model stays valid - that's the central
       // promise of this component.
       expect(wrapper.emitted('update:modelValue')).toBeUndefined()
       expect(wrapper.text()).toContain('only 1–5')
       expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
     })

     it('drops invalid input when the field is left', async () => {
       const wrapper = mountInput(2)
       await wrapper.get('input').setValue('9')

       await wrapper.get('input').trigger('blur')

       // The field shows what actually counts again.
       expect(wrapper.get('input').element.value).toBe('2')
       expect(wrapper.get('input').attributes('aria-invalid')).toBe('false')
     })

     it('takes over changes from outside', async () => {
       const wrapper = mountInput(1)

       // Happens for real on "Fill at random" and when switching subjects.
       await wrapper.setProps({ modelValue: 5 })

       expect(wrapper.get('input').element.value).toBe('5')
     })
   })
   ```

   `src/components/__tests__/BaseDialog.spec.ts`:

   **★ `src/components/__tests__/BaseDialog.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/components/__tests__/BaseDialog.spec.ts -->
   ```ts
   import { describe, expect, it } from 'vitest'
   import { mount } from '@vue/test-utils'
   import BaseDialog from '@/components/base/BaseDialog.vue'

   function mountDialog(modelValue = false) {
     return mount(BaseDialog, {
       props: { modelValue, title: 'Accounts' },
       slots: { default: '<p>Content</p>' },
       attachTo: document.body,
     })
   }

   describe('BaseDialog', () => {
     it('starts closed', () => {
       expect(mountDialog(false).get('dialog').element.open).toBe(false)
     })

     it('opens when the model turns true', async () => {
       const wrapper = mountDialog(false)

       await wrapper.setProps({ modelValue: true })

       expect(wrapper.get('dialog').element.open).toBe(true)
     })

     it('closes again', async () => {
       const wrapper = mountDialog(false)
       await wrapper.setProps({ modelValue: true })

       await wrapper.setProps({ modelValue: false })

       expect(wrapper.get('dialog').element.open).toBe(false)
     })

     it('reports back when the browser closes it itself', async () => {
       // The case that breaks silently without the @close handler: Escape closes
       // the native <dialog> without Vue noticing. The model would stay true -
       // and another click on the opening button would do nothing.
       const wrapper = mountDialog(true)

       wrapper.get('dialog').element.dispatchEvent(new Event('close'))

       expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
     })

     it('closes on a click on the backdrop', async () => {
       const wrapper = mountDialog(true)

       // A click on the <dialog> itself is a click outside - the content lives
       // in child elements.
       await wrapper.get('dialog').trigger('click')

       expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
     })

     it('leaves clicks inside the content alone', async () => {
       const wrapper = mountDialog(true)

       await wrapper.get('p').trigger('click')

       expect(wrapper.emitted('update:modelValue')).toBeUndefined()
     })

     it('shows title and slot content', () => {
       const wrapper = mountDialog(true)

       expect(wrapper.text()).toContain('Accounts')
       expect(wrapper.text()).toContain('Content')
     })
   })
   ```

   Und `src/views/__tests__/GradeEntryView.spec.ts`:

   **★ `src/views/__tests__/GradeEntryView.spec.ts`** — neue Datei
   <!-- from: tutorial/steps/19-tests-vitest/src/views/__tests__/GradeEntryView.spec.ts -->
   ```ts
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
   import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
   import { createPinia, setActivePinia } from 'pinia'
   import { RouterView } from 'vue-router'
   import router, { signOut } from '@/router'
   import { useAuthStore } from '@/stores/auth'

   /**
    * Navigation guards only run together with a router, so these tests use the
    * real one and render whatever it puts into <RouterView>.
    */
   async function openSubjectWithUnsavedChanges() {
     const auth = useAuthStore()
     auth.login('yoda', 'yoda')

     // f03 has no grades yet, so any entry is an unsaved change.
     await router.push('/lecturer/subjects/f03')
     const wrapper = mount(RouterView, { global: { plugins: [router] } })
     await flushPromises()
     await wrapper.get('input').setValue('2')

     return { auth, wrapper }
   }

   // Unmounting also removes the view's guards before the next test.
   enableAutoUnmount(afterEach)

   describe('GradeEntryView: unsaved changes', () => {
     beforeEach(() => {
       window.localStorage.clear()
       setActivePinia(createPinia())
     })

     afterEach(() => {
       vi.restoreAllMocks()
     })

     it('asks before signing out, and "no" keeps you signed in', async () => {
       const { auth, wrapper } = await openSubjectWithUnsavedChanges()
       const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

       await signOut()

       expect(confirm).toHaveBeenCalledOnce()
       expect(auth.isAuthenticated).toBe(true)
       expect(router.currentRoute.value.name).toBe('lecturer-grade-entry')
       expect(wrapper.get('input').element.value).toBe('2')
     })

     it('signs out after "yes", asking only once', async () => {
       const { auth } = await openSubjectWithUnsavedChanges()
       const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

       await signOut()

       expect(confirm).toHaveBeenCalledOnce()
       expect(auth.isAuthenticated).toBe(false)
       expect(router.currentRoute.value.name).toBe('login')
     })

     it('asks before switching to another subject', async () => {
       await openSubjectWithUnsavedChanges()
       const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

       // Same view, other subject: this is not "leaving" the component.
       await router.push('/lecturer/subjects/f01')

       expect(confirm).toHaveBeenCalledOnce()
       expect(router.currentRoute.value.params.subjectId).toBe('f03')
     })
   })
   ```

   Teste, was Nutzende sehen und tun, und nicht den inneren Aufbau einer Komponente. Prüfe den sichtbaren
   Text mit `wrapper.text()` und handle mit `trigger('click')`, statt nach internen Variablen zu greifen.

6. **Lass die Tests automatisch laufen** in einer CI-Pipeline, spätestens in
   [Kapitel 20](20-build-deployment.md).

## Was noch vereinfacht ist

Die Testsuite ist bewusst bescheiden.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Es gibt keine End-to-End-Tests. | Playwright wäre ein eigenes Tutorial. | — |
| Es gibt keine Mindestabdeckung. | Eine Zahl ersetzt kein Urteilsvermögen. | — |
| Nur eine View wird getestet, wegen ihrer Guards. | Die anderen bestehen fast nur aus Darstellung. | — |

## Review

Bevor du weitermachst, prüfe, ob sich deine Tests so verhalten.

- [ ] `npm run test:unit` läuft erfolgreich und in wenigen Sekunden durch.
- [ ] Änderst du `average` so, dass eine leere Liste `0` liefert, schlägt ein Test fehl.
- [ ] Verschiebst du in `students.ts` eine lernende Person in eine andere Akademie, schlägt ein Test der
      Trennung fehl.
- [ ] Die Tests laufen in jeder Reihenfolge durch, und jeder auch einzeln (mit `-t`).
- [ ] Kein Test verwendet den `localStorage`, ohne ihn vorher zu leeren.
- [ ] `npm run build` läuft weiterhin durch.

## Commit

Deine App hat nun ein Sicherheitsnetz. Sichere diesen Stand.

```bash
git add -A && git commit -m "test: Vitest for lib, stores, and components"
```

## Zum Nachlesen

- [Konzepte: Tests mit Vitest](../concepts/13-tests-vitest.md) behandelt Vitest, Store-Tests und
  Komponententests.
- Das Listing unten enthält alle zehn Testdateien. Lies sie nicht nur wegen ihrer Assertions, sondern auch
  wegen ihrer Kommentare.
- [How-to: Eine geroutete View testen](../how-to/test-a-routed-view.md) erklärt den Test für ungespeicherte Noten.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/19-tests-vitest/`](../../steps/19-tests-vitest/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 19
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/19-tests-vitest
```

**21 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  backgrounds/
    empire.jpg  (binär)
    jedi.jpg  (binär)
    rebels.jpg  (binär)
    sith.jpg  (binär)
  favicon.svg
src/
  assets/
    main.css
  components/
    __tests__/
      BaseDialog.spec.ts .........      ★ neu
      GradeInput.spec.ts .........      ★ neu
    base/
      BaseBadge.vue
      BaseButton.vue
      BaseCard.vue
      BaseDialog.vue
      BaseInput.vue
      BaseTable.vue
      EmptyState.vue
    emblems/
      EmpireEmblem.vue
      JediEmblem.vue
      RebelEmblem.vue
      SithEmblem.vue
    AcademyBanner.vue
    AcademyEmblem.vue
    AppNav.vue
    GradeBadge.vue
    GradeDistributionChart.vue
    GradeInput.vue
    StatTile.vue
  composables/
    __tests__/
      useAcademyTheme.spec.ts ....      ★ neu
      useGradeStats.spec.ts ......      ★ neu
    useAcademyTheme.ts
    useGradeStats.ts
    useLocalStorage.ts
    useRandomGrades.ts
  data/
    __tests__/
      academies.spec.ts ..........      ★ neu
    academies.ts
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    __tests__/
      collection.spec.ts .........      ★ neu
      grades.spec.ts .............      ★ neu
      strings.spec.ts ............      ★ neu
    collection.ts
    grades.ts
    strings.ts
  router/
    index.ts
  stores/
    __tests__/
      auth.spec.ts ...............      ★ neu
    auth.ts
    grades.ts
  types/
    domain.ts
  views/
    __tests__/
      GradeEntryView.spec.ts .....      ★ neu
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    student/
      DashboardView.vue
      SubjectMirrorView.vue
    LoginView.vue
    NotFoundView.vue
  App.vue
  main.ts
.editorconfig
.gitattributes
.gitignore ....................... ✎ geändert
.oxlintrc.json ................... ✎ geändert
.prettierrc.json
eslint.config.ts ................. ✎ geändert
index.html
package-lock.json ................ ✎ geändert  (generiert)
package.json ..................... ✎ geändert
tsconfig.app.json ................ ✎ geändert
tsconfig.json .................... ✎ geändert
tsconfig.node.json ............... ✎ geändert
tsconfig.vitest.json .............      ★ neu
vite.config.ts
vitest.config.ts .................      ★ neu
vitest.setup.ts ..................      ★ neu
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details><summary><code>src/components/__tests__/BaseDialog.spec.ts</code> — neu</summary>

```ts
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseDialog from '@/components/base/BaseDialog.vue'

function mountDialog(modelValue = false) {
  return mount(BaseDialog, {
    props: { modelValue, title: 'Accounts' },
    slots: { default: '<p>Content</p>' },
    attachTo: document.body,
  })
}

describe('BaseDialog', () => {
  it('starts closed', () => {
    expect(mountDialog(false).get('dialog').element.open).toBe(false)
  })

  it('opens when the model turns true', async () => {
    const wrapper = mountDialog(false)

    await wrapper.setProps({ modelValue: true })

    expect(wrapper.get('dialog').element.open).toBe(true)
  })

  it('closes again', async () => {
    const wrapper = mountDialog(false)
    await wrapper.setProps({ modelValue: true })

    await wrapper.setProps({ modelValue: false })

    expect(wrapper.get('dialog').element.open).toBe(false)
  })

  it('reports back when the browser closes it itself', async () => {
    // The case that breaks silently without the @close handler: Escape closes
    // the native <dialog> without Vue noticing. The model would stay true -
    // and another click on the opening button would do nothing.
    const wrapper = mountDialog(true)

    wrapper.get('dialog').element.dispatchEvent(new Event('close'))

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('closes on a click on the backdrop', async () => {
    const wrapper = mountDialog(true)

    // A click on the <dialog> itself is a click outside - the content lives
    // in child elements.
    await wrapper.get('dialog').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('leaves clicks inside the content alone', async () => {
    const wrapper = mountDialog(true)

    await wrapper.get('p').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('shows title and slot content', () => {
    const wrapper = mountDialog(true)

    expect(wrapper.text()).toContain('Accounts')
    expect(wrapper.text()).toContain('Content')
  })
})
```

</details>

<details><summary><code>src/components/__tests__/GradeInput.spec.ts</code> — neu</summary>

```ts
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import GradeInput from '@/components/GradeInput.vue'
import type { Grade } from '@/types/domain'

function mountInput(modelValue: Grade | null = null) {
  return mount(GradeInput, {
    props: { modelValue, label: 'Grade for a test person' },
  })
}

describe('GradeInput', () => {
  it('shows the value passed in', () => {
    expect(mountInput(3).get('input').element.value).toBe('3')
  })

  it('shows a missing grade as an empty field', () => {
    expect(mountInput(null).get('input').element.value).toBe('')
  })

  it('reports a valid input upward', async () => {
    const wrapper = mountInput(null)

    await wrapper.get('input').setValue('2')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2])
  })

  it('reports a cleared field as null', async () => {
    const wrapper = mountInput(4)

    await wrapper.get('input').setValue('')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
  })

  it('does NOT pass invalid input upward', async () => {
    const wrapper = mountInput(2)

    await wrapper.get('input').setValue('9')

    // The error is shown, but the model stays valid - that's the central
    // promise of this component.
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.text()).toContain('only 1–5')
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
  })

  it('drops invalid input when the field is left', async () => {
    const wrapper = mountInput(2)
    await wrapper.get('input').setValue('9')

    await wrapper.get('input').trigger('blur')

    // The field shows what actually counts again.
    expect(wrapper.get('input').element.value).toBe('2')
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('false')
  })

  it('takes over changes from outside', async () => {
    const wrapper = mountInput(1)

    // Happens for real on "Fill at random" and when switching subjects.
    await wrapper.setProps({ modelValue: 5 })

    expect(wrapper.get('input').element.value).toBe('5')
  })
})
```

</details>

<details><summary><code>src/composables/__tests__/useAcademyTheme.spec.ts</code> — neu</summary>

```ts
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope, nextTick } from 'vue'
import { useAcademyPreview, useAcademyTheme } from '@/composables/useAcademyTheme'
import { useAuthStore } from '@/stores/auth'

/**
 * `useAcademyTheme` registers watchers. Outside a component they need a scope,
 * otherwise Vue warns and the watchers are never cleaned up.
 */
function runTheme() {
  const scope = effectScope()
  scope.run(() => useAcademyTheme())
  return scope
}

describe('useAcademyTheme', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setActivePinia(createPinia())
    delete document.documentElement.dataset.academy
    useAcademyPreview().previewAcademyId.value = 'jedi'
  })

  it('starts signed out with the preview', async () => {
    runTheme()
    await nextTick()

    expect(document.documentElement.dataset.academy).toBe('jedi')
  })

  it('follows the choice on the sign-in screen', async () => {
    runTheme()
    const { previewAcademyId } = useAcademyPreview()

    previewAcademyId.value = 'empire'
    await nextTick()

    expect(document.documentElement.dataset.academy).toBe('empire')
  })

  it('lets the real academy beat the preview', async () => {
    runTheme()
    const auth = useAuthStore()

    // Jedi previewed, but signed in as a Sith acolyte.
    auth.login('maul', 'maul')
    await nextTick()

    expect(document.documentElement.dataset.academy).toBe('sith')
  })

  it('stays with the last real academy after signing out', async () => {
    runTheme()
    const auth = useAuthStore()
    auth.login('thrawn', 'thrawn')
    await nextTick()

    auth.logout()
    await nextTick()

    // Without remembering it, signing out would jump back to Jedi visually.
    expect(document.documentElement.dataset.academy).toBe('empire')
    expect(useAcademyPreview().previewAcademyId.value).toBe('empire')
  })

  it('keeps the academy of a restored session after signing out', async () => {
    // After a reload the user is signed in BEFORE the theme starts watching.
    const auth = useAuthStore()
    auth.login('bane', 'bane')
    runTheme()

    auth.logout()
    await nextTick()

    expect(document.documentElement.dataset.academy).toBe('sith')
  })

  it('shares the preview state between all callers', () => {
    // The ref sits outside the function - that's why it's the same one.
    const a = useAcademyPreview()
    const b = useAcademyPreview()

    a.previewAcademyId.value = 'rebels'

    expect(b.previewAcademyId.value).toBe('rebels')
  })
})
```

</details>

<details><summary><code>src/composables/__tests__/useGradeStats.spec.ts</code> — neu</summary>

```ts
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useGradeStats } from '@/composables/useGradeStats'
import type { Grade } from '@/types/domain'

describe('useGradeStats', () => {
  it('computes over a plain list', () => {
    const stats = useGradeStats([1, 2, 3, null])

    expect(stats.count.value).toBe(3)
    expect(stats.total.value).toBe(4)
    expect(stats.average.value).toBe(2)
    expect(stats.isComplete.value).toBe(false)
  })

  it('follows changes to a ref', () => {
    const grades = ref<(Grade | null)[]>([5, 5])
    const stats = useGradeStats(grades)

    expect(stats.average.value).toBe(5)

    // This is the actual point: the metrics are computed and update when the
    // source changes. Had the composable taken a plain array, the value would
    // stay at 5.
    grades.value = [1, 1]

    expect(stats.average.value).toBe(1)
    expect(stats.passRate.value).toBe(100)
  })

  it('follows a getter too', () => {
    const grades = ref<(Grade | null)[]>([4])
    const stats = useGradeStats(() => grades.value)

    grades.value = [4, 5]

    expect(stats.distribution.value).toEqual({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 })
  })

  it('copes with an empty list', () => {
    const stats = useGradeStats([])

    expect(stats.isEmpty.value).toBe(true)
    expect(stats.average.value).toBeNull()
    // peak is at least 1, so the chart never divides by 0.
    expect(stats.peak.value).toBe(1)
  })
})
```

</details>

<details><summary><code>src/data/__tests__/academies.spec.ts</code> — neu</summary>

```ts
import { describe, expect, it } from 'vitest'
import {
  academies,
  accessEntriesFor,
  createGradeBook,
  lecturers,
  students,
  studentsOf,
  subjects,
  subjectsOf,
  users,
} from '@/data/seed'
import { toUsername } from '@/lib/strings'
import { GRADES, type AcademyId } from '@/types/domain'

const ACADEMY_IDS: AcademyId[] = ['jedi', 'sith', 'empire', 'rebels']

describe('master data', () => {
  it('has four academies with one instructor each', () => {
    expect(academies.size).toBe(4)

    for (const id of ACADEMY_IDS) {
      expect(lecturers.filter((person) => person.academyId === id).size).toBe(1)
    }
  })

  it('spreads trainees and subjects evenly', () => {
    expect(students.size).toBe(40)
    expect(subjects.size).toBe(24)

    for (const id of ACADEMY_IDS) {
      expect(studentsOf(id)).toHaveLength(10)
      expect(subjectsOf(id)).toHaveLength(6)
    }
  })

  it('hands out login names that are unique across academies', () => {
    // Sign-in searches ONE collection - two identical last names couldn't be
    // told apart. This test fails the moment someone adds a person with a
    // last name that already exists.
    const logins = users.map((user) => toUsername(user.lastName))

    expect(new Set(logins).size).toBe(logins.length)
  })

  it('gives every academy complete grade labels', () => {
    for (const academy of academies) {
      for (const grade of GRADES) {
        expect(academy.gradeLabels[grade]).toBeTruthy()
      }
    }
  })
})

describe('studentsOf', () => {
  it('contains nobody from another academy', () => {
    // The domain promise: the separation between academies. The rule most
    // likely to break by accident during a refactor.
    for (const id of ACADEMY_IDS) {
      expect(studentsOf(id).every((student) => student.academyId === id)).toBe(true)
    }
  })
})

describe('createGradeBook', () => {
  it('enters only the own academy per subject', () => {
    const book = createGradeBook()

    for (const subject of subjects) {
      const ownIds = studentsOf(subject.academyId).map((student) => student.id)
      const rowIds = Object.keys(book[subject.id] ?? {})

      // Exactly the own ones - none from outside, none missing.
      expect(rowIds.sort()).toEqual([...ownIds].sort())
    }
  })

  it('has two pre-assessed subjects per academy', () => {
    const book = createGradeBook()

    for (const id of ACADEMY_IDS) {
      const graded = subjectsOf(id).filter((subject) =>
        Object.values(book[subject.id] ?? {}).some((grade) => grade !== null),
      )
      expect(graded).toHaveLength(2)
    }
  })

  it('returns a fresh object every time', () => {
    // Were it a constant, one test would influence the next.
    const first = createGradeBook()
    const second = createGradeBook()

    expect(first).not.toBe(second)
    expect(first).toEqual(second)
  })
})

describe('accessEntriesFor', () => {
  it('lists the instructor first, then ten trainees', () => {
    const entries = accessEntriesFor('jedi')

    expect(entries).toHaveLength(11)
    expect(entries[0]?.isLecturer).toBe(true)
    expect(entries.slice(1).every((entry) => !entry.isLecturer)).toBe(true)
  })

  it('keeps name and login apart', () => {
    const [lecturer] = accessEntriesFor('jedi')

    expect(lecturer?.name).toBe('Yoda')
    expect(lecturer?.login).toBe('yoda')
  })

  it('normalises accents in the login', () => {
    const sabe = accessEntriesFor('rebels').find((entry) => entry.name.includes('Sabé'))

    expect(sabe?.login).toBe('sabe')
  })

  it('does not mix academies', () => {
    const sithLogins = accessEntriesFor('sith').map((entry) => entry.login)

    expect(sithLogins).toContain('bane')
    expect(sithLogins).not.toContain('yoda')
  })
})
```

</details>

<details><summary><code>src/lib/__tests__/collection.spec.ts</code> — neu</summary>

```ts
import { describe, expect, it } from 'vitest'
import { Collection } from '@/lib/collection'

interface Animal {
  id: string
  name: string
  legs: number
}

const animals = new Collection<Animal>([
  { id: 'a', name: 'Zebra', legs: 4 },
  { id: 'b', name: 'Ant', legs: 6 },
  { id: 'c', name: 'Human', legs: 2 },
])

describe('Collection', () => {
  it('finds by ID', () => {
    expect(animals.byId('b')?.name).toBe('Ant')
    expect(animals.byId('missing')).toBeUndefined()
  })

  it('throws on require with an unknown ID', () => {
    expect(() => animals.require('missing')).toThrow(/missing/)
  })

  it('stays unchanged when filtering', () => {
    const few = animals.filter((animal) => animal.legs <= 4)

    expect(few.size).toBe(2)
    // The original collection must not have changed.
    expect(animals.size).toBe(3)
  })

  it('sorts strings alphabetically', () => {
    expect(animals.sortBy((animal) => animal.name).map((animal) => animal.name)).toEqual([
      'Ant',
      'Human',
      'Zebra',
    ])
  })

  it('sorts numbers numerically', () => {
    expect(animals.sortBy((animal) => animal.legs).map((animal) => animal.legs)).toEqual([2, 4, 6])
  })

  it('is iterable', () => {
    expect([...animals]).toHaveLength(3)
  })
})
```

</details>

<details><summary><code>src/lib/__tests__/grades.spec.ts</code> — neu</summary>

```ts
import { describe, expect, it } from 'vitest'
import {
  average,
  distribution,
  formatAverage,
  formatGrade,
  gradedCount,
  gradeLabel,
  isGrade,
  isPassing,
  parseGrade,
  passRate,
} from '@/lib/grades'

describe('isGrade', () => {
  it('accepts exactly 1 to 5', () => {
    expect([1, 2, 3, 4, 5].every(isGrade)).toBe(true)
  })

  it('rejects everything else', () => {
    // '3' as a string is the case that comes out of forms in practice.
    for (const value of [0, 6, -1, 2.5, '3', null, undefined, NaN]) {
      expect(isGrade(value)).toBe(false)
    }
  })
})

describe('parseGrade', () => {
  it('reads digits', () => {
    expect(parseGrade('3')).toBe(3)
    expect(parseGrade(' 1 ')).toBe(1)
  })

  it('accepts a decimal comma, but no values in between', () => {
    expect(parseGrade('2,0')).toBe(2)
    expect(parseGrade('2,5')).toBeUndefined()
  })

  it('tells empty apart from invalid', () => {
    // This is the core: a cleared field is allowed, nonsense isn't.
    expect(parseGrade('')).toBeNull()
    expect(parseGrade('   ')).toBeNull()
    expect(parseGrade('9')).toBeUndefined()
    expect(parseGrade('abc')).toBeUndefined()
  })
})

describe('average', () => {
  it('averages assigned grades only', () => {
    // null must not count as 0 - otherwise the result would be 1.5.
    expect(average([1, 2, null, 3])).toBe(2)
  })

  it('returns null instead of NaN when nothing is assessed', () => {
    expect(average([])).toBeNull()
    expect(average([null, null])).toBeNull()
  })
})

describe('distribution', () => {
  it('counts per grade and leaves no gaps', () => {
    expect(distribution([1, 1, 3, null, 5])).toEqual({ 1: 2, 2: 0, 3: 1, 4: 0, 5: 1 })
  })
})

describe('passRate', () => {
  it('counts a 5 as failed', () => {
    expect(isPassing(4)).toBe(true)
    expect(isPassing(5)).toBe(false)
    expect(passRate([1, 2, 5, 5])).toBe(50)
  })

  it('ignores places that are not assessed', () => {
    expect(passRate([1, null, null])).toBe(100)
    expect(passRate([null])).toBeNull()
  })
})

describe('gradeLabel', () => {
  it('uses the neutral labels by default', () => {
    expect(gradeLabel(1)).toBe('very good')
  })

  it('takes a table of its own', () => {
    const labels = { 1: 'a', 2: 'b', 3: 'c', 4: 'd', 5: 'e' } as const
    expect(gradeLabel(5, labels)).toBe('e')
  })
})

describe('formatting', () => {
  it('shows missing values as a dash', () => {
    expect(formatGrade(null)).toBe('–')
    expect(formatAverage(null)).toBe('–')
  })

  it('uses the German decimal comma', () => {
    expect(formatAverage(2.3456)).toBe('2,3')
  })

  it('counts assigned grades', () => {
    expect(gradedCount([1, null, 3])).toBe(2)
  })
})
```

</details>

<details><summary><code>src/lib/__tests__/strings.spec.ts</code> — neu</summary>

```ts
import { describe, expect, it } from 'vitest'
import { fullName, toUsername } from '@/lib/strings'

describe('toUsername', () => {
  it('lowercases', () => {
    expect(toUsername('Tano')).toBe('tano')
  })

  it('spells out German umlauts', () => {
    // The most common mistake would be 'muller' - ue, not u.
    expect(toUsername('Müller')).toBe('mueller')
    expect(toUsername('Dörner')).toBe('doerner')
    expect(toUsername('Groß')).toBe('gross')
  })

  it('strips accents and special characters', () => {
    expect(toUsername('Sabé')).toBe('sabe')
    expect(toUsername('Ferreira-Gómez')).toBe('ferreiragomez')
    expect(toUsername("O'Brien")).toBe('obrien')
  })
})

describe('fullName', () => {
  it('joins first and last name', () => {
    expect(fullName({ firstName: 'Ahsoka', lastName: 'Tano' })).toBe('Ahsoka Tano')
  })

  it('does not double mononyms', () => {
    // Yoda and Maul carry the same first and last name in the master data,
    // because the model demands both. "Yoda Yoda" must still never appear.
    expect(fullName({ firstName: 'Yoda', lastName: 'Yoda' })).toBe('Yoda')
    expect(fullName({ firstName: 'Maul', lastName: 'Maul' })).toBe('Maul')
  })
})
```

</details>

<details><summary><code>src/stores/__tests__/auth.spec.ts</code> — neu</summary>

```ts
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'

describe('useAuthStore', () => {
  beforeEach(() => {
    // Without this, every test shares the same store and the same
    // localStorage - and the second test would depend on the first one's state.
    window.localStorage.clear()
    setActivePinia(createPinia())
  })

  it('starts signed out', () => {
    const auth = useAuthStore()

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.currentUser).toBeNull()
    expect(auth.role).toBeNull()
    expect(auth.academy).toBeNull()
  })

  it('signs in an instructor', () => {
    const auth = useAuthStore()

    expect(auth.login('yoda', 'yoda')).toBe(true)
    expect(auth.isLecturer).toBe(true)
    expect(auth.academy?.id).toBe('jedi')
  })

  it('signs in a trainee and brings the academy along', () => {
    const auth = useAuthStore()

    expect(auth.login('maul', 'maul')).toBe(true)
    expect(auth.isStudent).toBe(true)
    expect(auth.academy?.id).toBe('sith')
  })

  it.each([
    ['yoda', 'jedi'],
    ['bane', 'sith'],
    ['thrawn', 'empire'],
    ['organa', 'rebels'],
  ])('assigns %s to the academy %s', (login, academyId) => {
    const auth = useAuthStore()

    expect(auth.login(login, login)).toBe(true)
    expect(auth.academy?.id).toBe(academyId)
  })

  it('normalises accents in the last name', () => {
    const auth = useAuthStore()

    // Elana Sabé -> sabe. Case and accent don't matter.
    expect(auth.login('Sabé', 'sabe')).toBe(true)
    expect(auth.currentUser?.id).toBe('s40')
    expect(auth.academy?.id).toBe('rebels')
  })

  it('rejects a wrong password', () => {
    const auth = useAuthStore()

    expect(auth.login('yoda', 'secret')).toBe(false)
    expect(auth.isAuthenticated).toBe(false)
    expect(auth.error).toMatch(/incorrect/i)
  })

  it('does not reveal whether the user exists', () => {
    const auth = useAuthStore()

    auth.login('yoda', 'wrong')
    const knownUserError = auth.error
    auth.login('nobody', 'nobody')

    expect(auth.error).toBe(knownUserError)
  })

  it('signs out', () => {
    const auth = useAuthStore()
    auth.login('yoda', 'yoda')

    auth.logout()

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.currentUser).toBeNull()
    expect(auth.academy).toBeNull()
  })

  it('persists only the ID', async () => {
    const auth = useAuthStore()
    auth.login('yoda', 'yoda')

    // `watch` doesn't fire right away, but batched in the next tick. Without
    // this await localStorage would still return null - a trap that turns up
    // in tests all the time but never shows in the browser.
    await nextTick()

    expect(window.localStorage.getItem('gradebook.session')).toBe('"d01"')
    // Neither name nor academy end up in storage - both are derived.
    expect(window.localStorage.getItem('gradebook.session')).not.toContain('jedi')
  })
})
```

</details>

<details><summary><code>src/views/__tests__/GradeEntryView.spec.ts</code> — neu</summary>

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { RouterView } from 'vue-router'
import router, { signOut } from '@/router'
import { useAuthStore } from '@/stores/auth'

/**
 * Navigation guards only run together with a router, so these tests use the
 * real one and render whatever it puts into <RouterView>.
 */
async function openSubjectWithUnsavedChanges() {
  const auth = useAuthStore()
  auth.login('yoda', 'yoda')

  // f03 has no grades yet, so any entry is an unsaved change.
  await router.push('/lecturer/subjects/f03')
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  await flushPromises()
  await wrapper.get('input').setValue('2')

  return { auth, wrapper }
}

// Unmounting also removes the view's guards before the next test.
enableAutoUnmount(afterEach)

describe('GradeEntryView: unsaved changes', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks before signing out, and "no" keeps you signed in', async () => {
    const { auth, wrapper } = await openSubjectWithUnsavedChanges()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

    await signOut()

    expect(confirm).toHaveBeenCalledOnce()
    expect(auth.isAuthenticated).toBe(true)
    expect(router.currentRoute.value.name).toBe('lecturer-grade-entry')
    expect(wrapper.get('input').element.value).toBe('2')
  })

  it('signs out after "yes", asking only once', async () => {
    const { auth } = await openSubjectWithUnsavedChanges()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

    await signOut()

    expect(confirm).toHaveBeenCalledOnce()
    expect(auth.isAuthenticated).toBe(false)
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('asks before switching to another subject', async () => {
    await openSubjectWithUnsavedChanges()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

    // Same view, other subject: this is not "leaving" the component.
    await router.push('/lecturer/subjects/f01')

    expect(confirm).toHaveBeenCalledOnce()
    expect(router.currentRoute.value.params.subjectId).toBe('f03')
  })
})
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
 
 # ESLint
 .eslintcache
+
+# Vitest
+coverage
```

</details>

<details open><summary><code>.oxlintrc.json</code> — geändert</summary>

```diff
 {
   "$schema": "./node_modules/oxlint/configuration_schema.json",
-  "plugins": ["eslint", "typescript", "unicorn", "oxc", "vue"],
+  "plugins": ["eslint", "typescript", "unicorn", "oxc", "vue", "vitest"],
   "env": {
     "browser": true
   },
   "categories": {
     "correctness": "error"
   }
 }
```

</details>

<details open><summary><code>eslint.config.ts</code> — geändert</summary>

```diff
 import { globalIgnores } from 'eslint/config'
 import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
 import pluginVue from 'eslint-plugin-vue'
+import pluginVitest from '@vitest/eslint-plugin'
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
+
+  // Test rules only where tests live.
+  {
+    ...pluginVitest.configs.recommended,
+    files: ['src/**/__tests__/*'],
+  },
 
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
     "type-check": "vue-tsc --build",
     "lint": "run-s \"lint:*\"",
     "lint:oxlint": "oxlint . --fix",
     "lint:eslint": "eslint . --fix --cache",
-    "format": "prettier --write --experimental-cli src/"
+    "format": "prettier --write --experimental-cli src/",
+    "test:unit": "vitest run",
+    "test:watch": "vitest"
   },
   "dependencies": {
     "pinia": "^4.1.0",
     "vue": "^3.5.46",
     "vue-router": "^5.6.1"
   },
   "devDependencies": {
     "@tailwindcss/vite": "^4.3.5",
+    "@types/jsdom": "^30.0.0",
     "@types/node": "^26.6.6",
     "@vitejs/plugin-vue": "^6.0.11",
+    "@vitest/eslint-plugin": "^1.6.28",
     "@vue/eslint-config-typescript": "^14.9.0",
+    "@vue/test-utils": "^2.6.0",
     "@vue/tsconfig": "^0.9.1",
     "eslint": "^10.16.0",
     "eslint-config-prettier": "^10.1.9",
     "eslint-plugin-oxlint": "^1.97.0",
     "eslint-plugin-vue": "^10.13.0",
     "jiti": "^2.7.0",
+    "jsdom": "^31.0.1",
     "npm-run-all2": "^9.1.0",
     "oxlint": "^1.97.0",
     "prettier": "^3.10.2",
     "tailwindcss": "^4.3.5",
     "typescript": "~6.0.3",
     "vite": "^8.4.0",
     "vite-plugin-vue-devtools": "^8.2.1",
+    "vitest": "^5.1.2",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<details open><summary><code>tsconfig.app.json</code> — geändert</summary>

```diff
 {
   "extends": "@vue/tsconfig/tsconfig.dom.json",
   "compilerOptions": {
     "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
     "types": ["vite/client"],
     "allowArbitraryExtensions": true,
 
     /* Linting */
     "noUnusedLocals": true,
     "noUnusedParameters": true,
     "erasableSyntaxOnly": true,
     "noFallthroughCasesInSwitch": true,
     // `list[i]` and `record[key]` may be undefined - make the compiler say so.
     "noUncheckedIndexedAccess": true,
 
     /* The @/ alias - the same mapping as resolve.alias in vite.config.ts */
     "paths": {
       "@/*": ["./src/*"]
     }
   },
-  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"]
+  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"],
+  // Tests are checked by tsconfig.vitest.json - with test globals and jsdom types.
+  "exclude": ["src/**/__tests__/*"]
 }
```

</details>

<details open><summary><code>tsconfig.json</code> — geändert</summary>

```diff
 {
   "files": [],
   "references": [
     { "path": "./tsconfig.app.json" },
-    { "path": "./tsconfig.node.json" }
+    { "path": "./tsconfig.node.json" },
+    { "path": "./tsconfig.vitest.json" }
   ]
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
-  "include": ["vite.config.ts", "eslint.config.ts"]
+  "include": ["vite.config.ts", "vitest.config.ts", "eslint.config.ts"]
 }
```

</details>

<details><summary><code>tsconfig.vitest.json</code> — neu</summary>

```json
{
  "extends": "./tsconfig.app.json",

  // Only the test files. Application code they import is included through
  // module resolution anyway.
  "include": ["src/**/__tests__/*", "vitest.setup.ts"],
  "exclude": [],

  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.vitest.tsbuildinfo",
    // Tests run in Node with a simulated DOM (jsdom), not in a browser.
    "lib": ["ESNext"],
    "types": ["node", "jsdom", "vite/client"]
  }
}
```

</details>

<details><summary><code>vitest.config.ts</code> — neu</summary>

```ts
import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config'
// With "module": "nodenext" (tsconfig.node.json) the file extension is required.
import viteConfig from './vite.config.ts'

// mergeConfig: the tests use the same plugins and the same @/ alias as the
// app. A second, hand-maintained config would drift apart sooner or later.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      // Runs before every test file - see vitest.setup.ts.
      setupFiles: ['./vitest.setup.ts'],
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)
```

</details>

<details><summary><code>vitest.setup.ts</code> — neu</summary>

```ts
/**
 * Closing gaps in the test environment.
 *
 * jsdom is not a browser. It reproduces the DOM very closely, but not
 * completely - `<dialog>` is one of the gaps: `showModal()` and `close()`
 * simply don't exist.
 *
 * What matters is WHERE you fix something like this: here, in the test
 * environment. The component itself gets no special treatment - otherwise the
 * production code would carry ballast for a problem that only exists in tests.
 */
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }

  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement, returnValue?: string) {
    this.open = false
    if (returnValue !== undefined) this.returnValue = returnValue
    // The real <dialog> fires `close`. Without this event there would be no way
    // to test that the component reports the state back.
    this.dispatchEvent(new Event('close'))
  }
}
```

</details>

<!-- listing:end -->
