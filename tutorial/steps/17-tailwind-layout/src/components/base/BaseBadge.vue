<script setup lang="ts">
type Tone = 'neutral' | 'success' | 'warning'

const { tone = 'neutral' } = defineProps<{ tone?: Tone }>()

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-ink/10 text-ink-soft',
  success: 'bg-ok/12 text-ok',
  warning: 'bg-warn/12 text-warn',
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
    :class="TONE_CLASSES[tone]"
  >
    <slot />
  </span>
</template>
