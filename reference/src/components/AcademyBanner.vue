<script setup lang="ts">
import type { Academy } from '@/types/domain'
import { useAcademyLabels } from '@/composables/useAcademyLabels'
import AcademyEmblem from './AcademyEmblem.vue'

/**
 * The academy's header band: crest, name and motto over a space photograph.
 *
 * Why a band and not a full-page background: two of the four academies have
 * light surfaces. A dark photo behind the whole page would fight readability
 * there. As a bounded band with a dark overlay, the same image works in all
 * four palettes.
 */
const { academy, title, subtitle } = defineProps<{
  academy: Academy
  title?: string
  subtitle?: string
}>()

const labels = useAcademyLabels(() => academy.id)
</script>

<template>
  <div class="relative overflow-hidden rounded-card">
    <!--
      alt="" is right here, not an oversight: the image is pure decoration.
      Reading a description aloud would only hold up a screen reader - name
      and motto are right there as text anyway.
    -->
    <img
      :src="`/backgrounds/${academy.id}.jpg`"
      alt=""
      class="h-36 w-full object-cover sm:h-40"
      loading="lazy"
    />

    <!-- Dark overlay: keeps the white text readable over any image. -->
    <div class="absolute inset-0 bg-black/55"></div>

    <div class="absolute inset-0 flex items-center gap-4 px-5 sm:px-7">
      <span class="hidden h-12 w-12 shrink-0 text-white/90 sm:block">
        <AcademyEmblem :academy-id="academy.id" />
      </span>
      <div class="min-w-0">
        <h1 class="truncate text-xl font-semibold text-white sm:text-2xl">
          {{ title ?? labels.name.value }}
        </h1>
        <p class="mt-0.5 truncate text-sm text-white/80 italic">
          <template v-if="subtitle">{{ subtitle }}</template>
          <!--
            <q> instead of hard-coded quotation marks: the browser picks the
            right ones from <html lang> - “…” in English, „…“ in German.
          -->
          <q v-else>{{ labels.motto.value }}</q>
        </p>
      </div>
    </div>
  </div>
</template>
