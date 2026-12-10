<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { storeToRefs } from 'pinia'
import { studentsOf, subjects } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { formatAverage } from '@/lib/grades'
import { GRADES, type Grade, type StudentId } from '@/types/domain'
import { useGradeStats } from '@/composables/useGradeStats'
import { useRandomGrades } from '@/composables/useRandomGrades'
import GradeInput from '@/components/GradeInput.vue'
import StatTile from '@/components/StatTile.vue'

// Comes from the route (`props: true` in the router).
const props = defineProps<{ subjectId: string }>()

const auth = useAuthStore()
const { academy } = storeToRefs(auth)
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
  return window.confirm('There are unsaved assessments. Leave the page anyway?')
}

onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate(confirmDiscard)
</script>

<template>
  <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white p-8">
    <p class="font-medium">Subject not found</p>
    <p class="mt-1 text-sm text-slate-500">There is nothing here with the ID «{{ subjectId }}».</p>
    <RouterLink
      :to="{ name: 'lecturer-subjects' }"
      class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
    >
      Back to the overview
    </RouterLink>
  </div>

  <div v-else class="space-y-6">
    <div>
      <RouterLink
        :to="{ name: 'lecturer-subjects' }"
        class="text-sm text-slate-500 hover:underline"
      >
        ← All subjects
      </RouterLink>
      <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
      <p class="text-sm text-slate-500">
        {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
      </p>
    </div>

    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile label="Assessed" :value="`${stats.count.value} / ${stats.total.value}`" />
      <StatTile label="Average" :value="formatAverage(stats.average.value)" />
      <StatTile
        label="Passed"
        :value="stats.passRate.value === null ? '–' : `${Math.round(stats.passRate.value)} %`"
      />
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
        @click="fillRandom"
      >
        Fill at random
      </button>
      <button
        type="button"
        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
        @click="clearAll"
      >
        Clear
      </button>
      <button
        type="button"
        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200 disabled:opacity-50"
        :disabled="!isDirty"
        @click="loadDraft"
      >
        Discard
      </button>
      <button
        type="button"
        class="rounded bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="!isDirty"
        @click="save"
      >
        Save
      </button>
    </div>

    <p v-if="isDirty" class="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
      Unsaved changes.
    </p>
    <p v-else-if="savedAt" class="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
      Saved at {{ savedAt.toLocaleTimeString() }}.
    </p>

    <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      <li
        v-for="student in roster"
        :key="student.id"
        class="flex items-center justify-between px-4 py-2"
      >
        <span>
          {{ student.lastName }}, {{ student.firstName }}
          <span class="ml-2 text-xs text-slate-400 tabular-nums">
            {{ student.matriculationNumber }}
          </span>
        </span>
        <!--
          `v-model` written out in its two halves. The reason is the type:
          draft[id] may be `undefined` according to TypeScript
          (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`. With
          the two halves the value can be normalised on the way in. v-model is
          exactly this shorthand.
        -->
        <GradeInput
          :model-value="draft[student.id] ?? null"
          :label="`Assessment for ${student.firstName} ${student.lastName}`"
          @update:model-value="(value) => (draft[student.id] = value)"
        />
      </li>
    </ul>

    <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
      <span v-for="grade in GRADES" :key="grade">
        {{ grade }}: {{ stats.distribution.value[grade] }}×
      </span>
    </p>
  </div>
</template>
