# Spickzettel

Nachschlagen, nicht lesen. Siehe auch [Befehle](commands.md) und
[Fehlerbilder](troubleshooting.md).

---

## JavaScript

*Geübt in den [Grundlagen-Lektionen](../fundamentals/README.md), vor Kapitel 00.*

<!-- example -->
```js
const x = 1                  // Standard. Bindung fest, Objektinhalt trotzdem änderbar
let y = 2                    // nur wenn du neu zuweist

a === b                      // immer. Nie ==
value ?? 'fallback'          // nur bei null/undefined
value || 'fallback'          // auch bei 0 und '' — meist ein Bug
obj?.field?.deeper           // bricht bei null/undefined ab

{ ...obj, field: next }      // flache Kopie mit Änderung
[...arr]                     // Array-Kopie
structuredClone(obj)         // tiefe Kopie

const { a, b } = obj
const { a, ...rest } = obj
const [first, second] = arr
const { a = 'default' } = obj
```

Falsch in `if`: `false 0 -0 '' null undefined NaN`. **`[]` und `{}` sind wahr.**

### Arrays

*Eingeführt in [Lektion 1 — Arrays und Objekte](../fundamentals/01-arrays-and-objects.md).*

<!-- example -->
```js
arr.map(x => …)              arr.filter(x => …)          arr.find(x => …)
arr.findIndex(x => …)        arr.some(x => …)            arr.every(x => …)
arr.includes(x)              arr.flatMap(x => …)         arr.at(-1)
arr.reduce((acc, x) => …, initialValue)   // Startwert nicht vergessen
[...arr].sort((a, b) => a - b)            // Zahlen
[...arr].sort((a, b) => a.localeCompare(b, locale)) // deutscher Text
```

`sort` verändert das Original — immer erst kopieren.

### Objekte

*Eingeführt in [Lektion 1 — Arrays und Objekte](../fundamentals/01-arrays-and-objects.md).*

<!-- example -->
```js
Object.keys/values/entries(obj)
Object.fromEntries(pairs)
Object.hasOwn(obj, 'key')
Object.fromEntries(list.map(x => [x.id, x]))     // Index bauen
```

### Funktionen und async

*Eingeführt in [Lektion 2 — Funktionen und async](../fundamentals/02-functions-and-async.md).*

<!-- example -->
```js
const f = (x) => x * 2
const g = (x) => ({ value: x })    // Objekt: Klammern drum!

// Arrow-Funktion hat kein eigenes `this` — nimmt das der Schreibstelle.
[1].map(() => this.method())       // richtig
[1].map(this.method)               // this ist undefined

await Promise.all(ids.map(id => load(id)))     // parallel
await Promise.allSettled(...)                  // wirft nie
for (const id of ids) await load(id)           // nacheinander — meist falsch
```

## TypeScript

*Eingeführt in [Lektion 3 — Generics](../fundamentals/03-generics.md); in der App ab
[Kapitel 04](../build/04-seed-and-types.md).*

<!-- example -->
```ts
type Grade = 1 | 2 | 3 | 4 | 5
type Role = 'lecturer' | 'student'
const GRADES = [1,2,3,4,5] as const satisfies readonly Grade[]

interface Subject { id: string; name?: string; readonly ects: number }

Record<K, V>   Partial<T>   Pick<T,'a'>   Omit<T,'a'>   NonNullable<T>   ReturnType<typeof f>

// Type Guard
function isGrade(v: unknown): v is Grade { … }
arr.filter((n): n is Grade => n !== null)

// Narrowing
if (typeof x === 'string')      if (x instanceof Error)      if ('field' in x)
if (user.role === 'student')    // Discriminated Union

// Generics
function first<T>(a: readonly T[]): T | undefined
function get<T extends WithId>(a: readonly T[], id: string): T | undefined
function onlyFields<T extends object, K extends keyof T>(o: T, k: readonly K[]): Pick<T,K>

class Registry<T extends WithId> {
  readonly #index: ReadonlyMap<string, T>     // # = wirklich privat
  map<R>(fn: (e: T) => R): R[] { … }          // zweiter Typparameter
}
```

`noUncheckedIndexedAccess`: `arr[0]` ist `T | undefined`. `obj[k] ?? fallback`.

## Vue

*Eingeführt in [Kapitel 01](../build/01-first-grades.md). Props in [02](../build/02-first-component.md),
`v-model` und Emits in [03](../build/03-raw-input.md), `defineModel` in
[11](../build/11-grade-input.md), Slots in [16](../build/16-base-components.md).*

<!-- example -->
```vue
<script setup lang="ts">
import { ref, computed, watch, useId, onMounted } from 'vue'

const counter = ref(0)                       // .value im Skript, nicht im Template
const doubled = computed(() => counter.value * 2)

watch(source, (next, prev) => …)
watch(() => props.id, load, { immediate: true })    // Getter für abgeleitete Quellen!
watch(object, save, { deep: true })

const { variant = 'primary' } = defineProps<{ variant?: 'a' | 'b' }>()
const emit = defineEmits<{ save: [id: string] }>()
const model = defineModel<string>({ required: true })
const id = useId()
</script>
```

`ref` statt `reactive`. Ableiten statt mitpflegen.

<!-- example -->
```vue
{{ expression }}
:attribute="value"      @click="fn"        v-model="x"
v-if / v-else-if / v-else        v-show
v-for="s in list" :key="s.id"    <!-- key = ID, nie der Index -->
:class="[a, b && 'c', d ? 'e' : 'f']"      :class="{ active: x }"
:style="{ height: `${p}%` }"
@submit.prevent   @click.stop   @keyup.enter
<slot />   <slot name="x" />   $slots.x
```

`v-model` ausgeschrieben:

<!-- example -->
```vue
<Comp :model-value="x" @update:model-value="v => x = v" />
```

### Modal ohne Bibliothek

*Eingeführt in [Kapitel 16](../build/16-base-components.md).*

<!-- example -->
```vue
<dialog ref="d" @close="open = false" @click.self="open = false" class="m-auto backdrop:bg-black/60">
```
`showModal()` gibt Fokusfalle, Escape und Abdunklung. `@close` ist Pflicht (Escape schließt
nativ), `m-auto` auch (Preflight killt die UA-Zentrierung). jsdom kennt `showModal` nicht →
Ersatz in `vitest.setup.ts`.

### Zustand im Composable: eigener oder geteilter?

*Eingeführt in [Kapitel 07](../build/07-login-mock.md), angewendet in
[Kapitel 18](../build/18-academy-themes.md).*

<!-- example -->
```ts
export function useX() { const s = ref(0); … }   // ref DRINNEN  -> je Aufruf eigener
const shared = ref(0)                            // ref DRAUSSEN -> alle teilen ihn
export function useY() { return { shared } }
```

## Router

*Eingeführt in [Kapitel 06](../build/06-router-two-views.md). `meta` und Guards in
[09](../build/09-router-guards.md), `onBeforeRouteLeave` in [11](../build/11-grade-input.md).*

<!-- example -->
```ts
{ path: '/s/:id', name: 's', props: true, component: () => import('…'), meta: { role: 'lecturer' } }
{ path: '/:pathMatch(.*)*', name: 'not-found' }    // zuletzt

declare module 'vue-router' {
  interface RouteMeta { public?: boolean; role?: Role }
}

router.beforeEach((to) => {
  const auth = useAuthStore()      // INNERHALB des Guards
  if (!auth.isAuthenticated && !to.meta.public)
    return { name: 'login', query: { redirect: to.fullPath } }
  return true
})
```

<!-- example -->
```ts
const router = useRouter()   // navigieren
const route = useRoute()     // lesen
router.push({ name: 'x', params: { id } })
onBeforeRouteLeave(() => isDirty.value ? confirm('Really?') : true)
```

<!-- example -->
```vue
<RouterLink :to="{ name: 'x', params: { id } }" active-class="font-medium">
<RouterView />
```

## Pinia

*Eingeführt in [Kapitel 08](../build/08-auth-store.md).*

<!-- example -->
```ts
export const useAuthStore = defineStore('auth', () => {
  const id = ref<string | null>(null)                  // state
  const user = computed(() => …)                       // getter
  function login(u: string, p: string): boolean { … }  // action
  return { id, user, login }
})
```

<!-- example -->
```ts
const auth = useAuthStore()
const { user, isLecturer } = storeToRefs(auth)   // Werte: IMMER storeToRefs
const { login, logout } = auth                   // Funktionen: direkt
```

## Composables

*Eingeführt in [Kapitel 12](../build/12-localstorage-composable.md);
`MaybeRefOrGetter` in [14](../build/14-cohort-comparison-chart.md).*

<!-- example -->
```ts
export function useGradeStats(source: MaybeRefOrGetter<readonly (Grade|null)[]>) {
  const grades = computed(() => toValue(source))   // toValue = Wert/ref/Getter
  return { average: computed(() => average(grades.value)) }
}

export function useLocalStorage<T>(key: string, fallback: T): Ref<T> {
  const state = ref(stored ?? fallback) as Ref<T>
  watch(state, v => localStorage.setItem(key, JSON.stringify(v)), { deep: true })
  return state
}
```

Auf oberster Ebene aufrufen. `MaybeRefOrGetter` + `toValue`, sonst friert der Wert ein.

## Tailwind 4

*Installiert in [Kapitel 00](../build/00-scaffold.md), `@theme` in
[17](../build/17-tailwind-layout.md), Themes über ein Attribut in
[18](../build/18-academy-themes.md).*

<!-- example -->
```css
@import 'tailwindcss';

@theme {
  --color-brand-600: oklch(0.51 0.16 255);   /* erzeugt bg-brand-600, text-brand-600, … */
}
```

Themes über ein Attribut, ohne eine Komponente anzufassen:

<!-- example -->
```css
[data-academy='sith'] { --color-brand-600: …; --radius-card: 0.125rem; }
```
<!-- example -->
```ts
document.documentElement.dataset.academy = 'sith'
```
Funktioniert, weil Tailwind `bg-brand-600` als `var(--color-brand-600)` ausgibt — nachprüfen
mit `grep -o '\.bg-brand-600{[^}]*}' dist/assets/*.css`.

Keine `tailwind.config.js`. **Klassennamen nie zusammenbauen** — `bg-grade-${n}` findet
Tailwind nicht; nimm ein `Record<Grade, string>`.

```
mx-auto max-w-5xl px-4     grid gap-4 sm:grid-cols-3     flex items-center justify-between
bg-surface text-ink        overflow-x-auto               tabular-nums    sr-only
```

## Mehrsprachigkeit (vue-i18n)

*Eingeführt in [Kapitel 21](../build/21-i18n.md).*

<!-- example -->
```ts
// Dateien finden, nicht aufzaehlen - eine neue Sprache ist EINE Datei
const modules = import.meta.glob('./locales/*.json', { eager: true })
```
<!-- example -->
```jsonc
{ "_name": "English",                        // Anzeigename IN der Datei
  "academies": { "sith": { "subjectLabel": "Teaching | Teachings" } } }
```
<!-- example -->
```ts
t('academies.sith.subjectLabel', 6)   // "Lehren" - Pluralregel je Sprache
document.documentElement.lang = 'en'  // Screenreader-Aussprache
```
`<q>{{ motto }}</q>` statt fester Anführungszeichen. Ein Test vergleicht die Schlüsselsätze
aller Sprachdateien und nennt fehlende beim Namen.

## Vitest

*Eingeführt in [Kapitel 19](../build/19-tests-vitest.md).*

<!-- example -->
```ts
import { describe, expect, it, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })

expect(x).toBe(1)            .toEqual({…})       .toBeNull()      .toBeUndefined()
expect(fn).toThrow(/text/)   expect(p).resolves.toBe(1)           .rejects.toThrow()

const w = mount(Comp, { props: { … } })
await w.get('input').setValue('2')
await w.get('button').trigger('click')
await w.setProps({ modelValue: 5 })
w.emitted('update:modelValue')?.at(-1)
```

`await` vor jeder DOM-Interaktion. `await nextTick()` bevor du `watch`-Wirkungen prüfst.
