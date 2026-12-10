<script setup lang="ts">
import type { Academy } from '@/types/domain'

/**
 * The academy's header band: name and motto, or a title and subtitle of
 * your own. Chapter 18 adds a crest and a background image.
 */
const { academy, title, subtitle } = defineProps<{
  academy: Academy
  title?: string
  subtitle?: string
}>()
</script>

<template>
  <div class="rounded-card bg-brand-600 px-5 py-6 sm:px-7">
    <h1 class="truncate text-xl font-semibold text-white sm:text-2xl">
      {{ title ?? academy.name }}
    </h1>
    <p class="mt-0.5 truncate text-sm text-white/80 italic">
      {{ subtitle ?? `“${academy.motto}”` }}
    </p>
  </div>
</template>
