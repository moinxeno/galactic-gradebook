<script setup lang="ts">
defineProps<{
  title?: string
  subtitle?: string
}>()
</script>

<template>
  <section class="rounded-card bg-surface ring-1 ring-line">
    <!--
      Check `$slots.header` so the header disappears entirely when nobody
      fills it - otherwise an empty box with a border would stay behind.
    -->
    <header
      v-if="title || $slots.header"
      class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4"
    >
      <div>
        <h2 v-if="title" class="text-base font-semibold">{{ title }}</h2>
        <p v-if="subtitle" class="mt-0.5 text-sm text-ink-soft">{{ subtitle }}</p>
      </div>
      <!-- A named slot: room for buttons at the top right of the card. -->
      <slot name="header" />
    </header>

    <div class="p-5">
      <slot />
    </div>
  </section>
</template>
