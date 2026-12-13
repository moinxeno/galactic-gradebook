# Kapitel 16 — Basiskomponenten

> **Zeit:** ca. 2–3 h
> **Konzepte:** [Komponenten](../concepts/05-components.md)

## Wo du stehst

Alle vier Akademien und alle Funktionen sind da. Jede View bringt jedoch ihr eigenes `<table>`, ihren
eigenen `<button class="…">` und ihr eigenes `<input>` mit `<label>` mit. Dasselbe steht fünfmal da, fast
wortgleich.

## Was dazukommt

Du legst einen Ordner `components/base/` mit den Bausteinen an, die ab jetzt jede View verwendet. Das ist
der Moment, in dem sich Slots und `defineModel` auszahlen. Früher hättest du raten müssen, welche
Abstraktionen du brauchen wirst.

```mermaid
flowchart TD
  Views["jede View"] --> Base["+ components/base/"]
  Base --> B1["BaseButton · BaseCard · BaseBadge"]
  Base --> B2["BaseInput"]
  Base --> B3["BaseTable · EmptyState · BaseDialog"]
  classDef new stroke-width:3px
  class Base,B1,B2,B3 new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 16` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 16 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Mache Inventur, bevor du baust.** Geh deine Views durch und schreibe auf, was öfter als zweimal
   vorkommt. Was nur einmal vorkommt, sollte keine Basiskomponente werden. Alles verallgemeinern zu wollen
   ist genau der Punkt, an dem viele Komponentenbibliotheken scheitern.

2. **Lege `BaseButton` an** mit den Props `variant` (`primary`, `secondary` oder `ghost`), `block` und
   `type`. Jedes Attribut, das du nicht als Prop deklarierst, wird automatisch an das Wurzelelement
   weitergegeben, du musst `disabled`, `aria-*` oder `@click` also nicht selbst durchreichen. Lege den Ordner `src/components/base/` an und schreibe die Datei `src/components/base/BaseButton.vue`:

   **★ `src/components/base/BaseButton.vue`** — neue Datei
   <!-- from: tutorial/steps/16-base-components/src/components/base/BaseButton.vue -->
   ```vue
   <script setup lang="ts">
   /**
    * A button with a few fixed variants.
    *
    * The point of a base component like this: the design decisions (colors,
    * spacing, focus ring) live here exactly once, not 40 times as a chain of
    * utility classes in the views.
    *
    * Anything not declared as a prop (`disabled`, `aria-*`, `@click`, ...) falls through to
    * the root element on its own - "attribute fallthrough".
    */
   type Variant = 'primary' | 'secondary' | 'ghost'

   const {
     variant = 'primary',
     type = 'button',
     block = false,
   } = defineProps<{
     variant?: Variant
     type?: 'button' | 'submit' | 'reset'
     block?: boolean
   }>()

   const VARIANT_CLASSES: Record<Variant, string> = {
     primary: 'bg-slate-800 text-white shadow-sm hover:bg-slate-700',
     secondary: 'bg-white text-slate-900 ring-1 ring-slate-300 hover:bg-slate-100',
     ghost: 'text-slate-600 hover:bg-slate-100',
   }
   </script>

   <template>
     <button
       :type="type"
       class="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
       :class="[VARIANT_CLASSES[variant], block && 'w-full']"
     >
       <!-- The default slot makes the button universal: text, icon + text, anything. -->
       <slot />
     </button>
   </template>
   ```

3. **Lege `BaseCard` an** mit `title`, `subtitle`, einem Default-Slot und einem benannten Slot `#header` für
   Buttons oben rechts. Anders als ein Prop erlaubt ein Slot der Elternkomponente, Markup zu übergeben und
   nicht nur Text. Prüfe `$slots.header`, damit der Kopf ganz verschwindet, wenn ihn niemand füllt. In `src/components/base/BaseCard.vue`:

   **★ `src/components/base/BaseCard.vue`** — neue Datei
   <!-- from: tutorial/steps/16-base-components/src/components/base/BaseCard.vue -->
   ```vue
   <script setup lang="ts">
   defineProps<{
     title?: string
     subtitle?: string
   }>()
   </script>

   <template>
     <section class="rounded-lg bg-white ring-1 ring-slate-200">
       <!--
         Check `$slots.header` so the header disappears entirely when nobody
         fills it - otherwise an empty box with a border would stay behind.
       -->
       <header
         v-if="title || $slots.header"
         class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4"
       >
         <div>
           <h2 v-if="title" class="text-base font-semibold">{{ title }}</h2>
           <p v-if="subtitle" class="mt-0.5 text-sm text-slate-500">{{ subtitle }}</p>
         </div>
         <!-- A named slot: room for buttons at the top right of the card. -->
         <slot name="header" />
       </header>

       <div class="p-5">
         <slot />
       </div>
     </section>
   </template>
   ```

4. **Lege `BaseInput` an** mit `label`, `error` und `defineModel<string>()`. Hierher gehört das `<label>` mit
   `for` und `id`, sodass du es nie wieder von Hand schreiben musst. Die Komponente verbindet das Feld
   außerdem über `aria-describedby` mit seiner Fehlermeldung, mit einer ID aus `useId()`. In `src/components/base/BaseInput.vue`:

   **★ `src/components/base/BaseInput.vue`** — neue Datei
   <!-- from: tutorial/steps/16-base-components/src/components/base/BaseInput.vue -->
   ```vue
   <script setup lang="ts">
   import { useId } from 'vue'

   /**
    * A text field with a label and an error message.
    *
    * `defineModel()` is the short form of "prop `modelValue` + event
    * `update:modelValue`". That makes `v-model` work on this component just like
    * on a native <input>.
    */
   const model = defineModel<string>({ required: true })

   defineProps<{
     label: string
     type?: 'text' | 'password'
     placeholder?: string
     autocomplete?: string
     error?: string | null
   }>()

   // `useId()` returns an ID that is unique in the document. Hand-picked IDs
   // collide as soon as the same component appears twice on a page - and then
   // the <label> points at the wrong field.
   const inputId = useId()
   const errorId = useId()
   </script>

   <template>
     <div>
       <label :for="inputId" class="block text-sm font-medium">{{ label }}</label>
       <input
         :id="inputId"
         v-model="model"
         :type="type ?? 'text'"
         :placeholder="placeholder"
         :autocomplete="autocomplete"
         :aria-invalid="Boolean(error)"
         :aria-describedby="error ? errorId : undefined"
         class="mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 placeholder:text-slate-400 focus:ring-2 focus:ring-sky-600 focus:outline-none"
         :class="error ? 'ring-red-500' : 'ring-slate-300'"
       />
       <p v-if="error" :id="errorId" class="mt-1 text-sm text-red-600">{{ error }}</p>
     </div>
   </template>
   ```

5. **Lege `BaseTable` an.** Eine Komponente kann sogar Typparameter haben:

   <!-- example -->
   ```vue
   <script setup lang="ts" generic="T">
   defineProps<{ rows: readonly T[] }>()
   </script>
   ```

   Ob du so weit gehst oder dich mit einer Komponente mit einem Slot `#head` und einem freien Default-Slot
   begnügst, ist Geschmackssache. Der Snapshot macht Letzteres. In `src/components/base/BaseTable.vue`:

   **★ `src/components/base/BaseTable.vue`** — neue Datei
   <!-- from: tutorial/steps/16-base-components/src/components/base/BaseTable.vue -->
   ```vue
   <script setup lang="ts">
   /**
    * A thin frame around a <table>: it only takes care of borders, spacing, and
    * making the table scroll *within itself* on narrow screens instead of
    * widening the whole page.
    *
    * The content comes entirely through slots - the component knows nothing
    * about grades or trainees, and that's what makes it reusable.
    */
   </script>

   <template>
     <div class="-mx-5 overflow-x-auto px-5">
       <table class="w-full min-w-lg border-collapse text-left text-sm">
         <thead class="text-slate-500">
           <tr class="border-b border-slate-300">
             <slot name="head" />
           </tr>
         </thead>
         <tbody class="divide-y divide-slate-200">
           <slot />
         </tbody>
       </table>
     </div>
   </template>
   ```

6. **Baue `BaseDialog` auf dem nativen Element `<dialog>`** statt mit einer Bibliothek. Das Element bringt
   schon mit, was schwer richtig zu machen ist: Der Fokus bleibt im Dialog, die Escape-Taste schließt ihn,
   es gibt einen Hintergrund, und der Rest der Seite wird unbedienbar. Es bleibt, `showModal()` und `close()`
   mit einem `defineModel<boolean>()` zu verbinden, wie unter
   [Komponenten](../concepts/05-components.md#ein-modal-ohne-bibliothek-das-native-dialog) gezeigt. In `src/components/base/BaseDialog.vue`:

   **★ `src/components/base/BaseDialog.vue`** — neue Datei
   <!-- from: tutorial/steps/16-base-components/src/components/base/BaseDialog.vue -->
   ```vue
   <script setup lang="ts">
   import { useTemplateRef, watch } from 'vue'

   /**
    * A modal window built on the native <dialog> element.
    *
    * `showModal()` brings three things you'd otherwise rebuild by hand:
    *   - a focus trap (Tab stays inside the window)
    *   - Escape to close
    *   - the dimmed backdrop, styled through ::backdrop
    *
    * So no home-made overlay here: the browser has been able to do this for ages.
    */
   const open = defineModel<boolean>({ required: true })

   defineProps<{
     title: string
     description?: string
   }>()

   const dialog = useTemplateRef<HTMLDialogElement>('dialog')

   watch(open, (isOpen) => {
     const element = dialog.value
     if (element === null) return

     if (isOpen) {
       element.showModal()
     } else if (element.open) {
       // The `open` check prevents an endless loop: close() fires `close`, the
       // handler sets the model to false, which triggers this watcher again.
       element.close()
     }
   })
   </script>

   <template>
     <!--
       @close is not optional. Escape closes the window natively, without Vue
       noticing - without this handler the model would stay `true`, and a second
       click on the button would do nothing.

       @click.self closes on a click on the backdrop: the <dialog> itself fills
       the whole area, `.self` tells it apart from the content.

       `m-auto` is not optional either: browsers centre a modal <dialog> through
       `margin: auto`. Tailwind's preflight sets `margin: 0` on everything -
       without m-auto the window sticks to the top left corner.
     -->
     <dialog
       ref="dialog"
       class="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] rounded-lg bg-white p-0 shadow-xl backdrop:bg-black/60"
       :aria-label="title"
       @close="open = false"
       @click.self="open = false"
     >
       <header class="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
         <div class="min-w-0">
           <h2 class="text-base font-semibold">{{ title }}</h2>
           <p v-if="description" class="mt-0.5 text-sm text-slate-500">{{ description }}</p>
         </div>
         <button
           type="button"
           class="-mr-1 shrink-0 rounded-lg px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100"
           aria-label="Close"
           @click="open = false"
         >
           ×
         </button>
       </header>

       <!-- With many entries the content scrolls, not the page behind it. -->
       <div class="max-h-[60vh] overflow-y-auto p-5">
         <slot />
       </div>
     </dialog>
   </template>
   ```

   **Probier's aus:** Sobald der Anmeldebildschirm den Dialog verwendet (Schritt 8), öffne ihn, drücke
   mehrmals <kbd>Tab</kbd> und dann <kbd>Esc</kbd>. Der Fokus verlässt den Dialog nie, und Escape schließt
   ihn. Dafür hast du keine einzige Zeile Code geschrieben.

7. **Lege `BaseBadge` an** mit einem `tone` von `success`, `warning` oder `neutral` und verschiebe
   **`EmptyState`** aus `components/`, wo [Kapitel 13](13-trainee-dashboard.md) es gelassen hat, nach
   `components/base/`. Dorthin gehört es, seit es an mehr als einer Stelle verwendet wird. In `src/components/base/BaseBadge.vue`:

   **★ `src/components/base/BaseBadge.vue`** — neue Datei
   <!-- from: tutorial/steps/16-base-components/src/components/base/BaseBadge.vue -->
   ```vue
   <script setup lang="ts">
   type Tone = 'neutral' | 'success' | 'warning'

   const { tone = 'neutral' } = defineProps<{ tone?: Tone }>()

   const TONE_CLASSES: Record<Tone, string> = {
     neutral: 'bg-slate-100 text-slate-600',
     success: 'bg-emerald-50 text-emerald-700',
     warning: 'bg-amber-50 text-amber-700',
   }
   </script>

   <template>
     <span
       class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
       :class="TONE_CLASSES[tone]"
     >
       <slot />
     </span>
   </template>
   ```

   Die verschobene Datei `src/components/base/EmptyState.vue` hat denselben Inhalt wie vorher. Verschiebe sie mit deinem Editor und prüfe, ob sie übereinstimmt:

   **★ `src/components/base/EmptyState.vue`** — neue Datei
   <!-- from: tutorial/steps/16-base-components/src/components/base/EmptyState.vue -->
   ```vue
   <script setup lang="ts">
   defineProps<{
     title: string
     description?: string
   }>()
   </script>

   <template>
     <div class="px-4 py-12 text-center">
       <p class="text-sm font-medium text-slate-800">{{ title }}</p>
       <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-slate-500">
         {{ description }}
       </p>
       <!-- Room for an action, e.g. a link back. Empty if nobody fills it. -->
       <div class="mt-4">
         <slot />
       </div>
     </div>
   </template>
   ```

8. **Baue die Views um, eine nach der anderen.** Beginne mit `NotFoundView`, dann die Fächerliste, wo der
   Fortschritt zu einem `BaseBadge` mit Text **und** Farbe wird. Im Bewertungsformular wandern die vier
   Buttons in den Slot `#header` der Karte, und die Liste der Lernenden wird zu einer `BaseTable`. Mach
   weiter mit dem Dashboard, dem Vergleich und dem Anmeldebildschirm, wo die Liste der Zugänge aus der
   Karte in einen `BaseDialog` umzieht. Der Abmelde-Button in `AppNav` wird zu einem
   `BaseButton variant="ghost"`.

   Klicke jede View durch, nachdem du sie umgebaut hast. Lässt sich eine View nicht sauber umbauen, ist
   meist die Basiskomponente zu eng entworfen, und die View ist nicht schuld.

   Die Änderungen, Datei für Datei. Die `NotFoundView`:

   **✎ `src/views/NotFoundView.vue`** — geändert
   <!-- from: tutorial/steps/16-base-components/src/views/NotFoundView.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterLink } from 'vue-router'
   import BaseCard from '@/components/base/BaseCard.vue'
   import EmptyState from '@/components/base/EmptyState.vue'
   </script>

   <template>
     <BaseCard>
       <EmptyState title="Page not found" description="There is nothing at this address.">
         <RouterLink :to="{ name: 'home' }" class="text-sm font-medium text-sky-700 hover:underline">
           Go to start
         </RouterLink>
       </EmptyState>
     </BaseCard>
   </template>
   ```

   Die Fächerliste:

   **✎ `src/views/lecturer/SubjectListView.vue`** — geändert
   <!-- from: tutorial/steps/16-base-components/src/views/lecturer/SubjectListView.vue -->
   ```vue
   import { subjectsOf } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { average, formatAverage } from '@/lib/grades'
   import BaseBadge from '@/components/base/BaseBadge.vue'
   import BaseCard from '@/components/base/BaseCard.vue'
   import BaseTable from '@/components/base/BaseTable.vue'
   …
           :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
         />
         <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
       </div>

       <BaseCard :title="`${academy.subjectLabel}s`" subtitle="Pick one to record assessments.">
         <BaseTable>
           <template #head>
             <th class="py-2 pr-4 font-medium">{{ academy.subjectLabel }}</th>
             <th class="py-2 pr-4 font-medium">Semester</th>
             <th class="py-2 pr-4 font-medium">Progress</th>
             <th class="py-2 pr-4 text-right font-medium">Ø</th>
             <th class="py-2"><span class="sr-only">Action</span></th>
           </template>

           <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
   …
               <div class="text-xs text-slate-500">
                 {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
               </div>
             </td>
             <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
             <td class="py-3 pr-4">
               <!-- Text plus color: the state must never be told by color alone. -->
               <BaseBadge :tone="row.isComplete ? 'success' : 'warning'">
                 {{ row.graded }} / {{ studentCount }}
               </BaseBadge>
             </td>
   …
                 class="font-medium text-sky-700 hover:underline"
               >
                 {{ row.isComplete ? 'Edit' : 'Assess' }}
               </RouterLink>
             </td>
           </tr>
         </BaseTable>
       </BaseCard>
     </div>
   ```

   Das Bewertungsformular:

   **✎ `src/views/lecturer/GradeEntryView.vue`** — geändert
   <!-- from: tutorial/steps/16-base-components/src/views/lecturer/GradeEntryView.vue -->
   ```vue
   import { formatAverage } from '@/lib/grades'
   import { GRADES, type Grade, type StudentId } from '@/types/domain'
   import { useGradeStats } from '@/composables/useGradeStats'
   import { useRandomGrades } from '@/composables/useRandomGrades'
   import BaseBadge from '@/components/base/BaseBadge.vue'
   import BaseButton from '@/components/base/BaseButton.vue'
   import BaseCard from '@/components/base/BaseCard.vue'
   import BaseTable from '@/components/base/BaseTable.vue'
   import EmptyState from '@/components/base/EmptyState.vue'
   …
   onBeforeRouteLeave(confirmDiscard)
   onBeforeRouteUpdate(confirmDiscard)
   </script>

   <template>
     <BaseCard v-if="subject === undefined">
       <EmptyState
         title="Subject not found"
         :description="`There is nothing here with the ID «${subjectId}».`"
       >
         <RouterLink
           :to="{ name: 'lecturer-subjects' }"
           class="text-sm font-medium text-sky-700 hover:underline"
         >
           Back to the overview
         </RouterLink>
       </EmptyState>
     </BaseCard>
   …
         <RouterLink
           :to="{ name: 'lecturer-subjects' }"
           class="text-sm text-slate-500 hover:underline"
         >
           ← All {{ academy?.subjectLabel ?? 'subject' }}s
         </RouterLink>
   …
           label="Passed"
           :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
         />
       </div>

       <BaseCard
         title="Record grades"
         subtitle="Values from 1 to 5. An empty field = not assessed yet."
       >
         <template #header>
           <div class="flex flex-wrap gap-2">
             <BaseButton variant="secondary" @click="fillRandom">Fill at random</BaseButton>
             <BaseButton variant="ghost" @click="clearAll">Clear</BaseButton>
             <BaseButton variant="ghost" :disabled="!isDirty" @click="loadDraft">Discard</BaseButton>
             <BaseButton :disabled="!isDirty" @click="save">Save</BaseButton>
           </div>
         </template>

         <p v-if="isDirty" class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
           Unsaved changes.
         </p>
         <p
           v-else-if="savedAt"
           class="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
         >
           Saved at {{ savedAt.toLocaleTimeString() }}.
         </p>

         <BaseTable>
           <template #head>
             <th class="py-2 pr-4 font-medium">{{ academy?.studentLabel ?? 'Trainee' }}</th>
             <th class="py-2 pr-4 font-medium">Matriculation no.</th>
             <th class="py-2 text-right font-medium">Grade</th>
           </template>

           <tr v-for="student in roster" :key="student.id">
             <td class="py-2 pr-4">{{ student.lastName }}, {{ student.firstName }}</td>
             <td class="py-2 pr-4 text-slate-500 tabular-nums">{{ student.matriculationNumber }}</td>
             <td class="py-2 text-right">
               <!--
                 `v-model` written out in its two halves. The reason is the type:
                 draft[id] may be `undefined` according to TypeScript
                 (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`.
                 With the two halves the value can be normalised on the way in.
               -->
               <GradeInput
                 :model-value="draft[student.id] ?? null"
                 :label="`Assessment for ${student.firstName} ${student.lastName}`"
                 @update:model-value="(value) => (draft[student.id] = value)"
               />
             </td>
           </tr>
         </BaseTable>

         <div class="mt-4 flex flex-wrap gap-2">
           <BaseBadge v-for="grade in GRADES" :key="grade">
             {{ grade }}: {{ stats.distribution.value[grade] }}×
           </BaseBadge>
         </div>
       </BaseCard>
     </div>
   ```

   Das Dashboard:

   **✎ `src/views/student/DashboardView.vue`** — geändert
   <!-- from: tutorial/steps/16-base-components/src/views/student/DashboardView.vue -->
   ```vue
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { useGradeStats } from '@/composables/useGradeStats'
   import { formatAverage, gradeLabel } from '@/lib/grades'
   import BaseCard from '@/components/base/BaseCard.vue'
   import BaseTable from '@/components/base/BaseTable.vue'
   import EmptyState from '@/components/base/EmptyState.vue'
   …
           label="Passed"
           :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
         />
       </div>

       <BaseCard
         title="My assessments"
         :subtitle="`Pick one to compare yourself with the other ${academy?.studentPlural ?? 'trainees'}.`"
       >
   …
           title="No assessments yet"
           :description="`Once your ${academy?.lecturerLabel ?? 'instructor'} records something, it shows up here.`"
         />

         <BaseTable v-else>
           <template #head>
             <th class="py-2 pr-4 font-medium">{{ academy?.subjectLabel }}</th>
             <th class="py-2 pr-4 font-medium">Semester</th>
             <th class="py-2 pr-4 font-medium">Grade</th>
             <th class="py-2 pr-4 font-medium">Rating</th>
             <th class="py-2"><span class="sr-only">Action</span></th>
           </template>

           <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
             <td class="py-3 pr-4">
               <div class="font-medium">{{ row.subject.name }}</div>
               <div class="text-xs text-slate-500">
                 {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
               </div>
             </td>
             <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
             <td class="py-3 pr-4"><GradeBadge :grade="row.grade" /></td>
             <td class="py-3 pr-4 text-slate-500">
               {{
                 row.grade === null ? 'not assessed yet' : gradeLabel(row.grade, academy?.gradeLabels)
               }}
             </td>
             <td class="py-3 text-right">
               <RouterLink
                 :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
                 class="font-medium text-sky-700 hover:underline"
               >
                 Compare
               </RouterLink>
             </td>
           </tr>
         </BaseTable>
       </BaseCard>
     </div>
   ```

   Der Vergleich:

   **✎ `src/views/student/SubjectMirrorView.vue`** — geändert
   <!-- from: tutorial/steps/16-base-components/src/views/student/SubjectMirrorView.vue -->
   ```vue
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { useGradeStats } from '@/composables/useGradeStats'
   import { formatAverage, gradeLabel } from '@/lib/grades'
   import BaseCard from '@/components/base/BaseCard.vue'
   import EmptyState from '@/components/base/EmptyState.vue'
   …
     const better = classGrades.value.filter((grade) => grade !== null && grade < own).length
     return { position: better + 1, of: stats.count.value }
   })
   </script>

   <template>
     <BaseCard v-if="subject === undefined">
   …
           class="text-sm font-medium text-sky-700 hover:underline"
         >
           To my assessments
         </RouterLink>
       </EmptyState>
     </BaseCard>
   …
         <p class="text-sm text-slate-500">
           {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
         </p>
       </div>

       <div class="grid gap-4 sm:grid-cols-4">
         <div class="rounded-lg bg-white p-4 ring-1 ring-slate-200">
   …
           :value="rank === null ? '–' : `${rank.position} of ${rank.of}`"
           hint="shared on equal grades"
         />
       </div>

       <BaseCard
         title="Comparison"
         :subtitle="`Distribution of all assessments among the ${academy?.studentPlural ?? 'trainees'} – anonymous.`"
       >
   …
           v-else
           :distribution="stats.distribution.value"
           :own-grade="ownGrade"
         />
       </BaseCard>
     </div>
   ```

   Der Anmeldebildschirm:

   **✎ `src/views/LoginView.vue`** — geändert
   <!-- from: tutorial/steps/16-base-components/src/views/LoginView.vue -->
   ```vue
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { homeRouteFor } from '@/router'
   import type { AcademyId } from '@/types/domain'
   import BaseButton from '@/components/base/BaseButton.vue'
   import BaseCard from '@/components/base/BaseCard.vue'
   import BaseDialog from '@/components/base/BaseDialog.vue'
   import BaseInput from '@/components/base/BaseInput.vue'
   …
         <div class="grid gap-3 sm:grid-cols-2">
           <label
             v-for="academy in academies.all()"
             :key="academy.id"
             class="flex cursor-pointer flex-col rounded-lg bg-white p-4"
             :class="
               selectedAcademyId === academy.id
                 ? 'ring-2 ring-sky-600'
                 : 'ring-1 ring-slate-200 hover:bg-slate-50'
   …
             <span class="font-medium">{{ academy.name }}</span>
             <span class="mt-0.5 text-xs text-slate-500 italic">“{{ academy.motto }}”</span>
           </label>
         </div>
       </fieldset>

       <div class="mx-auto max-w-md">
         <BaseCard title="Sign in" subtitle="Username and password are both the last name.">
           <!--
             A real <form> with @submit.prevent instead of a button with @click:
             only then does Enter in a field work, and password managers
             recognise it.
           -->
           <form class="space-y-4" @submit.prevent="handleSubmit">
             <BaseInput
               v-model="username"
               label="Username"
               autocomplete="username"
               placeholder="e.g. yoda"
               @update:model-value="auth.clearError()"
             />
             <BaseInput
               v-model="password"
               label="Password"
               type="password"
               autocomplete="current-password"
               :error="error"
             />
             <BaseButton type="submit" block>Sign in</BaseButton>
           </form>

           <div class="mt-4 border-t border-slate-200 pt-4">
             <BaseButton variant="secondary" block @click="accountsOpen = true">
               Show accounts of {{ selectedAcademy.shortName }}
             </BaseButton>
           </div>
         </BaseCard>
   ```

   **✎ `src/views/LoginView.vue`**
   <!-- from: tutorial/steps/16-base-components/src/views/LoginView.vue -->
   ```vue
             <BaseButton variant="secondary" block @click="accountsOpen = true">
               Show accounts of {{ selectedAcademy.shortName }}
             </BaseButton>
           </div>
         </BaseCard>

         <p class="mt-6 text-center text-xs text-slate-500">
           All assessments live in this browser only.
           <button type="button" class="underline hover:text-slate-800" @click="resetData">
             Reset demo data
           </button>
         </p>
       </div>

       <BaseDialog
         v-model="accountsOpen"
         :title="`Accounts — ${selectedAcademy.name}`"
         description="Picking one fills in username and password. Both are the last name, lowercased."
       >
         <ul class="divide-y divide-slate-200">
           <li v-for="entry in accounts" :key="entry.id">
             <button
               type="button"
               class="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:text-sky-700"
               @click="pickLogin(entry.login)"
             >
               <span class="min-w-0 truncate" :class="entry.isLecturer && 'font-medium'">
                 {{
                   entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
                 }}
               </span>
               <code class="shrink-0 font-mono text-xs text-slate-500">{{ entry.login }}</code>
             </button>
           </li>
         </ul>
       </BaseDialog>
     </div>
   ```

   Und die Navigation:

   **✎ `src/components/AppNav.vue`** — geändert
   <!-- from: tutorial/steps/16-base-components/src/components/AppNav.vue -->
   ```vue
   <script setup lang="ts">
   import { storeToRefs } from 'pinia'
   import { RouterLink } from 'vue-router'
   import { signOut } from '@/router'
   import { useAuthStore } from '@/stores/auth'
   import BaseButton from '@/components/base/BaseButton.vue'
   …
         <!-- One link per role. `active-class` applies while the route matches. -->
         <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
           <RouterLink
             :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
             class="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100"
   …
           <span class="text-sm text-slate-500">
             Hello {{ currentUser.firstName }}
             <span v-if="academy" class="text-slate-400">· {{ academy.shortName }}</span>
           </span>
           <BaseButton variant="ghost" @click="signOut">Sign out</BaseButton>
         </div>
   ```

### Feinschliff

Die Basiskomponenten wechseln von `border` zu `ring-1 ring-slate-200`. Ein Ring wird als Schatten
gezeichnet und nimmt im Layout keinen Platz ein, eine Karte mit Ring und eine ohne fluchten also exakt.
Zwei Varianten in `BaseDialog` sind wissenswert. `backdrop:bg-black/60` gestaltet das Pseudoelement
`::backdrop` des Dialogs, und `/60` legt dessen Deckkraft fest. In `BaseTable` sorgt `overflow-x-auto`
zusammen mit `min-w-lg` dafür, dass eine breite Tabelle auf dem Handy innerhalb ihrer Karte scrollt, statt
die ganze Seite zu dehnen.

## Was noch vereinfacht ist

Die Views sind aufgeräumter, diese Punkte bleiben.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Farben und Abstände sind noch einzelne Werte. | Design-Tokens sind das nächste Kapitel. | [Kapitel 17](17-tailwind-layout.md) |
| `BaseDialog` hat keine Tests. | Tests bekommen ein eigenes Kapitel. | [Kapitel 19](19-tests-vitest.md) |

## Review

Bevor du weitermachst, prüfe, ob dein Projekt diese Punkte erfüllt.

- [ ] `components/base/` enthält nur Komponenten, die **mindestens zweimal** verwendet werden oder echte
      Komplexität verbergen, wie `BaseDialog`.
- [ ] Keine View enthält mehr ein nacktes `<table>`, und jeder gewöhnliche Button ist ein `BaseButton`.
      Einträge in einer Liste und Links in einem Satz dürfen schlichte `<button>`-Elemente bleiben.
- [ ] `<BaseButton disabled>` ist wirklich deaktiviert, obwohl du `disabled` nie als Prop deklariert hast.
- [ ] Der Dialog schließt mit Escape, hält den Fokus innen, solange er offen ist, und gibt ihn an das
      Element zurück, das ihn geöffnet hat.
- [ ] Jedes `BaseInput` hat ein verbundenes `<label>`, was du in der Barrierefreiheitsansicht prüfen
      kannst.
- [ ] `npm run type-check` und `npm run lint` laufen ohne Fehler durch.
- [ ] `BaseButton` sieht in jeder Variante anders aus.
- [ ] `v-model` auf `BaseInput` funktioniert in beide Richtungen, und bei zweien auf einer Seite
      fokussiert ein Klick auf das Label das richtige Feld.
- [ ] Eine `BaseCard` ohne Titel und `header`-Slot zeigt keinen leeren Kartenkopf.
- [ ] `BaseDialog` öffnet sich zentriert und lässt sich nach Escape erneut öffnen.

## Commit

Die App verhält sich wie zuvor und lässt sich viel leichter ändern. Sichere diesen Stand.

```bash
git add -A && git commit -m "refactor: recurring markup into base components"
```

## Zum Nachlesen

- [Konzepte: Komponenten](../concepts/05-components.md) behandelt Slots, durchfallende Attribute und
  generische Komponenten.
- [`tutorial/steps/16-base-components/src/components/base/`](../../steps/16-base-components/src/components/base/)
  enthält alle sieben Komponenten.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/16-base-components/`](../../steps/16-base-components/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 16
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/16-base-components
```

**14 neu oder geändert, 1 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    base/
      BaseBadge.vue ..............      ★ neu
      BaseButton.vue .............      ★ neu
      BaseCard.vue ...............      ★ neu
      BaseDialog.vue .............      ★ neu
      BaseInput.vue ..............      ★ neu
      BaseTable.vue ..............      ★ neu
      EmptyState.vue .............      ★ neu
    AppNav.vue ................... ✎ geändert
    GradeBadge.vue
    GradeDistributionChart.vue
    GradeInput.vue
    StatTile.vue
  composables/
    useGradeStats.ts
    useLocalStorage.ts
    useRandomGrades.ts
  data/
    academies.ts
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    collection.ts
    grades.ts
    strings.ts
  router/
    index.ts
  stores/
    auth.ts
    grades.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue ......... ✎ geändert
      SubjectListView.vue ........ ✎ geändert
    student/
      DashboardView.vue .......... ✎ geändert
      SubjectMirrorView.vue ...... ✎ geändert
    LoginView.vue ................ ✎ geändert
    NotFoundView.vue ............. ✎ geändert
  App.vue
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

**Gelöscht:** `src/components/EmptyState.vue`

<details><summary><code>src/components/base/BaseBadge.vue</code> — neu</summary>

```vue
<script setup lang="ts">
type Tone = 'neutral' | 'success' | 'warning'

const { tone = 'neutral' } = defineProps<{ tone?: Tone }>()

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-600',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
    :class="TONE_CLASSES[tone]"
  >
    <slot />
  </span>
</template>
```

</details>

<details><summary><code>src/components/base/BaseButton.vue</code> — neu</summary>

```vue
<script setup lang="ts">
/**
 * A button with a few fixed variants.
 *
 * The point of a base component like this: the design decisions (colors,
 * spacing, focus ring) live here exactly once, not 40 times as a chain of
 * utility classes in the views.
 *
 * Anything not declared as a prop (`disabled`, `aria-*`, `@click`, ...) falls through to
 * the root element on its own - "attribute fallthrough".
 */
type Variant = 'primary' | 'secondary' | 'ghost'

const {
  variant = 'primary',
  type = 'button',
  block = false,
} = defineProps<{
  variant?: Variant
  type?: 'button' | 'submit' | 'reset'
  block?: boolean
}>()

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: 'bg-slate-800 text-white shadow-sm hover:bg-slate-700',
  secondary: 'bg-white text-slate-900 ring-1 ring-slate-300 hover:bg-slate-100',
  ghost: 'text-slate-600 hover:bg-slate-100',
}
</script>

<template>
  <button
    :type="type"
    class="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
    :class="[VARIANT_CLASSES[variant], block && 'w-full']"
  >
    <!-- The default slot makes the button universal: text, icon + text, anything. -->
    <slot />
  </button>
</template>
```

</details>

<details><summary><code>src/components/base/BaseCard.vue</code> — neu</summary>

```vue
<script setup lang="ts">
defineProps<{
  title?: string
  subtitle?: string
}>()
</script>

<template>
  <section class="rounded-lg bg-white ring-1 ring-slate-200">
    <!--
      Check `$slots.header` so the header disappears entirely when nobody
      fills it - otherwise an empty box with a border would stay behind.
    -->
    <header
      v-if="title || $slots.header"
      class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4"
    >
      <div>
        <h2 v-if="title" class="text-base font-semibold">{{ title }}</h2>
        <p v-if="subtitle" class="mt-0.5 text-sm text-slate-500">{{ subtitle }}</p>
      </div>
      <!-- A named slot: room for buttons at the top right of the card. -->
      <slot name="header" />
    </header>

    <div class="p-5">
      <slot />
    </div>
  </section>
</template>
```

</details>

<details><summary><code>src/components/base/BaseDialog.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'

/**
 * A modal window built on the native <dialog> element.
 *
 * `showModal()` brings three things you'd otherwise rebuild by hand:
 *   - a focus trap (Tab stays inside the window)
 *   - Escape to close
 *   - the dimmed backdrop, styled through ::backdrop
 *
 * So no home-made overlay here: the browser has been able to do this for ages.
 */
const open = defineModel<boolean>({ required: true })

defineProps<{
  title: string
  description?: string
}>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')

watch(open, (isOpen) => {
  const element = dialog.value
  if (element === null) return

  if (isOpen) {
    element.showModal()
  } else if (element.open) {
    // The `open` check prevents an endless loop: close() fires `close`, the
    // handler sets the model to false, which triggers this watcher again.
    element.close()
  }
})
</script>

<template>
  <!--
    @close is not optional. Escape closes the window natively, without Vue
    noticing - without this handler the model would stay `true`, and a second
    click on the button would do nothing.

    @click.self closes on a click on the backdrop: the <dialog> itself fills
    the whole area, `.self` tells it apart from the content.

    `m-auto` is not optional either: browsers centre a modal <dialog> through
    `margin: auto`. Tailwind's preflight sets `margin: 0` on everything -
    without m-auto the window sticks to the top left corner.
  -->
  <dialog
    ref="dialog"
    class="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] rounded-lg bg-white p-0 shadow-xl backdrop:bg-black/60"
    :aria-label="title"
    @close="open = false"
    @click.self="open = false"
  >
    <header class="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
      <div class="min-w-0">
        <h2 class="text-base font-semibold">{{ title }}</h2>
        <p v-if="description" class="mt-0.5 text-sm text-slate-500">{{ description }}</p>
      </div>
      <button
        type="button"
        class="-mr-1 shrink-0 rounded-lg px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100"
        aria-label="Close"
        @click="open = false"
      >
        ×
      </button>
    </header>

    <!-- With many entries the content scrolls, not the page behind it. -->
    <div class="max-h-[60vh] overflow-y-auto p-5">
      <slot />
    </div>
  </dialog>
</template>
```

</details>

<details><summary><code>src/components/base/BaseInput.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { useId } from 'vue'

/**
 * A text field with a label and an error message.
 *
 * `defineModel()` is the short form of "prop `modelValue` + event
 * `update:modelValue`". That makes `v-model` work on this component just like
 * on a native <input>.
 */
const model = defineModel<string>({ required: true })

defineProps<{
  label: string
  type?: 'text' | 'password'
  placeholder?: string
  autocomplete?: string
  error?: string | null
}>()

// `useId()` returns an ID that is unique in the document. Hand-picked IDs
// collide as soon as the same component appears twice on a page - and then
// the <label> points at the wrong field.
const inputId = useId()
const errorId = useId()
</script>

<template>
  <div>
    <label :for="inputId" class="block text-sm font-medium">{{ label }}</label>
    <input
      :id="inputId"
      v-model="model"
      :type="type ?? 'text'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? errorId : undefined"
      class="mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 placeholder:text-slate-400 focus:ring-2 focus:ring-sky-600 focus:outline-none"
      :class="error ? 'ring-red-500' : 'ring-slate-300'"
    />
    <p v-if="error" :id="errorId" class="mt-1 text-sm text-red-600">{{ error }}</p>
  </div>
</template>
```

</details>

<details><summary><code>src/components/base/BaseTable.vue</code> — neu</summary>

```vue
<script setup lang="ts">
/**
 * A thin frame around a <table>: it only takes care of borders, spacing, and
 * making the table scroll *within itself* on narrow screens instead of
 * widening the whole page.
 *
 * The content comes entirely through slots - the component knows nothing
 * about grades or trainees, and that's what makes it reusable.
 */
</script>

<template>
  <div class="-mx-5 overflow-x-auto px-5">
    <table class="w-full min-w-lg border-collapse text-left text-sm">
      <thead class="text-slate-500">
        <tr class="border-b border-slate-300">
          <slot name="head" />
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-200">
        <slot />
      </tbody>
    </table>
  </div>
</template>
```

</details>

<details><summary><code>src/components/base/EmptyState.vue</code> — neu</summary>

```vue
<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="px-4 py-12 text-center">
    <p class="text-sm font-medium text-slate-800">{{ title }}</p>
    <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-slate-500">
      {{ description }}
    </p>
    <!-- Room for an action, e.g. a link back. Empty if nobody fills it. -->
    <div class="mt-4">
      <slot />
    </div>
  </div>
</template>
```

</details>

<details open><summary><code>src/components/AppNav.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { storeToRefs } from 'pinia'
 import { RouterLink } from 'vue-router'
 import { signOut } from '@/router'
 import { useAuthStore } from '@/stores/auth'
+import BaseButton from '@/components/base/BaseButton.vue'
 
 const auth = useAuthStore()
 
 // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
 // the value once, and the navigation would never update.
 const { currentUser, academy, isLecturer } = storeToRefs(auth)
 </script>
 
 <template>
   <header class="border-b border-slate-200 bg-white">
     <div class="mx-auto flex max-w-3xl items-center gap-6 px-8 py-3">
       <RouterLink :to="{ name: 'home' }" class="font-semibold text-slate-800">
         Galactic Gradebook
       </RouterLink>
 
       <!-- One link per role. `active-class` applies while the route matches. -->
       <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
         <RouterLink
           :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
-          class="rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100"
+          class="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100"
           active-class="bg-slate-100 font-medium text-slate-900"
         >
           {{ isLecturer ? `${academy?.subjectLabel ?? 'Subject'}s` : 'My assessments' }}
         </RouterLink>
       </nav>
 
       <div v-if="currentUser" class="ml-auto flex items-center gap-3">
         <span class="text-sm text-slate-500">
           Hello {{ currentUser.firstName }}
           <span v-if="academy" class="text-slate-400">· {{ academy.shortName }}</span>
         </span>
-        <button
-          type="button"
-          class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
-          @click="signOut"
-        >
-          Sign out
-        </button>
+        <BaseButton variant="ghost" @click="signOut">Sign out</BaseButton>
       </div>
     </div>
   </header>
 </template>
```

</details>

<details open><summary><code>src/views/lecturer/GradeEntryView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed, ref, watch } from 'vue'
 import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { studentsOf, subjects } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { formatAverage } from '@/lib/grades'
 import { GRADES, type Grade, type StudentId } from '@/types/domain'
 import { useGradeStats } from '@/composables/useGradeStats'
 import { useRandomGrades } from '@/composables/useRandomGrades'
+import BaseBadge from '@/components/base/BaseBadge.vue'
+import BaseButton from '@/components/base/BaseButton.vue'
+import BaseCard from '@/components/base/BaseCard.vue'
+import BaseTable from '@/components/base/BaseTable.vue'
+import EmptyState from '@/components/base/EmptyState.vue'
 import GradeInput from '@/components/GradeInput.vue'
 import StatTile from '@/components/StatTile.vue'
 
 // Comes from the route (`props: true` in the router).
 const props = defineProps<{ subjectId: string }>()
 
 const auth = useAuthStore()
 const { academy } = storeToRefs(auth)
 const gradesStore = useGradesStore()
 const { randomGradesFor } = useRandomGrades()
 
 /**
  * The subject - but only if it belongs to your own academy.
  *
  * `subjects.byId` finds ANY subject, a foreign academy's too. The subjectId
  * comes from the URL and is freely chosen; without this check a recruit could
  * open the Sith comparison through the address bar. A foreign subject is
  * therefore treated like one that doesn't exist.
  */
 const subject = computed(() => {
   const found = subjects.byId(props.subjectId)
   if (found === undefined || academy.value === null) return undefined
   return found.academyId === academy.value.id ? found : undefined
 })
 
 /**
  * The trainees of THIS subject - those of the academy it belongs to. A
  * `computed`, not a constant array as before: the list depends on the subject.
  */
 const roster = computed(() =>
   subject.value === undefined ? [] : studentsOf(subject.value.academyId),
 )
 
 /**
  * The draft is a LOCAL copy, not store state. Typing changes only the draft;
  * "Save" writes it into the store in one go.
  */
 const draft = ref<Record<StudentId, Grade | null>>({})
 const savedAt = ref<Date | null>(null)
 
 function loadDraft() {
   draft.value = gradesStore.gradeMapForSubject(props.subjectId)
   savedAt.value = null
 }
 
 // `immediate: true` runs the watcher once right away - so the draft is filled
 // on the first render. Without the watcher, switching from f02 to f03 would
 // keep the old draft: the route changes, but Vue reuses the component.
 watch(() => props.subjectId, loadDraft, { immediate: true })
 
 /** Grades in roster order - the input for the metrics. */
 const draftGrades = computed(() => roster.value.map((student) => draft.value[student.id] ?? null))
 
 // The metrics follow the DRAFT, not the store: they update as you type.
 const stats = useGradeStats(draftGrades)
 
 /** Does the draft differ from the saved state? Derived, never maintained. */
 const isDirty = computed(() =>
   roster.value.some(
     (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
   ),
 )
 
 function fillRandom() {
   // One new object instead of ten single assignments: one assignment, one
   // render. And it fills the draft, not the store - you see the result first.
   draft.value = randomGradesFor(roster.value.map((student) => student.id))
 }
 
 function clearAll() {
   draft.value = Object.fromEntries(roster.value.map((student) => [student.id, null]))
 }
 
 function save() {
   gradesStore.saveSubject(props.subjectId, draft.value)
   savedAt.value = new Date()
 }
 
 /**
  * Protection against losing data by accident. These guards are attached to
  * *this component* - they disappear along with it. Two of them, because the
  * draft can get lost in two ways: leaving the view, or staying in it while the
  * URL switches to another subject (the browser history can do that).
  */
 function confirmDiscard() {
   if (!isDirty.value) return true
   return window.confirm('There are unsaved assessments. Leave the page anyway?')
 }
 
 onBeforeRouteLeave(confirmDiscard)
 onBeforeRouteUpdate(confirmDiscard)
 </script>
 
 <template>
-  <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white p-8">
-    <p class="font-medium">Subject not found</p>
-    <p class="mt-1 text-sm text-slate-500">There is nothing here with the ID «{{ subjectId }}».</p>
-    <RouterLink
-      :to="{ name: 'lecturer-subjects' }"
-      class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
+  <BaseCard v-if="subject === undefined">
+    <EmptyState
+      title="Subject not found"
+      :description="`There is nothing here with the ID «${subjectId}».`"
     >
-      Back to the overview
-    </RouterLink>
-  </div>
+      <RouterLink
+        :to="{ name: 'lecturer-subjects' }"
+        class="text-sm font-medium text-sky-700 hover:underline"
+      >
+        Back to the overview
+      </RouterLink>
+    </EmptyState>
+  </BaseCard>
 
   <div v-else class="space-y-6">
     <div>
       <RouterLink
         :to="{ name: 'lecturer-subjects' }"
         class="text-sm text-slate-500 hover:underline"
       >
-        ← All subjects
+        ← All {{ academy?.subjectLabel ?? 'subject' }}s
       </RouterLink>
       <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
       <p class="text-sm text-slate-500">
         {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
       </p>
     </div>
 
     <div class="grid gap-4 sm:grid-cols-3">
       <StatTile label="Assessed" :value="`${stats.count.value} / ${stats.total.value}`" />
       <StatTile label="Average" :value="formatAverage(stats.average.value)" />
       <StatTile
         label="Passed"
         :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
       />
     </div>
 
-    <div class="flex flex-wrap items-center gap-2">
-      <button
-        type="button"
-        class="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
-        @click="fillRandom"
-      >
-        Fill at random
-      </button>
-      <button
-        type="button"
-        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
-        @click="clearAll"
-      >
-        Clear
-      </button>
-      <button
-        type="button"
-        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200 disabled:opacity-50"
-        :disabled="!isDirty"
-        @click="loadDraft"
-      >
-        Discard
-      </button>
-      <button
-        type="button"
-        class="rounded bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
-        :disabled="!isDirty"
-        @click="save"
+    <BaseCard
+      title="Record grades"
+      subtitle="Values from 1 to 5. An empty field = not assessed yet."
+    >
+      <template #header>
+        <div class="flex flex-wrap gap-2">
+          <BaseButton variant="secondary" @click="fillRandom">Fill at random</BaseButton>
+          <BaseButton variant="ghost" @click="clearAll">Clear</BaseButton>
+          <BaseButton variant="ghost" :disabled="!isDirty" @click="loadDraft">Discard</BaseButton>
+          <BaseButton :disabled="!isDirty" @click="save">Save</BaseButton>
+        </div>
+      </template>
+
+      <p v-if="isDirty" class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
+        Unsaved changes.
+      </p>
+      <p
+        v-else-if="savedAt"
+        class="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
       >
-        Save
-      </button>
-    </div>
+        Saved at {{ savedAt.toLocaleTimeString() }}.
+      </p>
 
-    <p v-if="isDirty" class="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
-      Unsaved changes.
-    </p>
-    <p v-else-if="savedAt" class="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
-      Saved at {{ savedAt.toLocaleTimeString() }}.
-    </p>
+      <BaseTable>
+        <template #head>
+          <th class="py-2 pr-4 font-medium">{{ academy?.studentLabel ?? 'Trainee' }}</th>
+          <th class="py-2 pr-4 font-medium">Matriculation no.</th>
+          <th class="py-2 text-right font-medium">Grade</th>
+        </template>
 
-    <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
-      <li
-        v-for="student in roster"
-        :key="student.id"
-        class="flex items-center justify-between px-4 py-2"
-      >
-        <span>
-          {{ student.lastName }}, {{ student.firstName }}
-          <span class="ml-2 text-xs text-slate-400 tabular-nums">
-            {{ student.matriculationNumber }}
-          </span>
-        </span>
-        <!--
-          `v-model` written out in its two halves. The reason is the type:
-          draft[id] may be `undefined` according to TypeScript
-          (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`. With
-          the two halves the value can be normalised on the way in. v-model is
-          exactly this shorthand.
-        -->
-        <GradeInput
-          :model-value="draft[student.id] ?? null"
-          :label="`Assessment for ${student.firstName} ${student.lastName}`"
-          @update:model-value="(value) => (draft[student.id] = value)"
-        />
-      </li>
-    </ul>
+        <tr v-for="student in roster" :key="student.id">
+          <td class="py-2 pr-4">{{ student.lastName }}, {{ student.firstName }}</td>
+          <td class="py-2 pr-4 text-slate-500 tabular-nums">{{ student.matriculationNumber }}</td>
+          <td class="py-2 text-right">
+            <!--
+              `v-model` written out in its two halves. The reason is the type:
+              draft[id] may be `undefined` according to TypeScript
+              (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`.
+              With the two halves the value can be normalised on the way in.
+            -->
+            <GradeInput
+              :model-value="draft[student.id] ?? null"
+              :label="`Assessment for ${student.firstName} ${student.lastName}`"
+              @update:model-value="(value) => (draft[student.id] = value)"
+            />
+          </td>
+        </tr>
+      </BaseTable>
 
-    <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
-      <span v-for="grade in GRADES" :key="grade">
-        {{ grade }}: {{ stats.distribution.value[grade] }}×
-      </span>
-    </p>
+      <div class="mt-4 flex flex-wrap gap-2">
+        <BaseBadge v-for="grade in GRADES" :key="grade">
+          {{ grade }}: {{ stats.distribution.value[grade] }}×
+        </BaseBadge>
+      </div>
+    </BaseCard>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/lecturer/SubjectListView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { RouterLink } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { subjectsOf } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { average, formatAverage } from '@/lib/grades'
+import BaseBadge from '@/components/base/BaseBadge.vue'
+import BaseCard from '@/components/base/BaseCard.vue'
+import BaseTable from '@/components/base/BaseTable.vue'
 import StatTile from '@/components/StatTile.vue'
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
 const { academy } = storeToRefs(auth)
 const { gradedCountBySubject } = storeToRefs(gradesStore)
 
 /** Only your own academy's subjects - the separation happens here. */
 const ownSubjects = computed(() => (academy.value === null ? [] : subjectsOf(academy.value.id)))
 
 const studentCount = computed(() =>
   academy.value === null ? 0 : gradesStore.studentCountOf(academy.value.id),
 )
 
 /**
  * A row is more than a subject: it carries progress and average along with
  * it. That enrichment belongs in a `computed`, not in the template - there it
  * would run again on every render.
  */
 const rows = computed(() =>
   ownSubjects.value.map((subject) => {
     const graded = gradedCountBySubject.value[subject.id] ?? 0
 
     return {
       subject,
       graded,
       isComplete: graded === studentCount.value,
       average: average(gradesStore.gradesForSubject(subject.id)),
     }
   }),
 )
 
 const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
 const totalAverage = computed(() =>
   average(ownSubjects.value.flatMap((subject) => gradesStore.gradesForSubject(subject.id))),
 )
 </script>
 
 <template>
   <div v-if="academy" class="space-y-6">
     <div>
       <h2 class="text-2xl font-semibold">{{ academy.name }}</h2>
       <p class="text-sm text-slate-500 italic">“{{ academy.motto }}”</p>
     </div>
 
     <div class="grid gap-4 sm:grid-cols-3">
       <!-- `+ 's'` is a naive plural. Watch what it does to "Class" - chapter 21 fixes it. -->
       <StatTile :label="`${academy.subjectLabel}s`" :value="String(ownSubjects.length)" />
       <StatTile
         label="Open"
         :value="String(openCount)"
         :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
       />
       <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
     </div>
 
-    <table class="w-full text-left text-sm">
-      <thead class="border-b border-slate-300 text-slate-500">
-        <tr>
+    <BaseCard :title="`${academy.subjectLabel}s`" subtitle="Pick one to record assessments.">
+      <BaseTable>
+        <template #head>
           <th class="py-2 pr-4 font-medium">{{ academy.subjectLabel }}</th>
           <th class="py-2 pr-4 font-medium">Semester</th>
           <th class="py-2 pr-4 font-medium">Progress</th>
           <th class="py-2 pr-4 text-right font-medium">Ø</th>
-          <th class="py-2"></th>
-        </tr>
-      </thead>
-      <tbody class="divide-y divide-slate-200">
-        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-100">
+          <th class="py-2"><span class="sr-only">Action</span></th>
+        </template>
+
+        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
           <td class="py-3 pr-4">
             <div class="font-medium">{{ row.subject.name }}</div>
             <div class="text-xs text-slate-500">
               {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
             </div>
           </td>
           <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
-          <td
-            class="py-3 pr-4 tabular-nums"
-            :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
-          >
-            {{ row.graded }} / {{ studentCount }}
+          <td class="py-3 pr-4">
+            <!-- Text plus color: the state must never be told by color alone. -->
+            <BaseBadge :tone="row.isComplete ? 'success' : 'warning'">
+              {{ row.graded }} / {{ studentCount }}
+            </BaseBadge>
           </td>
           <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
           <td class="py-3 text-right">
             <!-- A named route with params - no URL strings glued together by hand. -->
             <RouterLink
               :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }"
               class="font-medium text-sky-700 hover:underline"
             >
               {{ row.isComplete ? 'Edit' : 'Assess' }}
             </RouterLink>
           </td>
         </tr>
-      </tbody>
-    </table>
+      </BaseTable>
+    </BaseCard>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/student/DashboardView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { RouterLink } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { useGradeStats } from '@/composables/useGradeStats'
 import { formatAverage, gradeLabel } from '@/lib/grades'
-import EmptyState from '@/components/EmptyState.vue'
+import BaseCard from '@/components/base/BaseCard.vue'
+import BaseTable from '@/components/base/BaseTable.vue'
+import EmptyState from '@/components/base/EmptyState.vue'
 import GradeBadge from '@/components/GradeBadge.vue'
 import StatTile from '@/components/StatTile.vue'
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
 const { currentUser, academy } = storeToRefs(auth)
 
 /**
  * Every subject with your own grade. The person comes from the store, NOT
  * from the URL: with /student/grades/:studentId a foreign ID in the address
  * bar could read someone else's grades.
  *
  * `currentUser` can be `null` in theory - the route guard rules that out in
  * practice, but the compiler doesn't know that, so the case is handled.
  */
 const rows = computed(() => {
   const user = currentUser.value
   if (user === null) return []
   // The academy comes from the user themselves - so a Padawan never sees an
   // Imperial subject, whatever is in the URL.
   return gradesStore.gradesForStudent(user.id, user.academyId)
 })
 
 const ownGrades = computed(() => rows.value.map((row) => row.grade))
 const stats = useGradeStats(ownGrades)
 </script>
 
 <template>
   <div class="space-y-6">
     <div v-if="currentUser && academy">
       <h2 class="text-2xl font-semibold">Hello {{ currentUser.firstName }}</h2>
       <p class="text-sm text-slate-500">{{ academy.studentLabel }} · {{ academy.name }}</p>
     </div>
 
     <div class="grid gap-4 sm:grid-cols-3">
       <StatTile
         label="Average"
         :value="formatAverage(stats.average.value)"
         :hint="`across all assessed ${academy?.subjectLabel ?? 'subject'}s`"
       />
       <StatTile
         :label="`Assessed ${academy?.subjectLabel ?? 'subject'}s`"
         :value="`${stats.count.value} / ${stats.total.value}`"
       />
       <StatTile
         label="Passed"
         :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
       />
     </div>
 
-    <div class="rounded-lg border border-slate-200 bg-white">
+    <BaseCard
+      title="My assessments"
+      :subtitle="`Pick one to compare yourself with the other ${academy?.studentPlural ?? 'trainees'}.`"
+    >
       <!-- An empty table looks like a bug. Say what's going on instead. -->
       <EmptyState
         v-if="stats.isEmpty.value"
         title="No assessments yet"
         :description="`Once your ${academy?.lecturerLabel ?? 'instructor'} records something, it shows up here.`"
       />
 
-      <table v-else class="w-full text-left text-sm">
-        <thead class="border-b border-slate-300 text-slate-500">
-          <tr>
-            <th class="px-4 py-2 font-medium">{{ academy?.subjectLabel }}</th>
-            <th class="px-4 py-2 font-medium">Semester</th>
-            <th class="px-4 py-2 font-medium">Grade</th>
-            <th class="px-4 py-2 font-medium">Rating</th>
-            <th class="px-4 py-2"><span class="sr-only">Action</span></th>
-          </tr>
-        </thead>
-        <tbody class="divide-y divide-slate-200">
-          <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
-            <td class="px-4 py-3">
-              <div class="font-medium">{{ row.subject.name }}</div>
-              <div class="text-xs text-slate-500">
-                {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
-              </div>
-            </td>
-            <td class="px-4 py-3 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
-            <td class="px-4 py-3"><GradeBadge :grade="row.grade" /></td>
-            <td class="px-4 py-3 text-slate-500">
-              {{
-                row.grade === null
-                  ? 'not assessed yet'
-                  : gradeLabel(row.grade, academy?.gradeLabels)
-              }}
-            </td>
-            <td class="px-4 py-3 text-right">
-              <RouterLink
-                :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
-                class="font-medium text-sky-700 hover:underline"
-              >
-                Compare
-              </RouterLink>
-            </td>
-          </tr>
-        </tbody>
-      </table>
-    </div>
+      <BaseTable v-else>
+        <template #head>
+          <th class="py-2 pr-4 font-medium">{{ academy?.subjectLabel }}</th>
+          <th class="py-2 pr-4 font-medium">Semester</th>
+          <th class="py-2 pr-4 font-medium">Grade</th>
+          <th class="py-2 pr-4 font-medium">Rating</th>
+          <th class="py-2"><span class="sr-only">Action</span></th>
+        </template>
+
+        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
+          <td class="py-3 pr-4">
+            <div class="font-medium">{{ row.subject.name }}</div>
+            <div class="text-xs text-slate-500">
+              {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
+            </div>
+          </td>
+          <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
+          <td class="py-3 pr-4"><GradeBadge :grade="row.grade" /></td>
+          <td class="py-3 pr-4 text-slate-500">
+            {{
+              row.grade === null ? 'not assessed yet' : gradeLabel(row.grade, academy?.gradeLabels)
+            }}
+          </td>
+          <td class="py-3 text-right">
+            <RouterLink
+              :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
+              class="font-medium text-sky-700 hover:underline"
+            >
+              Compare
+            </RouterLink>
+          </td>
+        </tr>
+      </BaseTable>
+    </BaseCard>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/student/SubjectMirrorView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { RouterLink } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { subjects } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { useGradeStats } from '@/composables/useGradeStats'
 import { formatAverage, gradeLabel } from '@/lib/grades'
-import EmptyState from '@/components/EmptyState.vue'
+import BaseCard from '@/components/base/BaseCard.vue'
+import EmptyState from '@/components/base/EmptyState.vue'
 import GradeBadge from '@/components/GradeBadge.vue'
 import GradeDistributionChart from '@/components/GradeDistributionChart.vue'
 import StatTile from '@/components/StatTile.vue'
 
 const props = defineProps<{ subjectId: string }>()
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
 const { currentUser, academy } = storeToRefs(auth)
 
 /**
  * The subject - but only if it belongs to your own academy.
  *
  * `subjects.byId` finds ANY subject, a foreign academy's too. The subjectId
  * comes from the URL and is freely chosen; without this check a recruit could
  * open the Sith comparison through the address bar. A foreign subject is
  * therefore treated like one that doesn't exist.
  */
 const subject = computed(() => {
   const found = subjects.byId(props.subjectId)
   if (found === undefined || academy.value === null) return undefined
   return found.academyId === academy.value.id ? found : undefined
 })
 
 /**
  * The comparison contains ONLY the grades - no names, no attribution.
  * What the view never receives, it can't display by accident.
  */
 const classGrades = computed(() => gradesStore.gradesForSubject(props.subjectId))
 const stats = useGradeStats(classGrades)
 
 const ownGrade = computed(() => {
   const user = currentUser.value
   if (user === null) return null
   return gradesStore.gradeOf(props.subjectId, user.id)
 })
 
 /** How many cohort grades are better than your own? That gives the rank. */
 const rank = computed(() => {
   const own = ownGrade.value
   if (own === null) return null
 
   const better = classGrades.value.filter((grade) => grade !== null && grade < own).length
   return { position: better + 1, of: stats.count.value }
 })
 </script>
 
 <template>
-  <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white">
+  <BaseCard v-if="subject === undefined">
     <EmptyState
       title="Subject not found"
       :description="`There is no subject with the ID «${subjectId}».`"
     >
       <RouterLink
         :to="{ name: 'student-dashboard' }"
         class="text-sm font-medium text-sky-700 hover:underline"
       >
         To my assessments
       </RouterLink>
     </EmptyState>
-  </div>
+  </BaseCard>
 
   <div v-else class="space-y-6">
     <div>
       <RouterLink
         :to="{ name: 'student-dashboard' }"
         class="text-sm text-slate-500 hover:underline"
       >
         ← My assessments
       </RouterLink>
       <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
       <p class="text-sm text-slate-500">
         {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
       </p>
     </div>
 
     <div class="grid gap-4 sm:grid-cols-4">
-      <div class="rounded-lg border border-slate-200 bg-white p-4">
+      <div class="rounded-lg bg-white p-4 ring-1 ring-slate-200">
         <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">My assessment</p>
         <div class="mt-2 flex items-center gap-3">
           <GradeBadge :grade="ownGrade" highlight />
           <span class="text-sm text-slate-500">
             {{
               ownGrade === null ? 'not assessed yet' : gradeLabel(ownGrade, academy?.gradeLabels)
             }}
           </span>
         </div>
       </div>
       <StatTile label="Average" :value="formatAverage(stats.average.value)" />
       <StatTile label="Assessed" :value="`${stats.count.value} / ${stats.total.value}`" />
       <StatTile
         label="Rank"
         :value="rank === null ? '–' : `${rank.position} of ${rank.of}`"
         hint="shared on equal grades"
       />
     </div>
 
-    <section class="rounded-lg border border-slate-200 bg-white p-6">
-      <h3 class="font-semibold">Comparison</h3>
-      <p class="mb-6 text-sm text-slate-500">
-        Distribution of all assessments among the {{ academy?.studentPlural ?? 'trainees' }} –
-        anonymous.
-      </p>
-
+    <BaseCard
+      title="Comparison"
+      :subtitle="`Distribution of all assessments among the ${academy?.studentPlural ?? 'trainees'} – anonymous.`"
+    >
       <EmptyState
         v-if="stats.isEmpty.value"
         title="Nothing assessed here yet"
         description="The comparison appears once there are assessments."
       />
       <GradeDistributionChart
         v-else
         :distribution="stats.distribution.value"
         :own-grade="ownGrade"
       />
-    </section>
+    </BaseCard>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed, ref } from 'vue'
 import { useRoute, useRouter } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { academies, accessEntriesFor } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { homeRouteFor } from '@/router'
 import type { AcademyId } from '@/types/domain'
+import BaseButton from '@/components/base/BaseButton.vue'
+import BaseCard from '@/components/base/BaseCard.vue'
+import BaseDialog from '@/components/base/BaseDialog.vue'
+import BaseInput from '@/components/base/BaseInput.vue'
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
 const router = useRouter()
 const route = useRoute()
 
 // storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
 // value once, and the connection to the store is gone.
 const { error } = storeToRefs(auth)
 
 const username = ref('')
 const password = ref('')
 const accountsOpen = ref(false)
 
 /** Which academy the accounts list shows. Chapter 18 also switches the design with it. */
 const selectedAcademyId = ref<AcademyId>('jedi')
 const selectedAcademy = computed(() => academies.require(selectedAcademyId.value))
 
 // A computed, not a constant: picking another academy recomputes the list.
 const accounts = computed(() => accessEntriesFor(selectedAcademyId.value))
 
 function handleSubmit() {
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
 
 /** Copies an account from the list into both fields. */
 function pickLogin(login: string) {
   username.value = login
   password.value = login
   auth.clearError()
   accountsOpen.value = false
 }
 
 function resetData() {
   const confirmed = window.confirm(
     'All recorded assessments will be restored to their shipped state. Continue?',
   )
   if (confirmed) gradesStore.resetAll()
 }
 </script>
 
 <template>
   <div class="mx-auto max-w-3xl space-y-8">
     <!--
       Real radio buttons instead of four <button>s: grouping, arrow-key
       navigation and focus behaviour come from the browser this way. Only the
       <label> is visible; the input sits next to it as sr-only.
     -->
     <fieldset>
       <legend class="mb-3 w-full text-center text-sm font-medium text-slate-500">
         Choose an academy
       </legend>
 
       <div class="grid gap-3 sm:grid-cols-2">
         <label
           v-for="academy in academies.all()"
           :key="academy.id"
-          class="flex cursor-pointer flex-col rounded-lg border bg-white p-4"
+          class="flex cursor-pointer flex-col rounded-lg bg-white p-4"
           :class="
             selectedAcademyId === academy.id
-              ? 'border-sky-600 ring-1 ring-sky-600'
-              : 'border-slate-200 hover:bg-slate-50'
+              ? 'ring-2 ring-sky-600'
+              : 'ring-1 ring-slate-200 hover:bg-slate-50'
           "
         >
           <input
             v-model="selectedAcademyId"
             type="radio"
             name="academy"
             :value="academy.id"
             class="sr-only"
           />
           <span class="font-medium">{{ academy.name }}</span>
           <span class="mt-0.5 text-xs text-slate-500 italic">“{{ academy.motto }}”</span>
         </label>
       </div>
     </fieldset>
 
-    <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
-      <h2 class="text-xl font-semibold">Sign in</h2>
-      <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>
-
-      <!--
-      A real <form> with @submit.prevent instead of a button with @click: only
-      then does Enter in a field work, and password managers recognise it.
-    -->
-      <form class="mt-4 space-y-4" @submit.prevent="handleSubmit">
-        <label class="block text-sm font-medium">
-          Username
-          <input
+    <div class="mx-auto max-w-md">
+      <BaseCard title="Sign in" subtitle="Username and password are both the last name.">
+        <!--
+          A real <form> with @submit.prevent instead of a button with @click:
+          only then does Enter in a field work, and password managers
+          recognise it.
+        -->
+        <form class="space-y-4" @submit.prevent="handleSubmit">
+          <BaseInput
             v-model="username"
+            label="Username"
             autocomplete="username"
             placeholder="e.g. yoda"
-            class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
-            @input="auth.clearError()"
+            @update:model-value="auth.clearError()"
           />
-        </label>
-        <label class="block text-sm font-medium">
-          Password
-          <input
+          <BaseInput
             v-model="password"
+            label="Password"
             type="password"
             autocomplete="current-password"
-            class="mt-1 block w-full rounded border px-3 py-2"
-            :class="error ? 'border-red-500' : 'border-slate-300'"
+            :error="error"
           />
-        </label>
-        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
-        <button
-          type="submit"
-          class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
-        >
-          Sign in
-        </button>
-      </form>
-
-      <div class="mt-4 border-t border-slate-200 pt-4">
-        <button
-          type="button"
-          class="text-sm text-sky-700 hover:underline"
-          :aria-expanded="accountsOpen"
-          @click="accountsOpen = !accountsOpen"
-        >
-          {{ accountsOpen ? 'Hide accounts' : `Show accounts of ${selectedAcademy.shortName}` }}
-        </button>
+          <BaseButton type="submit" block>Sign in</BaseButton>
+        </form>
 
-        <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
-          <li v-for="entry in accounts" :key="entry.id">
-            <button
-              type="button"
-              class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
-              @click="pickLogin(entry.login)"
-            >
-              <span :class="entry.isLecturer && 'font-medium'">
-                {{
-                  entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
-                }}
-              </span>
-              <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
-            </button>
-          </li>
-        </ul>
-      </div>
+        <div class="mt-4 border-t border-slate-200 pt-4">
+          <BaseButton variant="secondary" block @click="accountsOpen = true">
+            Show accounts of {{ selectedAcademy.shortName }}
+          </BaseButton>
+        </div>
+      </BaseCard>
 
       <p class="mt-6 text-center text-xs text-slate-500">
         All assessments live in this browser only.
         <button type="button" class="underline hover:text-slate-800" @click="resetData">
           Reset demo data
         </button>
       </p>
     </div>
+
+    <BaseDialog
+      v-model="accountsOpen"
+      :title="`Accounts — ${selectedAcademy.name}`"
+      description="Picking one fills in username and password. Both are the last name, lowercased."
+    >
+      <ul class="divide-y divide-slate-200">
+        <li v-for="entry in accounts" :key="entry.id">
+          <button
+            type="button"
+            class="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:text-sky-700"
+            @click="pickLogin(entry.login)"
+          >
+            <span class="min-w-0 truncate" :class="entry.isLecturer && 'font-medium'">
+              {{
+                entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
+              }}
+            </span>
+            <code class="shrink-0 font-mono text-xs text-slate-500">{{ entry.login }}</code>
+          </button>
+        </li>
+      </ul>
+    </BaseDialog>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/NotFoundView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { RouterLink } from 'vue-router'
+import BaseCard from '@/components/base/BaseCard.vue'
+import EmptyState from '@/components/base/EmptyState.vue'
 </script>
 
 <template>
-  <div class="rounded-lg border border-slate-200 bg-white p-8 text-center">
-    <p class="font-medium">Page not found</p>
-    <p class="mt-1 text-sm text-slate-500">There is nothing at this address.</p>
-    <RouterLink
-      :to="{ name: 'home' }"
-      class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
-    >
-      Go to start
-    </RouterLink>
-  </div>
+  <BaseCard>
+    <EmptyState title="Page not found" description="There is nothing at this address.">
+      <RouterLink :to="{ name: 'home' }" class="text-sm font-medium text-sky-700 hover:underline">
+        Go to start
+      </RouterLink>
+    </EmptyState>
+  </BaseCard>
 </template>
```

</details>

<!-- listing:end -->
