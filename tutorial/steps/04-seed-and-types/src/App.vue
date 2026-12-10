<script setup lang="ts">
import { computed, ref } from 'vue'
import { createGradeBook, students, subjects } from '@/data/seed'
import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
import { GRADES } from '@/types/domain'
import GradeBadge from '@/components/GradeBadge.vue'
import StatTile from '@/components/StatTile.vue'

// Hardcoded for one more chapter: chapter 05 lets you pick a subject.
const subjectId = 'f01'

const book = ref(createGradeBook())
const subject = subjects.find((entry) => entry.id === subjectId)

/** One grade per trainee, in roster order. */
const grades = computed(() =>
  students.map((student) => book.value[subjectId]?.[student.id] ?? null),
)

const stats = computed(() => ({
  graded: gradedCount(grades.value),
  average: average(grades.value),
  distribution: distribution(grades.value),
}))
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <div>
      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
      <p v-if="subject" class="mt-1 text-slate-500">
        {{ subject.name }} · {{ subject.shortName }} · semester {{ subject.semester }}
      </p>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <StatTile label="Assessed" :value="`${stats.graded} / ${students.length}`" />
      <StatTile label="Average" :value="formatAverage(stats.average)" />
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
        <GradeBadge :grade="grades[index] ?? null" />
      </li>
    </ul>

    <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
      <span v-for="grade in GRADES" :key="grade"
        >{{ grade }}: {{ stats.distribution[grade] }}×</span
      >
    </p>
  </main>
</template>
