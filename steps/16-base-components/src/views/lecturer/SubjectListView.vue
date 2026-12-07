<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { subjectsOf } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { average, formatAverage } from '@/lib/grades'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseTable from '@/components/base/BaseTable.vue'
import StatTile from '@/components/StatTile.vue'

const auth = useAuthStore()
const gradesStore = useGradesStore()
const { academy } = storeToRefs(auth)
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
    <div>
      <h2 class="text-2xl font-semibold">{{ academy.name }}</h2>
      <p class="text-sm text-slate-500 italic">“{{ academy.motto }}”</p>
    </div>

    <div class="grid gap-4 sm:grid-cols-3">
      <!-- `+ 's'` is a naive plural. Watch what it does to "Class" - chapter 21 fixes it. -->
      <StatTile :label="`${academy.subjectLabel}s`" :value="String(ownSubjects.length)" />
      <StatTile
        label="Open"
        :value="String(openCount)"
        :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
      />
      <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
    </div>

    <BaseCard :title="`${academy.subjectLabel}s`" subtitle="Pick one to record assessments.">
      <BaseTable>
        <template #head>
          <th class="py-2 pr-4 font-medium">{{ academy.subjectLabel }}</th>
          <th class="py-2 pr-4 font-medium">Semester</th>
          <th class="py-2 pr-4 font-medium">Progress</th>
          <th class="py-2 pr-4 text-right font-medium">Ø</th>
          <th class="py-2"><span class="sr-only">Action</span></th>
        </template>

        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-50">
          <td class="py-3 pr-4">
            <div class="font-medium">{{ row.subject.name }}</div>
            <div class="text-xs text-slate-500">
              {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
            </div>
          </td>
          <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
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
              class="font-medium text-sky-700 hover:underline"
            >
              {{ row.isComplete ? 'Edit' : 'Assess' }}
            </RouterLink>
          </td>
        </tr>
      </BaseTable>
    </BaseCard>
  </div>
</template>
