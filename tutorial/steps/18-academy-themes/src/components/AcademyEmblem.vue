<script setup lang="ts">
import type { AcademyId } from '@/types/domain'
import JediEmblem from './emblems/JediEmblem.vue'
import SithEmblem from './emblems/SithEmblem.vue'
import EmpireEmblem from './emblems/EmpireEmblem.vue'
import RebelEmblem from './emblems/RebelEmblem.vue'

/**
 * Picks the crest for an academy.
 *
 * A `Record<AcademyId, ...>` instead of a v-if chain: add a fifth academy and
 * the missing entry is a compile error instead of a silent gap on screen.
 */
defineProps<{ academyId: AcademyId }>()

const EMBLEMS = {
  jedi: JediEmblem,
  sith: SithEmblem,
  empire: EmpireEmblem,
  rebels: RebelEmblem,
} as const satisfies Record<AcademyId, unknown>
</script>

<template>
  <!-- `<component :is>` renders whichever component the expression yields. -->
  <component :is="EMBLEMS[academyId]" />
</template>
