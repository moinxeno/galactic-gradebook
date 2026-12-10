<script setup lang="ts">
import { computed, ref } from 'vue'
import { createGradeBook, students, subjects } from '@/data/seed'
import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
import { GRADES, type SubjectId } from '@/types/domain'
import GradeBadge from '@/components/GradeBadge.vue'
import StatTile from '@/components/StatTile.vue'

const book = ref(createGradeBook())

/** All grades of one subject, in roster order. */
function gradesOf(subjectId: SubjectId) {
  return students.map((student) => book.value[subjectId]?.[student.id] ?? null)
}

/**
 * A row is more than a subject: it carries progress and average along with
 * it. That enrichment belongs in a `computed`, not in the template - there it
 * would run again on every render.
 */
const rows = computed(() =>
  subjects.map((subject) => {
    const grades = gradesOf(subject.id)
    const graded = gradedCount(grades)

    return {
      subject,
      graded,
      isComplete: graded === students.length,
      average: average(grades),
    }
  }),
)

const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)

// flatMap: one list of every grade across every subject, then one average.
const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))

// The selection lives in a ref. A reload forgets it - chapter 06 fixes that.
const selectedId = ref<SubjectId | null>(null)

const selected = computed(() => subjects.find((subject) => subject.id === selectedId.value))
const selectedGrades = computed(() => (selectedId.value === null ? [] : gradesOf(selectedId.value)))
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>

    <!-- The list -->
    <template v-if="selected === undefined">
      <div class="grid gap-4 sm:grid-cols-3">
        <StatTile label="Subjects" :value="String(subjects.length)" />
        <StatTile
          label="Open"
          :value="String(openCount)"
          :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
        />
        <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
      </div>

      <table class="w-full text-left text-sm">
        <thead class="border-b border-slate-300 text-slate-500">
          <tr>
            <th class="py-2 pr-4 font-medium">Subject</th>
            <th class="py-2 pr-4 font-medium">Semester</th>
            <th class="py-2 pr-4 font-medium">Progress</th>
            <th class="py-2 pr-4 text-right font-medium">Ø</th>
            <th class="py-2"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-100">
            <td class="py-3 pr-4">
              <div class="font-medium">{{ row.subject.name }}</div>
              <div class="text-xs text-slate-500">
                {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
              </div>
            </td>
            <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
            <td
              class="py-3 pr-4 tabular-nums"
              :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
            >
              {{ row.graded }} / {{ students.length }}
            </td>
            <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
            <td class="py-3 text-right">
              <button
                type="button"
                class="font-medium text-sky-700 hover:underline"
                @click="selectedId = row.subject.id"
              >
                {{ row.isComplete ? 'Edit' : 'Assess' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </template>

    <!-- One subject -->
    <template v-else>
      <div>
        <button
          type="button"
          class="text-sm text-slate-500 hover:underline"
          @click="selectedId = null"
        >
          ← All subjects
        </button>
        <h2 class="mt-1 text-2xl font-semibold">{{ selected.name }}</h2>
        <p class="text-sm text-slate-500">
          {{ selected.shortName }} · semester {{ selected.semester }} · {{ selected.ects }} ECTS
        </p>
      </div>

      <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        <li
          v-for="(student, index) in students"
          :key="student.id"
          class="flex items-center justify-between px-4 py-2"
        >
          <span>
            {{ student.lastName }}, {{ student.firstName }}
            <span class="ml-2 text-xs text-slate-400 tabular-nums">
              {{ student.matriculationNumber }}
            </span>
          </span>
          <GradeBadge :grade="selectedGrades[index] ?? null" />
        </li>
      </ul>

      <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
        <span v-for="grade in GRADES" :key="grade">
          {{ grade }}: {{ distribution(selectedGrades)[grade] }}×
        </span>
      </p>
    </template>
  </main>
</template>
