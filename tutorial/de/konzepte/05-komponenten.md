# 05 — Komponenten

> **Zeitbedarf:** ca. 2–3 Stunden · vier eigene Komponenten

> **Baust du Schritt für Schritt mit?** Diese Seite gehört zu den Build-Kapiteln
> [02](../build/02-erste-komponente.md), [03](../build/03-eingabe-roh.md) und
> [16](../build/16-base-components.md) — dort steht, wann du was davon brauchst.

## Ziel

Du kannst Komponenten schreiben, die Daten entgegennehmen (Props), Ereignisse melden (Emits)
und fremdes Markup aufnehmen (Slots). Am Ende stehen deine wiederverwendbaren Bausteine in
`src/components/base/`.

---

## Props: Daten hinein

<!-- from: reference/src/components/StatTile.vue -->
```vue
<!-- StatTile.vue -->
<script setup lang="ts">
defineProps<{
  label: string
  value: string
  hint?: string        // optional
}>()
</script>

<template>
  <div>
    <p>{{ label }}</p>
    <p>{{ value }}</p>
    <p v-if="hint">{{ hint }}</p>
  </div>
</template>
```

<!-- example -->
```vue
<StatTile label="Durchschnitt" :value="formatAverage(schnitt)" />
```

Beachte den Unterschied: `label="..."` übergibt einen **String**, `:value="..."` wertet einen
**Ausdruck** aus. `:count="5"` ist die Zahl 5, `count="5"` ist der String `'5'`.

`defineProps` und die anderen `define*` sind Compiler-Makros: kein Import nötig, und sie
dürfen nur direkt in `<script setup>` stehen.

### Standardwerte

<!-- example -->
```vue
<script setup lang="ts">
const { variant = 'primary', disabled = false } = defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  disabled?: boolean
}>()
</script>
```

Destrukturieren mit Standardwert — seit Vue 3.5 bleibt die Reaktivität dabei erhalten. In
älteren Beispielen findest du stattdessen `withDefaults(defineProps<...>(), {...})`; beides
funktioniert, die kurze Form ist heute üblich.

> **Props sind schreibgeschützt.** Eine Prop im Kind zu ändern ist ein Fehler. Der Datenfluss
> geht nur in eine Richtung: hinunter über Props, hinauf über Emits. Musst du eine Prop als
> Startwert für lokalen Zustand nehmen, kopiere sie in ein eigenes `ref`.

## Emits: Ereignisse hinaus

<!-- example -->
```vue
<script setup lang="ts">
const emit = defineEmits<{
  save: [subjectId: string]
  cancel: []
}>()

function speichern() {
  emit('save', 'f01')
}
</script>
```

<!-- example -->
```vue
<GradeForm @save="handleSave" @cancel="zurueck" />
```

## `v-model` auf eigenen Komponenten

`v-model` ist nur Zucker für „Prop hinein, Ereignis hinaus“:

<!-- example -->
```vue
<BaseInput v-model="name" />

<!-- ist exakt das hier: -->
<BaseInput :model-value="name" @update:model-value="name = $event" />
```

Mit `defineModel()` schreibst du das im Kind in einer Zeile:

<!-- example -->
```vue
<script setup lang="ts">
const model = defineModel<string>({ required: true })
</script>

<template>
  <input v-model="model" />
</template>
```

`model` ist ein ganz normales `ref`: lesen mit `model.value`, schreiben mit `model.value = x`
— das Ereignis nach oben löst Vue selbst aus.

Es lohnt sich, die ausgeschriebene Form zu kennen. In
[Ansicht der Lehrenden](10-dozenten-view.md) brauchst du sie, weil du den Wert beim Hineinreichen
normalisieren musst.

## Slots: Markup hinein

Props reichen Daten weiter. Slots reichen **Markup** weiter.

<!-- from: reference/src/components/base/BaseCard.vue -->
```vue
<!-- BaseCard.vue -->
<template>
  <section …>
    <header v-if="title || $slots.header" …>
      <h2 v-if="title" …>{{ title }}</h2>
      <slot name="header" />        <!-- benannter Slot -->
    </header>
    <div class="p-5">
      <slot />                      <!-- Standard-Slot -->
    </div>
  </section>
</template>
```

<!-- example -->
```vue
<BaseCard title="Noten eintragen">
  <template #header>
    <BaseButton @click="speichern">Speichern</BaseButton>
  </template>

  <p>Beliebiger Inhalt.</p>
</BaseCard>
```

`$slots.header` prüft, ob der Slot überhaupt befüllt wurde — sonst bliebe ein leerer Kopf mit
Trennlinie stehen. Diese Prüfung ist der Unterschied zwischen einer Komponente, die man gerne
benutzt, und einer, die man umgeht.

## Attribute, die durchfallen

<!-- example -->
```vue
<BaseButton variant="ghost" @click="abmelden" class="ml-2" />
```

`variant` ist eine Prop. `@click` und `class` sind es nicht — Vue hängt sie automatisch an das
Wurzelelement der Komponente. Deshalb funktioniert `@click` auf `BaseButton`, ohne dass die
Komponente ein `click`-Emit deklariert.

Das setzt **ein** Wurzelelement voraus. Bei mehreren musst du `inheritAttrs: false` setzen und
`v-bind="$attrs"` selbst platzieren.

## Ein Modal ohne Bibliothek: das native `<dialog>`

Für „Fenster geht auf, Hintergrund wird dunkel" greift man reflexhaft zu einer Bibliothek.
Braucht man nicht — der Browser kann das seit Jahren:

<!-- from: reference/src/components/base/BaseDialog.vue -->
```vue
<script setup lang="ts">
const open = defineModel<boolean>({ required: true })
const dialog = useTemplateRef<HTMLDialogElement>('dialog')

watch(open, (isOpen) => {
  const element = dialog.value
  if (element === null) return

  if (isOpen) {
    element.showModal()
  } else if (element.open) {
    element.close()
  }
})
</script>

<template>
  <dialog
    ref="dialog"
    …
    @close="open = false"
    @click.self="open = false"
  >
    <slot />
  </dialog>
</template>
```

`showModal()` bringt drei Dinge mit, die man sonst mühsam nachbaut:

- eine **Fokusfalle** — Tab bleibt im Fenster
- **Escape** zum Schließen
- die **Abdunklung**, ansprechbar über `::backdrop` (in Tailwind: `backdrop:bg-black/60`)

Vier Details, die man beim ersten Mal übersieht:

**`@close` ist Pflicht.** Escape schließt das Fenster *nativ* — Vue erfährt davon nichts. Ohne
diesen Handler bliebe das Model auf `true` stehen, und der Knopf zum Öffnen täte danach
scheinbar nichts. Ein Fehler, der sich furchtbar schwer erklären lässt, wenn man ihn nicht
kennt.

**`else if (element.open)`.** Ohne die Prüfung dreht sich die Sache im Kreis: `close()` feuert
`close`, der Handler setzt das Model auf `false`, der Watcher läuft erneut.

**`@click.self` schließt bei Klick daneben.** Das `<dialog>` füllt die ganze Fläche; `.self`
unterscheidet den Rand vom Inhalt, der in Kindelementen liegt.

**`m-auto` nicht vergessen.** Browser zentrieren ein modales `<dialog>` über `margin: auto`
bei `inset: 0`. Tailwinds Preflight setzt aber `margin: 0` auf alles — ohne `m-auto` klebt
dein Fenster in der oberen linken Ecke. Genau das ist mir beim Bauen der Referenz passiert.

> **Und ein Hinweis für [Tests mit Vitest](13-tests-vitest.md):** jsdom, die Testumgebung, kennt
> `showModal()` nicht. Der Test braucht deshalb einen kleinen Ersatz — nachzulesen dort.

## `provide` / `inject`: Ebenen überspringen

Props gehen genau eine Ebene hinunter. Wird ein Wert fünf Ebenen tiefer gebraucht, ist es mühsam,
ihn durch jede Komponente dazwischen zu reichen („Prop Drilling"), und die mittleren Komponenten
müssen Props deklarieren, die sie nicht interessieren.

<!-- example -->
```ts
// an ancestor, e.g. a form layout
import { provide, ref, type InjectionKey, type Ref } from 'vue'

export const DENSE_KEY: InjectionKey<Ref<boolean>> = Symbol('dense')

const dense = ref(false)
provide(DENSE_KEY, dense)
```

<!-- example -->
```ts
// any descendant, however deep
import { inject, ref } from 'vue'
const dense = inject(DENSE_KEY, ref(false))   // second argument: default if nobody provides
```

Der `InjectionKey` gibt `inject` seinen Typ; ein String als Schlüssel käme als `unknown` zurück.

**Wann was:**

| Bedarf | Werkzeug |
| --- | --- |
| Eltern → direktes Kind | Props |
| ein Teilbaum teilt eine Einstellung (Größe eines Formulars, Dichte einer Tabelle, ein Theme für einen Abschnitt) | `provide` / `inject` |
| unabhängige Teile der App teilen State (angemeldete Person, Noten) | Pinia |

Das Gradebook braucht `provide`/`inject` nicht: Der geteilte State ist global (Pinia), und die
Komponentenbäume sind flach. Du benutzt es aber, ohne es zu merken — der Router (`useRoute`),
Pinia (`useXStore`) und vue-i18n (`useI18n`) bauen alle darauf auf. `app.use(plugin)` stellt
etwas ganz oben bereit, und die Funktion `use…()` holt es sich per `inject`.

## Warum überhaupt Basiskomponenten

Statt

<!-- example -->
```vue
<button class="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm ...">
```

vierzig Mal im Projekt zu wiederholen:

<!-- example -->
```vue
<BaseButton>Speichern</BaseButton>
```

Der Gewinn ist nicht die Kürze, sondern dass die Entscheidung **an einer Stelle** liegt. Soll
der Fokus-Ring anders aussehen, änderst du eine Datei statt vierzig — und keine wird
vergessen.

Wo die Grenze verläuft:

- **`components/base/`** — weiß nichts über Noten. `BaseButton`, `BaseInput`, `BaseCard`,
  `BaseTable`, `BaseBadge`, `BaseDialog`, `EmptyState`. In jedem Projekt wiederverwendbar.
- **`components/`** — kennt die Fachlichkeit. `GradeInput`, `GradeBadge`,
  `GradeDistributionChart`, `StatTile`, `AppNav`.
- **`views/`** — eine ganze Seite, hängt an einer Route.

## Eine generische Komponente

<!-- example -->
```vue
<script setup lang="ts" generic="T extends string">
defineProps<{
  label: string
  options: readonly { value: T; label: string }[]
}>()

const model = defineModel<T>({ required: true })
</script>
```

`generic="..."` am `<script setup>` macht die Komponente generisch. Übergibst du Optionen vom
Typ `{ value: SubjectId }`, ist auch das `v-model`-Ziel ein `SubjectId` — kein `string`, in
den jeder beliebige Wert passt.

## Eindeutige IDs

<!-- from: reference/src/components/base/BaseInput.vue -->
```ts
import { useId } from 'vue'
const inputId = useId()
```

`<label for>` braucht die ID des Feldes. Eine fest vergebene ID kollidiert, sobald die
Komponente zweimal auf der Seite steht — dann zeigt das Label auf das falsche Feld. In der
Notentabelle steht `GradeInput` fünfzehnmal. `useId()` liefert pro Instanz eine eindeutige ID.

---

## Deine Aufgabe

Lege `src/components/base/` an und baue:

1. **`BaseButton.vue`** — Props `variant`, `type`, `disabled`, `block`; Standard-Slot. Die
   Klassen je Variante als `Record<Variant, string>` im Skript, nicht als `if`-Kette im
   Template.
2. **`BaseInput.vue`** — `defineModel<string>()`, Props `label`, `type`, `placeholder`,
   `error`; `useId()` für die Label-Verknüpfung; Fehlermeldung darunter.
3. **`BaseCard.vue`** — Props `title`, `subtitle`; Standard-Slot plus benannter Slot `header`.
4. **`EmptyState.vue`** — Props `title`, `description`, Slot für eine Aktion.
5. **`BaseDialog.vue`** — `defineModel<boolean>()` für offen/zu, Prop `title`, Standard-Slot.
   Prüf danach zu Fuß: Escape schließt, Klick daneben schließt, Tab bleibt im Fenster.

Baue sie in deinem Bildschirm aus [Vue-Reaktivität](04-vue-reactivity.md) ein und prüfe, dass
`@click` auf `BaseButton` funktioniert, obwohl die Komponente kein `click`-Emit deklariert.

## Stolperfallen

- Prop im Kind ändern — schreibgeschützt, kopiere sie in ein `ref`.
- Im Template `modelValue` schreiben statt `model-value`. Im Template gilt kebab-case, im
  Skript camelCase.
- Slot vergessen zu prüfen (`$slots.header`) und einen leeren Rahmen erzeugen.
- Klassennamen zur Laufzeit zusammenbauen (`bg-grade-${note}`). Tailwind findet die nie —
  mehr dazu in [Styling mit Tailwind](12-styling-tailwind.md).

## Selbstcheck

- [ ] `BaseButton` in drei Varianten sieht unterschiedlich aus
- [ ] `v-model` auf `BaseInput` funktioniert in beide Richtungen
- [ ] `BaseCard` ohne `header`-Slot zeigt keinen leeren Kartenkopf
- [ ] Zwei `BaseInput` auf einer Seite: Klick aufs Label fokussiert das *richtige* Feld
- [ ] `BaseDialog` öffnet zentriert, Escape schließt, danach lässt es sich erneut öffnen

## In der Referenz

- `reference/src/components/base/` — alle Basiskomponenten
- `reference/src/components/base/BaseDialog.vue` — das native `<dialog>`
- `reference/src/components/base/BaseInput.vue` — `useId()` und `aria-describedby`
- `reference/src/components/base/BaseCard.vue` — `$slots.header`
