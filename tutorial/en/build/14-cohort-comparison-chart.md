# Chapter 14 — Cohort comparison and bar chart

> **Time:** about 1.5–2 h
> **Concepts:** [Composables](../concepts/09-composables.md),
> [Derived data and empty states](../concepts/11-derived-data-and-empty-states.md)

## Where you stand

Trainees can see their own grades. The next question is obvious, namely "how is everyone else doing?",
and the app does not answer it yet.

## What's new

You add a page for each subject with an anonymous comparison and a bar chart. You also create
`useGradeStats`, a composable that bundles all the key figures in one place.

```mermaid
flowchart TD
  Dash["DashboardView.vue"] --> Mirror["+ views/student/SubjectMirrorView.vue"]
  Mirror --> Stats["+ composables/useGradeStats.ts"]
  Mirror --> Chart["+ components/GradeDistributionChart.vue"]
  Dash --> Stats
  Stats --> Lib["lib/grades.ts<br/>+ passRate()"]
  classDef new stroke-width:3px
  class Mirror,Stats,Chart new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 14` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 14 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **First add three small functions to `lib/grades.ts`.** `isPassing(grade)` answers whether a grade
   counts as passed (a 5 does not), `passRate(grades)` returns a percentage or `null`, and
   `gradeLabel(grade, labels?)` turns a grade into words, using a neutral default table from
   `1: 'very good'` to `5: 'insufficient'`. The optional second parameter prepares
   [chapter 15](15-four-academies.md), in which every academy brings its own wording. Change `src/lib/grades.ts` like this:

   **✎ `src/lib/grades.ts`** — changed
   <!-- from: tutorial/steps/14-cohort-comparison-chart/src/lib/grades.ts -->
   ```ts
   import { GRADES, type Grade } from '@/types/domain'

   /** Distribution: how often each grade occurs. */
   export type GradeDistribution = Record<Grade, number>

   /** Neutral labels - they apply as long as no academy is involved. */
   const DEFAULT_GRADE_LABELS: Record<Grade, string> = {
     1: 'very good',
     2: 'good',
     3: 'satisfactory',
     4: 'sufficient',
     5: 'insufficient',
   }

   …
     const value = Number(trimmed.replace(',', '.'))
     return isGrade(value) ? value : undefined
   }

   /**
    * The label for a grade. The second parameter is optional - chapter 15 passes
    * in a table per academy. The function stays pure: it knows no academy, it
    * only gets handed a table.
    */
   export function gradeLabel(
     grade: Grade,
     labels: Record<Grade, string> = DEFAULT_GRADE_LABELS,
   ): string {
     return labels[grade]
   }

   …
   export function formatAverage(value: number | null): string {
     return value === null ? '–' : value.toFixed(1).replace('.', ',')
   }

   /** A 5 counts as failed, everything else as passed. */
   export function isPassing(grade: Grade): boolean {
     return grade <= 4
   }

   …
     return result
   }

   /** Number of grades actually assigned. */
   export function gradedCount(grades: readonly (Grade | null)[]): number {
     return grades.reduce<number>((count, grade) => (grade === null ? count : count + 1), 0)
   }

   /** Pass rate in percent (0-100), `null` without assigned grades. */
   export function passRate(grades: readonly (Grade | null)[]): number | null {
     const given = grades.filter((grade): grade is Grade => grade !== null)
     if (given.length === 0) return null

     return (given.filter(isPassing).length / given.length) * 100
   }
   ```

2. **Create `composables/useGradeStats.ts`.** It returns the key figures as a bundle of `computed`
   values: `count`, `total`, `average`, `distribution`, `passRate`, `peak`, `isEmpty` and
   `isComplete`. The most instructive part is its signature:

   **★ `src/composables/useGradeStats.ts`** — new file
   <!-- from: tutorial/steps/14-cohort-comparison-chart/src/composables/useGradeStats.ts -->
   ```ts
   import { computed, toValue, type MaybeRefOrGetter } from 'vue'
   import { average, distribution, gradedCount, passRate } from '@/lib/grades'
   import type { Grade } from '@/types/domain'

   /**
    * Bundles the metrics for a list of grades as `computed`s.
    *
    * `MaybeRefOrGetter<T>` is the usual signature for composable inputs: you may
    * pass a plain value, a `ref` or a function. `toValue()` unwraps all three.
    * That keeps reactivity intact - with `(grades: Grade[])` as the parameter,
    * the value would be frozen at call time and the stats would never update.
    */
   export function useGradeStats(source: MaybeRefOrGetter<readonly (Grade | null)[]>) {
     const grades = computed(() => toValue(source))

     return {
       grades,
       /** Number of grades actually assigned. */
       count: computed(() => gradedCount(grades.value)),
       /** Total number of places, including the ones not assessed yet. */
       total: computed(() => grades.value.length),
       /** Average, or `null` when nothing has been assessed yet. */
       average: computed(() => average(grades.value)),
       /** How often each grade 1..5 occurs. */
       distribution: computed(() => distribution(grades.value)),
       /** Pass rate in percent, or `null`. */
       passRate: computed(() => passRate(grades.value)),
       /** Tallest bar in the chart - the basis for scaling. */
       peak: computed(() => Math.max(...Object.values(distribution(grades.value)), 1)),
       isEmpty: computed(() => gradedCount(grades.value) === 0),
       isComplete: computed(
         () => grades.value.length > 0 && gradedCount(grades.value) === grades.value.length,
       ),
     }
   }
   ```

   `MaybeRefOrGetter<T>` is the usual shape for the input of a composable. It accepts a plain value, a
   `ref` or a function, and `toValue()` unwraps any of them. If the parameter were simply
   `(grades: Grade[])`, the function would receive the values as they were at the moment of the call, and
   the statistics would never update.

3. **Use `useGradeStats` wherever you calculated by hand so far:** in the dashboard, which also gets a
   *Passed* tile, and in the assessment form. In the form, pass it the values of the **draft**, so that
   the figures update while the instructor types and not only after saving:

   In `src/views/lecturer/GradeEntryView.vue`:

   **✎ `src/views/lecturer/GradeEntryView.vue`** — changed
   <!-- from: tutorial/steps/14-cohort-comparison-chart/src/views/lecturer/GradeEntryView.vue -->
   ```vue
   <script setup lang="ts">
   import { computed, ref, watch } from 'vue'
   import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
   import { students, subjects } from '@/data/seed'
   import { useGradesStore } from '@/stores/grades'
   import { formatAverage } from '@/lib/grades'
   import { GRADES, type Grade, type StudentId } from '@/types/domain'
   import { useGradeStats } from '@/composables/useGradeStats'
   …
   watch(() => props.subjectId, loadDraft, { immediate: true })

   /** Grades in roster order - the input for the metrics. */
   const draftGrades = computed(() => students.map((student) => draft.value[student.id] ?? null))

   // The metrics follow the DRAFT, not the store: they update as you type.
   const stats = useGradeStats(draftGrades)

   …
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
   …
             :label="`Assessment for ${student.firstName} ${student.lastName}`"
             @update:model-value="(value) => (draft[student.id] = value)"
           />
         </li>
       </ul>

       <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
         <span v-for="grade in GRADES" :key="grade">
           {{ grade }}: {{ stats.distribution.value[grade] }}×
         </span>
   ```

   In `src/views/student/DashboardView.vue`, which also receives the *Rating* column and the *Compare* link of step 4:

   **✎ `src/views/student/DashboardView.vue`** — changed
   <!-- from: tutorial/steps/14-cohort-comparison-chart/src/views/student/DashboardView.vue -->
   ```vue
   <script setup lang="ts">
   import { computed } from 'vue'
   import { RouterLink } from 'vue-router'
   import { storeToRefs } from 'pinia'
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { useGradeStats } from '@/composables/useGradeStats'
   import { formatAverage, gradeLabel } from '@/lib/grades'
   …
     if (user === null) return []
     return gradesStore.gradesForStudent(user.id)
   })

   const ownGrades = computed(() => rows.value.map((row) => row.grade))
   const stats = useGradeStats(ownGrades)
   </script>
   …
       <h2 v-if="currentUser" class="text-2xl font-semibold">Hello {{ currentUser.firstName }}</h2>

       <div class="grid gap-4 sm:grid-cols-3">
         <StatTile
           label="Average"
           :value="formatAverage(stats.average.value)"
           hint="across all assessed subjects"
         />
         <StatTile label="Assessed subjects" :value="`${stats.count.value} / ${stats.total.value}`" />
         <StatTile
           label="Passed"
           :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
         />
       </div>

       <div class="rounded-lg border border-slate-200 bg-white">
         <!-- An empty table looks like a bug. Say what's going on instead. -->
         <EmptyState
           v-if="stats.isEmpty.value"
   …
             <tr>
               <th class="px-4 py-2 font-medium">Subject</th>
               <th class="px-4 py-2 font-medium">Semester</th>
               <th class="px-4 py-2 font-medium">Grade</th>
               <th class="px-4 py-2 font-medium">Rating</th>
               <th class="px-4 py-2"><span class="sr-only">Action</span></th>
             </tr>
           </thead>
           <tbody class="divide-y divide-slate-200">
             <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
   …
                 <div class="text-xs text-slate-500">
                   {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
                 </div>
               </td>
               <td class="px-4 py-3 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
               <td class="px-4 py-3"><GradeBadge :grade="row.grade" /></td>
               <td class="px-4 py-3 text-slate-500">
                 {{ row.grade === null ? 'not assessed yet' : gradeLabel(row.grade) }}
               </td>
               <td class="px-4 py-3 text-right">
                 <RouterLink
                   :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
                   class="font-medium text-sky-700 hover:underline"
                 >
                   Compare
                 </RouterLink>
               </td>
             </tr>
   ```

   The subject list stays as it is. It needs one average for **each row** inside a `map`, and a
   composable is meant to be called once during setup, not in a loop. For a value per row, the plain
   function `average()` is the right tool.

4. **Create `views/student/SubjectMirrorView.vue`** under `/student/grades/:subjectId`, with the name
   `student-subject` and `props: true`. In the dashboard, add a *Rating* column that shows
   `gradeLabel(row.grade)` and a *Compare* link in each row that leads to this page. Add the route in `src/router/index.ts`:

   **✎ `src/router/index.ts`** — changed
   <!-- from: tutorial/steps/14-cohort-comparison-chart/src/router/index.ts -->
   ```ts
         component: () => import('@/views/student/DashboardView.vue'),
         meta: { role: 'student' },
       },
       {
         path: '/student/grades/:subjectId',
         name: 'student-subject',
         props: true,
         component: () => import('@/views/student/SubjectMirrorView.vue'),
         meta: { role: 'student' },
       },
       {
   ```

   The view with the rank tile of step 8 and the chart of step 6:

   **★ `src/views/student/SubjectMirrorView.vue`** — new file
   <!-- from: tutorial/steps/14-cohort-comparison-chart/src/views/student/SubjectMirrorView.vue -->
   ```vue
   <script setup lang="ts">
   import { computed } from 'vue'
   import { RouterLink } from 'vue-router'
   import { storeToRefs } from 'pinia'
   import { subjects } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { useGradeStats } from '@/composables/useGradeStats'
   import { formatAverage, gradeLabel } from '@/lib/grades'
   import EmptyState from '@/components/EmptyState.vue'
   import GradeBadge from '@/components/GradeBadge.vue'
   import GradeDistributionChart from '@/components/GradeDistributionChart.vue'
   import StatTile from '@/components/StatTile.vue'

   const props = defineProps<{ subjectId: string }>()

   const auth = useAuthStore()
   const gradesStore = useGradesStore()
   const { currentUser } = storeToRefs(auth)

   /** The ID comes from the URL - `undefined` means: no such subject. */
   const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))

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
     <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white">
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
     </div>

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
         <div class="rounded-lg border border-slate-200 bg-white p-4">
           <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">My assessment</p>
           <div class="mt-2 flex items-center gap-3">
             <GradeBadge :grade="ownGrade" highlight />
             <span class="text-sm text-slate-500">
               {{ ownGrade === null ? 'not assessed yet' : gradeLabel(ownGrade) }}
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

       <section class="rounded-lg border border-slate-200 bg-white p-6">
         <h3 class="font-semibold">Comparison</h3>
         <p class="mb-6 text-sm text-slate-500">Distribution of all assessments – anonymous.</p>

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
       </section>
     </div>
   </template>
   ```

5. **Keep it anonymous by never handing the view the names.**

   <!-- example -->
   ```ts
   const classGrades = computed(() => gradesStore.gradesForSubject(props.subjectId))
   ```

   The view receives a list of grades without any link to people. What a view never receives, it cannot
   display by accident. That is the difference between "we do not show the names" and "we do not have
   them".

6. **Create `components/GradeDistributionChart.vue`** with five bars, deliberately without a chart
   library. The height of a bar is a percentage relative to the tallest one, which is plain CSS, and a
   library for this would add around 100 kB that nobody needs. An inline `:style` is appropriate here,
   because the value is calculated. For everything else, keep using classes:

   <!-- example -->
   ```vue
   <div :style="{ height: `${(count / peak) * 100}%` }" />
   ```

   A chart conveys nothing to a screen reader by itself, so give every bar an `aria-label` that names the grade and its count. The whole component:

   **★ `src/components/GradeDistributionChart.vue`** — new file
   <!-- from: tutorial/steps/14-cohort-comparison-chart/src/components/GradeDistributionChart.vue -->
   ```vue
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

   // Tailwind can't find class names assembled at runtime (`bg-${color}-500`
   // would simply not be in the finished CSS). Hence a written-out mapping.
   const BAR_CLASSES: Record<Grade, string> = {
     1: 'bg-emerald-500',
     2: 'bg-lime-500',
     3: 'bg-amber-400',
     4: 'bg-orange-500',
     5: 'bg-red-500',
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
           <span class="text-xs font-medium text-slate-500 tabular-nums">{{ bar.count }}</span>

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
                 bar.isOwn && 'ring-2 ring-slate-900',
               ]"
               :style="{ height: `${Math.max(bar.heightPercent, 2)}%` }"
               role="img"
               :aria-label="`Grade ${bar.grade} (${gradeLabel(bar.grade)}): ${bar.count} of ${total}`"
             />
           </div>

           <span
             class="text-sm font-semibold tabular-nums"
             :class="bar.isOwn ? 'text-sky-700' : 'text-slate-500'"
           >
             {{ bar.grade }}
           </span>
           <span class="text-xs text-slate-500 tabular-nums">{{ bar.share }} %</span>
         </div>
       </div>

       <p v-if="ownGrade !== null" class="mt-4 text-xs text-slate-500">
         The outlined bar contains your own grade. Everything here is anonymous.
       </p>
     </div>
   </template>
   ```

   **Try it:** remove `h-36` from the track of the bars and look at the chart. The bars vanish, because a
   percentage height needs a parent with a known height. Put `h-36` back afterwards.

7. **Highlight the trainee's own grade.** `GradeBadge` gets an optional `highlight` prop and a `title`
   with the label of the grade. Destructure the props so that you can give `highlight` a default value:

   <!-- example -->
   ```ts
   const { grade, highlight = false } = defineProps<{ grade: Grade | null; highlight?: boolean }>()
   ```

   Open `src/components/GradeBadge.vue`. The badge still uses its scoped CSS from [chapter 02](02-first-component.md). When `highlight` is
   set, it adds a class `.highlight` that draws an outline:

   **✎ `src/components/GradeBadge.vue`** — changed
   <!-- from: tutorial/steps/14-cohort-comparison-chart/src/components/GradeBadge.vue -->
   ```vue
   <script setup lang="ts">
   import { computed } from 'vue'
   import { formatGrade, gradeLabel } from '@/lib/grades'
   import type { Grade } from '@/types/domain'

   // Destructuring props with a default: `highlight` is `false` unless set.
   const { grade, highlight = false } = defineProps<{
     grade: Grade | null
     highlight?: boolean
   }>()

   const title = computed(() => (grade === null ? 'Not assessed yet' : gradeLabel(grade)))
   </script>

   <template>
     <span class="badge" :class="{ highlight }" :title="title">{{ formatGrade(grade) }}</span>
   </template>
   …
     border-radius: 0.5rem;
     padding: 0.25rem 0.5rem;
     background: #e2e8f0;
     font-variant-numeric: tabular-nums;
   }

   .highlight {
     outline: 2px solid #0369a1;
     outline-offset: 2px;
     font-weight: 600;
   }
   ```

8. **Add a tile for the rank:** the number of grades in the cohort that are better than your own, plus
   one. People with the same grade share a rank, and the `hint` of the tile should say so.

### Polish

The chart is the first place where Tailwind does real layout work. The track of each bar uses
`flex h-36 w-full items-end`, where the **fixed** height is essential, because a percentage height needs
a parent whose height is known. The bars use `rounded-t-md transition-[height] duration-300`, so that
they animate when the data changes. An empty bar gets `opacity-25`, and your own bar gets
`ring-2 ring-slate-900`. The five colours are written out in a table: `bg-emerald-500`, `bg-lime-500`,
`bg-amber-400`, `bg-orange-500` and `bg-red-500`. Chapter 17 turns them into design tokens.

## What's still simplified

The comparison works, with these limitations.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| The comparison includes every trainee that exists. | With one academy that is the cohort. Later it will be the trainee's own year only. | [Chapter 15](15-four-academies.md) |
| `/student/grades/f99` only checks whether the subject exists. | The question of whether this person may see it arrives with the academies. | [Chapter 15](15-four-academies.md) |
| The grade labels are neutral, such as "good". | Labels specific to an academy come later. | [Chapter 15](15-four-academies.md), [Chapter 21](21-i18n.md) |
| The colours of the bars are fixed. | Design tokens come later. | [Chapter 17](17-tailwind-layout.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] A *Compare* link in the dashboard leads to a page such as `/student/grades/f01`.
- [ ] The comparison covers ten grades and shows **not a single name**.
- [ ] The trainee's own grade is highlighted.
- [ ] There are five bars. The tallest fills the available height, and grades that nobody received
      appear as a faint stub.
- [ ] A subject without grades shows an empty state instead of five zeros.
- [ ] In the assessment form, the key figures change **while you type**, not only after saving.
- [ ] Neither names nor matriculation numbers appear in the DOM of the chart.
- [ ] The bars add up to the number of grades given, and the percentages to roughly 100.
- [ ] Your own grade also appears as a key figure above the chart.
- [ ] `/student/grades/f99` shows a message instead of crashing.

## Commit

Trainees can now compare themselves without exposing anyone, so save this state.

```bash
git add -A && git commit -m "feat: cohort comparison with grade distribution"
```

## Further reading

- [Concepts: Composables](../concepts/09-composables.md) explains `MaybeRefOrGetter` and `toValue`.
- [Concepts: Derived data and empty states](../concepts/11-derived-data-and-empty-states.md) discusses the comparison and
  the chart.
- `tutorial/steps/14-cohort-comparison-chart/src/components/GradeDistributionChart.vue` contains the chart with
  explanatory comments.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/14-cohort-comparison-chart/`](../../steps/14-cohort-comparison-chart/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 14
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/14-cohort-comparison-chart
```

**8 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue
    EmptyState.vue
    GradeBadge.vue ............... ✎ changed
    GradeDistributionChart.vue ...     ★ new
    GradeInput.vue
    StatTile.vue
  composables/
    useGradeStats.ts .............     ★ new
    useLocalStorage.ts
    useRandomGrades.ts
  data/
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts .................... ✎ changed
    strings.ts
  router/
    index.ts ..................... ✎ changed
  stores/
    auth.ts
    grades.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue ......... ✎ changed
      SubjectListView.vue
    student/
      DashboardView.vue .......... ✎ changed
      SubjectMirrorView.vue ......     ★ new
    LoginView.vue
    NotFoundView.vue
  App.vue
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

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details open><summary><code>src/components/GradeBadge.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-import { formatGrade } from '@/lib/grades'
+import { computed } from 'vue'
+import { formatGrade, gradeLabel } from '@/lib/grades'
 import type { Grade } from '@/types/domain'
 
-defineProps<{
+// Destructuring props with a default: `highlight` is `false` unless set.
+const { grade, highlight = false } = defineProps<{
   grade: Grade | null
+  highlight?: boolean
 }>()
+
+const title = computed(() => (grade === null ? 'Not assessed yet' : gradeLabel(grade)))
 </script>
 
 <template>
-  <span class="badge">{{ formatGrade(grade) }}</span>
+  <span class="badge" :class="{ highlight }" :title="title">{{ formatGrade(grade) }}</span>
 </template>
 
 <!--
   `scoped` limits these rules to this component: Vue adds a unique attribute
   to the elements and to the selectors. From chapter 17 on, Tailwind classes
   replace this block - but you should have seen scoped CSS once.
 -->
 <style scoped>
 .badge {
   display: inline-flex;
   min-width: 2rem;
   justify-content: center;
   border-radius: 0.5rem;
   padding: 0.25rem 0.5rem;
   background: #e2e8f0;
   font-variant-numeric: tabular-nums;
+}
+
+.highlight {
+  outline: 2px solid #0369a1;
+  outline-offset: 2px;
+  font-weight: 600;
 }
 </style>
```

</details>

<details><summary><code>src/components/GradeDistributionChart.vue</code> — new</summary>

```vue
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

// Tailwind can't find class names assembled at runtime (`bg-${color}-500`
// would simply not be in the finished CSS). Hence a written-out mapping.
const BAR_CLASSES: Record<Grade, string> = {
  1: 'bg-emerald-500',
  2: 'bg-lime-500',
  3: 'bg-amber-400',
  4: 'bg-orange-500',
  5: 'bg-red-500',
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
        <span class="text-xs font-medium text-slate-500 tabular-nums">{{ bar.count }}</span>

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
              bar.isOwn && 'ring-2 ring-slate-900',
            ]"
            :style="{ height: `${Math.max(bar.heightPercent, 2)}%` }"
            role="img"
            :aria-label="`Grade ${bar.grade} (${gradeLabel(bar.grade)}): ${bar.count} of ${total}`"
          />
        </div>

        <span
          class="text-sm font-semibold tabular-nums"
          :class="bar.isOwn ? 'text-sky-700' : 'text-slate-500'"
        >
          {{ bar.grade }}
        </span>
        <span class="text-xs text-slate-500 tabular-nums">{{ bar.share }} %</span>
      </div>
    </div>

    <p v-if="ownGrade !== null" class="mt-4 text-xs text-slate-500">
      The outlined bar contains your own grade. Everything here is anonymous.
    </p>
  </div>
</template>
```

</details>

<details><summary><code>src/composables/useGradeStats.ts</code> — new</summary>

```ts
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { average, distribution, gradedCount, passRate } from '@/lib/grades'
import type { Grade } from '@/types/domain'

/**
 * Bundles the metrics for a list of grades as `computed`s.
 *
 * `MaybeRefOrGetter<T>` is the usual signature for composable inputs: you may
 * pass a plain value, a `ref` or a function. `toValue()` unwraps all three.
 * That keeps reactivity intact - with `(grades: Grade[])` as the parameter,
 * the value would be frozen at call time and the stats would never update.
 */
export function useGradeStats(source: MaybeRefOrGetter<readonly (Grade | null)[]>) {
  const grades = computed(() => toValue(source))

  return {
    grades,
    /** Number of grades actually assigned. */
    count: computed(() => gradedCount(grades.value)),
    /** Total number of places, including the ones not assessed yet. */
    total: computed(() => grades.value.length),
    /** Average, or `null` when nothing has been assessed yet. */
    average: computed(() => average(grades.value)),
    /** How often each grade 1..5 occurs. */
    distribution: computed(() => distribution(grades.value)),
    /** Pass rate in percent, or `null`. */
    passRate: computed(() => passRate(grades.value)),
    /** Tallest bar in the chart - the basis for scaling. */
    peak: computed(() => Math.max(...Object.values(distribution(grades.value)), 1)),
    isEmpty: computed(() => gradedCount(grades.value) === 0),
    isComplete: computed(
      () => grades.value.length > 0 && gradedCount(grades.value) === grades.value.length,
    ),
  }
}
```

</details>

<details open><summary><code>src/lib/grades.ts</code> — changed</summary>

```diff
 import { GRADES, type Grade } from '@/types/domain'
 
 /** Distribution: how often each grade occurs. */
 export type GradeDistribution = Record<Grade, number>
 
+/** Neutral labels - they apply as long as no academy is involved. */
+const DEFAULT_GRADE_LABELS: Record<Grade, string> = {
+  1: 'very good',
+  2: 'good',
+  3: 'satisfactory',
+  4: 'sufficient',
+  5: 'insufficient',
+}
+
 /**
  * Type guard from `unknown` to `Grade`.
  *
  * After `if (isGrade(x))`, TypeScript treats `x` as a `Grade` - the only clean
  * way to get from runtime data (form input, localStorage, an HTTP response)
  * into a narrow type.
  */
 export function isGrade(value: unknown): value is Grade {
   return typeof value === 'number' && GRADES.includes(value as Grade)
 }
 
 /**
  * Parses form input into a grade.
  * Empty input -> `null` (= not assessed). Invalid input -> `undefined`.
  *
  * The distinction matters: "field cleared" is a valid action, "field contains
  * 7" is an error the UI has to report.
  */
 export function parseGrade(input: string): Grade | null | undefined {
   const trimmed = input.trim()
   if (trimmed === '') return null
 
   // Number('') would be 0 - that's why the empty check comes first.
   const value = Number(trimmed.replace(',', '.'))
   return isGrade(value) ? value : undefined
 }
 
+/**
+ * The label for a grade. The second parameter is optional - chapter 15 passes
+ * in a table per academy. The function stays pure: it knows no academy, it
+ * only gets handed a table.
+ */
+export function gradeLabel(
+  grade: Grade,
+  labels: Record<Grade, string> = DEFAULT_GRADE_LABELS,
+): string {
+  return labels[grade]
+}
+
 /** Display of a possibly missing grade. */
 export function formatGrade(grade: Grade | null): string {
   return grade === null ? '–' : String(grade)
 }
 
 /** German grade notation with one decimal place: 2.3333 -> "2,3". */
 export function formatAverage(value: number | null): string {
   return value === null ? '–' : value.toFixed(1).replace('.', ',')
 }
 
+/** A 5 counts as failed, everything else as passed. */
+export function isPassing(grade: Grade): boolean {
+  return grade <= 4
+}
+
 /**
  * Average across all *assigned* grades. `null` entries don't count (they are
  * not 0, they simply don't exist).
  * Returns `null` when there is nothing to average - never NaN to the outside.
  */
 export function average(grades: readonly (Grade | null)[]): number | null {
   const given = grades.filter((grade): grade is Grade => grade !== null)
   if (given.length === 0) return null
 
   const sum = given.reduce((total, grade) => total + grade, 0)
   return sum / given.length
 }
 
 /** Counts per grade. Grades with no occurrence are in there with 0, not missing. */
 export function distribution(grades: readonly (Grade | null)[]): GradeDistribution {
   const result = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } satisfies GradeDistribution
 
   for (const grade of grades) {
     if (grade !== null) result[grade] += 1
   }
   return result
 }
 
 /** Number of grades actually assigned. */
 export function gradedCount(grades: readonly (Grade | null)[]): number {
   return grades.reduce<number>((count, grade) => (grade === null ? count : count + 1), 0)
+}
+
+/** Pass rate in percent (0-100), `null` without assigned grades. */
+export function passRate(grades: readonly (Grade | null)[]): number | null {
+  const given = grades.filter((grade): grade is Grade => grade !== null)
+  if (given.length === 0) return null
+
+  return (given.filter(isPassing).length / given.length) * 100
 }
```

</details>

<details open><summary><code>src/router/index.ts</code> — changed</summary>

```diff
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
       path: '/student/grades',
       name: 'student-dashboard',
       component: () => import('@/views/student/DashboardView.vue'),
       meta: { role: 'student' },
     },
     {
+      path: '/student/grades/:subjectId',
+      name: 'student-subject',
+      props: true,
+      component: () => import('@/views/student/SubjectMirrorView.vue'),
+      meta: { role: 'student' },
+    },
+    {
       path: '/:pathMatch(.*)*',
       name: 'not-found',
       component: () => import('@/views/NotFoundView.vue'),
       meta: { public: true },
     },
   ],
 })
 
 /** Where a role lands after signing in. */
 function homeRouteFor(role: Role) {
   return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }
 }
 
 /** True while `signOut()` is navigating; the guard below reads it. */
 let signingOut = false
 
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
 
   // Signing out. A view's own leave guard has run before this one, with the
   // user still signed in, and has agreed. Only now does the session end.
   if (signingOut && to.name === 'login') {
     auth.logout()
     return true
   }
 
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
 
 /**
  * Leaves the page first and signs out second. The other way round, a view with
  * unsaved work would be asked about it when its user is already gone.
  */
 async function signOut() {
   signingOut = true
   try {
     await router.push({ name: 'login' })
   } finally {
     signingOut = false
   }
 }
 
 export default router
 export { homeRouteFor, signOut }
```

</details>

<details open><summary><code>src/views/lecturer/GradeEntryView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed, ref, watch } from 'vue'
 import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
 import { students, subjects } from '@/data/seed'
 import { useGradesStore } from '@/stores/grades'
-import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
+import { formatAverage } from '@/lib/grades'
 import { GRADES, type Grade, type StudentId } from '@/types/domain'
+import { useGradeStats } from '@/composables/useGradeStats'
 import { useRandomGrades } from '@/composables/useRandomGrades'
 import GradeInput from '@/components/GradeInput.vue'
 import StatTile from '@/components/StatTile.vue'
 
 // Comes from the route (`props: true` in the router).
 const props = defineProps<{ subjectId: string }>()
 
 const gradesStore = useGradesStore()
 const { randomGradesFor } = useRandomGrades()
 
 /**
  * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
  * must not crash the view. `undefined` means: no such subject.
  */
 const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))
 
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
 const draftGrades = computed(() => students.map((student) => draft.value[student.id] ?? null))
 
+// The metrics follow the DRAFT, not the store: they update as you type.
+const stats = useGradeStats(draftGrades)
+
 /** Does the draft differ from the saved state? Derived, never maintained. */
 const isDirty = computed(() =>
   students.some(
     (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
   ),
 )
 
 function fillRandom() {
   // One new object instead of ten single assignments: one assignment, one
   // render. And it fills the draft, not the store - you see the result first.
   draft.value = randomGradesFor(students.map((student) => student.id))
 }
 
 function clearAll() {
   draft.value = Object.fromEntries(students.map((student) => [student.id, null]))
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
   <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white p-8">
     <p class="font-medium">Subject not found</p>
     <p class="mt-1 text-sm text-slate-500">There is nothing here with the ID «{{ subjectId }}».</p>
     <RouterLink
       :to="{ name: 'lecturer-subjects' }"
       class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
     >
       Back to the overview
     </RouterLink>
   </div>
 
   <div v-else class="space-y-6">
     <div>
       <RouterLink
         :to="{ name: 'lecturer-subjects' }"
         class="text-sm text-slate-500 hover:underline"
       >
         ← All subjects
       </RouterLink>
       <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
       <p class="text-sm text-slate-500">
         {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
       </p>
     </div>
 
-    <div class="grid gap-4 sm:grid-cols-2">
-      <StatTile label="Assessed" :value="`${gradedCount(draftGrades)} / ${students.length}`" />
-      <StatTile label="Average" :value="formatAverage(average(draftGrades))" />
+    <div class="grid gap-4 sm:grid-cols-3">
+      <StatTile label="Assessed" :value="`${stats.count.value} / ${stats.total.value}`" />
+      <StatTile label="Average" :value="formatAverage(stats.average.value)" />
+      <StatTile
+        label="Passed"
+        :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
+      />
     </div>
 
     <div class="flex flex-wrap items-center gap-2">
       <button
         type="button"
         class="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
         @click="fillRandom"
       >
         Fill at random
       </button>
       <button
         type="button"
         class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
         @click="clearAll"
       >
         Clear
       </button>
       <button
         type="button"
         class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200 disabled:opacity-50"
         :disabled="!isDirty"
         @click="loadDraft"
       >
         Discard
       </button>
       <button
         type="button"
         class="rounded bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
         :disabled="!isDirty"
         @click="save"
       >
         Save
       </button>
     </div>
 
     <p v-if="isDirty" class="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
       Unsaved changes.
     </p>
     <p v-else-if="savedAt" class="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
       Saved at {{ savedAt.toLocaleTimeString() }}.
     </p>
 
     <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
       <li
         v-for="student in students"
         :key="student.id"
         class="flex items-center justify-between px-4 py-2"
       >
         <span>
           {{ student.lastName }}, {{ student.firstName }}
           <span class="ml-2 text-xs text-slate-400 tabular-nums">
             {{ student.matriculationNumber }}
           </span>
         </span>
         <!--
           `v-model` written out in its two halves. The reason is the type:
           draft[id] may be `undefined` according to TypeScript
           (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`. With
           the two halves the value can be normalised on the way in. v-model is
           exactly this shorthand.
         -->
         <GradeInput
           :model-value="draft[student.id] ?? null"
           :label="`Assessment for ${student.firstName} ${student.lastName}`"
           @update:model-value="(value) => (draft[student.id] = value)"
         />
       </li>
     </ul>
 
     <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
       <span v-for="grade in GRADES" :key="grade">
-        {{ grade }}: {{ distribution(draftGrades)[grade] }}×
+        {{ grade }}: {{ stats.distribution.value[grade] }}×
       </span>
     </p>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/student/DashboardView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
+import { RouterLink } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
-import { average, formatAverage, gradedCount } from '@/lib/grades'
+import { useGradeStats } from '@/composables/useGradeStats'
+import { formatAverage, gradeLabel } from '@/lib/grades'
 import EmptyState from '@/components/EmptyState.vue'
 import GradeBadge from '@/components/GradeBadge.vue'
 import StatTile from '@/components/StatTile.vue'
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
 const { currentUser } = storeToRefs(auth)
 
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
   return gradesStore.gradesForStudent(user.id)
 })
 
 const ownGrades = computed(() => rows.value.map((row) => row.grade))
-const graded = computed(() => gradedCount(ownGrades.value))
+const stats = useGradeStats(ownGrades)
 </script>
 
 <template>
   <div class="space-y-6">
     <h2 v-if="currentUser" class="text-2xl font-semibold">Hello {{ currentUser.firstName }}</h2>
 
     <div class="grid gap-4 sm:grid-cols-3">
       <StatTile
         label="Average"
-        :value="formatAverage(average(ownGrades))"
+        :value="formatAverage(stats.average.value)"
         hint="across all assessed subjects"
       />
-      <StatTile label="Assessed subjects" :value="`${graded} / ${rows.length}`" />
-      <StatTile label="Open" :value="String(rows.length - graded)" />
+      <StatTile label="Assessed subjects" :value="`${stats.count.value} / ${stats.total.value}`" />
+      <StatTile
+        label="Passed"
+        :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
+      />
     </div>
 
     <div class="rounded-lg border border-slate-200 bg-white">
       <!-- An empty table looks like a bug. Say what's going on instead. -->
       <EmptyState
-        v-if="graded === 0"
+        v-if="stats.isEmpty.value"
         title="No assessments yet"
         description="Once your instructor records something, it shows up here."
       />
 
       <table v-else class="w-full text-left text-sm">
         <thead class="border-b border-slate-300 text-slate-500">
           <tr>
             <th class="px-4 py-2 font-medium">Subject</th>
             <th class="px-4 py-2 font-medium">Semester</th>
             <th class="px-4 py-2 font-medium">Grade</th>
+            <th class="px-4 py-2 font-medium">Rating</th>
+            <th class="px-4 py-2"><span class="sr-only">Action</span></th>
           </tr>
         </thead>
         <tbody class="divide-y divide-slate-200">
-          <tr v-for="row in rows" :key="row.subject.id">
+          <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
             <td class="px-4 py-3">
               <div class="font-medium">{{ row.subject.name }}</div>
               <div class="text-xs text-slate-500">
                 {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
               </div>
             </td>
             <td class="px-4 py-3 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
             <td class="px-4 py-3"><GradeBadge :grade="row.grade" /></td>
+            <td class="px-4 py-3 text-slate-500">
+              {{ row.grade === null ? 'not assessed yet' : gradeLabel(row.grade) }}
+            </td>
+            <td class="px-4 py-3 text-right">
+              <RouterLink
+                :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
+                class="font-medium text-sky-700 hover:underline"
+              >
+                Compare
+              </RouterLink>
+            </td>
           </tr>
         </tbody>
       </table>
     </div>
   </div>
 </template>
```

</details>

<details><summary><code>src/views/student/SubjectMirrorView.vue</code> — new</summary>

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { subjects } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { useGradeStats } from '@/composables/useGradeStats'
import { formatAverage, gradeLabel } from '@/lib/grades'
import EmptyState from '@/components/EmptyState.vue'
import GradeBadge from '@/components/GradeBadge.vue'
import GradeDistributionChart from '@/components/GradeDistributionChart.vue'
import StatTile from '@/components/StatTile.vue'

const props = defineProps<{ subjectId: string }>()

const auth = useAuthStore()
const gradesStore = useGradesStore()
const { currentUser } = storeToRefs(auth)

/** The ID comes from the URL - `undefined` means: no such subject. */
const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))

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
  <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white">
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
  </div>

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
      <div class="rounded-lg border border-slate-200 bg-white p-4">
        <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">My assessment</p>
        <div class="mt-2 flex items-center gap-3">
          <GradeBadge :grade="ownGrade" highlight />
          <span class="text-sm text-slate-500">
            {{ ownGrade === null ? 'not assessed yet' : gradeLabel(ownGrade) }}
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

    <section class="rounded-lg border border-slate-200 bg-white p-6">
      <h3 class="font-semibold">Comparison</h3>
      <p class="mb-6 text-sm text-slate-500">Distribution of all assessments – anonymous.</p>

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
    </section>
  </div>
</template>
```

</details>

<!-- listing:end -->
