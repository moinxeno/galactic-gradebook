<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
    <!-- The router renders the view that matches the URL here. -->
    <RouterView />
  </main>
</template>
