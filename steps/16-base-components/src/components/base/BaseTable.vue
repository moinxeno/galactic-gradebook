<script setup lang="ts">
/**
 * A thin frame around a <table>: it only takes care of borders, spacing, and
 * making the table scroll *within itself* on narrow screens instead of
 * widening the whole page.
 *
 * The content comes entirely through slots - the component knows nothing
 * about grades or trainees, and that's what makes it reusable.
 */
</script>

<template>
  <div class="-mx-5 overflow-x-auto px-5">
    <table class="w-full min-w-lg border-collapse text-left text-sm">
      <thead class="text-slate-500">
        <tr class="border-b border-slate-300">
          <slot name="head" />
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-200">
        <slot />
      </tbody>
    </table>
  </div>
</template>
