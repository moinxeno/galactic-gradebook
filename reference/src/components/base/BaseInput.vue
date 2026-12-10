<script setup lang="ts">
import { useId } from 'vue'

/**
 * A text field with a label and an error message.
 *
 * `defineModel()` is the short form of "prop `modelValue` + event
 * `update:modelValue`". That makes `v-model` work on this component just like
 * on a native <input>.
 */
const model = defineModel<string>({ required: true })

defineProps<{
  label: string
  type?: 'text' | 'password'
  placeholder?: string
  autocomplete?: string
  error?: string | null
}>()

// `useId()` returns an ID that is unique in the document. Hand-picked IDs
// collide as soon as the same component appears twice on a page - and then
// the <label> points at the wrong field.
const inputId = useId()
const errorId = useId()
</script>

<template>
  <div>
    <label :for="inputId" class="block text-sm font-medium">{{ label }}</label>
    <input
      :id="inputId"
      v-model="model"
      :type="type ?? 'text'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? errorId : undefined"
      class="mt-1 block w-full rounded-card border-0 bg-surface px-3 py-2 text-sm ring-1 placeholder:text-ink-soft focus:ring-2 focus:ring-brand-500 focus:outline-none"
      :class="error ? 'ring-red-500' : 'ring-line'"
    />
    <p v-if="error" :id="errorId" class="mt-1 text-sm text-red-600">{{ error }}</p>
  </div>
</template>
