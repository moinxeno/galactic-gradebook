<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { subjectsOf } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { useAcademyLabels } from '@/composables/useAcademyLabels'
import { average, formatAverage } from '@/lib/grades'
import AcademyBanner from '@/components/AcademyBanner.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseTable from '@/components/base/BaseTable.vue'
import StatTile from '@/components/StatTile.vue'

const { t } = useI18n()
const auth = useAuthStore()
const gradesStore = useGradesStore()
const { academy } = storeToRefs(auth)
const labels = useAcademyLabels(() => academy.value?.id)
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
    <AcademyBanner :academy="academy" />

    <div class="grid gap-4 sm:grid-cols-3">
      <!-- The count picks the form: "Class" for 1, "Classes" for 6. -->
      <StatTile
        :label="labels.subjectLabel(ownSubjects.length)"
        :value="String(ownSubjects.length)"
      />
      <StatTile
        :label="t('lecturer.open')"
        :value="String(openCount)"
        :hint="openCount === 0 ? t('lecturer.openHintNone') : t('lecturer.openHintSome')"
      />
      <StatTile :label="t('lecturer.overallAverage')" :value="formatAverage(totalAverage)" />
    </div>

    <BaseCard :title="labels.subjectLabel(2)" :subtitle="t('lecturer.chooseSubject')">
      <BaseTable>
        <template #head>
          <th class="py-2 pr-4 font-medium">{{ labels.subjectLabel(1) }}</th>
          <th class="py-2 pr-4 font-medium">{{ t('table.semester') }}</th>
          <th class="py-2 pr-4 font-medium">{{ t('table.progress') }}</th>
          <th class="py-2 pr-4 text-right font-medium">Ø</th>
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
              class="font-medium text-link hover:underline"
            >
              {{ row.isComplete ? t('lecturer.edit') : t('lecturer.assess') }}
            </RouterLink>
          </td>
        </tr>
      </BaseTable>
    </BaseCard>
  </div>
</template>
