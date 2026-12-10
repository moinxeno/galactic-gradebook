<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { parseGrade } from '@/lib/grades'
import type { Grade } from '@/types/domain'

/**
 * An input field for exactly one grade.
 *
 * The crux: an <input> always produces a string, but the model wants
 * `Grade | null`. So the component keeps its own text `ref` and translates in
 * both directions. Invalid input is displayed, but NOT reported upward - the
 * model stays valid at every point in time.
 */
const model = defineModel<Grade | null>({ required: true })

defineProps<{
  label: string
}>()

const { t } = useI18n()

const text = ref(model.value === null ? '' : String(model.value))
const invalid = ref(false)

// Changes from outside ("fill at random", switching subjects) have to reach
// the text field. Without this watch the old text would stay put.
watch(model, (value) => {
  const next = value === null ? '' : String(value)
  // Without this check: an endless back and forth between the two watchers.
  if (next !== text.value) {
    text.value = next
    invalid.value = false
  }
})

watch(text, (value) => {
  const parsed = parseGrade(value)

  // parseGrade distinguishes three cases:
  //   null      -> field cleared, that's allowed
  //   undefined -> nonsense typed, don't touch the model
  //   1..5      -> a valid grade
  if (parsed === undefined) {
    invalid.value = true
    return
  }

  invalid.value = false
  model.value = parsed
})

// An invalid entry never reaches the model, so it must not outlive the visit to
// the field. Otherwise a "9" stays on screen while the old grade is what counts,
// and nothing can reset it, because the model doesn't change.
function restore() {
  if (invalid.value) text.value = String(model.value ?? '')
}

// Unique per instance - the component sits on the page ten times, and
// duplicate IDs break the link for screen readers.
const hintId = useId()
const describedBy = computed(() => (invalid.value ? hintId : undefined))
</script>

<template>
  <div class="inline-flex flex-col items-end">
    <input
      v-model="text"
      type="text"
      inputmode="numeric"
      maxlength="1"
      :aria-label="label"
      :aria-invalid="invalid"
      :aria-describedby="describedBy"
      placeholder="–"
      class="h-9 w-14 rounded-card border-0 bg-surface text-center text-sm font-semibold text-ink tabular-nums ring-1 focus:ring-2 focus:ring-brand-500 focus:outline-none"
      :class="invalid ? 'ring-red-500' : 'ring-line'"
      @blur="restore"
    />
    <span v-if="invalid" :id="hintId" class="mt-1 text-xs text-red-600">
      {{ t('grades.onlyOneToFive') }}
    </span>
  </div>
</template>
