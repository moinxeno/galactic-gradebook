<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { subjects } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { useAcademyLabels } from '@/composables/useAcademyLabels'
import { useGradeStats } from '@/composables/useGradeStats'
import { formatAverage, gradeLabel } from '@/lib/grades'
import BaseCard from '@/components/base/BaseCard.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import GradeBadge from '@/components/GradeBadge.vue'
import GradeDistributionChart from '@/components/GradeDistributionChart.vue'
import StatTile from '@/components/StatTile.vue'

const props = defineProps<{ subjectId: string }>()

const { t } = useI18n()
const auth = useAuthStore()
const gradesStore = useGradesStore()
const { currentUser, academy } = storeToRefs(auth)
const labels = useAcademyLabels(() => academy.value?.id)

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
      :title="t('common.subjectNotFound', { subject: labels.subjectLabel(1) })"
      :description="t('common.subjectNotFoundBody', { id: subjectId })"
    >
      <RouterLink
        :to="{ name: 'student-dashboard' }"
        class="text-sm font-medium text-link hover:underline"
      >
        {{ t('common.toMyAssessments') }}
      </RouterLink>
    </EmptyState>
  </BaseCard>

  <div v-else class="space-y-6">
    <div>
      <RouterLink :to="{ name: 'student-dashboard' }" class="text-sm text-ink-soft hover:underline">
        {{ t('student.backToMine') }}
      </RouterLink>
      <h2 class="mt-1 text-2xl font-semibold">{{ t(`subjects.${subject.id}`) }}</h2>
      <p class="text-sm text-ink-soft">{{ t('subject.meta', { ...subject }) }}</p>
    </div>

    <div class="grid gap-4 sm:grid-cols-4">
      <div class="rounded-card bg-surface p-4 ring-1 ring-line">
        <p class="text-xs font-medium tracking-wide text-ink-soft uppercase">
          {{ t('student.myAssessment') }}
        </p>
        <div class="mt-2 flex items-center gap-3">
          <GradeBadge :grade="ownGrade" highlight />
          <span class="text-sm text-ink-soft">
            {{
              ownGrade === null
                ? t('grades.notAssessed')
                : gradeLabel(ownGrade, labels.gradeLabels.value)
            }}
          </span>
        </div>
      </div>
      <StatTile :label="t('grades.average')" :value="formatAverage(stats.average.value)" />
      <StatTile
        :label="t('grades.assessed')"
        :value="`${stats.count.value} / ${stats.total.value}`"
      />
      <StatTile
        :label="t('student.rank')"
        :value="
          rank === null ? '–' : t('student.rankValue', { position: rank.position, total: rank.of })
        "
        :hint="t('student.rankHint')"
      />
    </div>

    <BaseCard
      :title="t('student.compareTitle')"
      :subtitle="t('student.compareSubtitle', { students: labels.studentLabel(2) })"
    >
      <EmptyState
        v-if="stats.isEmpty.value"
        :title="t('student.compareEmptyTitle')"
        :description="t('student.compareEmptyBody')"
      />
      <GradeDistributionChart
        v-else
        :distribution="stats.distribution.value"
        :own-grade="ownGrade"
      />
    </BaseCard>
  </div>
</template>
