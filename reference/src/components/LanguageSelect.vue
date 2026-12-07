<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useLocale } from '@/composables/useLocale'

/**
 * Language choice.
 *
 * The list comes from `AVAILABLE_LOCALES`, which in turn comes from the locale
 * files that were found. So there is no enumeration here that would need
 * maintaining when a language is added.
 */
const { t } = useI18n()
const { current, available } = useLocale()
</script>

<template>
  <label class="flex items-center gap-1.5">
    <span class="sr-only">{{ t('nav.language') }}</span>
    <!--
      The ring uses ink-soft, not the line color: `--color-line` separates
      surfaces and sits at ~1.4:1. For a control WCAG 1.4.11 asks for 3:1 -
      otherwise you can't tell THAT it is one.
    -->
    <select
      v-model="current"
      class="rounded-card border-0 bg-transparent py-1 pr-6 pl-2 text-sm text-ink-soft ring-1 ring-ink-soft focus:ring-2 focus:ring-brand-500"
    >
      <option v-for="entry in available" :key="entry.code" :value="entry.code">
        {{ entry.name }}
      </option>
    </select>
  </label>
</template>
