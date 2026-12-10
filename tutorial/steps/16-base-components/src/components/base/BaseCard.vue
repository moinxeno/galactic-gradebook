<script setup lang="ts">
defineProps<{
  title?: string
  subtitle?: string
}>()
</script>

<template>
  <section class="rounded-lg bg-white ring-1 ring-slate-200">
    <!--
      Check `$slots.header` so the header disappears entirely when nobody
      fills it - otherwise an empty box with a border would stay behind.
    -->
    <header
      v-if="title || $slots.header"
      class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4"
    >
      <div>
        <h2 v-if="title" class="text-base font-semibold">{{ title }}</h2>
        <p v-if="subtitle" class="mt-0.5 text-sm text-slate-500">{{ subtitle }}</p>
      </div>
      <!-- A named slot: room for buttons at the top right of the card. -->
      <slot name="header" />
    </header>

    <div class="p-5">
      <slot />
    </div>
  </section>
</template>
