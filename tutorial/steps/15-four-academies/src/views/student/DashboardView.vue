<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { useGradeStats } from '@/composables/useGradeStats'
import { formatAverage, gradeLabel } from '@/lib/grades'
import EmptyState from '@/components/EmptyState.vue'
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

    <div class="rounded-lg border border-slate-200 bg-white">
      <!-- An empty table looks like a bug. Say what's going on instead. -->
      <EmptyState
        v-if="stats.isEmpty.value"
        title="No assessments yet"
        :description="`Once your ${academy?.lecturerLabel ?? 'instructor'} records something, it shows up here.`"
      />

      <table v-else class="w-full text-left text-sm">
        <thead class="border-b border-slate-300 text-slate-500">
          <tr>
            <th class="px-4 py-2 font-medium">{{ academy?.subjectLabel }}</th>
            <th class="px-4 py-2 font-medium">Semester</th>
            <th class="px-4 py-2 font-medium">Grade</th>
            <th class="px-4 py-2 font-medium">Rating</th>
            <th class="px-4 py-2"><span class="sr-only">Action</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
            <td class="px-4 py-3">
              <div class="font-medium">{{ row.subject.name }}</div>
              <div class="text-xs text-slate-500">
                {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
              </div>
            </td>
            <td class="px-4 py-3 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
            <td class="px-4 py-3"><GradeBadge :grade="row.grade" /></td>
            <td class="px-4 py-3 text-slate-500">
              {{
                row.grade === null
                  ? 'not assessed yet'
                  : gradeLabel(row.grade, academy?.gradeLabels)
              }}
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
        </tbody>
      </table>
    </div>
  </div>
</template>
