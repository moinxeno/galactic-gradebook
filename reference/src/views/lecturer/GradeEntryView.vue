<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { studentsOf, subjects } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { formatAverage } from '@/lib/grades'
import { fullName } from '@/lib/strings'
import { GRADES, type Grade, type StudentId } from '@/types/domain'
import { useAcademyLabels } from '@/composables/useAcademyLabels'
import { useGradeStats } from '@/composables/useGradeStats'
import { useRandomGrades } from '@/composables/useRandomGrades'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseTable from '@/components/base/BaseTable.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import GradeInput from '@/components/GradeInput.vue'
import StatTile from '@/components/StatTile.vue'

// Comes from the route (`props: true` in the router).
const props = defineProps<{ subjectId: string }>()

const { t } = useI18n()
const auth = useAuthStore()
const { academy } = storeToRefs(auth)
const labels = useAcademyLabels(() => academy.value?.id)
const gradesStore = useGradesStore()
const { randomGradesFor } = useRandomGrades()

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
 * The trainees of THIS subject - those of the academy it belongs to. A
 * `computed`, not a constant array as before: the list depends on the subject.
 */
const roster = computed(() =>
  subject.value === undefined ? [] : studentsOf(subject.value.academyId),
)

/**
 * The draft is a LOCAL copy, not store state. Typing changes only the draft;
 * "Save" writes it into the store in one go.
 */
const draft = ref<Record<StudentId, Grade | null>>({})
const savedAt = ref<Date | null>(null)

function loadDraft() {
  draft.value = gradesStore.gradeMapForSubject(props.subjectId)
  savedAt.value = null
}

// `immediate: true` runs the watcher once right away - so the draft is filled
// on the first render. Without the watcher, switching from f02 to f03 would
// keep the old draft: the route changes, but Vue reuses the component.
watch(() => props.subjectId, loadDraft, { immediate: true })

/** Grades in roster order - the input for the metrics. */
const draftGrades = computed(() => roster.value.map((student) => draft.value[student.id] ?? null))

// The metrics follow the DRAFT, not the store: they update as you type.
const stats = useGradeStats(draftGrades)

/** Does the draft differ from the saved state? Derived, never maintained. */
const isDirty = computed(() =>
  roster.value.some(
    (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
  ),
)

function fillRandom() {
  // One new object instead of ten single assignments: one assignment, one
  // render. And it fills the draft, not the store - you see the result first.
  draft.value = randomGradesFor(roster.value.map((student) => student.id))
}

function clearAll() {
  draft.value = Object.fromEntries(roster.value.map((student) => [student.id, null]))
}

function save() {
  gradesStore.saveSubject(props.subjectId, draft.value)
  savedAt.value = new Date()
}

/**
 * Protection against losing data by accident. These guards are attached to
 * *this component* - they disappear along with it. Two of them, because the
 * draft can get lost in two ways: leaving the view, or staying in it while the
 * URL switches to another subject (the browser history can do that).
 */
function confirmDiscard() {
  if (!isDirty.value) return true
  return window.confirm(t('lecturer.leaveConfirm'))
}

onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate(confirmDiscard)
</script>

<template>
  <BaseCard v-if="subject === undefined">
    <EmptyState
      :title="t('common.subjectNotFound', { subject: labels.subjectLabel(1) })"
      :description="t('common.subjectNotFoundBody', { id: subjectId })"
    >
      <RouterLink
        :to="{ name: 'lecturer-subjects' }"
        class="text-sm font-medium text-link hover:underline"
      >
        {{ t('common.toSubjects') }}
      </RouterLink>
    </EmptyState>
  </BaseCard>

  <div v-else class="space-y-6">
    <div>
      <RouterLink :to="{ name: 'lecturer-subjects' }" class="text-sm text-ink-soft hover:underline">
        {{ t('lecturer.backToSubjects', { subjects: labels.subjectLabel(2) }) }}
      </RouterLink>
      <h2 class="mt-1 text-2xl font-semibold">{{ t(`subjects.${subject.id}`) }}</h2>
      <p class="text-sm text-ink-soft">{{ t('subject.meta', { ...subject }) }}</p>
    </div>

    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile
        :label="t('grades.assessed')"
        :value="`${stats.count.value} / ${stats.total.value}`"
      />
      <StatTile :label="t('grades.average')" :value="formatAverage(stats.average.value)" />
      <StatTile
        :label="t('grades.passed')"
        :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
      />
    </div>

    <BaseCard :title="t('lecturer.entryTitle')" :subtitle="t('lecturer.entrySubtitle')">
      <template #header>
        <div class="flex flex-wrap gap-2">
          <BaseButton variant="secondary" @click="fillRandom">
            {{ t('lecturer.fillRandom') }}
          </BaseButton>
          <BaseButton variant="ghost" @click="clearAll">{{ t('lecturer.clear') }}</BaseButton>
          <BaseButton variant="ghost" :disabled="!isDirty" @click="loadDraft">
            {{ t('lecturer.discard') }}
          </BaseButton>
          <BaseButton :disabled="!isDirty" @click="save">{{ t('lecturer.save') }}</BaseButton>
        </div>
      </template>

      <p v-if="isDirty" class="mb-4 rounded-card bg-warn/12 px-3 py-2 text-sm text-warn">
        {{ t('lecturer.unsaved') }}
      </p>
      <p v-else-if="savedAt" class="mb-4 rounded-card bg-ok/12 px-3 py-2 text-sm text-ok">
        {{ t('lecturer.savedAt', { time: savedAt.toLocaleTimeString() }) }}
      </p>

      <BaseTable>
        <template #head>
          <th class="py-2 pr-4 font-medium">{{ labels.studentLabel(1) }}</th>
          <th class="py-2 pr-4 font-medium">{{ t('table.matriculation') }}</th>
          <th class="py-2 text-right font-medium">{{ t('table.grade') }}</th>
        </template>

        <tr v-for="student in roster" :key="student.id">
          <td class="py-2 pr-4">{{ student.lastName }}, {{ student.firstName }}</td>
          <td class="py-2 pr-4 text-ink-soft tabular-nums">{{ student.matriculationNumber }}</td>
          <td class="py-2 text-right">
            <!--
              `v-model` written out in its two halves. The reason is the type:
              draft[id] may be `undefined` according to TypeScript
              (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`.
              With the two halves the value can be normalised on the way in.
            -->
            <GradeInput
              :model-value="draft[student.id] ?? null"
              :label="t('lecturer.assessmentFor', { name: fullName(student) })"
              @update:model-value="(value) => (draft[student.id] = value)"
            />
          </td>
        </tr>
      </BaseTable>

      <div class="mt-4 flex flex-wrap gap-2">
        <BaseBadge v-for="grade in GRADES" :key="grade">
          {{ grade }}: {{ stats.distribution.value[grade] }}×
        </BaseBadge>
      </div>
    </BaseCard>
  </div>
</template>
