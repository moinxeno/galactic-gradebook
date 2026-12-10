<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { useAcademyLabels } from '@/composables/useAcademyLabels'
import { useGradeStats } from '@/composables/useGradeStats'
import { formatAverage, gradeLabel } from '@/lib/grades'
import AcademyBanner from '@/components/AcademyBanner.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseTable from '@/components/base/BaseTable.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import GradeBadge from '@/components/GradeBadge.vue'
import StatTile from '@/components/StatTile.vue'

const { t } = useI18n()
const auth = useAuthStore()
const gradesStore = useGradesStore()
const { currentUser, academy } = storeToRefs(auth)
const labels = useAcademyLabels(() => academy.value?.id)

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
      :title="t('nav.greeting', { name: currentUser.firstName })"
      :subtitle="
        t('student.signedInAs', { role: labels.studentLabel(1), academy: labels.name.value })
      "
    />

    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile
        :label="t('grades.average')"
        :value="formatAverage(stats.average.value)"
        :hint="t('student.averageHint', { subjects: labels.subjectLabel(2) })"
      />
      <StatTile
        :label="t('student.assessedSubjects', { subjects: labels.subjectLabel(2) })"
        :value="`${stats.count.value} / ${stats.total.value}`"
      />
      <StatTile
        :label="t('grades.passed')"
        :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
      />
    </div>

    <BaseCard
      :title="t('student.myTitle')"
      :subtitle="t('student.mySubtitle', { students: labels.studentLabel(2) })"
    >
      <!-- An empty table looks like a bug. Say what's going on instead. -->
      <EmptyState
        v-if="stats.isEmpty.value"
        :title="t('student.emptyTitle')"
        :description="t('student.emptyBody', { lecturer: labels.lecturerLabel.value })"
      />

      <BaseTable v-else>
        <template #head>
          <th class="py-2 pr-4 font-medium">{{ labels.subjectLabel(1) }}</th>
          <th class="py-2 pr-4 font-medium">{{ t('table.semester') }}</th>
          <th class="py-2 pr-4 font-medium">{{ t('table.grade') }}</th>
          <th class="py-2 pr-4 font-medium">{{ t('table.rating') }}</th>
          <th class="py-2">
            <span class="sr-only">{{ t('table.action') }}</span>
          </th>
        </template>

        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-surface-2">
          <td class="py-3 pr-4">
            <div class="font-medium">{{ t(`subjects.${row.subject.id}`) }}</div>
            <div class="text-xs text-ink-soft">
              {{ t('subject.metaShort', { ...row.subject }) }}
            </div>
          </td>
          <td class="py-3 pr-4 text-ink-soft tabular-nums">{{ row.subject.semester }}</td>
          <td class="py-3 pr-4"><GradeBadge :grade="row.grade" /></td>
          <td class="py-3 pr-4 text-ink-soft">
            {{
              row.grade === null
                ? t('grades.notAssessed')
                : gradeLabel(row.grade, labels.gradeLabels.value)
            }}
          </td>
          <td class="py-3 text-right">
            <RouterLink
              :to="{ name: 'student-subject', params: { subjectId: row.subject.id } }"
              class="font-medium text-link hover:underline"
            >
              {{ t('student.compare') }}
            </RouterLink>
          </td>
        </tr>
      </BaseTable>
    </BaseCard>
  </div>
</template>
