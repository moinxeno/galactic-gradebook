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

    <section class="rounded-lg border border-slate-200 bg-white p-6">
      <h3 class="font-semibold">Comparison</h3>
      <p class="mb-6 text-sm text-slate-500">
        Distribution of all assessments among the {{ academy?.studentPlural ?? 'trainees' }} –
        anonymous.
      </p>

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
