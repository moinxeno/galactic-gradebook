<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="rounded-lg border border-slate-200 bg-white p-8 text-center">
    <p class="font-medium">Page not found</p>
    <p class="mt-1 text-sm text-slate-500">There is nothing at this address.</p>
    <RouterLink
      :to="{ name: 'home' }"
      class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
    >
      Go to start
    </RouterLink>
  </div>
</template>
