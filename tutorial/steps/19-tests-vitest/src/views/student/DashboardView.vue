<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { useGradeStats } from '@/composables/useGradeStats'
import { formatAverage, gradeLabel } from '@/lib/grades'
import AcademyBanner from '@/components/AcademyBanner.vue'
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
    <AcademyBanner
      v-if="currentUser && academy"
      :academy="academy"
      :title="`Hello ${currentUser.firstName}`"
      :subtitle="`${academy.studentLabel} · ${academy.name}`"
    />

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
            {{
              row.grade === null ? 'not assessed yet' : gradeLabel(row.grade, academy?.gradeLabels)
            }}
          </td>
          <td class="py-3 text-right">
            <RouterLink
              :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
              class="font-medium text-link hover:underline"
            >
              Compare
            </RouterLink>
          </td>
        </tr>
      </BaseTable>
    </BaseCard>
  </div>
</template>
