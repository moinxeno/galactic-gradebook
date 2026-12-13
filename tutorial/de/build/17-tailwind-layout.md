# Kapitel 17 — Design-Tokens und Layout

> **Zeit:** ca. 1,5–2,5 h
> **Konzepte:** [Styling mit Tailwind](../concepts/12-styling-tailwind.md)

## Wo du stehst

Die App kann alles, was sie soll, sieht aber aus wie ein Formular von 1998. Die Basiskomponenten stehen,
nun lohnt es sich also, ihnen ein Aussehen zu geben, das an **einer** Stelle festgelegt ist.

## Was dazukommt

Du konfigurierst Tailwind 4 in CSS, ersetzt Farbnamen durch *Design-Tokens*, die einen Zweck beschreiben,
und baust ein Layout, das auch auf dem Handy funktioniert.

```mermaid
flowchart TD
  CSS["+ assets/main.css<br/>@theme { --color-* }"] --> Utils["Tailwind-Utilities<br/>bg-surface, text-ink, …"]
  Utils --> Base["components/base/"]
  App["App.vue"] --> Nav["AppNav.vue<br/>+ Layout"]
  App --> Banner["+ components/AcademyBanner.vue"]
  classDef new stroke-width:3px
  class CSS,Banner new
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 17` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 17 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Verstehe, wie Tailwind 4 konfiguriert wird.** Es wird in CSS konfiguriert, eine `tailwind.config.js`
   gibt es nicht mehr. Die meisten Tutorials im Netz beschreiben Version 3, lies deshalb vor dem Start
   [Styling mit Tailwind](../concepts/12-styling-tailwind.md#tailwind-4-ist-anders-als-alle-tutorials-die-du-findest).
   Sonst suchst du womöglich eine Stunde lang nach einer Datei, die es gar nicht geben soll.

2. **Ergänze einen `@theme`-Block in `assets/main.css`.** Alles, was du dort definierst, wird sowohl zu
   einer CSS Custom Property **als auch** zu einem Satz von Utility-Klassen. `--color-grade-1` gibt dir
   zum Beispiel `bg-grade-1`, `text-grade-1` und weitere. Ersetze den Inhalt von `src/assets/main.css` durch den folgenden. Der Block `@theme` enthält die Tokens; die Farben der Akademien kommen in [Kapitel 18](18-academy-themes.md):

   **✎ `src/assets/main.css`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/assets/main.css -->
   ```css
   @import 'tailwindcss';

   /*
     Tailwind 4 is configured CSS-first: no tailwind.config.js any more.
     Everything inside @theme becomes CSS custom properties AND utility classes,
     i.e. --color-grade-1 automatically produces bg-grade-1, text-grade-1, ...

     The names are SEMANTIC: `surface`, `ink`, `line` say what a color is for,
     not what it looks like. `bg-surface` can be dark in another theme;
     `bg-gray-100` can't. Chapter 18 builds on exactly that.
   */
   @theme {
     --color-brand-50: oklch(0.97 0.01 250);
     --color-brand-100: oklch(0.93 0.02 250);
     --color-brand-500: oklch(0.6 0.1 250);
     --color-brand-600: oklch(0.52 0.1 250);
     --color-brand-700: oklch(0.44 0.09 250);

     /* Surfaces and text. */
     --color-surface: oklch(0.99 0 0);
     --color-surface-2: oklch(0.97 0.003 250);
     --color-line: oklch(0.9 0.005 250);
     --color-ink: oklch(0.25 0.02 250);
     --color-ink-soft: oklch(0.52 0.02 250);

     /*
       Link and status colors kept apart from --color-brand-*.
       Reason: brand-600 has to carry WHITE text (buttons) and at the same time
       stay readable as a text color on the surface. One value can't do both.
     */
     --color-link: oklch(0.5 0.1 250);
     --color-ok: oklch(0.45 0.13 155);
     --color-warn: oklch(0.5 0.12 70);

     /* Grade colors: 1 = best to 5 = worst. */
     --color-grade-1: oklch(0.65 0.16 155);
     --color-grade-2: oklch(0.72 0.16 130);
     --color-grade-3: oklch(0.78 0.15 85);
     --color-grade-4: oklch(0.7 0.16 55);
     --color-grade-5: oklch(0.62 0.19 25);

     /* Shape and type belong to the identity just as much as color does. */
     --radius-card: 0.75rem;
     --font-display: ui-sans-serif, system-ui, sans-serif;
     --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
     --tracking-display: 0em;
   }

   html {
     color-scheme: light;
   }

   body {
     background-color: var(--color-surface-2);
     color: var(--color-ink);
     font-family: var(--font-sans);
     -webkit-font-smoothing: antialiased;
   }

   h1,
   h2 {
     font-family: var(--font-display);
     letter-spacing: var(--tracking-display);
   }

   /* A visible focus ring for keyboard users - don't optimise it away. */
   :focus-visible {
     outline: 2px solid var(--color-brand-500);
     outline-offset: 2px;
   }
   ```

3. **Benenne Tokens nach ihrem Zweck, nicht nach ihrer Farbe.** Verwende Namen wie `--color-surface`,
   `--color-ink`, `--color-line` und `--color-link`, nicht `--color-gray-100`. Dieser Unterschied macht
   [Kapitel 18](18-academy-themes.md) erst möglich: Eine Fläche namens `bg-surface` kann in jeder Akademie
   anders aussehen, eine namens `bg-gray-100` nicht.

   Geh dann jede Komponente durch und ersetze die rohen Palettenklassen, die die Feinschliff-Abschnitte der
   Kapitel 01 bis 16 eingeführt haben. Das meiste ist mechanisch:

   | Vorher | Nachher |
   | --- | --- |
   | `bg-white` | `bg-surface` |
   | `bg-slate-50`, `bg-slate-100` (auch mit `hover:`) | `bg-surface-2` |
   | `text-slate-800`, `text-slate-900` | `text-ink` |
   | `text-slate-400` … `text-slate-600` | `text-ink-soft` |
   | `border-slate-*`, `ring-slate-*`, `divide-slate-*` | `border-line`, `ring-line`, `divide-line` |
   | `text-sky-700` | `text-link` |
   | `bg-slate-800 hover:bg-slate-700` (primärer Button) | `bg-brand-600 hover:bg-brand-700` |
   | `bg-emerald-50 text-emerald-700` / `bg-amber-50 text-amber-700` | `bg-ok/12 text-ok` / `bg-warn/12 text-warn` |
   | `rounded-lg` | `rounded-card` (auch das ist ein Token: `--radius-card`) |

   Die Schreibweise `bg-ok/12` bedeutet das Token mit 12 % Deckkraft. Eine Farbe wird so zweimal genutzt,
   gedämpft als Hintergrund und in voller Stärke für den Text. Wenn du fertig bist, sollte
   `grep -r "slate-\|sky-\|emerald-\|amber-" src/` nichts mehr finden. Diese Suche zeigt dir auch, an wie
   vielen Stellen ein Themenwechsel sonst hätte ansetzen müssen.

   Ein Paar von Tokens verlockt zum Zusammenlegen, und du würdest es später bereuen: `--color-link` muss
   von `--color-brand-600` getrennt bleiben. Die Markenfarbe muss auf Buttons weißen Text tragen, und ein
   Link muss als Text auf heller Fläche lesbar sein. Ein einziger Wert kann nicht in jedem Theme beides.

   Hier sind die Ergebnisse, Datei für Datei, damit du deine eigene Arbeit prüfen kannst. In vielen dieser Ausschnitte steht nichts weiter als die Ersetzungen aus der Tabelle:

   `src/components/base/BaseBadge.vue`:

   **✎ `src/components/base/BaseBadge.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/base/BaseBadge.vue -->
   ```ts
   type Tone = 'neutral' | 'success' | 'warning'

   const { tone = 'neutral' } = defineProps<{ tone?: Tone }>()

   const TONE_CLASSES: Record<Tone, string> = {
     neutral: 'bg-ink/10 text-ink-soft',
     success: 'bg-ok/12 text-ok',
     warning: 'bg-warn/12 text-warn',
   }
   ```

   `src/components/base/BaseButton.vue`:

   **✎ `src/components/base/BaseButton.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/base/BaseButton.vue -->
   ```vue
     type?: 'button' | 'submit' | 'reset'
     block?: boolean
   }>()

   const VARIANT_CLASSES: Record<Variant, string> = {
     primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700',
     secondary: 'bg-surface text-ink ring-1 ring-line hover:bg-surface-2',
     ghost: 'text-ink-soft hover:bg-surface-2',
   }
   </script>

   <template>
     <button
       :type="type"
       class="inline-flex items-center justify-center gap-2 rounded-card px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
   ```

   `src/components/base/BaseCard.vue`:

   **✎ `src/components/base/BaseCard.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/base/BaseCard.vue -->
   ```vue
     title?: string
     subtitle?: string
   }>()
   </script>

   <template>
     <section class="rounded-card bg-surface ring-1 ring-line">
       <!--
         Check `$slots.header` so the header disappears entirely when nobody
         fills it - otherwise an empty box with a border would stay behind.
       -->
       <header
         v-if="title || $slots.header"
         class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4"
       >
         <div>
           <h2 v-if="title" class="text-base font-semibold">{{ title }}</h2>
           <p v-if="subtitle" class="mt-0.5 text-sm text-ink-soft">{{ subtitle }}</p>
         </div>
   ```

   `src/components/base/BaseDialog.vue`:

   **✎ `src/components/base/BaseDialog.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/base/BaseDialog.vue -->
   ```vue
     <dialog
       ref="dialog"
       class="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] rounded-card bg-surface p-0 shadow-xl backdrop:bg-black/60"
       :aria-label="title"
       @close="open = false"
       @click.self="open = false"
     >
       <header class="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
         <div class="min-w-0">
           <h2 class="text-base font-semibold">{{ title }}</h2>
           <p v-if="description" class="mt-0.5 text-sm text-ink-soft">{{ description }}</p>
         </div>
         <button
           type="button"
           class="-mr-1 shrink-0 rounded-card px-2 py-1 text-xl leading-none text-ink-soft hover:bg-surface-2"
   ```

   `src/components/base/BaseInput.vue`:

   **✎ `src/components/base/BaseInput.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/base/BaseInput.vue -->
   ```vue
         :placeholder="placeholder"
         :autocomplete="autocomplete"
         :aria-invalid="Boolean(error)"
         :aria-describedby="error ? errorId : undefined"
         class="mt-1 block w-full rounded-card border-0 bg-surface px-3 py-2 text-sm ring-1 placeholder:text-ink-soft focus:ring-2 focus:ring-brand-500 focus:outline-none"
         :class="error ? 'ring-red-500' : 'ring-line'"
   ```

   `src/components/base/BaseTable.vue`:

   **✎ `src/components/base/BaseTable.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/base/BaseTable.vue -->
   ```vue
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
         <thead class="text-ink-soft">
           <tr class="border-b border-line">
             <slot name="head" />
           </tr>
         </thead>
         <tbody class="divide-y divide-line">
   ```

   `src/components/base/EmptyState.vue`:

   **✎ `src/components/base/EmptyState.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/base/EmptyState.vue -->
   ```vue
     title: string
     description?: string
   }>()
   </script>

   <template>
     <div class="px-4 py-12 text-center">
       <p class="text-sm font-medium text-ink">{{ title }}</p>
       <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-ink-soft">
   ```

   `src/components/StatTile.vue`:

   **✎ `src/components/StatTile.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/StatTile.vue -->
   ```vue
     // Optional: the `?` makes the prop `string | undefined`.
     hint?: string
   }>()
   </script>

   <template>
     <div class="rounded-card border border-line bg-surface p-4">
       <p class="text-xs font-medium tracking-wide text-ink-soft uppercase">{{ label }}</p>
       <p class="mt-1 text-2xl font-semibold tabular-nums">{{ value }}</p>
       <p v-if="hint" class="mt-1 text-xs text-ink-soft">{{ hint }}</p>
     </div>
   ```

   `src/components/GradeInput.vue`:

   **✎ `src/components/GradeInput.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/GradeInput.vue -->
   ```vue
         :aria-label="label"
         :aria-invalid="invalid"
         :aria-describedby="describedBy"
         placeholder="–"
         class="h-9 w-14 rounded-card border-0 bg-surface text-center text-sm font-semibold text-ink tabular-nums ring-1 focus:ring-2 focus:ring-brand-500 focus:outline-none"
         :class="invalid ? 'ring-red-500' : 'ring-line'"
   ```

   `src/views/NotFoundView.vue`:

   **✎ `src/views/NotFoundView.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/views/NotFoundView.vue -->
   ```vue
   import EmptyState from '@/components/base/EmptyState.vue'
   </script>

   <template>
     <BaseCard>
       <EmptyState title="Page not found" description="There is nothing at this address.">
         <RouterLink :to="{ name: 'home' }" class="text-sm font-medium text-link hover:underline">
   ```

   `src/views/LoginView.vue`:

   **✎ `src/views/LoginView.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/views/LoginView.vue -->
   ```vue
   <template>
     <div class="mx-auto max-w-3xl space-y-8">
       <!--
         Real radio buttons instead of four <button>s: grouping, arrow-key
         navigation and focus behaviour come from the browser this way. Only the
         <label> is visible; the input sits next to it as sr-only.
       -->
       <fieldset>
         <legend class="mb-3 w-full text-center text-sm font-medium text-ink-soft">
   …
         <div class="grid gap-3 sm:grid-cols-2">
           <label
             v-for="academy in academies.all()"
             :key="academy.id"
             class="flex cursor-pointer flex-col rounded-card bg-surface p-4"
             :class="
               selectedAcademyId === academy.id
                 ? 'ring-2 ring-link'
                 : 'ring-1 ring-line hover:bg-surface-2'
   …
               :value="academy.id"
               class="sr-only"
             />
             <span class="font-medium">{{ academy.name }}</span>
             <span class="mt-0.5 text-xs text-ink-soft italic">“{{ academy.motto }}”</span>
           </label>
   …
               :error="error"
             />
             <BaseButton type="submit" block>Sign in</BaseButton>
           </form>

           <div class="mt-4 border-t border-line pt-4">
             <BaseButton variant="secondary" block @click="accountsOpen = true">
               Show accounts of {{ selectedAcademy.shortName }}
             </BaseButton>
           </div>
         </BaseCard>

         <p class="mt-6 text-center text-xs text-ink-soft">
           All assessments live in this browser only.
           <button type="button" class="underline hover:text-ink" @click="resetData">
   …
         v-model="accountsOpen"
         :title="`Accounts — ${selectedAcademy.name}`"
         description="Picking one fills in username and password. Both are the last name, lowercased."
       >
         <ul class="divide-y divide-line">
           <li v-for="entry in accounts" :key="entry.id">
             <button
               type="button"
               class="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:text-link"
   …
               <span class="min-w-0 truncate" :class="entry.isLecturer && 'font-medium'">
                 {{
                   entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
                 }}
               </span>
               <code class="shrink-0 font-mono text-xs text-ink-soft">{{ entry.login }}</code>
             </button>
   ```

   `src/views/lecturer/SubjectListView.vue`:

   **✎ `src/views/lecturer/SubjectListView.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/views/lecturer/SubjectListView.vue -->
   ```vue
   import { subjectsOf } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { average, formatAverage } from '@/lib/grades'
   import AcademyBanner from '@/components/AcademyBanner.vue'
   …
   const totalAverage = computed(() =>
     average(ownSubjects.value.flatMap((subject) => gradesStore.gradesForSubject(subject.id))),
   )
   </script>

   <template>
     <div v-if="academy" class="space-y-6">
       <AcademyBanner :academy="academy" />
   …
             <th class="py-2 pr-4 text-right font-medium">Ø</th>
             <th class="py-2"><span class="sr-only">Action</span></th>
           </template>

           <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-surface-2">
             <td class="py-3 pr-4">
               <div class="font-medium">{{ row.subject.name }}</div>
               <div class="text-xs text-ink-soft">
                 {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
               </div>
             </td>
             <td class="py-3 pr-4 text-ink-soft tabular-nums">{{ row.subject.semester }}</td>
   …
             <td class="py-3 text-right">
               <!-- A named route with params - no URL strings glued together by hand. -->
               <RouterLink
                 :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }"
                 class="font-medium text-link hover:underline"
   ```

   `src/views/lecturer/GradeEntryView.vue`:

   **✎ `src/views/lecturer/GradeEntryView.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/views/lecturer/GradeEntryView.vue -->
   ```vue
         title="Subject not found"
         :description="`There is nothing here with the ID «${subjectId}».`"
       >
         <RouterLink
           :to="{ name: 'lecturer-subjects' }"
           class="text-sm font-medium text-link hover:underline"
   …
         >
           Back to the overview
         </RouterLink>
       </EmptyState>
     </BaseCard>

     <div v-else class="space-y-6">
       <div>
         <RouterLink :to="{ name: 'lecturer-subjects' }" class="text-sm text-ink-soft hover:underline">
           ← All {{ academy?.subjectLabel ?? 'subject' }}s
         </RouterLink>
         <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
         <p class="text-sm text-ink-soft">
   …
             <BaseButton variant="ghost" :disabled="!isDirty" @click="loadDraft">Discard</BaseButton>
             <BaseButton :disabled="!isDirty" @click="save">Save</BaseButton>
           </div>
         </template>

         <p v-if="isDirty" class="mb-4 rounded-card bg-warn/12 px-3 py-2 text-sm text-warn">
           Unsaved changes.
         </p>
         <p v-else-if="savedAt" class="mb-4 rounded-card bg-ok/12 px-3 py-2 text-sm text-ok">
   …
             <th class="py-2 pr-4 font-medium">Matriculation no.</th>
             <th class="py-2 text-right font-medium">Grade</th>
           </template>

           <tr v-for="student in roster" :key="student.id">
             <td class="py-2 pr-4">{{ student.lastName }}, {{ student.firstName }}</td>
             <td class="py-2 pr-4 text-ink-soft tabular-nums">{{ student.matriculationNumber }}</td>
   ```

   `src/views/student/DashboardView.vue`:

   **✎ `src/views/student/DashboardView.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/views/student/DashboardView.vue -->
   ```vue
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { useGradeStats } from '@/composables/useGradeStats'
   import { formatAverage, gradeLabel } from '@/lib/grades'
   import AcademyBanner from '@/components/AcademyBanner.vue'
   …
   const ownGrades = computed(() => rows.value.map((row) => row.grade))
   const stats = useGradeStats(ownGrades)
   </script>

   <template>
     <div class="space-y-6">
       <AcademyBanner
         v-if="currentUser && academy"
         :academy="academy"
         :title="`Hello ${currentUser.firstName}`"
         :subtitle="`${academy.studentLabel} · ${academy.name}`"
       />
   …
             <th class="py-2 pr-4 font-medium">Rating</th>
             <th class="py-2"><span class="sr-only">Action</span></th>
           </template>

           <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-surface-2">
             <td class="py-3 pr-4">
               <div class="font-medium">{{ row.subject.name }}</div>
               <div class="text-xs text-ink-soft">
                 {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
               </div>
             </td>
             <td class="py-3 pr-4 text-ink-soft tabular-nums">{{ row.subject.semester }}</td>
             <td class="py-3 pr-4"><GradeBadge :grade="row.grade" /></td>
             <td class="py-3 pr-4 text-ink-soft">
   …
                 row.grade === null ? 'not assessed yet' : gradeLabel(row.grade, academy?.gradeLabels)
               }}
             </td>
             <td class="py-3 text-right">
               <RouterLink
                 :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
                 class="font-medium text-link hover:underline"
   ```

   `src/views/student/SubjectMirrorView.vue`:

   **✎ `src/views/student/SubjectMirrorView.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/views/student/SubjectMirrorView.vue -->
   ```vue
         title="Subject not found"
         :description="`There is no subject with the ID «${subjectId}».`"
       >
         <RouterLink
           :to="{ name: 'student-dashboard' }"
           class="text-sm font-medium text-link hover:underline"
   …
         >
           To my assessments
         </RouterLink>
       </EmptyState>
     </BaseCard>

     <div v-else class="space-y-6">
       <div>
         <RouterLink :to="{ name: 'student-dashboard' }" class="text-sm text-ink-soft hover:underline">
           ← My assessments
         </RouterLink>
         <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
         <p class="text-sm text-ink-soft">
           {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
         </p>
       </div>

       <div class="grid gap-4 sm:grid-cols-4">
         <div class="rounded-card bg-surface p-4 ring-1 ring-line">
           <p class="text-xs font-medium tracking-wide text-ink-soft uppercase">My assessment</p>
           <div class="mt-2 flex items-center gap-3">
             <GradeBadge :grade="ownGrade" highlight />
             <span class="text-sm text-ink-soft">
   ```

4. **Definiere Farben für die Noten,** `--color-grade-1` bis `--color-grade-5`. `GradeBadge` und das
   Diagramm brauchen dann eine Tabelle, in der jede Klasse vollständig ausgeschrieben ist:

   <!-- example -->
   ```ts
   const GRADE_CLASSES: Record<Grade, string> = { 1: 'bg-grade-1', … }
   ```

   Klassennamen dürfen **nicht** zur Laufzeit zusammengesetzt werden. Tailwind baut sein CSS, indem es die
   Quelldateien nach vollständigen Klassennamen durchsucht. Ein Name wie `bg-grade-${grade}` landet deshalb
   nie im fertigen Stylesheet.

   `GradeBadge` verliert nun den Block `<style scoped>` aus Kapitel 02, weil Notenfarbe, Größe und der Ring
   zum Hervorheben (`ring-2 ring-brand-600 ring-offset-2`) jetzt alle Utility-Klassen sind:

   `src/components/GradeBadge.vue`:

   **✎ `src/components/GradeBadge.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/GradeBadge.vue -->
   ```vue
     grade: Grade | null
     highlight?: boolean
   }>()

   // Tailwind can't find class names assembled at runtime (`bg-grade-${grade}`
   // would simply not be in the finished CSS). Hence a written-out mapping.
   const GRADE_CLASSES: Record<Grade, string> = {
     1: 'bg-grade-1 text-white',
     2: 'bg-grade-2 text-white',
     3: 'bg-grade-3 text-ink',
     4: 'bg-grade-4 text-white',
     5: 'bg-grade-5 text-white',
   }

   const classes = computed(() =>
     grade === null ? 'bg-surface-2 text-ink-soft' : GRADE_CLASSES[grade],
   )

   const title = computed(() => (grade === null ? 'Not assessed yet' : gradeLabel(grade)))
   </script>

   <template>
     <!-- The scoped CSS from chapter 02 is gone: the tokens do the job now. -->
     <span
       class="inline-flex h-8 w-8 items-center justify-center rounded-card text-sm font-semibold tabular-nums"
       :class="[classes, highlight && 'ring-2 ring-brand-600 ring-offset-2 ring-offset-surface']"
       :title="title"
     >
       {{ formatGrade(grade) }}
     </span>
   </template>
   ```

   `src/components/GradeDistributionChart.vue`:

   **✎ `src/components/GradeDistributionChart.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/GradeDistributionChart.vue -->
   ```vue
     distribution: GradeDistribution
     ownGrade?: Grade | null
   }>()

   // Tailwind can't find class names assembled at runtime (`bg-grade-${grade}`
   // would simply not be in the finished CSS). Hence a written-out mapping.
   const BAR_CLASSES: Record<Grade, string> = {
     1: 'bg-grade-1',
     2: 'bg-grade-2',
     3: 'bg-grade-3',
     4: 'bg-grade-4',
     5: 'bg-grade-5',
   }
   …
   <template>
     <div>
       <div class="flex items-end gap-2 sm:gap-4">
         <div v-for="bar in bars" :key="bar.grade" class="flex flex-1 flex-col items-center gap-2">
           <span class="text-xs font-medium text-ink-soft tabular-nums">{{ bar.count }}</span>
   …
               class="w-full rounded-t-md transition-[height] duration-300"
               :class="[
                 BAR_CLASSES[bar.grade],
                 bar.count === 0 && 'opacity-25',
                 bar.isOwn && 'ring-2 ring-ink',
   …
               role="img"
               :aria-label="`Grade ${bar.grade} (${gradeLabel(bar.grade)}): ${bar.count} of ${total}`"
             />
           </div>

           <span
             class="text-sm font-semibold tabular-nums"
             :class="bar.isOwn ? 'text-link' : 'text-ink-soft'"
           >
             {{ bar.grade }}
           </span>
           <span class="text-xs text-ink-soft tabular-nums">{{ bar.share }} %</span>
         </div>
       </div>

       <p v-if="ownGrade !== null" class="mt-4 text-xs text-ink-soft">
   ```

5. **Baue das Layout mit den drei Werkzeugen, die reichen:** einem zentrierten Container
   (`mx-auto max-w-5xl px-4`), `grid` für Reihen von Kacheln und `flex` für Zeilen. Entwirf zuerst für den
   kleinen Bildschirm und ergänze für größere Varianten mit `sm:` und `md:`.

6. **Lege `components/AcademyBanner.vue` an,** ein Band in `bg-brand-600` mit Name und Motto der Akademie,
   die sich über die optionalen Props `title` und `subtitle` überschreiben lassen. Es ersetzt die schlichten
   Überschriften in der Fächerliste und im Dashboard, wo der Titel ein Gruß wie `Hello …` ist. `AppNav`
   bekommt denselben Container `max-w-5xl` wie `<main>`, `flex-wrap` für schmale Bildschirme und mit `bg-surface/85 backdrop-blur` einen durchscheinenden Hintergrund. Zuerst das Banner:

   **★ `src/components/AcademyBanner.vue`** — neue Datei
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/AcademyBanner.vue -->
   ```vue
   <script setup lang="ts">
   import type { Academy } from '@/types/domain'

   /**
    * The academy's header band: name and motto, or a title and subtitle of
    * your own. Chapter 18 adds a crest and a background image.
    */
   const { academy, title, subtitle } = defineProps<{
     academy: Academy
     title?: string
     subtitle?: string
   }>()
   </script>

   <template>
     <div class="rounded-card bg-brand-600 px-5 py-6 sm:px-7">
       <h1 class="truncate text-xl font-semibold text-white sm:text-2xl">
         {{ title ?? academy.name }}
       </h1>
       <p class="mt-0.5 truncate text-sm text-white/80 italic">
         {{ subtitle ?? `“${academy.motto}”` }}
       </p>
     </div>
   </template>
   ```

   Dann die Navigation und der Rahmen:

   `src/components/AppNav.vue`:

   **✎ `src/components/AppNav.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/components/AppNav.vue -->
   ```vue
   // the value once, and the navigation would never update.
   const { currentUser, academy, isLecturer } = storeToRefs(auth)
   </script>

   <template>
     <!-- bg-surface/85: the token at 85 % opacity. With backdrop-blur the page shines through. -->
     <header class="border-b border-line bg-surface/85 backdrop-blur">
       <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
         <RouterLink :to="{ name: 'home' }" class="text-sm font-semibold tracking-tight">
           {{ academy?.shortName ?? 'Galactic Gradebook' }}
         </RouterLink>

         <!-- One link per role. `active-class` applies while the route matches. -->
         <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
           <RouterLink
             :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
             class="rounded-card px-3 py-1.5 text-ink-soft hover:bg-surface-2"
             active-class="bg-surface-2 font-medium text-ink"
           >
             {{ isLecturer ? `${academy?.subjectLabel ?? 'Subject'}s` : 'My assessments' }}
           </RouterLink>
         </nav>

         <div v-if="currentUser" class="ml-auto flex items-center gap-3">
           <!-- `hidden sm:inline`: on a phone the greeting gives way to the button. -->
           <span class="hidden text-sm text-ink-soft sm:inline">
             Hello {{ currentUser.firstName }}
           </span>
   ```

   `src/App.vue`:

   **✎ `src/App.vue`** — geändert
   <!-- from: tutorial/steps/17-tailwind-layout/src/App.vue -->
   ```vue
   import { RouterView } from 'vue-router'
   import AppNav from '@/components/AppNav.vue'
   </script>

   <template>
     <div class="min-h-dvh">
       <AppNav />
       <!-- Mobile first: px-4 on a phone, the max width only bites on wide screens. -->
       <main class="mx-auto max-w-5xl px-4 py-8">
   ```

   **Probier's aus:** Ändere in `main.css` den Wert von `--color-brand-600` auf eine andere Farbe, zum Beispiel `oklch(55% 0.2 150)`. Buttons, Links und das Banner ändern sich sofort, in jeder Datei. Das ist der Gewinn der Tokens.

7. **Denke beim Arbeiten an Barrierefreiheit.** Behalte einen sichtbaren Fokusrahmen und schreibe nie
   einfach `outline: none`, strebe einen Kontrast von mindestens 4,5:1 an und drücke einen Zustand nie
   allein durch Farbe aus. Deshalb trägt das Fortschritts-Badge Text und ist nicht bloß grün oder gelb.

## Was noch vereinfacht ist

An dieser Stelle sieht es für alle gleich aus.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Es gibt genau eine Farbpalette. | Die vier Akademien sind das nächste Kapitel. | [Kapitel 18](18-academy-themes.md) |
| Es gibt keinen Dark Mode. | Diese Rolle übernehmen die dunklen Akademien. | [Kapitel 18](18-academy-themes.md) |
| Die Wappen fehlen. | Sie gehören zum Theme. | [Kapitel 18](18-academy-themes.md) |

## Review

Bevor du weitermachst, prüfe, ob dein Projekt diese Punkte erfüllt.

- [ ] `assets/main.css` enthält einen `@theme`-Block, und es gibt **keine** `tailwind.config.js`.
- [ ] Eine Änderung von `--color-surface` färbt die ganze App um.
- [ ] Keine Komponente verwendet mehr eine Klasse wie `bg-gray-…`, sondern nur die Tokens.
- [ ] Bei 375 px Breite scrollt nichts seitwärts.
- [ ] Gehst du mit Tab durch die Seite, ist der Fokus bei jedem Schritt sichtbar.
- [ ] Eine Suche nach `` `bg-grade-${ `` findet nichts.
- [ ] `bg-brand-600` und `bg-grade-3` wirken.

## Commit

Deine App hat nun ein einheitliches Aussehen, das du an einer Stelle ändern kannst. Sichere diesen Stand.

```bash
git add -A && git commit -m "style: design tokens and layout with Tailwind"
```

## Zum Nachlesen

- [Konzepte: Styling mit Tailwind](../concepts/12-styling-tailwind.md) behandelt Tokens, Utilities, Layout
  und Barrierefreiheit.
- [`tutorial/steps/17-tailwind-layout/src/assets/main.css`](../../steps/17-tailwind-layout/src/assets/main.css)
  zeigt den `@theme`-Block mit einer einzigen Palette.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/17-tailwind-layout/`](../../steps/17-tailwind-layout/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 17
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/17-tailwind-layout
```

**21 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css ..................... ✎ geändert
  components/
    base/
      BaseBadge.vue .............. ✎ geändert
      BaseButton.vue ............. ✎ geändert
      BaseCard.vue ............... ✎ geändert
      BaseDialog.vue ............. ✎ geändert
      BaseInput.vue .............. ✎ geändert
      BaseTable.vue .............. ✎ geändert
      EmptyState.vue ............. ✎ geändert
    AcademyBanner.vue ............      ★ neu
    AppNav.vue ................... ✎ geändert
    GradeBadge.vue ............... ✎ geändert
    GradeDistributionChart.vue ... ✎ geändert
    GradeInput.vue ............... ✎ geändert
    StatTile.vue ................. ✎ geändert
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
  App.vue ........................ ✎ geändert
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

<details open><summary><code>src/assets/main.css</code> — geändert</summary>

```diff
 @import 'tailwindcss';
+
+/*
+  Tailwind 4 is configured CSS-first: no tailwind.config.js any more.
+  Everything inside @theme becomes CSS custom properties AND utility classes,
+  i.e. --color-grade-1 automatically produces bg-grade-1, text-grade-1, ...
+
+  The names are SEMANTIC: `surface`, `ink`, `line` say what a color is for,
+  not what it looks like. `bg-surface` can be dark in another theme;
+  `bg-gray-100` can't. Chapter 18 builds on exactly that.
+*/
+@theme {
+  --color-brand-50: oklch(0.97 0.01 250);
+  --color-brand-100: oklch(0.93 0.02 250);
+  --color-brand-500: oklch(0.6 0.1 250);
+  --color-brand-600: oklch(0.52 0.1 250);
+  --color-brand-700: oklch(0.44 0.09 250);
+
+  /* Surfaces and text. */
+  --color-surface: oklch(0.99 0 0);
+  --color-surface-2: oklch(0.97 0.003 250);
+  --color-line: oklch(0.9 0.005 250);
+  --color-ink: oklch(0.25 0.02 250);
+  --color-ink-soft: oklch(0.52 0.02 250);
+
+  /*
+    Link and status colors kept apart from --color-brand-*.
+    Reason: brand-600 has to carry WHITE text (buttons) and at the same time
+    stay readable as a text color on the surface. One value can't do both.
+  */
+  --color-link: oklch(0.5 0.1 250);
+  --color-ok: oklch(0.45 0.13 155);
+  --color-warn: oklch(0.5 0.12 70);
+
+  /* Grade colors: 1 = best to 5 = worst. */
+  --color-grade-1: oklch(0.65 0.16 155);
+  --color-grade-2: oklch(0.72 0.16 130);
+  --color-grade-3: oklch(0.78 0.15 85);
+  --color-grade-4: oklch(0.7 0.16 55);
+  --color-grade-5: oklch(0.62 0.19 25);
+
+  /* Shape and type belong to the identity just as much as color does. */
+  --radius-card: 0.75rem;
+  --font-display: ui-sans-serif, system-ui, sans-serif;
+  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
+  --tracking-display: 0em;
+}
+
+html {
+  color-scheme: light;
+}
+
+body {
+  background-color: var(--color-surface-2);
+  color: var(--color-ink);
+  font-family: var(--font-sans);
+  -webkit-font-smoothing: antialiased;
+}
+
+h1,
+h2 {
+  font-family: var(--font-display);
+  letter-spacing: var(--tracking-display);
+}
+
+/* A visible focus ring for keyboard users - don't optimise it away. */
+:focus-visible {
+  outline: 2px solid var(--color-brand-500);
+  outline-offset: 2px;
+}
```

</details>

<details open><summary><code>src/components/base/BaseBadge.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 type Tone = 'neutral' | 'success' | 'warning'
 
 const { tone = 'neutral' } = defineProps<{ tone?: Tone }>()
 
 const TONE_CLASSES: Record<Tone, string> = {
-  neutral: 'bg-slate-100 text-slate-600',
-  success: 'bg-emerald-50 text-emerald-700',
-  warning: 'bg-amber-50 text-amber-700',
+  neutral: 'bg-ink/10 text-ink-soft',
+  success: 'bg-ok/12 text-ok',
+  warning: 'bg-warn/12 text-warn',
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

<details open><summary><code>src/components/base/BaseButton.vue</code> — geändert</summary>

```diff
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
-  primary: 'bg-slate-800 text-white shadow-sm hover:bg-slate-700',
-  secondary: 'bg-white text-slate-900 ring-1 ring-slate-300 hover:bg-slate-100',
-  ghost: 'text-slate-600 hover:bg-slate-100',
+  primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700',
+  secondary: 'bg-surface text-ink ring-1 ring-line hover:bg-surface-2',
+  ghost: 'text-ink-soft hover:bg-surface-2',
 }
 </script>
 
 <template>
   <button
     :type="type"
-    class="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
+    class="inline-flex items-center justify-center gap-2 rounded-card px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
     :class="[VARIANT_CLASSES[variant], block && 'w-full']"
   >
     <!-- The default slot makes the button universal: text, icon + text, anything. -->
     <slot />
   </button>
 </template>
```

</details>

<details open><summary><code>src/components/base/BaseCard.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 defineProps<{
   title?: string
   subtitle?: string
 }>()
 </script>
 
 <template>
-  <section class="rounded-lg bg-white ring-1 ring-slate-200">
+  <section class="rounded-card bg-surface ring-1 ring-line">
     <!--
       Check `$slots.header` so the header disappears entirely when nobody
       fills it - otherwise an empty box with a border would stay behind.
     -->
     <header
       v-if="title || $slots.header"
-      class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4"
+      class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4"
     >
       <div>
         <h2 v-if="title" class="text-base font-semibold">{{ title }}</h2>
-        <p v-if="subtitle" class="mt-0.5 text-sm text-slate-500">{{ subtitle }}</p>
+        <p v-if="subtitle" class="mt-0.5 text-sm text-ink-soft">{{ subtitle }}</p>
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

<details open><summary><code>src/components/base/BaseDialog.vue</code> — geändert</summary>

```diff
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
-    class="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] rounded-lg bg-white p-0 shadow-xl backdrop:bg-black/60"
+    class="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] rounded-card bg-surface p-0 shadow-xl backdrop:bg-black/60"
     :aria-label="title"
     @close="open = false"
     @click.self="open = false"
   >
-    <header class="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
+    <header class="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
       <div class="min-w-0">
         <h2 class="text-base font-semibold">{{ title }}</h2>
-        <p v-if="description" class="mt-0.5 text-sm text-slate-500">{{ description }}</p>
+        <p v-if="description" class="mt-0.5 text-sm text-ink-soft">{{ description }}</p>
       </div>
       <button
         type="button"
-        class="-mr-1 shrink-0 rounded-lg px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100"
+        class="-mr-1 shrink-0 rounded-card px-2 py-1 text-xl leading-none text-ink-soft hover:bg-surface-2"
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

<details open><summary><code>src/components/base/BaseInput.vue</code> — geändert</summary>

```diff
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
-      class="mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 placeholder:text-slate-400 focus:ring-2 focus:ring-sky-600 focus:outline-none"
-      :class="error ? 'ring-red-500' : 'ring-slate-300'"
+      class="mt-1 block w-full rounded-card border-0 bg-surface px-3 py-2 text-sm ring-1 placeholder:text-ink-soft focus:ring-2 focus:ring-brand-500 focus:outline-none"
+      :class="error ? 'ring-red-500' : 'ring-line'"
     />
     <p v-if="error" :id="errorId" class="mt-1 text-sm text-red-600">{{ error }}</p>
   </div>
 </template>
```

</details>

<details open><summary><code>src/components/base/BaseTable.vue</code> — geändert</summary>

```diff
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
-      <thead class="text-slate-500">
-        <tr class="border-b border-slate-300">
+      <thead class="text-ink-soft">
+        <tr class="border-b border-line">
           <slot name="head" />
         </tr>
       </thead>
-      <tbody class="divide-y divide-slate-200">
+      <tbody class="divide-y divide-line">
         <slot />
       </tbody>
     </table>
   </div>
 </template>
```

</details>

<details open><summary><code>src/components/base/EmptyState.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 defineProps<{
   title: string
   description?: string
 }>()
 </script>
 
 <template>
   <div class="px-4 py-12 text-center">
-    <p class="text-sm font-medium text-slate-800">{{ title }}</p>
-    <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-slate-500">
+    <p class="text-sm font-medium text-ink">{{ title }}</p>
+    <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-ink-soft">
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

<details><summary><code>src/components/AcademyBanner.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import type { Academy } from '@/types/domain'

/**
 * The academy's header band: name and motto, or a title and subtitle of
 * your own. Chapter 18 adds a crest and a background image.
 */
const { academy, title, subtitle } = defineProps<{
  academy: Academy
  title?: string
  subtitle?: string
}>()
</script>

<template>
  <div class="rounded-card bg-brand-600 px-5 py-6 sm:px-7">
    <h1 class="truncate text-xl font-semibold text-white sm:text-2xl">
      {{ title ?? academy.name }}
    </h1>
    <p class="mt-0.5 truncate text-sm text-white/80 italic">
      {{ subtitle ?? `“${academy.motto}”` }}
    </p>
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
 import BaseButton from '@/components/base/BaseButton.vue'
 
 const auth = useAuthStore()
 
 // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
 // the value once, and the navigation would never update.
 const { currentUser, academy, isLecturer } = storeToRefs(auth)
 </script>
 
 <template>
-  <header class="border-b border-slate-200 bg-white">
-    <div class="mx-auto flex max-w-3xl items-center gap-6 px-8 py-3">
-      <RouterLink :to="{ name: 'home' }" class="font-semibold text-slate-800">
-        Galactic Gradebook
+  <!-- bg-surface/85: the token at 85 % opacity. With backdrop-blur the page shines through. -->
+  <header class="border-b border-line bg-surface/85 backdrop-blur">
+    <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
+      <RouterLink :to="{ name: 'home' }" class="text-sm font-semibold tracking-tight">
+        {{ academy?.shortName ?? 'Galactic Gradebook' }}
       </RouterLink>
 
       <!-- One link per role. `active-class` applies while the route matches. -->
       <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
         <RouterLink
           :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
-          class="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100"
-          active-class="bg-slate-100 font-medium text-slate-900"
+          class="rounded-card px-3 py-1.5 text-ink-soft hover:bg-surface-2"
+          active-class="bg-surface-2 font-medium text-ink"
         >
           {{ isLecturer ? `${academy?.subjectLabel ?? 'Subject'}s` : 'My assessments' }}
         </RouterLink>
       </nav>
 
       <div v-if="currentUser" class="ml-auto flex items-center gap-3">
-        <span class="text-sm text-slate-500">
+        <!-- `hidden sm:inline`: on a phone the greeting gives way to the button. -->
+        <span class="hidden text-sm text-ink-soft sm:inline">
           Hello {{ currentUser.firstName }}
-          <span v-if="academy" class="text-slate-400">· {{ academy.shortName }}</span>
         </span>
         <BaseButton variant="ghost" @click="signOut">Sign out</BaseButton>
       </div>
     </div>
   </header>
 </template>
```

</details>

<details open><summary><code>src/components/GradeBadge.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { formatGrade, gradeLabel } from '@/lib/grades'
 import type { Grade } from '@/types/domain'
 
 // Destructuring props with a default: `highlight` is `false` unless set.
 const { grade, highlight = false } = defineProps<{
   grade: Grade | null
   highlight?: boolean
 }>()
 
+// Tailwind can't find class names assembled at runtime (`bg-grade-${grade}`
+// would simply not be in the finished CSS). Hence a written-out mapping.
+const GRADE_CLASSES: Record<Grade, string> = {
+  1: 'bg-grade-1 text-white',
+  2: 'bg-grade-2 text-white',
+  3: 'bg-grade-3 text-ink',
+  4: 'bg-grade-4 text-white',
+  5: 'bg-grade-5 text-white',
+}
+
+const classes = computed(() =>
+  grade === null ? 'bg-surface-2 text-ink-soft' : GRADE_CLASSES[grade],
+)
+
 const title = computed(() => (grade === null ? 'Not assessed yet' : gradeLabel(grade)))
 </script>
 
 <template>
-  <span class="badge" :class="{ highlight }" :title="title">{{ formatGrade(grade) }}</span>
+  <!-- The scoped CSS from chapter 02 is gone: the tokens do the job now. -->
+  <span
+    class="inline-flex h-8 w-8 items-center justify-center rounded-card text-sm font-semibold tabular-nums"
+    :class="[classes, highlight && 'ring-2 ring-brand-600 ring-offset-2 ring-offset-surface']"
+    :title="title"
+  >
+    {{ formatGrade(grade) }}
+  </span>
 </template>
-
-<!--
-  `scoped` limits these rules to this component: Vue adds a unique attribute
-  to the elements and to the selectors. From chapter 17 on, Tailwind classes
-  replace this block - but you should have seen scoped CSS once.
--->
-<style scoped>
-.badge {
-  display: inline-flex;
-  min-width: 2rem;
-  justify-content: center;
-  border-radius: 0.5rem;
-  padding: 0.25rem 0.5rem;
-  background: #e2e8f0;
-  font-variant-numeric: tabular-nums;
-}
-
-.highlight {
-  outline: 2px solid #0369a1;
-  outline-offset: 2px;
-  font-weight: 600;
-}
-</style>
```

</details>

<details open><summary><code>src/components/GradeDistributionChart.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { GRADES, type Grade } from '@/types/domain'
 import { gradeLabel, type GradeDistribution } from '@/lib/grades'
 
 /**
  * The cohort comparison as a bar chart - deliberately without a chart
  * library. Five bars whose height is a percentage are plain CSS; a library
  * for that would be ~100 kB nobody needs.
  */
 const { distribution, ownGrade = null } = defineProps<{
   distribution: GradeDistribution
   ownGrade?: Grade | null
 }>()
 
-// Tailwind can't find class names assembled at runtime (`bg-${color}-500`
+// Tailwind can't find class names assembled at runtime (`bg-grade-${grade}`
 // would simply not be in the finished CSS). Hence a written-out mapping.
 const BAR_CLASSES: Record<Grade, string> = {
-  1: 'bg-emerald-500',
-  2: 'bg-lime-500',
-  3: 'bg-amber-400',
-  4: 'bg-orange-500',
-  5: 'bg-red-500',
+  1: 'bg-grade-1',
+  2: 'bg-grade-2',
+  3: 'bg-grade-3',
+  4: 'bg-grade-4',
+  5: 'bg-grade-5',
 }
 
 const total = computed(() => Object.values(distribution).reduce((sum, count) => sum + count, 0))
 
 /** Tallest bar - everything scales to it, so the tallest is always 100 %. */
 const peak = computed(() => Math.max(...Object.values(distribution), 1))
 
 const bars = computed(() =>
   GRADES.map((grade) => ({
     grade,
     count: distribution[grade],
     heightPercent: (distribution[grade] / peak.value) * 100,
     share: total.value === 0 ? 0 : Math.round((distribution[grade] / total.value) * 100),
     isOwn: grade === ownGrade,
   })),
 )
 </script>
 
 <template>
   <div>
     <div class="flex items-end gap-2 sm:gap-4">
       <div v-for="bar in bars" :key="bar.grade" class="flex flex-1 flex-col items-center gap-2">
-        <span class="text-xs font-medium text-slate-500 tabular-nums">{{ bar.count }}</span>
+        <span class="text-xs font-medium text-ink-soft tabular-nums">{{ bar.count }}</span>
 
         <!--
           This "track" needs a FIXED height (h-36). A percentage height always
           refers to the parent's height - if that is `auto`, the browser has
           nothing to measure against and the bar stays invisible. That's why
           the labels sit outside the track: otherwise they would count towards
           the reference height and 100 % would overflow.
         -->
         <div class="flex h-36 w-full items-end">
           <!-- Inline :style is right here: the value is computed. Classes for everything else. -->
           <div
             class="w-full rounded-t-md transition-[height] duration-300"
             :class="[
               BAR_CLASSES[bar.grade],
               bar.count === 0 && 'opacity-25',
-              bar.isOwn && 'ring-2 ring-slate-900',
+              bar.isOwn && 'ring-2 ring-ink',
             ]"
             :style="{ height: `${Math.max(bar.heightPercent, 2)}%` }"
             role="img"
             :aria-label="`Grade ${bar.grade} (${gradeLabel(bar.grade)}): ${bar.count} of ${total}`"
           />
         </div>
 
         <span
           class="text-sm font-semibold tabular-nums"
-          :class="bar.isOwn ? 'text-sky-700' : 'text-slate-500'"
+          :class="bar.isOwn ? 'text-link' : 'text-ink-soft'"
         >
           {{ bar.grade }}
         </span>
-        <span class="text-xs text-slate-500 tabular-nums">{{ bar.share }} %</span>
+        <span class="text-xs text-ink-soft tabular-nums">{{ bar.share }} %</span>
       </div>
     </div>
 
-    <p v-if="ownGrade !== null" class="mt-4 text-xs text-slate-500">
+    <p v-if="ownGrade !== null" class="mt-4 text-xs text-ink-soft">
       The outlined bar contains your own grade. Everything here is anonymous.
     </p>
   </div>
 </template>
```

</details>

<details open><summary><code>src/components/GradeInput.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { computed, ref, useId, watch } from 'vue'
 import { parseGrade } from '@/lib/grades'
 import type { Grade } from '@/types/domain'
 
 /**
  * An input field for exactly one grade.
  *
  * The crux: an <input> always produces a string, but the model wants
  * `Grade | null`. So the component keeps its own text `ref` and translates in
  * both directions. Invalid input is displayed, but NOT reported upward - the
  * model stays valid at every point in time.
  */
 const model = defineModel<Grade | null>({ required: true })
 
 defineProps<{
   label: string
 }>()
 
 const text = ref(model.value === null ? '' : String(model.value))
 const invalid = ref(false)
 
 // Changes from outside ("fill at random", switching subjects) have to reach
 // the text field. Without this watch the old text would stay put.
 watch(model, (value) => {
   const next = value === null ? '' : String(value)
   // Without this check: an endless back and forth between the two watchers.
   if (next !== text.value) {
     text.value = next
     invalid.value = false
   }
 })
 
 watch(text, (value) => {
   const parsed = parseGrade(value)
 
   // parseGrade distinguishes three cases:
   //   null      -> field cleared, that's allowed
   //   undefined -> nonsense typed, don't touch the model
   //   1..5      -> a valid grade
   if (parsed === undefined) {
     invalid.value = true
     return
   }
 
   invalid.value = false
   model.value = parsed
 })
 
 // An invalid entry never reaches the model, so it must not outlive the visit to
 // the field. Otherwise a "9" stays on screen while the old grade is what counts,
 // and nothing can reset it, because the model doesn't change.
 function restore() {
   if (invalid.value) text.value = String(model.value ?? '')
 }
 
 // Unique per instance - the component sits on the page ten times, and
 // duplicate IDs break the link for screen readers.
 const hintId = useId()
 const describedBy = computed(() => (invalid.value ? hintId : undefined))
 </script>
 
 <template>
   <div class="inline-flex flex-col items-end">
     <input
       v-model="text"
       type="text"
       inputmode="numeric"
       maxlength="1"
       :aria-label="label"
       :aria-invalid="invalid"
       :aria-describedby="describedBy"
       placeholder="–"
-      class="h-9 w-14 rounded border text-center text-sm font-semibold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
-      :class="invalid ? 'border-red-500' : 'border-slate-300'"
+      class="h-9 w-14 rounded-card border-0 bg-surface text-center text-sm font-semibold text-ink tabular-nums ring-1 focus:ring-2 focus:ring-brand-500 focus:outline-none"
+      :class="invalid ? 'ring-red-500' : 'ring-line'"
       @blur="restore"
     />
     <span v-if="invalid" :id="hintId" class="mt-1 text-xs text-red-600">only 1–5</span>
   </div>
 </template>
```

</details>

<details open><summary><code>src/components/StatTile.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 defineProps<{
   label: string
   value: string
   // Optional: the `?` makes the prop `string | undefined`.
   hint?: string
 }>()
 </script>
 
 <template>
-  <div class="rounded-lg border border-slate-200 bg-white p-4">
-    <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">{{ label }}</p>
+  <div class="rounded-card border border-line bg-surface p-4">
+    <p class="text-xs font-medium tracking-wide text-ink-soft uppercase">{{ label }}</p>
     <p class="mt-1 text-2xl font-semibold tabular-nums">{{ value }}</p>
-    <p v-if="hint" class="mt-1 text-xs text-slate-500">{{ hint }}</p>
+    <p v-if="hint" class="mt-1 text-xs text-ink-soft">{{ hint }}</p>
   </div>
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
 import BaseBadge from '@/components/base/BaseBadge.vue'
 import BaseButton from '@/components/base/BaseButton.vue'
 import BaseCard from '@/components/base/BaseCard.vue'
 import BaseTable from '@/components/base/BaseTable.vue'
 import EmptyState from '@/components/base/EmptyState.vue'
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
   <BaseCard v-if="subject === undefined">
     <EmptyState
       title="Subject not found"
       :description="`There is nothing here with the ID «${subjectId}».`"
     >
       <RouterLink
         :to="{ name: 'lecturer-subjects' }"
-        class="text-sm font-medium text-sky-700 hover:underline"
+        class="text-sm font-medium text-link hover:underline"
       >
         Back to the overview
       </RouterLink>
     </EmptyState>
   </BaseCard>
 
   <div v-else class="space-y-6">
     <div>
-      <RouterLink
-        :to="{ name: 'lecturer-subjects' }"
-        class="text-sm text-slate-500 hover:underline"
-      >
+      <RouterLink :to="{ name: 'lecturer-subjects' }" class="text-sm text-ink-soft hover:underline">
         ← All {{ academy?.subjectLabel ?? 'subject' }}s
       </RouterLink>
       <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
-      <p class="text-sm text-slate-500">
+      <p class="text-sm text-ink-soft">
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
 
-      <p v-if="isDirty" class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
+      <p v-if="isDirty" class="mb-4 rounded-card bg-warn/12 px-3 py-2 text-sm text-warn">
         Unsaved changes.
       </p>
-      <p
-        v-else-if="savedAt"
-        class="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
-      >
+      <p v-else-if="savedAt" class="mb-4 rounded-card bg-ok/12 px-3 py-2 text-sm text-ok">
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
-          <td class="py-2 pr-4 text-slate-500 tabular-nums">{{ student.matriculationNumber }}</td>
+          <td class="py-2 pr-4 text-ink-soft tabular-nums">{{ student.matriculationNumber }}</td>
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
+import AcademyBanner from '@/components/AcademyBanner.vue'
 import BaseBadge from '@/components/base/BaseBadge.vue'
 import BaseCard from '@/components/base/BaseCard.vue'
 import BaseTable from '@/components/base/BaseTable.vue'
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
-    <div>
-      <h2 class="text-2xl font-semibold">{{ academy.name }}</h2>
-      <p class="text-sm text-slate-500 italic">“{{ academy.motto }}”</p>
-    </div>
+    <AcademyBanner :academy="academy" />
 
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
 
     <BaseCard :title="`${academy.subjectLabel}s`" subtitle="Pick one to record assessments.">
       <BaseTable>
         <template #head>
           <th class="py-2 pr-4 font-medium">{{ academy.subjectLabel }}</th>
           <th class="py-2 pr-4 font-medium">Semester</th>
           <th class="py-2 pr-4 font-medium">Progress</th>
           <th class="py-2 pr-4 text-right font-medium">Ø</th>
           <th class="py-2"><span class="sr-only">Action</span></th>
         </template>
 
-        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
+        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-surface-2">
           <td class="py-3 pr-4">
             <div class="font-medium">{{ row.subject.name }}</div>
-            <div class="text-xs text-slate-500">
+            <div class="text-xs text-ink-soft">
               {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
             </div>
           </td>
-          <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
+          <td class="py-3 pr-4 text-ink-soft tabular-nums">{{ row.subject.semester }}</td>
           <td class="py-3 pr-4">
             <!-- Text plus color: the state must never be told by color alone. -->
             <BaseBadge :tone="row.isComplete ? 'success' : 'warning'">
               {{ row.graded }} / {{ studentCount }}
             </BaseBadge>
           </td>
           <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
           <td class="py-3 text-right">
             <!-- A named route with params - no URL strings glued together by hand. -->
             <RouterLink
               :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }"
-              class="font-medium text-sky-700 hover:underline"
+              class="font-medium text-link hover:underline"
             >
               {{ row.isComplete ? 'Edit' : 'Assess' }}
             </RouterLink>
           </td>
         </tr>
       </BaseTable>
     </BaseCard>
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
+import AcademyBanner from '@/components/AcademyBanner.vue'
 import BaseCard from '@/components/base/BaseCard.vue'
 import BaseTable from '@/components/base/BaseTable.vue'
 import EmptyState from '@/components/base/EmptyState.vue'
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
-    <div v-if="currentUser && academy">
-      <h2 class="text-2xl font-semibold">Hello {{ currentUser.firstName }}</h2>
-      <p class="text-sm text-slate-500">{{ academy.studentLabel }} · {{ academy.name }}</p>
-    </div>
+    <AcademyBanner
+      v-if="currentUser && academy"
+      :academy="academy"
+      :title="`Hello ${currentUser.firstName}`"
+      :subtitle="`${academy.studentLabel} · ${academy.name}`"
+    />
 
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
 
     <BaseCard
       title="My assessments"
       :subtitle="`Pick one to compare yourself with the other ${academy?.studentPlural ?? 'trainees'}.`"
     >
       <!-- An empty table looks like a bug. Say what's going on instead. -->
       <EmptyState
         v-if="stats.isEmpty.value"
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
 
-        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
+        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-surface-2">
           <td class="py-3 pr-4">
             <div class="font-medium">{{ row.subject.name }}</div>
-            <div class="text-xs text-slate-500">
+            <div class="text-xs text-ink-soft">
               {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
             </div>
           </td>
-          <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
+          <td class="py-3 pr-4 text-ink-soft tabular-nums">{{ row.subject.semester }}</td>
           <td class="py-3 pr-4"><GradeBadge :grade="row.grade" /></td>
-          <td class="py-3 pr-4 text-slate-500">
+          <td class="py-3 pr-4 text-ink-soft">
             {{
               row.grade === null ? 'not assessed yet' : gradeLabel(row.grade, academy?.gradeLabels)
             }}
           </td>
           <td class="py-3 text-right">
             <RouterLink
               :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
-              class="font-medium text-sky-700 hover:underline"
+              class="font-medium text-link hover:underline"
             >
               Compare
             </RouterLink>
           </td>
         </tr>
       </BaseTable>
     </BaseCard>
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
 import BaseCard from '@/components/base/BaseCard.vue'
 import EmptyState from '@/components/base/EmptyState.vue'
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
   <BaseCard v-if="subject === undefined">
     <EmptyState
       title="Subject not found"
       :description="`There is no subject with the ID «${subjectId}».`"
     >
       <RouterLink
         :to="{ name: 'student-dashboard' }"
-        class="text-sm font-medium text-sky-700 hover:underline"
+        class="text-sm font-medium text-link hover:underline"
       >
         To my assessments
       </RouterLink>
     </EmptyState>
   </BaseCard>
 
   <div v-else class="space-y-6">
     <div>
-      <RouterLink
-        :to="{ name: 'student-dashboard' }"
-        class="text-sm text-slate-500 hover:underline"
-      >
+      <RouterLink :to="{ name: 'student-dashboard' }" class="text-sm text-ink-soft hover:underline">
         ← My assessments
       </RouterLink>
       <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
-      <p class="text-sm text-slate-500">
+      <p class="text-sm text-ink-soft">
         {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
       </p>
     </div>
 
     <div class="grid gap-4 sm:grid-cols-4">
-      <div class="rounded-lg bg-white p-4 ring-1 ring-slate-200">
-        <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">My assessment</p>
+      <div class="rounded-card bg-surface p-4 ring-1 ring-line">
+        <p class="text-xs font-medium tracking-wide text-ink-soft uppercase">My assessment</p>
         <div class="mt-2 flex items-center gap-3">
           <GradeBadge :grade="ownGrade" highlight />
-          <span class="text-sm text-slate-500">
+          <span class="text-sm text-ink-soft">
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
 
     <BaseCard
       title="Comparison"
       :subtitle="`Distribution of all assessments among the ${academy?.studentPlural ?? 'trainees'} – anonymous.`"
     >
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
     </BaseCard>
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
 import BaseButton from '@/components/base/BaseButton.vue'
 import BaseCard from '@/components/base/BaseCard.vue'
 import BaseDialog from '@/components/base/BaseDialog.vue'
 import BaseInput from '@/components/base/BaseInput.vue'
 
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
-      <legend class="mb-3 w-full text-center text-sm font-medium text-slate-500">
+      <legend class="mb-3 w-full text-center text-sm font-medium text-ink-soft">
         Choose an academy
       </legend>
 
       <div class="grid gap-3 sm:grid-cols-2">
         <label
           v-for="academy in academies.all()"
           :key="academy.id"
-          class="flex cursor-pointer flex-col rounded-lg bg-white p-4"
+          class="flex cursor-pointer flex-col rounded-card bg-surface p-4"
           :class="
             selectedAcademyId === academy.id
-              ? 'ring-2 ring-sky-600'
-              : 'ring-1 ring-slate-200 hover:bg-slate-50'
+              ? 'ring-2 ring-link'
+              : 'ring-1 ring-line hover:bg-surface-2'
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
-          <span class="mt-0.5 text-xs text-slate-500 italic">“{{ academy.motto }}”</span>
+          <span class="mt-0.5 text-xs text-ink-soft italic">“{{ academy.motto }}”</span>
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
 
-        <div class="mt-4 border-t border-slate-200 pt-4">
+        <div class="mt-4 border-t border-line pt-4">
           <BaseButton variant="secondary" block @click="accountsOpen = true">
             Show accounts of {{ selectedAcademy.shortName }}
           </BaseButton>
         </div>
       </BaseCard>
 
-      <p class="mt-6 text-center text-xs text-slate-500">
+      <p class="mt-6 text-center text-xs text-ink-soft">
         All assessments live in this browser only.
-        <button type="button" class="underline hover:text-slate-800" @click="resetData">
+        <button type="button" class="underline hover:text-ink" @click="resetData">
           Reset demo data
         </button>
       </p>
     </div>
 
     <BaseDialog
       v-model="accountsOpen"
       :title="`Accounts — ${selectedAcademy.name}`"
       description="Picking one fills in username and password. Both are the last name, lowercased."
     >
-      <ul class="divide-y divide-slate-200">
+      <ul class="divide-y divide-line">
         <li v-for="entry in accounts" :key="entry.id">
           <button
             type="button"
-            class="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:text-sky-700"
+            class="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:text-link"
             @click="pickLogin(entry.login)"
           >
             <span class="min-w-0 truncate" :class="entry.isLecturer && 'font-medium'">
               {{
                 entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
               }}
             </span>
-            <code class="shrink-0 font-mono text-xs text-slate-500">{{ entry.login }}</code>
+            <code class="shrink-0 font-mono text-xs text-ink-soft">{{ entry.login }}</code>
           </button>
         </li>
       </ul>
     </BaseDialog>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/NotFoundView.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { RouterLink } from 'vue-router'
 import BaseCard from '@/components/base/BaseCard.vue'
 import EmptyState from '@/components/base/EmptyState.vue'
 </script>
 
 <template>
   <BaseCard>
     <EmptyState title="Page not found" description="There is nothing at this address.">
-      <RouterLink :to="{ name: 'home' }" class="text-sm font-medium text-sky-700 hover:underline">
+      <RouterLink :to="{ name: 'home' }" class="text-sm font-medium text-link hover:underline">
         Go to start
       </RouterLink>
     </EmptyState>
   </BaseCard>
 </template>
```

</details>

<details open><summary><code>src/App.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { RouterView } from 'vue-router'
 import AppNav from '@/components/AppNav.vue'
 </script>
 
 <template>
-  <div class="min-h-dvh bg-slate-50">
+  <div class="min-h-dvh">
     <AppNav />
-    <main class="mx-auto max-w-3xl p-8">
+    <!-- Mobile first: px-4 on a phone, the max width only bites on wide screens. -->
+    <main class="mx-auto max-w-5xl px-4 py-8">
       <!-- The router renders the view that matches the URL here. -->
       <RouterView />
     </main>
   </div>
 </template>
```

</details>

<!-- listing:end -->
