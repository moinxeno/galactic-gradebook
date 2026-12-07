<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { students, subjects } from '@/data/seed'
import { useGradesStore } from '@/stores/grades'
import { average, formatAverage } from '@/lib/grades'
import StatTile from '@/components/StatTile.vue'

const gradesStore = useGradesStore()
const { gradedCountBySubject } = storeToRefs(gradesStore)

/**
 * A row is more than a subject: it carries progress and average along with
 * it. That enrichment belongs in a `computed`, not in the template - there it
 * would run again on every render.
 */
const rows = computed(() =>
  subjects.map((subject) => {
    const graded = gradedCountBySubject.value[subject.id] ?? 0

    return {
      subject,
      graded,
      isComplete: graded === students.length,
      average: average(gradesStore.gradesForSubject(subject.id)),
    }
  }),
)

const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
const totalAverage = computed(() =>
  average(subjects.flatMap((subject) => gradesStore.gradesForSubject(subject.id))),
)
</script>

<template>
  <div class="space-y-6">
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
            <!-- A named route with params - no URL strings glued together by hand. -->
            <RouterLink
              :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }"
              class="font-medium text-sky-700 hover:underline"
            >
              {{ row.isComplete ? 'Edit' : 'Assess' }}
            </RouterLink>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
